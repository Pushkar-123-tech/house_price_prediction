FROM node:20-slim

ENV NODE_ENV=production
WORKDIR /usr/src/app

RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 python3-pip \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci --only=production

COPY requirements.txt ./
RUN pip3 install --no-cache-dir -r requirements.txt

COPY public ./public
COPY model ./model
COPY server.js ./

EXPOSE 3000
ENV PORT=3000
CMD ["node", "server.js"]
