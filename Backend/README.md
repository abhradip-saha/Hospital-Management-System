# Hospital Management System - Backend

The backend is a Spring Boot REST API using Spring Data JPA and MySQL. The
frontend calls the API under `/api`.

## Requirements

- JDK 21
- MySQL server
- PowerShell on Windows (or a shell that can run the Maven wrapper)

The project includes the Maven Wrapper, so a separate Maven installation is
not required.

## Database and environment

Create the database if it does not already exist:

```sql
CREATE DATABASE hospital_management_system;
```

On a fresh clone, from this directory, create `.env` from the example if it
doesn't already exist:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Edit `.env` and set values for:

| Variable | Purpose | Example |
| --- | --- | --- |
| `DB_URL` | JDBC URL of the MySQL database | `jdbc:mysql://localhost:3306/hospital_management_system` |
| `DB_USERNAME` | MySQL account used by the app | `your_mysql_username` |
| `DB_PASSWORD` | Password for that account | `your_mysql_password` |
| `FRONTEND_URL` | Origin allowed to call the API from a browser | `http://localhost:4200` |
| `JWT_SECRET` | Base64-encoded random secret of at least 32 bytes for signing access tokens | Generate as shown below |
| `BOOTSTRAP_ADMIN_USERNAME` | Admin username; updates the existing bootstrap admin username at startup | `admin@hospital.com` |
| `BOOTSTRAP_ADMIN_PASSWORD` | Admin password used at creation or when migrating the bootstrap username; at least 8 characters | Set a unique secret |
| `BOOTSTRAP_MEDICINE_USERNAME` | Medicine username; updates the existing bootstrap medicine username at startup | `medicine@hospital.com` |
| `BOOTSTRAP_MEDICINE_PASSWORD` | Medicine password used at creation or when migrating the bootstrap username; at least 8 characters | Set a unique secret |
| `MAIL_HOST` | SMTP server used for password-reset OTP email | `smtp.gmail.com` |
| `MAIL_PORT` | SMTP server port | `587` |
| `MAIL_USERNAME` | SMTP account username | Set your SMTP account |
| `MAIL_PASSWORD` | SMTP account password or app password | Keep this secret |
| `MAIL_FROM` | Sender address accepted by the SMTP provider | `no-reply@your-domain.example` |
| `TWILIO_ACCOUNT_SID` | Twilio account SID for patient/doctor OTP SMS | Keep this secret |
| `TWILIO_AUTH_TOKEN` | Twilio auth token | Keep this secret |
| `TWILIO_FROM_NUMBER` | Twilio phone number in E.164 format | `+15551234567` |

Password-reset OTP delivery requires SMTP settings for every role. Patient and
doctor OTPs additionally require the Twilio settings above. Until all required
providers are configured, the request endpoint returns a service-unavailable
response instead of pretending an OTP was sent. Bootstrap admin and medicine
usernames must be email addresses if they are to receive reset OTPs.

`application.properties` loads `.env` when the backend is started from either
the repository root or this directory. The root `.gitignore` excludes `.env`;
keep credentials in `.env`, not in tracked files.

