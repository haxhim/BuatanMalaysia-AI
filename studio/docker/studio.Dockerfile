FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node scripts/ scripts/
COPY --chown=node:node local-dist/ local-dist/
COPY --chown=node:node drizzle/ drizzle/
COPY --chown=node:node package.json LICENSE ./
COPY --chown=node:node release.json .
RUN mkdir -p /app/data && chown node:node /app/data
USER node
ENV HOST=0.0.0.0 PORT=4173 STUDIO_DEPLOY_TARGET=docker
EXPOSE 4173
CMD ["node","scripts/studio-launcher.mjs"]
