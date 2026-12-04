# Một Dockerfile cho cả 3 web Next.js; chọn web bằng build arg APP (web-b2b | web-admin | web-affiliate).
FROM node:22-alpine AS deps
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps/web-b2b/package.json apps/web-b2b/
COPY apps/web-admin/package.json apps/web-admin/
COPY apps/web-affiliate/package.json apps/web-affiliate/
COPY packages/api-client/package.json packages/api-client/
COPY packages/ui/package.json packages/ui/
RUN npm ci --no-audit --no-fund

FROM deps AS build
ARG APP
COPY tsconfig.base.json ./
COPY packages packages
COPY apps/${APP} apps/${APP}
RUN npm run build -w apps/${APP}

FROM node:22-alpine
ARG APP
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 APP=${APP}
WORKDIR /app
COPY --from=build --chown=node /repo/apps/${APP}/.next/standalone ./
COPY --from=build --chown=node /repo/apps/${APP}/.next/static ./apps/${APP}/.next/static
USER node
EXPOSE 3000
CMD ["sh", "-c", "exec node apps/$APP/server.js"]
