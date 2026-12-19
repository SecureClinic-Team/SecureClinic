# P2 - DAST avec OWASP ZAP

Ce document décrit la configuration et l'utilisation de OWASP ZAP pour les tests de sécurité dynamiques (DAST) de SecureClinic.

## 🎯 Objectifs

Détecter automatiquement les vulnérabilités de sécurité dans l'application déployée :

- **En-têtes de sécurité manquants** (CSP, X-Frame-Options, X-Content-Type-Options)
- **Vulnérabilités OWASP Top 10** (injection, XSS, CSRF, etc.)
- **Configuration TLS/SSL**
- **Cookies non sécurisés**
- **Exposition d'informations sensibles**

## 🔧 Configuration ZAP

### Règles personnalisées

**Fichier** : `zap/rules.tsv`

```tsv
# ID	ACTION	(NOM)
10038	FAIL	(Content Security Policy (CSP) Header Not Set)
10020	FAIL	(Missing Anti-clickjacking Header)
10021	FAIL	(X-Content-Type-Options Header Missing)
```

Ces règles forcent l'échec du scan si les en-têtes de sécurité requis sont absents.

### Configuration des en-têtes de sécurité

Les en-têtes de sécurité **doivent être configurés dans Nginx** (pas dans Laravel) :

**Fichier** : `frontend/nginx.conf` (à créer/vérifier)

```nginx
# En-têtes de sécurité requis par ZAP
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';" always;
add_header X-Frame-Options "DENY" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;

# Masquer les informations du serveur
server_tokens off;
more_clear_headers 'X-Powered-By';
more_clear_headers 'Server';
```

## 🚀 Exécution du scan DAST

### En local

```bash
# 1. Démarrer l'application
docker compose up -d

# 2. Vérifier que l'application est accessible
curl http://127.0.0.1:8080/api/health

# 3. Exécuter le scan ZAP
mkdir -p zap-out && chmod 777 zap-out
cp zap/rules.tsv zap-out/rules.tsv

docker run --rm --network secureclinic_edge \
  -v "$PWD/zap-out:/zap/wrk:rw" \
  ghcr.io/zaproxy/zaproxy:stable zap-baseline.py \
  -t http://nginx:8080 \
  -c rules.tsv -I \
  -r zap-report.html -J zap-report.json -w zap-report.md

# 4. Consulter les rapports
open zap-out/zap-report.html  # ou start sur Windows
```

### En CI/CD

Le scan s'exécute automatiquement sur chaque PR via GitHub Actions :

**Fichier** : `.github/workflows/ci.yml`

```yaml
dast-zap:
  name: dast-zap
  runs-on: ubuntu-latest
  timeout-minutes: 20
  env:
    APP_URL: http://127.0.0.1:8080
    HEALTH_PATH: /api/health
    COMPOSE_PROJECT_NAME: secureclinic-dast
  steps:
    - uses: actions/checkout@v7
    
    - name: Prepare the Sprint 0 integration stack
      run: |
        bash infra/ci/prepare-app-source.sh backend
        bash infra/ci/prepare-app-source.sh frontend
        bash infra/ci/create-compose-env.sh
    
    - name: Start the application
      run: docker compose up -d --build
    
    - name: Wait for the application
      run: |
        for i in $(seq 1 30); do
          if curl -fs "$APP_URL$HEALTH_PATH" > /dev/null; then
            echo "Application ready"; exit 0
          fi
          sleep 5
        done
        exit 1
    
    - name: ZAP baseline scan
      run: |
        mkdir -p zap-out && chmod 777 zap-out
        cp zap/rules.tsv zap-out/rules.tsv
        docker run --rm --network secureclinic-dast_edge \
          -v "$PWD/zap-out:/zap/wrk:rw" \
          ghcr.io/zaproxy/zaproxy:stable zap-baseline.py \
          -t http://nginx:8080 -c rules.tsv -I \
          -r zap-report.html -J zap-report.json -w zap-report.md
    
    - name: Upload ZAP report
      if: always()
      uses: actions/upload-artifact@v4
      with:
        name: zap-report
        path: zap-out/zap-report.*
    
    - name: Stop the application
      if: always()
      run: docker compose down -v
```

## 📊 Rapports générés

Le scan ZAP génère 3 types de rapports :

| Format | Fichier | Usage |
|--------|---------|-------|
| HTML | `zap-report.html` | Consultation visuelle détaillée |
| JSON | `zap-report.json` | Intégration avec d'autres outils |
| Markdown | `zap-report.md` | Documentation et tracking |

