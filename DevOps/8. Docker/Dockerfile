# image:tag
FROM node:22-alpine

# base dir
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@11.24.0 --activate

# package install
COPY package.json pnpm-lock.yaml ./

RUN pnpm install --frozen-lockfile

COPY . .

# container run karta hu tab chalti hai
CMD ["pnpm", "dev"]