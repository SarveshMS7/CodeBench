FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm test && npm run build

FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY server.js logic.js analyzer.js scenarios.txt seed.js ./
COPY --from=build /app/dist ./dist
USER node
EXPOSE 4100
CMD ["node","server.js"]
