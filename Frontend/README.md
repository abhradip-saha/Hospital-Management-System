# Hospital Management System - Frontend

The frontend is an Angular single-page application. It provides the browser UI
for patient, appointment, and medicine workflows and calls the Spring Boot API.

## Requirements

- Node.js compatible with Angular 21
- npm (the project specifies npm 11.5.1)
- The backend running at `http://localhost:8080` for local API requests

## Install

From this directory:

```powershell
npm ci
```

`npm ci` installs the exact dependency versions recorded in `package-lock.json`.

## Environment

The frontend reads the backend base URL from `Frontend/.env`. On a fresh clone,
create it from the example if it does not already exist:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Set `BACKEND_URL` to the backend origin without the `/api` suffix, for example
`http://localhost:8080`. The npm `start`, `build`, `watch`, and `test` scripts
generate `public/runtime-config.js` from this value before running. The
generated file is ignored by Git.

The same `.env` value is used for development and production; there is no
separate production environment file. Change `BACKEND_URL` before creating a
production build. Build pipelines may provide `BACKEND_URL` as a process
environment variable instead of creating `.env`.

## Run locally

Start the development server:

```powershell
npm start
```

Open [http://localhost:4200](http://localhost:4200). The development
configuration calls `http://localhost:8080/api`; start the backend and MySQL
database as described in `../Backend/README.md`.

The generated browser configuration appends `/api` to `BACKEND_URL`. The
backend's `FRONTEND_URL` setting controls which frontend origin can make
cross-origin API requests; configure it in `Backend/.env` as described in
`../Backend/README.md`.

These settings are included in the browser bundle and are visible to users.
Never put database passwords, API secrets, or other credentials in frontend
configuration.

## Build

Create the production build:

```powershell
npm run build
```

The Angular CLI writes compiled files under `dist/`. To continuously rebuild
with development settings:

```powershell
npm run watch
```

## Deploy the frontend

1. Set `BACKEND_URL` in `Frontend/.env` to the reachable backend origin without
   `/api`, for example `https://api.example.com`. A hosting pipeline can set
   `BACKEND_URL` as a process environment variable instead; it takes precedence
   over `.env`.
2. From this directory, install dependencies and build:

   ```powershell
   npm ci
   npm run build
   ```

3. Publish the contents of `dist/Frontend/browser/` to a static web host. The
   generated `runtime-config.js` is part of the output and must be served with
   the application.
4. Configure the backend's `FRONTEND_URL` to the exact public frontend origin
   (scheme, host, optional port; no path). Use HTTPS for the public frontend
   and API.
5. Configure the static host to fall back to `index.html` for Angular routes.

The backend URL is public and included in the generated runtime configuration.
If it changes after the build, update the deployed `runtime-config.js` or
rebuild with the new `BACKEND_URL`.

## Tests

Run the configured Angular tests:

```powershell
npm test
```

The configured test runner may stay active in watch mode. Stop it with
`Ctrl+C`.

## Troubleshooting

- **API requests fail locally:** Ensure MySQL and the backend are running, then
  confirm the backend is listening on port `8080`.
- **CORS errors:** Confirm `FRONTEND_URL` in `Backend/.env` matches the origin
  shown in the browser address bar.
- **API requests fail in production:** Confirm `BACKEND_URL` points to the
  deployed backend and that `FRONTEND_URL` matches the deployed frontend
  origin.
- **Dependency or build errors:** Run `npm ci` from this directory and retry
  the build.

## Project scripts

| Command | Purpose |
| --- | --- |
| `npm start` | Start the Angular development server |
| `npm run build` | Create the production build |
| `npm run watch` | Rebuild with development settings when files change |
| `npm test` | Run Angular tests |
