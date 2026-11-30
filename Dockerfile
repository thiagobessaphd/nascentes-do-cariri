# syntax=docker/dockerfile:1.7

FROM node:22-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN apk add --no-cache libc6-compat openssl

FROM base AS dependencies
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_TILE_URL
ARG NEXT_PUBLIC_TILE_ATTRIBUTION
ARG NEXT_PUBLIC_TILE_MAX_ZOOM
ARG NEXT_PUBLIC_MAP_SATELLITE_ENABLED=true
ARG NEXT_PUBLIC_MAP_SATELLITE_TILE_URL="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
ARG NEXT_PUBLIC_MAP_SATELLITE_ATTRIBUTION="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, GIS User Community"
ARG NEXT_PUBLIC_MAP_SATELLITE_MAX_NATIVE_ZOOM=17
ARG NEXT_PUBLIC_MAP_SATELLITE_MAX_ZOOM=19
ENV NEXT_PUBLIC_TILE_URL=$NEXT_PUBLIC_TILE_URL
ENV NEXT_PUBLIC_TILE_ATTRIBUTION=$NEXT_PUBLIC_TILE_ATTRIBUTION
ENV NEXT_PUBLIC_TILE_MAX_ZOOM=$NEXT_PUBLIC_TILE_MAX_ZOOM
ENV NEXT_PUBLIC_MAP_SATELLITE_ENABLED=$NEXT_PUBLIC_MAP_SATELLITE_ENABLED
ENV NEXT_PUBLIC_MAP_SATELLITE_TILE_URL=$NEXT_PUBLIC_MAP_SATELLITE_TILE_URL
ENV NEXT_PUBLIC_MAP_SATELLITE_ATTRIBUTION=$NEXT_PUBLIC_MAP_SATELLITE_ATTRIBUTION
ENV NEXT_PUBLIC_MAP_SATELLITE_MAX_NATIVE_ZOOM=$NEXT_PUBLIC_MAP_SATELLITE_MAX_NATIVE_ZOOM
ENV NEXT_PUBLIC_MAP_SATELLITE_MAX_ZOOM=$NEXT_PUBLIC_MAP_SATELLITE_MAX_ZOOM

# Usado apenas para gerar o cliente prisma
ENV DATABASE_URL="mysql://build-time:build-time@localhost:3306/nascentes_do_cariri"
RUN npx prisma generate && npm run lint && npm run typecheck && npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 --ingroup nodejs nextjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
