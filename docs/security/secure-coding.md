# Secure Coding Rules

- Never hardcode passwords, API keys or tokens.
- Store secrets in environment variables.
- Never commit .env files.
- Use GitHub Secrets for CI/CD credentials.
- Run Gitleaks before every commit.
- Review AI-generated code before committing.
- Check dependencies using Composer Audit and npm audit.
- Never bypass security checks.
- Revoke and rotate any exposed real secret.