Generate a signing secret in PowerShell, then copy its output into `.env` as
`JWT_SECRET`:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
[Convert]::ToBase64String($bytes)
```

The first backend startup creates the initial admin and medicine accounts from
their bootstrap variables. On startup, existing bootstrap usernames are
synchronized with the configured usernames, and password hashes are updated
when the configured password differs. Keep these values private in `.env`.
Admins create doctor accounts from the admin dashboard. Patients can register
from the public home page and use the separate patient login.

Hibernate updates the schema on startup.

### Existing database migration for account roles

Patient and medicine accounts add the `PATIENT` and `MEDICINE` values to
`user_accounts.user_role`. Existing MySQL databases may have a shorter or
`ENUM` role column that does not accept those values; Hibernate's schema update
does not reliably widen it. Back up the database, then run this statement once
in the `hospital_management_system` schema before registering patients or
starting the medicine profile:

```sql
ALTER TABLE user_accounts MODIFY COLUMN user_role VARCHAR(16) NOT NULL;
```

This preserves existing role values while allowing both roles. Fresh databases
created from the current entity mapping already use a 16-character role column.

### Existing database migration for medicine prices

Before starting the updated backend against an existing database, back up the
database and add the price column if it does not already exist. Existing
medicines are initialized at zero:

```sql
ALTER TABLE medicines ADD COLUMN price DECIMAL(12,2) NOT NULL DEFAULT 0.00;
```

Fresh databases create this column automatically. Medicine prices are in rupees
and support up to two decimal places.

### Existing database migration for medicine GST rates

Before starting the updated backend against an existing database, back up the
database and add the medicine GST rate field. Existing medicines start at a 0%
GST rate until their applicable rate is verified:

```sql
ALTER TABLE medicines ADD COLUMN gst_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00;
```

Medicine prices are treated as pre-tax. GST rates are configured per medicine;
the application does not infer a rate from a medicine name or assume one
universal rate. Verify each product's applicable rate before recording taxable
sales. Sales persist a snapshot of the medicine name, unit price, GST rate, line
subtotal, and line tax, so later inventory edits do not change past receipts.
If an `hsn_code` column was added by an earlier version, it can remain unused;
the application no longer reads or writes it.

The receipt provides a sales and GST calculation breakdown; it is not a
substitute for a compliant GST tax invoice. Configure seller GSTIN, registered
address, place-of-supply/state rules, and any required invoice numbering before
using this system for statutory invoicing.

### Existing database migration for appointment patient names

Appointments now store the patient name in the `booked_by` text column instead
of a patient foreign key. Before starting the updated backend against an
existing database, back up the database and migrate the prior patient foreign
key column to a text `booked_by` column, preserving each linked patient's name
and username. Fresh databases are created from the updated entities and do not
need this migration.

### Resetting tables after schema changes

Patient, appointment, and medicine IDs are UUIDs in the API and are stored as
`BINARY(16)` primary keys in MySQL. The current schema also uses integer ages
and stock, decimal fees, and a `phonenumber` appointment column. To discard
existing rows and recreate the tables with these types, stop the backend and
run:

```sql
DROP TABLE IF EXISTS appointments;
DROP TABLE IF EXISTS medicines;
DROP TABLE IF EXISTS patients;
```

Then start the backend again. Hibernate creates the empty tables from the
updated entities.

## Run locally

From `Backend/`:

```powershell
.\mvnw.cmd spring-boot:run
```

The API listens on port `8080` by default. Keep the database available while
the application is running.

## Build and test

Run the test suite:

```powershell
.\mvnw.cmd test
```

Build the executable JAR:

```powershell
.\mvnw.cmd clean package
```

Run the packaged application:

```powershell
java -jar target\Hospital-Management-System-0.0.1-SNAPSHOT.jar
```

## Authentication and access control

Use employee login at `/login` and patient login at `/patient-login`. Patient
registration is available at `/patient-signup`. The backend determines whether
the account is an `ADMIN`, `DOCTOR`, `PATIENT`, or `MEDICINE`; the login form
does not let the user choose a role. Passwords are stored as BCrypt hashes.
Successful login returns a signed Bearer token that expires after 30 minutes.

Admins and doctors can use patient and appointment APIs. Admins and medicine
profiles can create, update, and delete medicines; doctors can view them.
Patients can view their own profile and appointments, view the doctor directory,
and submit appointment requests. Patient appointment status begins as `pending`;
patients cannot change it. Admins can update appointment status and create
doctor accounts through `POST /api/admin/doctors`. All other API routes are
denied unless explicitly authorized. Keep `JWT_SECRET` private and use HTTPS
outside local development.

## REST endpoints

All endpoints return and accept JSON where applicable.

| Authentication | Endpoint | Access |
| --- | --- | --- |
| Login | `POST /api/auth/login` | Public |
| Patient sign-up | `POST /api/auth/patient-signup` | Public |
| Create doctor account | `POST /api/admin/doctors` | Admin |
| Patient profile | `GET /api/patients/me` | Patient |
| Patient appointment booking | `POST /api/appointments/book` | Patient |

| Resource | List | Get one | Create | Update | Delete |
| --- | --- | --- | --- | --- | --- |
| Patients | `GET /api/patients` | `GET /api/patients/{id}` | `POST /api/patients/insert` | `PUT /api/patients/update/{id}` | `DELETE /api/patients/delete/{id}` |
| Appointments | `GET /api/appointments` | `GET /api/appointments/{id}` | `POST /api/appointments/insert` | `PUT /api/appointments/update/{id}` | `DELETE /api/appointments/delete/{id}` |
| Medicines | `GET /api/medicines` | `GET /api/medicines/{id}` | `POST /api/medicines/insert` | `PATCH /api/medicines/update/{id}` | `DELETE /api/medicines/delete/{id}` |
| Medicine sales | `GET /api/medicine-sales` (paginated) | `GET /api/medicine-sales/{id}` | `POST /api/medicine-sales` | Immutable | Immutable |
| Medicine dashboard | `GET /api/medicine-sales/dashboard` | — | — | — | — |

Medicine updates also accept `PATCH /api/medicines/{id}`. Sale endpoints and
the medicine dashboard are available to admins and medicine profiles. Creating
a sale accepts an optional customer name and medicine IDs and quantities; the
backend locks inventory, checks available stock, calculates prices and GST from
current medicine data, deducts stock, and saves the sale plus its item snapshots
in one transaction.
Failed or insufficient-stock sales do not change inventory. Completed sales are
immutable and the sales history is paginated. Each medicine appears once on a
receipt with its sold quantity; duplicate medicine IDs in a request are combined
into one receipt line.

Requests that reference
an unknown ID return `404` for the endpoints that use `ResponseEntity`.

Create and update requests are validated on the server. Required text fields
must not be blank and are limited to 255 characters; ages and medicine stock
must be non-negative whole numbers; medicine prices and fees are non-negative
rupee amounts with up to two decimal places; GST rates are from 0 to 100 percent
with up to two decimal places. Medicine updates may change the name, stock,
price, or GST rate; names remain unique ignoring case. Blood groups and urgency
are restricted to the form options.
Appointment phone numbers are validated internationally and stored in E.164
format. Invalid requests return `400` with a `fieldErrors` map so the frontend
can show the field-specific messages.

## CORS and deployment

The allowed browser origin is read from `FRONTEND_URL` in `Backend/.env`.
Configure it to match the frontend origin. If frontend and backend are served
through a same-origin reverse proxy, browser CORS configuration may not be
needed.

Keep database credentials out of source control and logs. A database password
that was previously committed should be rotated; removing it from the current
configuration does not erase it from Git history.

## Deploy the backend

1. Provision a reachable MySQL database and create the
   `hospital_management_system` schema. Use a dedicated database account with
   only the permissions the app needs.
2. Set these environment variables in the hosting platform's secret or
   environment settings:
   - `DB_URL`: JDBC URL for the production database.
   - `DB_USERNAME` and `DB_PASSWORD`: production database credentials.
   - `FRONTEND_URL`: exact public frontend origin, including scheme and
     optional port, without a path (for example `https://hospital.example`).
