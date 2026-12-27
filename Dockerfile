# Imagen para AWS (App Runner, ECS, Lightsail) o cualquier servidor con contenedores.
# Pasos completos en DEPLOY.md.
FROM node:22-slim AS build
WORKDIR /app
RUN npm install -g bun
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile
COPY . .
# Estos valores quedan dentro del sitio al compilar; pásalos con --build-arg.
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_SUPABASE_PROJECT_ID
ARG VITE_AUTH_MODE=direct
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_PUBLISHABLE_KEY=$VITE_SUPABASE_PUBLISHABLE_KEY \
    VITE_SUPABASE_PROJECT_ID=$VITE_SUPABASE_PROJECT_ID \
    VITE_AUTH_MODE=$VITE_AUTH_MODE \
    NITRO_PRESET=node-server
RUN test -n "$VITE_SUPABASE_URL" && test -n "$VITE_SUPABASE_PUBLISHABLE_KEY" \
    || (echo "Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY (--build-arg)" && exit 1)
RUN bun run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build /app/.output ./.output
USER node
EXPOSE 3000
# Las claves secretas del servidor se entregan al ejecutar el contenedor, nunca dentro de la imagen.
CMD ["node", ".output/server/index.mjs"]
