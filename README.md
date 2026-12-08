# Employee Directory

A full-stack web application for managing employee records. Add, edit, search and delete employees through a React interface backed by a Spring Boot REST API and a MySQL database.

## Tech Stack

| Layer     | Technology                                              |
|-----------|---------------------------------------------------------|
| Frontend  | React 18, Vite 5, plain CSS (light and dark mode)       |
| Backend   | Java 17, Spring Boot 3.3, Spring Web, Spring Data JPA   |
| Validation| Jakarta Bean Validation (`@NotBlank`, `@Email`, ...)    |
| Database  | MySQL 8, accessed through Hibernate                     |
| Build     | Maven (backend), npm (frontend)                         |

## Project Structure

```
employee-manager/
├── backend/                     # Spring Boot 3, Java 17, Maven
│   └── src/main/
│       ├── resources/application.properties   # Env-driven settings
│       └── java/com/example/employees/        # Entity, repository, controller, CORS, errors
└── frontend/                    # React 18 + Vite
    └── src/                     # App.jsx, api.js, main.jsx, styles.css
```

## How It Works

### Architecture

```mermaid
flowchart LR
    A[Browser<br/>React UI] -->|HTTP JSON /api/employees| B[Spring Boot<br/>REST Controller]
    B --> C[Spring Data JPA<br/>Repository]
    C -->|SQL via Hibernate| D[(MySQL<br/>employeedb)]
```

### Request flow

1. The user fills in the form or types in the search box in the React app (`App.jsx`).
2. `api.js` sends a JSON request to `/api/employees`. In development, Vite proxies `/api` to `http://localhost:8080`.
3. `EmployeeController` receives the request. For POST and PUT, `@Valid` checks the data against the rules on the `Employee` entity.
4. `EmployeeRepository` (Spring Data JPA) runs the SQL through Hibernate against MySQL.
5. The saved or fetched data returns as JSON, and React re-renders the table.

### Features

- **Create, edit and delete** employees from one page.
- **Search** by first name, last name, email or department. The input is debounced (250 ms), so the backend isn't called on every keystroke.
- **Validation** on the server: first name, last name, email and department are required, the email must be well formed, and salary can't be negative. Errors appear in the form.
- **Unique email:** adding or editing to an email that already exists returns a `409` error with a readable message.
- **Automatic schema:** Hibernate creates and updates the `employees` table at startup (`ddl-auto=update`), so no SQL scripts are needed.

### REST API

| Method | Endpoint                | Description                                   |
|--------|-------------------------|-----------------------------------------------|
| GET    | `/api/employees`        | List all employees, sorted by name            |
| GET    | `/api/employees?q=text` | Search by name, email or department           |
| GET    | `/api/employees/{id}`   | Get one employee                              |
| POST   | `/api/employees`        | Create an employee                            |
| PUT    | `/api/employees/{id}`   | Update an employee                            |
| DELETE | `/api/employees/{id}`   | Delete an employee                            |

Example request body:

```json
{
  "firstName": "Asha",
  "lastName": "Patil",
  "email": "asha.patil@example.com",
  "department": "Engineering",
  "position": "Backend Developer",
  "salary": 900000,
  "joinDate": "2024-07-01"
}
```

### Database

One table, `employees`, with these columns:

| Column       | Type            | Notes                 |
|--------------|-----------------|-----------------------|
| `id`         | BIGINT          | Primary key, auto-increment |
| `first_name` | VARCHAR(255)    | Required              |
| `last_name`  | VARCHAR(255)    | Required              |
| `email`      | VARCHAR(255)    | Required, unique      |
| `department` | VARCHAR(255)    | Required              |
| `position`   | VARCHAR(255)    | Optional              |
| `salary`     | DECIMAL(38,2)   | Optional              |
| `join_date`  | DATE            | Optional              |

## Prerequisites

- Java 17 or newer (`java -version`)
- Maven 3.9 or newer (`mvn -v`)
- Node.js 18 or newer and npm (`node -v`)
- MySQL 8 running locally on port 3306

## Configuration (environment variables)

The code contains no hard-coded hosts or passwords. Every deployment is configured through environment variables, so the same build runs anywhere.

### Backend (Spring Boot)

| Variable | Purpose | Default |
|----------|---------|---------|
| `DB_URL` | JDBC URL of MySQL | `jdbc:mysql://localhost:3306/employeedb?...` |
| `DB_USERNAME` | MySQL user | `root` |
| `DB_PASSWORD` | MySQL password | `changeme` (placeholder, always override) |
| `APP_CORS_ORIGINS` | Comma-separated browser origins allowed to call the API. Needed **only** when the frontend is on a different domain. Wildcards such as `https://*.vercel.app` are supported. | `http://localhost:5173` |
| `PORT` | HTTP port | `8080` |
| `JPA_DDL_AUTO` | Hibernate schema mode (`update`, `validate`, `none`) | `update` |
| `JPA_SHOW_SQL` | Log SQL statements | `false` |

Health check for proxies and load balancers: `GET /actuator/health`. The standard `SPRING_DATASOURCE_*` variables also work.

### Frontend (React / Vite, read at build time)

| Variable | Purpose | Default |
|----------|---------|---------|
| `VITE_API_URL` | Base URL of the API **only if it is on another domain**, e.g. `https://api.example.com`. Leave empty for same-origin `/api`. | empty |
| `VITE_BASE_PATH` | Sub-path the app is served from, e.g. `/employees/` | `/` |
| `DEV_PROXY_TARGET` | Dev server proxy target for `/api` | `http://localhost:8080` |

> **Same domain or separate domains?** If a reverse proxy (Nginx or Traefik) serves the frontend and forwards `/api` to the backend, leave `VITE_API_URL` and CORS alone. If the frontend is hosted elsewhere (Vercel, Netlify), set `VITE_API_URL` when building it and add the frontend's URL to `APP_CORS_ORIGINS` on the backend.

