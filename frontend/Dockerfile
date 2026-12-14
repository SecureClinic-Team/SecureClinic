FROM node:22.23.5-alpine3.23 AS build
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY --chown=node:node . .
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.30.6-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY docker/site.conf /etc/nginx/conf.d/default.conf
COPY docker/listen.conf docker/fastcgi-api.conf /etc/nginx/secureclinic/
