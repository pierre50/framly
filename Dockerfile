FROM node:20-slim

RUN apt-get update && apt-get install -y \
    graphicsmagick \
    ghostscript \
    && rm -rf /var/lib/apt/lists/*

RUN npm install -g pnpm

WORKDIR /app

COPY . .

RUN pnpm install --frozen-lockfile

# build shared first
RUN pnpm --filter @framly/shared build

# build api after
RUN pnpm --filter api build

RUN mkdir -p /app/tmp

EXPOSE 8080

CMD ["node", "apps/api/dist/server.js"]