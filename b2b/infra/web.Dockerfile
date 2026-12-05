# Build cả 3 web từ monorepo pnpm, rồi tạo 2 image:
#   target web-b2b : Next.js standalone (Node) — Web B2B cần server-render cho SEO
#   target gateway : NGINX + file tĩnh Web Admin/Web Creator (không cần Node khi chạy)
FROM node:22-alpine AS build
RUN npm install -g pnpm@12.26.0
WORKDIR /repo
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY . .
RUN pnpm install --offline --frozen-lockfile
ARG VITE_B2B_URL=http://localhost:8080
ENV VITE_B2B_URL=$VITE_B2B_URL NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @fudii/web-b2b --filter @fudii/web-admin --filter @fudii/web-creator build

FROM node:22-alpine AS web-b2b
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build --chown=node /repo/apps/web-b2b/.next/standalone ./
COPY --from=build --chown=node /repo/apps/web-b2b/.next/static ./apps/web-b2b/.next/static
COPY --from=build --chown=node /repo/apps/web-b2b/public ./apps/web-b2b/public
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --retries=10 CMD wget -qO- http://127.0.0.1:3000/robots.txt >/dev/null || exit 1
CMD ["node", "apps/web-b2b/server.js"]

FROM nginx:1.27-alpine AS gateway
COPY infra/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web-admin/dist /srv/admin
COPY --from=build /repo/apps/web-creator/dist /srv/creator
