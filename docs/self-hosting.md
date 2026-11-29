---
icon: lucide/server
---

# Self-hosting

Fretchord has no backend: a build produces static files that any web server can serve.
You need access to the source code to make that build.

!!! note "License"
    The project does not include a license yet. Ask the author for permission before you
    host your own copy publicly.

## Requirements

- **HTTPS.** Without it, browsers do not allow the service worker, so the app does not work
  offline. The exception is `localhost`.
- **Its own domain or subdomain.** The app expects to run at the root (`/`), so a path such
  as `example.com/fretchord/` does not work.
- **No long-lived caching of `index.html` and `sw.js`.** Otherwise updates arrive late. Files
  in `assets/` have a unique name for each version and can be cached for a long time.

## Static hosting

This is the easiest option, because the host takes care of the server and HTTPS. Connect
your copy of the repository to a service such as Netlify or Cloudflare Pages, and use:

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Output directory | `dist` |
| Node.js version | 22.12 or newer |

## Your own web server

Build the app with Node.js 22.12 or newer:

```sh
npm ci
npm run build
```

Copy the contents of `dist/` to your server, to a directory used only for Fretchord. This
example for [Caddy](https://caddyserver.com) serves them from `/var/www/fretchord`:

```caddyfile
fretchord.example.com {
	root * /var/www/fretchord
	encode zstd gzip

	@assets path /assets/*
	header @assets Cache-Control "public, max-age=31536000, immutable"

	@other not path /assets/*
	header @other Cache-Control "no-cache"

	file_server
}
```

Caddy arranges HTTPS by itself when the domain points to your server and ports 80 and 443
are reachable.

## Docker

There is no ready-made image. If you prefer containers, you can build one yourself. Add
these three files to the root of the project.

`Dockerfile`:

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
```

`Caddyfile`:

```caddyfile
:80 {
	root * /srv
	encode zstd gzip

	@assets path /assets/*
	header @assets Cache-Control "public, max-age=31536000, immutable"

	@other not path /assets/*
	header @other Cache-Control "no-cache"

	file_server
}
```

`.dockerignore`:

```text
.git
node_modules
dist
site
```

Build and start it:

```sh
docker build -t fretchord .
docker run -d --name fretchord --restart unless-stopped -p 127.0.0.1:8080:80 fretchord
```

The app is now at `http://localhost:8080`. To make it available to others, put a reverse
proxy that handles HTTPS in front of it.

## Updating

Get the latest source code, build again and replace the served files or the container.
Users then receive the new version as described in [Update the app](usage.md#update-the-app).
