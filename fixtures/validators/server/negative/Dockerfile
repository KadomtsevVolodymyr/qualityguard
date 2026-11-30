FROM node:20.11.1-alpine3.19 AS build
RUN npm ci
FROM build AS final
ARG NODE_ENV=production
ENV DB_PASSWORD=${DB_PASSWORD}
RUN --mount=type=secret,id=db_password cat /run/secrets/db_password
USER app
CMD ["node", "server.js"]
