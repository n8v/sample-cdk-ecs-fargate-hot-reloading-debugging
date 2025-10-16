FROM node:20-alpine3.17

# Install OpenSSL for certificate generation and create app directory
RUN apk add --no-cache openssl && \
    mkdir -p /app

WORKDIR /app

COPY app/package.json .
RUN npm install

COPY app .

EXPOSE 30443

CMD [ "node", "--watch", "server.js" ]