# ─── Lex Society — production Docker image ─────────────────────────────────
FROM node:18-alpine

# sqlite3 and bcrypt are native modules — build tools are needed to compile
# them inside the alpine image.
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Install dependencies first for better layer caching
COPY package*.json ./
RUN npm install --omit=dev

# Copy the rest of the app
COPY . .

# The app writes SQLite databases and uploaded images to disk —
# mount a volume at /app for persistence across deploys/restarts.
ENV NODE_ENV=production
EXPOSE 3000

CMD ["node", "server.js"]
