FROM mcr.microsoft.com/playwright:v1.55.0-jammy

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=optional
COPY . .
RUN npm run plugin:build || true

ENV NODE_ENV=production
CMD ["node", "./mcp/figma-make-mcp-server.js"]


