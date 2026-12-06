ARG NODE_IMAGE=node:22-bookworm-slim
FROM ${NODE_IMAGE} AS tooling
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci --include=dev && npx prisma generate
COPY tsconfig.json tsconfig.runtime.json ./
COPY src ./src
COPY shared ./shared
COPY scripts/seed-founders.ts scripts/preview-account-seed.mjs ./scripts/

FROM tooling AS build
RUN npx tsc -p tsconfig.runtime.json && npm prune --omit=dev

FROM ${NODE_IMAGE} AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates fonts-dejavu-core libfontconfig1 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/package.json ./package.json
RUN install -d -o node -g node /app/storage
USER node
EXPOSE 3000
CMD ["node", "dist/src/server.js"]
