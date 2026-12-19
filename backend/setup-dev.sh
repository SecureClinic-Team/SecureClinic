#!/bin/bash

# Script de configuration rapide pour le développement local
# Backend 1 - SecureClinic

set -e

echo "======================================"
echo "SecureClinic Backend 1 - Setup Dev"
echo "======================================"
echo ""

# Vérifier que nous sommes dans le bon répertoire
if [ ! -f "composer.json" ]; then
    echo "❌ Erreur: composer.json introuvable"
    echo "   Ce script doit être exécuté depuis le dossier backend/"
    exit 1
fi

# Vérifier que PHP est installé
if ! command -v php &> /dev/null; then
    echo "❌ Erreur: PHP n'est pas installé"
    echo "   Installez PHP 8.3 ou supérieur"
    exit 1
fi

# Vérifier que Composer est installé
if ! command -v composer &> /dev/null; then
    echo "❌ Erreur: Composer n'est pas installé"
    echo "   Installez Composer: https://getcomposer.org/"
    exit 1
fi

echo "✅ Prérequis vérifiés"
echo ""

# Étape 1: Configuration .env
echo "📝 Étape 1/6: Configuration de .env"
if [ ! -f ".env" ]; then
    echo "   Copie de .env.example vers .env..."
    cp .env.example .env
    echo "   ✅ Fichier .env créé"
else
    echo "   ⚠️  .env existe déjà, ignoré"
fi
echo ""

# Étape 2: Installation des dépendances
echo "📦 Étape 2/6: Installation des dépendances Composer"
composer install --no-interaction --prefer-dist --optimize-autoloader
echo "   ✅ Dépendances installées"
echo ""

# Étape 3: Génération de la clé d'application
echo "🔑 Étape 3/6: Génération de APP_KEY"
php artisan key:generate --ansi
echo "   ✅ APP_KEY générée"
echo ""

# Étape 4: Migrations
echo "🗄️  Étape 4/6: Exécution des migrations"
read -p "   Voulez-vous exécuter les migrations maintenant? (y/N) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    php artisan migrate --force
    echo "   ✅ Migrations exécutées"
else
    echo "   ⏭️  Migrations ignorées (à faire manuellement: php artisan migrate)"
fi
echo ""

# Étape 5: Seeder
echo "👥 Étape 5/6: Seeder (utilisateurs de test)"
read -p "   Voulez-vous créer les utilisateurs de test? (y/N) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    php artisan db:seed --force
    echo "   ✅ Utilisateurs de test créés:"
    echo "      - patient@example.test (password: password123)"
    echo "      - doctor@example.test (password: password123)"
    echo "      - secretary@example.test (password: password123)"
    echo "      - admin@example.test (password: password123)"
else
    echo "   ⏭️  Seeder ignoré"
fi
echo ""

# Étape 6: Tests
echo "🧪 Étape 6/6: Exécution des tests"
read -p "   Voulez-vous exécuter les tests maintenant? (y/N) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    php artisan test
    echo "   ✅ Tests exécutés"
else
    echo "   ⏭️  Tests ignorés (à faire manuellement: php artisan test)"
fi
echo ""

# Résumé
echo "======================================"
echo "✨ Configuration terminée!"
echo "======================================"
echo ""
echo "📌 Prochaines étapes:"
echo ""
echo "1. Vérifier la configuration dans .env"
echo "   (notamment DB_* et CORS_ALLOWED_ORIGINS)"
echo ""
echo "2. Lancer le serveur de développement:"
echo "   php artisan serve"
echo ""
echo "3. Tester l'API:"
echo "   curl http://localhost:8000/api/health"
echo ""
echo "4. Consulter la documentation:"
echo "   docs/GUIDE-DEMARRAGE-BACKEND1.md"
echo "   docs/BACKEND1-SYNTHESE.md"
echo ""
echo "🎉 Bon développement!"
echo ""
