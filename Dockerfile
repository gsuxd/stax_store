# Etapa 1: Instalar dependencias
FROM node:24-alpine AS deps
# Alpine necesita libc6-compat a veces para librerías nativas
RUN apk add --no-cache libc6-compat
WORKDIR /app
# Habilitar Yarn mediante Corepack (incluido en Node.js >= 16)
RUN corepack enable && corepack prepare yarn@stable --activate
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile

# Etapa 2: Construir la aplicación
FROM node:24-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Copiamos las variables de entorno de producción para el build
COPY .env.production .env.production
RUN yarn build

# Etapa 3: Entorno de Producción
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

# Crear usuario sin privilegios para mayor seguridad
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copiar solo lo necesario desde la etapa de construcción
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

RUN chmod -R a+w /app/.next

USER nextjs

EXPOSE 3000
ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]