### Interprétation des résultats

| Niveau | Sévérité | Action |
|--------|----------|--------|
| 🔴 **High** | Critique | ❌ **Bloque la PR** - Correction immédiate requise |
| 🟠 **Medium** | Importante | ⚠️ **À corriger** - Avant le merge |
| 🟡 **Low** | Mineure | ℹ️ **À évaluer** - Peut être accepté avec justification |
| 🟢 **Info** | Informative | ✅ **OK** - Aucune action requise |

## 🔒 Vulnérabilités couvertes

### En-têtes de sécurité (vérifiés par ZAP)

- ✅ **CSP** (Content Security Policy) : Prévient XSS et injection de code
- ✅ **X-Frame-Options** : Prévient clickjacking
- ✅ **X-Content-Type-Options** : Prévient MIME sniffing
- ✅ **X-XSS-Protection** : Protection XSS du navigateur
- ✅ **Referrer-Policy** : Contrôle les informations de référence
- ✅ **Permissions-Policy** : Contrôle les API du navigateur

### Vulnérabilités OWASP API Security

| Vulnérabilité | Détection ZAP | Tests complémentaires |
|---------------|---------------|----------------------|
| **API1** - Broken Object Level Authorization | ⚠️ Partiel | SecurityTest.php |
| **API2** - Broken Authentication | ✅ Oui | SecurityTest.php |
| **API3** - Broken Object Property Level Auth | ⚠️ Partiel | PatientRecordTest.php |
| **API4** - Unrestricted Resource Consumption | ⚠️ Partiel | SecurityTest.php (rate limit) |
| **API5** - Broken Function Level Authorization | ⚠️ Partiel | Tests de rôles (à venir) |
| **API8** - Security Misconfiguration | ✅ Oui | SecurityHeadersTest.php |
| **API10** - Unsafe Consumption of APIs | ℹ️ N/A | Manuel |

## 🛡️ Points de contrôle de sécurité

### Niveau Application (Laravel)

- ✅ Validation stricte des entrées
- ✅ Hachage Argon2id
- ✅ Rate limiting (throttle:5,1)
- ✅ Messages d'erreur génériques
- ✅ CORS configuré
- ✅ Tokens révocables (Sanctum)

### Niveau Infrastructure (Nginx/Docker)

- ✅ En-têtes de sécurité
- ✅ TLS/SSL (compose.tls.yaml)
- ✅ Limitation de débit
- ✅ Réseau interne (app, db)
- ✅ Capacités Docker restreintes (cap_drop: ALL)
- ✅ Read-only containers
- ✅ No new privileges

### Niveau Base de données (PostgreSQL)

- ✅ Utilisateurs dédiés (admin, migrator, app)
- ✅ Authentification SCRAM-SHA-256
- ✅ Réseau interne uniquement
- ✅ Pas d'exposition externe

## 📝 Checklist avant merge

Avant de merger une PR, vérifier que :

- [ ] Le job `dast-zap` est **vert** dans la CI
- [ ] Aucune vulnérabilité **High** détectée
- [ ] Les en-têtes de sécurité sont **tous présents**
- [ ] Le rapport ZAP est **téléchargé et consulté**
- [ ] Les vulnérabilités **Medium** sont **corrigées ou justifiées**

## 🔗 Ressources

- [OWASP ZAP Documentation](https://www.zaproxy.org/docs/)
- [ZAP Baseline Scan](https://www.zaproxy.org/docs/docker/baseline-scan/)
- [OWASP API Security Top 10](https://owasp.org/www-project-api-security/)
- [Security Headers](https://securityheaders.com/)
- [Mozilla Observatory](https://observatory.mozilla.org/)

## 🚨 Troubleshooting

### L'application ne démarre pas

```bash
# Vérifier les logs
docker compose logs backend
docker compose logs postgres

# Vérifier que les variables d'environnement sont définies
cat .env

# Recréer les conteneurs
docker compose down -v
docker compose up -d
```

### ZAP ne trouve pas l'application

```bash
# Vérifier le réseau Docker
docker network ls
docker network inspect secureclinic_edge

# Tester la connectivité
docker compose exec backend curl http://nginx:8080/api/health
```

### Rapports ZAP non générés

```bash
# Vérifier les permissions du dossier zap-out
chmod 777 zap-out

# Vérifier que rules.tsv est copié
ls -la zap-out/

# Exécuter ZAP en mode verbose
docker run --rm ... -v
```
