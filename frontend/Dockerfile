FROM node:22.23.5-alpine3.23 AS build
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY --chown=node:node . .
RUN npm run build

FROM nginx:1.30.9-alpine3.24-slim
RUN apk upgrade --no-cache \
    && sed -i '/^user /d; s|^pid .*;|pid /tmp/nginx.pid;|; s|^error_log .*;|error_log /dev/stderr warn;|' /etc/nginx/nginx.conf \
    && printf '%s\n' \
        'client_body_temp_path /tmp/client_temp;' \
        'proxy_temp_path /tmp/proxy_temp;' \
        'fastcgi_temp_path /tmp/fastcgi_temp;' \
        'uwsgi_temp_path /tmp/uwsgi_temp;' \
        'scgi_temp_path /tmp/scgi_temp;' \
        > /etc/nginx/conf.d/00-temp-paths.conf
COPY --from=build /app/dist /usr/share/nginx/html
COPY docker/site.conf /etc/nginx/conf.d/default.conf
COPY docker/listen.conf docker/fastcgi-api.conf /etc/nginx/secureclinic/
USER 101
ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]
