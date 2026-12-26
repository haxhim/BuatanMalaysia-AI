FROM node:24-alpine
WORKDIR /app
RUN mkdir /state && chown node:node /state
COPY --chown=node:node runner.mjs workflow.json LICENSE ./
USER node
RUN node runner.mjs check
ENV BUMA_BIND=0.0.0.0 BUMA_STATE=/state
EXPOSE 4197
CMD ["node","runner.mjs"]
