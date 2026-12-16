FROM node:22.23.5-alpine3.23

WORKDIR /app
COPY --chown=node:node server.js ./server.js
USER node

EXPOSE 5514/udp 9102/tcp
CMD ["node", "server.js"]
