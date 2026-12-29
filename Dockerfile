FROM node:24-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY --chown=node:node server.js package.json ./
COPY --chown=node:node public ./public

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=10000
ENV FFMPEG_PATH=/usr/bin/ffmpeg

USER node
EXPOSE 10000
CMD ["node", "server.js"]
