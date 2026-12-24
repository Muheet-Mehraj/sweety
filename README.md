# Sweety

React glucose diary with an Express API and PostgreSQL. Choose a date to inspect four meal slots. Switch tabs to compare daily, month-to-date and previous-month statistics. The log below always shows the selected day.

![Daily overview](docs/screenshots/daily.png)

[Sign in](docs/screenshots/login.png) · [Mobile dashboard](docs/screenshots/mobile.png) · [Previous month](docs/screenshots/monthly.png) · [Mobile editor](docs/screenshots/editor.png)

## Run locally

Use Node.js 24, npm and PostgreSQL 16 or newer. Start PostgreSQL and use a role with permission to create a database, or have an administrator provision an empty database.

```sh
npm ci
createdb sweety
cp .env.example .env
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Paste the generated value into JWT_SECRET in .env. Set DATABASE_URL to your PostgreSQL connection URL, including your role and password if required. For example, use postgres://USER:PASSWORD@localhost:5432/sweety with your own credentials. Keep .env private.

```sh
npm run setup
npm run seed
npm run build
npm start
```

Open http://localhost:3000. Express serves both the compiled React client and /api on PORT. Rebuild after client changes and restart after server changes.

Seed only a development database. Sign in with **demo@example.com** and **DemoOnly42**, or create an account. The seed skips an existing demo email. Try adding a dinner reading, changing its value, then deleting it.

## Tests

Run `npm test` after npm ci. Supertest exercises Express against a temporary PGlite PostgreSQL instance with the same schema. No local database credentials are needed. Tests cover validation, month and year boundaries, editing, deletion and isolation between users.

For an optional browser check on Linux with Chromium at /usr/bin/chromium, run `npm run build && npm run screenshots`. This uses synthetic data in memory, refreshes the screenshots and checks validation, adding, editing and deleting a fourth reading.

## Notes

- Dates use UTC. A reading is an integer in mg/dl. Four possible slot IDs and a unique owner/date/slot constraint enforce the daily limit even with simultaneous requests.
- GET /api/readings?day=YYYY-MM-DD returns the previous calendar month through the selected day inclusive, plus summaries. Each reading has equal weight. Empty summaries are null.
- Passwords require at least eight characters and at most 72 UTF-8 bytes. Bearer tokens expire after eight hours. Sign-out clears browser session storage.
- This is a demonstration with synthetic data. Before handling real patient information I would add patient-specific time zones, rate limiting, revocable sessions with secure cookies, and a privacy and security review.

## Project structure

Run npm commands from the repository root. Vite builds the frontend into `client/dist/`, which Express serves alongside the API.

```text
client/
  index.html
  src/
    components/     React screens, chart and reading editor
    lib/            HTTP requests and date formatting
    main.jsx        App state and rendering
    style.css       Shared styles
server/
  database/         PostgreSQL connection, schema, setup and demo seed
  api.js            Express routes and authentication
  reports.js        Report calculations
  server.js         Server startup
shared/             Reading slots and UTC date helpers
tests/              API integration tests
scripts/            Chromium workflow and screenshot capture
docs/screenshots/   Images linked from this README
```

The seven-day trend ends on the selected date, including when a monthly summary is active. Each dot represents the average of that day's recorded values. Missing days leave gaps.
