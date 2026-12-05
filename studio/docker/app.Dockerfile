FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node _host/ _host/
COPY --chown=node:node drizzle/ drizzle/
COPY --chown=node:node database/ database/
COPY --chown=node:node source/ source/
COPY --chown=node:node app.json package.json ./
RUN mkdir -p /app/.app-state && chown node:node /app/.app-state
USER node
ENV HOST=0.0.0.0 PORT=4174
EXPOSE 4174
CMD ["node","_host/start.mjs"]
