"""Require the team's push checks on the exact main commit before rehearsal."""

import json
import os
import time
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

# Steps with skip conditions must run before a green job can authorize staging.
MOBILE_INCLUDED = (Path(__file__).resolve().parents[2] / "mobile/package.json").is_file()
REQUIRED = {
    "ci.yml": {
        "backend-tests": ("Run tests",),
        "frontend-build": ("Lint", "Tests", "Build"),
        "mobile-check": ("Lint", "Tests") if MOBILE_INCLUDED else (),
        "gitleaks": ("Scan for secrets",),
        "dast-zap": ("ZAP baseline scan",),
        "larastan": ("Run Larastan",),
        "sonarqube": ("Run SonarQube analysis",),
        "dependency-audit": (
            "Audit backend Composer dependencies",
            "Audit frontend npm dependencies",
            "Trivy filesystem scan (blocking gate)",
        ) + (("Audit mobile npm dependencies",) if MOBILE_INCLUDED else ()),
        "container-scan": (
            "Lint Dockerfiles with Hadolint",
            "Trivy image scan — backend (blocking gate)",
            "Trivy image scan — frontend (blocking gate)",
            "Trivy image scan — postgres (blocking gate)",
        ),
    },
    "compose-check.yml": {
        "compose-check": ("Validate Compose and TLS configuration", "Start and verify the stack"),
    },
}


def get_json(path):
    base = os.environ.get("GITHUB_API_URL", "https://api.github.com")
    repository = os.environ["GITHUB_REPOSITORY"]
    headers = {"Accept": "application/vnd.github+json"}
    if token := os.environ.get("GH_TOKEN"):
        headers["Authorization"] = f"Bearer {token}"
    request = Request(f"{base}/repos/{repository}/{path}", headers=headers)
    with urlopen(request, timeout=20) as response:
        return json.load(response)


def verify_jobs(jobs, required, run_url):
    # Prefer the newest result for each job when GitHub reruns selected jobs.
    latest = {job["name"]: job for job in sorted(jobs, key=lambda job: job["id"])}
    for name, steps in required.items():
        job = latest.get(name)
        if not job or job["conclusion"] != "success":
            raise SystemExit(f"Staging blocked: {name} needs a successful job. {run_url}")
        step_results = {step["name"]: step["conclusion"] for step in job["steps"]}
        for step in steps:
            if step_results.get(step) != "success":
                raise SystemExit(f"Staging blocked: {name} / {step} must execute and pass. {run_url}")


def check_workflow(workflow, required, sha):
    query = urlencode({"branch": "main", "event": "push", "head_sha": sha, "per_page": 1})
    runs = get_json(f"actions/workflows/{workflow}/runs?{query}")["workflow_runs"]
    if not runs:
        return None

    run = runs[0]
    url = run["html_url"]
    if (run["head_sha"], run["head_branch"], run["event"]) != (sha, "main", "push"):
        raise SystemExit(f"Staging blocked: unexpected workflow revision or event. {url}")
    if run["status"] != "completed":
        return None
    if run["conclusion"] != "success":
        raise SystemExit(f"Staging blocked: {workflow} finished with {run['conclusion']}. {url}")

    jobs = get_json(f"actions/runs/{run['id']}/jobs?filter=all&per_page=100")["jobs"]
    verify_jobs(jobs, required, url)
    return url


def main():
    if os.environ["GITHUB_REF"] != "refs/heads/main":
        raise SystemExit("Staging rehearsal requires a revision of main.")
    sha = os.environ["GITHUB_SHA"]
    deadline = time.monotonic() + 22 * 60
    print(f"Waiting for both main workflows on {sha}.", flush=True)
    while time.monotonic() < deadline:
        results = [check_workflow(name, jobs, sha) for name, jobs in REQUIRED.items()]
        if all(results):
            print("Staging checks passed.", *results, sep="\n")
            return
        time.sleep(15)
    raise SystemExit(f"Staging blocked: an expected workflow for {sha} did not finish in time.")


if __name__ == "__main__":
    main()
