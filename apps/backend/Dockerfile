FROM node:22-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

RUN npm install -g pnpm@12.14.0

WORKDIR /app

# Copy all workspace manifests so --frozen-lockfile validates cleanly while only installing @vestyle/backend
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/backend/package.json ./apps/backend/package.json
COPY apps/frontend/package.json ./apps/frontend/package.json

RUN pnpm install --frozen-lockfile --filter @vestyle/backend...

# Copy backend source and tracked catalog images fallback directory
COPY apps/backend ./apps/backend
COPY apps/frontend/public/images/catalog ./apps/frontend/public/images/catalog

RUN mkdir -p /app/apps/backend/uploads \
  && pnpm --filter @vestyle/backend run prisma:generate \
  && pnpm --filter @vestyle/backend run build

WORKDIR /app/apps/backend
ENV NODE_ENV=production
EXPOSE 3000

CMD ["sh", "-c", "pnpm exec prisma migrate deploy && node dist/main"]
