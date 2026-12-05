FROM busybox:1.37 AS unpack
COPY BuatanMalaysia-AI.zip /tmp/studio.zip
RUN unzip -q /tmp/studio.zip -d /bundle

FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=unpack --chown=node:node /bundle/BuatanMalaysia-AI/ ./
RUN mkdir -p /app/data && chown node:node /app/data
USER node
ENV HOST=0.0.0.0 PORT=4173 STUDIO_DEPLOY_TARGET=docker
EXPOSE 4173
CMD ["node","scripts/studio-launcher.mjs"]
