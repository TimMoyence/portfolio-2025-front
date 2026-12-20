FROM node:22-slim AS base
WORKDIR /app

FROM base AS deps
ENV NODE_ENV=development
COPY package*.json ./
RUN npm ci
COPY . .

FROM deps AS build
RUN npm run build -- --configuration=production

FROM node:22-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4000

RUN groupadd --gid 1001 nodeuser \
 && useradd  --uid 1001 --gid 1001 --system --create-home nodeuser

COPY --chown=nodeuser:nodeuser package*.json ./
RUN npm ci --omit=dev --ignore-scripts

COPY --from=build --chown=nodeuser:nodeuser /app/dist ./dist

USER nodeuser

EXPOSE 4000

ENV SSR_LOCALE=fr
ENV PORTFOLIO_ARTICLE_API_URL=http://api:3000/api/v1/portfolio25
CMD ["sh", "-c", "node dist/portfolio-app/server/${SSR_LOCALE}/server.mjs"]
