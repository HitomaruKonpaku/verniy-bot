# BUILDER
FROM node:lts-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

RUN npx tsc --sourceMap false \
  && npm prune --omit=dev \
  && find node_modules -type f \( \
    -name '*.map' \
    -o -name '*.d.ts' \
    -o -name '*.d.mts' \
    -o -name '*.d.cts' \
    -o -name '*.md' \
    -o -iname 'license' \
    -o -iname 'license.txt' \
    -o -iname 'changelog' \
    -o -iname 'changelog.txt' \
    -o -iname 'history' \
    -o -iname 'history.txt' \
    -o -name '.npmignore' \
    -o -name '.eslintrc*' \
    -o -name '.prettierrc*' \
  \) -delete \
  && find node_modules -type d \( \
    -name '__tests__' \
    -o -name 'docs' \
    -o -name '.github' \
  \) -prune -exec rm -rf {} + \
  && rm -rf node_modules/sqlite3/deps node_modules/sqlite3/src

# RELEASE
FROM alpine:latest AS release

RUN apk add --no-cache libstdc++ libgcc libatomic tini

COPY --from=builder /usr/local/bin/node /usr/local/bin/node

WORKDIR /app

ENV NODE_ENV=production
ENV NODE_OPTIONS="--max-old-space-size=640"

COPY docker/docker-entrypoint.sh /
RUN chmod +x /docker-entrypoint.sh

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

RUN LOG_FILE_ENABLED=false node -e "require('sqlite3'); require('./dist/app.module'); require('./dist/module/discord/constant/discord-command.constant')" \
  && rm -rf /app/logs

VOLUME /app/logs
VOLUME /app/db

ENTRYPOINT [ "/sbin/tini", "--", "/bin/sh", "/docker-entrypoint.sh" ]
