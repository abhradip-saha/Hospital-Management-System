# Hospital Management System


This repository contains an Angular frontend, a Spring Boot REST API, and a
MySQL database integration.

## Guides

- [Frontend guide](Frontend/README.md): local setup, configuration, build, tests,
  and frontend deployment.
- [Backend guide](Backend/README.md): database setup, configuration, API
  endpoints, tests, and backend deployment.

## Requirements

- Git
- Node.js supported by Angular 21 and npm
- JDK 21
- MySQL server

The backend includes Maven Wrapper scripts, so a separate Maven installation
is not required.

## Clone and configure

```powershell
git clone https://github.com/abhradip-saha/Hospital-Management-System.git
Set-Location Hospital-Management-System
```

Create local environment files from the examples if they do not already exist:

```powershell
if (-not (Test-Path Backend\.env)) { Copy-Item Backend\.env.example Backend\.env }
if (-not (Test-Path Frontend\.env)) { Copy-Item Frontend\.env.example Frontend\.env }
```

Edit `Backend/.env`:

- `DB_URL`: MySQL JDBC URL, normally
  `jdbc:mysql://localhost:3306/hospital_management_system`
- `DB_USERNAME` and `DB_PASSWORD`: MySQL account credentials
- `FRONTEND_URL`: browser origin allowed by backend CORS, locally
  `http://localhost:4200`

Edit `Frontend/.env`:

- `BACKEND_URL`: backend origin without `/api`, locally
  `http://localhost:8080`

Create the database if needed:

```sql
CREATE DATABASE hospital_management_system;
```

The `.env` files are local-only and ignored by Git. Never commit credentials.

## Run locally

Open two terminals from the repository root.

Terminal 1 - backend:

```powershell
Set-Location Backend
.\mvnw.cmd spring-boot:run
```

Terminal 2 - frontend:

```powershell
Set-Location Frontend
npm ci
npm start
```

Open [http://localhost:4200](http://localhost:4200). The API listens at
`http://localhost:8080`. Frontend npm scripts generate the ignored
`Frontend/public/runtime-config.js` from `Frontend/.env`.

## Deploy

Deployment is provider-neutral; see the frontend and backend guides for
production build, hosting, CORS, database, and environment-variable steps.
Configure both apps with the deployed URLs before building or starting them.

## Security

Frontend configuration is sent to browsers and must contain only public values
such as the backend URL. Keep database credentials in backend environment
variables or the ignored `Backend/.env`. A database password previously
committed to Git should be rotated; removing it from current files does not
remove it from Git history.
