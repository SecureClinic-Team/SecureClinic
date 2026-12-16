FROM php:8.3.37-fpm-alpine3.25 AS php-runtime

RUN apk upgrade --no-cache \
    && apk add --no-cache libpq \
    && apk add --no-cache --virtual .build-deps $PHPIZE_DEPS postgresql-dev \
    && docker-php-ext-install -j"$(nproc)" pdo_pgsql opcache \
    && apk del .build-deps \
    && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"

WORKDIR /var/www/app

FROM composer:2.11.3 AS composer-bin

FROM php-runtime AS dependencies
COPY --from=composer-bin /usr/bin/composer /usr/local/bin/composer
RUN apk add --no-cache unzip \
    && chown www-data:www-data /var/www/app
USER www-data
COPY --chown=www-data:www-data composer.json composer.lock ./
RUN composer install --no-dev --prefer-dist --no-interaction --no-progress --no-autoloader --no-scripts
COPY --chown=www-data:www-data . .
RUN composer dump-autoload --no-dev --classmap-authoritative --no-interaction --no-scripts

FROM php-runtime
COPY --from=dependencies --chown=root:root /var/www/app /var/www/app
COPY docker/runtime.ini /usr/local/etc/php/conf.d/secureclinic.ini
RUN mkdir -p storage/app/private storage/app/public storage/framework/cache/data \
        storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache \
    && chmod -R u=rwX,go= storage bootstrap/cache
USER www-data
RUN php artisan package:discover --no-ansi