3. Build the application from `Backend/`:

   ```powershell
   .\mvnw.cmd clean package
   ```

4. Deploy `target/Hospital-Management-System-0.0.1-SNAPSHOT.jar` and start it
   with:

   ```powershell
   java -jar target\Hospital-Management-System-0.0.1-SNAPSHOT.jar
   ```

   The service listens on port `8080` by default. If the hosting platform
   assigns a different port, set Spring Boot's `SERVER_PORT` environment
   variable to match.
5. Set the frontend's `BACKEND_URL` to the reachable backend origin. The
   frontend adds `/api`.
6. Verify that the service connects to MySQL and that the frontend can call an
   endpoint such as `GET /api/patients`.

For production, configure HTTPS, restrict network access to the database, and
back up the database before applying schema migrations.

## Troubleshooting

- **Could not resolve `DB_URL`, `DB_USERNAME`, or `DB_PASSWORD`:** Ensure
  `Backend/.env` exists and contains all three variables, or export them as
  environment variables.
- **Database connection refused:** Check that MySQL is running, the JDBC URL
  and port are correct, and the database exists.
- **Access denied by MySQL:** Check the username/password in `.env` and the
  account's database permissions.
- **Frontend cannot call the API:** Verify the backend is listening on port
  `8080` and that the frontend origin is permitted by CORS.
