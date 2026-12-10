---
title: 'Docker Essentials for Web Developers'
date: '2026-12-10'
parent: null
order: 17
author: 'Rafiul Refat'
category: 'web development tools'
section: 'Tools & Resources'
tags: ["docker", "containers", "devops", "web development tools"]
---

## Introduction

*"It works on my machine!"* happens when local Node.js versions, OS libraries, or database configs drift from staging and production. **Docker** packages your application alongside its exact runtime and dependencies into a portable **container image** that runs identically on a laptop, a CI runner, or a cloud server.

## Key Concepts in Plain English

- **Dockerfile**: A text recipe describing step-by-step how to build your image.
- **Image**: A read-only, versioned snapshot built from a `Dockerfile`.
- **Container**: A live, isolated running instance of an image.
- **Volume**: Persistent storage mounted into a container so database files survive restarts.
- **Docker Compose**: A single YAML file that boots your entire multi-service stack (app + PostgreSQL + Redis) with one command.

## Writing a Fast, Lean Multi-Stage Dockerfile (Node.js)

A **multi-stage build** separates heavy build tools (`devDependencies`, TypeScript compiler) from the tiny runtime image you ship to production—often shrinking images from `1.2 GB` down to `< 180 MB`.

```dockerfile
# Stage 1: Install dependencies & build
FROM node:22-alpine AS builder
WORKDIR /app

# Copy lockfile first so Docker caches npm ci unless dependencies change
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Minimal production runtime
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Run as non-root user for security
USER node

COPY --from=builder --chown=node:node /app/package.json ./
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist

EXPOSE 3000
CMD ["node", "dist/server.js"]
```

### Always Include a `.dockerignore` File

Without `.dockerignore`, Docker copies `node_modules`, `.git`, and `.next` into the build context, making builds painfully slow and risking secret leaks (`.env`):

```text
node_modules
.next
.git
.env*
npm-debug.log
```

## Local Dev Stack with `docker-compose.yml`

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: dev
      POSTGRES_PASSWORD: devpassword
      POSTGRES_DB: appdb
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  pgdata:
```

## Essential Everyday Docker Commands

| Command | Purpose |
| --- | --- |
| `docker build -t myapp:latest .` | Build an image from the current directory |
| `docker compose up -d` | Start all services in the background |
| `docker compose logs -f postgres` | Tail live logs from a service |
| `docker ps` | List currently running containers |
| `docker exec -it <container> sh` | Open an interactive shell inside a container |
| `docker compose down -v` | Stop services and remove volumes (fresh reset) |

## Conclusion

Learning just four habits—**`.dockerignore`**, **lockfile layer caching**, **multi-stage builds**, and **non-root `USER`**—gives you fast, secure, reproducible environments across every developer laptop and production server.
