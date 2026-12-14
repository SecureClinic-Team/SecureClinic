FROM postgres:17.12-alpine3.23
COPY --chmod=0555 01-roles.sh /docker-entrypoint-initdb.d/01-roles.sh
USER postgres
