# Outbound Call Center Performance Dashboard

Full-stack analytics dashboard for outbound call center performance monitoring with React, Tailwind CSS, Recharts, Axios, Express, and MySQL 8.0.

## Project Structure

```text
backend/
  controllers/
  routes/
  db/
  utils/
  .env
  server.js

frontend/
  src/
    components/
    pages/
    services/
    charts/
```

## Backend

```bash
cd backend
npm install
npm run dev
```

The API runs on `http://localhost:5000`.

Database settings live in `backend/.env`:

```text
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=MY_PASSWORD
DB_NAME=call_dashboard
```

## Frontend

```bash
cd frontend
npm install
npm start
```

The dashboard runs on `http://localhost:3000` and calls the backend at `http://localhost:5000/api`.

## API Endpoints

- `GET /api/dashboard/kpis`
- `GET /api/dashboard/outcome-mix`
- `GET /api/dashboard/calls-by-hour`
- `GET /api/dashboard/connected-by-hour`
- `GET /api/dashboard/calls-by-shift`
- `GET /api/dashboard/top-agents`
- `GET /api/dashboard/top-sub-dispositions`
- `GET /api/dashboard/wasted-attempts`
- `GET /api/dashboard/group-distribution`
- `GET /api/dashboard/filter-options`

All dashboard endpoints accept `month`, `agent`, `disposition`, and `subDisposition` query parameters.