## Running Locally (Development)

1. Start MySQL 8 and create the database (`CREATE DATABASE employeedb;`), or let the app create it on first start.
2. Start the backend, passing your credentials:

   ```bash
   cd backend
   DB_USERNAME=root DB_PASSWORD=secret mvn spring-boot:run
   ```

   On Windows PowerShell:

   ```powershell
   $env:DB_USERNAME="root"; $env:DB_PASSWORD="secret"; mvn spring-boot:run
   ```

   Check <http://localhost:8080/api/employees>. You should see `[]`.
3. Start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Open <http://localhost:5173>. Vite proxies `/api` to the backend.

## Deployment

The code is configured only through environment variables (see above), so it works behind any host or proxy. How you package and run it (Docker or not) is up to you. Pick the scenario that matches your setup.

### A. Frontend and API on the same domain (Nginx or Traefik)

A reverse proxy serves the built React files and forwards `/api` to Spring Boot. The browser only sees one origin, so **leave `VITE_API_URL` empty and ignore CORS**.

Routing rules your proxy needs:

| Request | Goes to |
|---------|---------|
| `/api/*` | Spring Boot backend, port `8080` |
| everything else | the static files in `frontend/dist`, falling back to `index.html` |

Nginx example:

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /var/www/employees;            # contents of frontend/dist

    location /api/ {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    location / { try_files $uri /index.html; }
}
```

Traefik: create one router for the backend with the rule ``Host(`your-domain.com`) && PathPrefix(`/api`)`` pointing at port `8080`, and one router for the frontend with ``Host(`your-domain.com`)`` pointing at whatever serves the static files. The longer `/api` rule wins automatically. Enable TLS on both routers with your certificate resolver.

Spring Boot already trusts the `X-Forwarded-*` headers, so HTTPS termination at the proxy works without extra settings.

### B. Vercel or Netlify frontend with a separately hosted backend

The frontend is static, so it can live on any static host while the backend and MySQL run elsewhere.

1. Make the backend reachable over **HTTPS** at a public URL, for example `https://api.example.com`.
2. On the backend, set `APP_CORS_ORIGINS` to your frontend URL, e.g. `https://employee-manager.vercel.app`. For preview deployments add `https://*.vercel.app`.
3. In Vercel, import the repository and set:

   | Setting | Value |
   |---------|-------|
   | Root Directory | `frontend` |
   | Framework Preset | Vite |
   | Environment variable | `VITE_API_URL` = `https://api.example.com` |

4. Redeploy. `VITE_API_URL` is baked in at build time, so changing it needs a rebuild.

A backend on `localhost` can't be reached from Vercel. Use a public URL or a tunnel for testing.

### C. Manual setup on a Linux server

1. Install Java 17, MySQL 8 and Nginx. Create the database and a dedicated user:

   ```sql
   CREATE DATABASE employeedb;
   CREATE USER 'empapp'@'localhost' IDENTIFIED BY 'a_strong_password';
   GRANT ALL PRIVILEGES ON employeedb.* TO 'empapp'@'localhost';
   ```
2. Build the backend: `cd backend && mvn clean package -DskipTests`. Copy `target/employees-1.0.0.jar` to `/opt/employees/`.
3. Run it as a systemd service with the settings in the unit file:

   ```ini
   [Unit]
   Description=Employee Directory API
   After=mysql.service

   [Service]
   User=www-data
   Environment=DB_URL=jdbc:mysql://localhost:3306/employeedb?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
   Environment=DB_USERNAME=empapp
   Environment=DB_PASSWORD=a_strong_password
   ExecStart=/usr/bin/java -jar /opt/employees/employees-1.0.0.jar
   Restart=always

   [Install]
   WantedBy=multi-user.target
   ```

   Then run `sudo systemctl daemon-reload && sudo systemctl enable --now employees`.
4. Build the frontend: `cd frontend && npm install && npm run build`. Copy `dist/` to `/var/www/employees`.
5. Use the Nginx block from scenario A, then add HTTPS with `sudo certbot --nginx -d your-domain.com`.

### Deployment checklist

- Passwords are set through environment variables, never committed.
- Same domain through a proxy: `VITE_API_URL` is empty.
- Separate domains: `VITE_API_URL` is set at build time **and** `APP_CORS_ORIGINS` lists the frontend URL.
- The proxy forwards `/api` and doesn't block `OPTIONS` requests (CORS preflight).
- An HTTPS frontend must call an HTTPS API (browsers block mixed content).
- For production, consider `JPA_DDL_AUTO=validate` once the schema is stable.

## Troubleshooting

| Problem | Likely cause and fix |
|---------|----------------------|
| `Access denied for user` | `DB_USERNAME` / `DB_PASSWORD` don't match the MySQL user |
| `Communications link failure` | MySQL isn't running or is on another port |
| UI says "Can't reach the server" | Backend isn't running on port 8080 |
| Browser console shows a CORS error | Frontend and API are on different domains: add the frontend URL to `APP_CORS_ORIGINS` |
| Vercel app still can't reach the API | `VITE_API_URL` wasn't set at build time. Set it and redeploy |
| Port 8080 already in use | Change `server.port` and update the proxy in `vite.config.js` |
| "An employee with this email already exists" | Emails must be unique; use a different one |
| Blank page after deploying | Check that the Nginx `root` points to the `dist` contents and that `index.html` is there |

## Ideas for Next Steps

- Login and roles with Spring Security and JWT
- Pagination and sorting for large lists
- A separate `Department` entity with a relationship to `Employee`
- Automated tests with JUnit and React Testing Library
