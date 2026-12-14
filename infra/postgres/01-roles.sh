#!/bin/sh
set -eu

psql --no-psqlrc --set ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
\getenv app_password POSTGRES_APP_PASSWORD
\getenv migration_password POSTGRES_MIGRATION_PASSWORD

BEGIN;
CREATE ROLE secureclinic_migrator LOGIN PASSWORD :'migration_password';
CREATE ROLE secureclinic_app LOGIN PASSWORD :'app_password';

REVOKE ALL ON DATABASE secureclinic FROM PUBLIC;
GRANT CONNECT ON DATABASE secureclinic TO secureclinic_migrator, secureclinic_app;

REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO secureclinic_migrator;
GRANT USAGE ON SCHEMA public TO secureclinic_app;

ALTER DEFAULT PRIVILEGES FOR ROLE secureclinic_migrator IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO secureclinic_app;
ALTER DEFAULT PRIVILEGES FOR ROLE secureclinic_migrator IN SCHEMA public
    GRANT USAGE ON SEQUENCES TO secureclinic_app;
COMMIT;
SQL
