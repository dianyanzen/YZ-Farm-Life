ARG NEXT_PUBLIC_SUPABASE_COOKIE_NAME=sb-yz-farm-life-auth-token
FROM node:24-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_SUPABASE_COOKIE_NAME
ARG NEXT_PUBLIC_YZ_QA_INDIVIDUAL_IDLE
ARG YZ_DOCKER_BUILD_MODE=verified
# QA-only images may be built before full QA; compilation/type checks remain enabled.
RUN case "$YZ_DOCKER_BUILD_MODE" in \
    qa) npm exec -- next build ;; \
    verified) npm run build ;; \
    *) echo 'Invalid YZ_DOCKER_BUILD_MODE' >&2; exit 1 ;; \
    esac

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ARG NEXT_PUBLIC_SUPABASE_COOKIE_NAME
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_PUBLIC_SUPABASE_COOKIE_NAME=${NEXT_PUBLIC_SUPABASE_COOKIE_NAME}
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
