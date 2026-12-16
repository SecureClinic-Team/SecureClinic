FROM postgres:17.12-alpine3.25
RUN apk upgrade --no-cache \
    && rm -f /usr/local/bin/gosu
COPY --chmod=0555 01-roles.sh /docker-entrypoint-initdb.d/01-roles.sh
USER postgres
