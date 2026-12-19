# Script de configuration rapide pour le développement local
# Backend 1 - SecureClinic
# PowerShell version

$ErrorActionPreference = "Stop"

Write-Host "======================================" -ForegroundColor Cyan
Write-Host "SecureClinic Backend 1 - Setup Dev" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""

# Vérifier que nous sommes dans le bon répertoire
if (-not (Test-Path "composer.json")) {
    Write-Host "❌ Erreur: composer.json introuvable" -ForegroundColor Red
    Write-Host "   Ce script doit être exécuté depuis le dossier backend/" -ForegroundColor Red
    exit 1
}

# Vérifier que PHP est installé
try {
    $phpVersion = php -v
    Write-Host "✅ PHP installé" -ForegroundColor Green
} catch {
    Write-Host "❌ Erreur: PHP n'est pas installé" -ForegroundColor Red
    Write-Host "   Installez PHP 8.3 ou supérieur" -ForegroundColor Red
    exit 1
}

# Vérifier que Composer est installé
try {
    $composerVersion = composer --version
    Write-Host "✅ Composer installé" -ForegroundColor Green
} catch {
    Write-Host "❌ Erreur: Composer n'est pas installé" -ForegroundColor Red
    Write-Host "   Installez Composer: https://getcomposer.org/" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Étape 1: Configuration .env
Write-Host "📝 Étape 1/6: Configuration de .env" -ForegroundColor Yellow
if (-not (Test-Path ".env")) {
    Write-Host "   Copie de .env.example vers .env..." -ForegroundColor Gray
    Copy-Item ".env.example" ".env"
    Write-Host "   ✅ Fichier .env créé" -ForegroundColor Green
} else {
    Write-Host "   ⚠️  .env existe déjà, ignoré" -ForegroundColor Yellow
}
Write-Host ""

# Étape 2: Installation des dépendances
Write-Host "📦 Étape 2/6: Installation des dépendances Composer" -ForegroundColor Yellow
composer install --no-interaction --prefer-dist --optimize-autoloader
Write-Host "   ✅ Dépendances installées" -ForegroundColor Green
Write-Host ""

# Étape 3: Génération de la clé d'application
Write-Host "🔑 Étape 3/6: Génération de APP_KEY" -ForegroundColor Yellow
php artisan key:generate --ansi
Write-Host "   ✅ APP_KEY générée" -ForegroundColor Green
Write-Host ""

# Étape 4: Migrations
Write-Host "🗄️  Étape 4/6: Exécution des migrations" -ForegroundColor Yellow
$runMigrations = Read-Host "   Voulez-vous exécuter les migrations maintenant? (y/N)"
if ($runMigrations -eq "y" -or $runMigrations -eq "Y") {
    php artisan migrate --force
    Write-Host "   ✅ Migrations exécutées" -ForegroundColor Green
} else {
    Write-Host "   ⏭️  Migrations ignorées (à faire manuellement: php artisan migrate)" -ForegroundColor Gray
}
Write-Host ""

# Étape 5: Seeder
Write-Host "👥 Étape 5/6: Seeder (utilisateurs de test)" -ForegroundColor Yellow
$runSeeder = Read-Host "   Voulez-vous créer les utilisateurs de test? (y/N)"
if ($runSeeder -eq "y" -or $runSeeder -eq "Y") {
    php artisan db:seed --force
    Write-Host "   ✅ Utilisateurs de test créés:" -ForegroundColor Green
    Write-Host "      - patient@example.test (password: password123)" -ForegroundColor Gray
    Write-Host "      - doctor@example.test (password: password123)" -ForegroundColor Gray
    Write-Host "      - secretary@example.test (password: password123)" -ForegroundColor Gray
    Write-Host "      - admin@example.test (password: password123)" -ForegroundColor Gray
} else {
    Write-Host "   ⏭️  Seeder ignoré" -ForegroundColor Gray
}
Write-Host ""

# Étape 6: Tests
Write-Host "🧪 Étape 6/6: Exécution des tests" -ForegroundColor Yellow
$runTests = Read-Host "   Voulez-vous exécuter les tests maintenant? (y/N)"
if ($runTests -eq "y" -or $runTests -eq "Y") {
    php artisan test
    Write-Host "   ✅ Tests exécutés" -ForegroundColor Green
} else {
    Write-Host "   ⏭️  Tests ignorés (à faire manuellement: php artisan test)" -ForegroundColor Gray
}
Write-Host ""

# Résumé
Write-Host "======================================" -ForegroundColor Cyan
Write-Host "✨ Configuration terminée!" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "📌 Prochaines étapes:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Vérifier la configuration dans .env" -ForegroundColor White
Write-Host "   (notamment DB_* et CORS_ALLOWED_ORIGINS)" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Lancer le serveur de développement:" -ForegroundColor White
Write-Host "   php artisan serve" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Tester l'API:" -ForegroundColor White
Write-Host "   curl http://localhost:8000/api/health" -ForegroundColor Gray
Write-Host ""
Write-Host "4. Consulter la documentation:" -ForegroundColor White
Write-Host "   docs/GUIDE-DEMARRAGE-BACKEND1.md" -ForegroundColor Gray
Write-Host "   docs/BACKEND1-SYNTHESE.md" -ForegroundColor Gray
Write-Host ""
Write-Host "🎉 Bon développement!" -ForegroundColor Green
Write-Host ""
