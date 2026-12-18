FROM node:24-bookworm-slim AS base

FROM base AS tooling
WORKDIR /app
RUN npm install --global pnpm@12.18.0
COPY package.json pnpm-lock.yaml ./

FROM tooling AS build
RUN pnpm install --frozen-lockfile
COPY astro.config.mjs postcss.config.mjs tsconfig.json ./
COPY public/ public/
COPY src/ src/
RUN pnpm build

FROM tooling AS production-deps
RUN pnpm install --prod --frozen-lockfile

FROM base AS runtime
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321
COPY --from=production-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./

USER node
EXPOSE 4321
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/', { redirect: 'manual' }).then(r => { if (!r.ok) process.exit(1) }).catch(() => process.exit(1))"]
CMD ["node", "./dist/server/entry.mjs"]
