FROM node:latest AS build
RUN npm ci
FROM node
ENV API_TOKEN=abc123secretvalue
ARG DB_PASSWORD=supersecret
COPY .env /app/.env
COPY id_rsa /root/.ssh/id_rsa
USER root
CMD ["node", "server.js"]
