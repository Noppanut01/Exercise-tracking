# Workout Logger web app. Build context: the repo root (globals.css imports
# ../../design-system/tokens.css, so the build needs design-system/ too).
FROM node:22-alpine AS deps
WORKDIR /repo/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /repo
COPY design-system ./design-system
COPY frontend ./frontend
COPY --from=deps /repo/frontend/node_modules ./frontend/node_modules
WORKDIR /repo/frontend
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
COPY --from=build /repo/frontend/.next/standalone ./
COPY --from=build /repo/frontend/public ./public
COPY --from=build /repo/frontend/.next/static ./.next/static
# workout.db + media/ live in DATABASE_DIR: mount a volume there. Runs as root so it can write
# to a freshly mounted volume. Other runtime env: APP_TZ. Create the sign-in account once with npm run create-user.
ENV DATABASE_DIR=/data \
    APP_TZ=Asia/Bangkok
EXPOSE 3000
CMD ["node", "server.js"]
