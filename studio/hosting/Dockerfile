FROM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
WORKDIR /opt/buma/hosting
COPY hosting/package.json hosting/package-lock.json ./
RUN npm ci --ignore-scripts --omit=dev --no-audit --no-fund
COPY package.json ../
COPY server/ ../server/
COPY shared/ ../shared/
COPY public/art/ ../public/art/
COPY public/app-runtime.js public/app-files.js ../public/
COPY drizzle/*.sql ../drizzle/
COPY hosting/*.mjs hosting/schema.sql ./
USER node
CMD ["node", "runtime.mjs"]
