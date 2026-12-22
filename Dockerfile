FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build
FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY server.mjs price.mjs earrings.json catalog.json admin.html ./
RUN mkdir /data && chown node:node /data
USER node
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node","server.mjs"]
