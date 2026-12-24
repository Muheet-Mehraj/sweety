# Sweety — Blood Glucose Tracker

Sweety lets users log up to four glucose readings a day, edit past entries and compare daily and monthly reports. The React dashboard includes a seven-day trend chart. The Node.js and Express API stores readings in PostgreSQL and restricts access to the signed-in user.

![Daily overview](docs/screenshots/daily.png)

[Sign in](docs/screenshots/login.png) · [Mobile dashboard](docs/screenshots/mobile.png) · [Previous month](docs/screenshots/monthly.png) · [Mobile editor](docs/screenshots/editor.png)

## How reports work

Each day has four slots. Enter a whole number from **40 to 600 mg/dl** for each reading. Future dates and duplicate slots are rejected.

| Report | Range when 15 October 2026 is selected |
| --- | --- |
| Daily | 15 October |
| Month to date | 1–15 October |
| Previous month | 1–30 September |

Each summary shows the highest value, lowest value, average to one decimal place and reading count. Empty periods show a message. Switching tabs changes the summary while the reading log stays on the selected date.

## Quick start with Docker Compose

Use Docker Compose v2 and a fresh development database. From the repository root, set a random signing secret and start all four services.

```sh
export JWT_SECRET="$(openssl rand -hex 32)"
docker compose up --build -d
docker compose ps
```

Open http://localhost:3000 once the app is healthy. The app initializes PostgreSQL and seeds synthetic data. Redis and PostgreSQL stay on the internal network. The local database password and demo logins are for development only.

| Demo role | Email | Password | Try it |
| --- | --- | --- | --- |
| Patient | demo@example.com | DemoOnly42 | Add a dinner reading and check the daily average |
| Doctor | doctor@example.com | DemoOnly42 | Select Maya Patel and switch the chart to Last month |

[Doctor dashboard](docs/screenshots/doctor.png)

Use `docker compose logs worker` to see reminder logs. Run `docker compose down` to stop the stack and retain the database volume. The seed links the two demo accounts only when both are newly created. Existing accounts and assignments stay untouched.

## Additional features

- **History** — `GET /api/readings?page=1&limit=20` returns newest dates and slots first with `rows`, `page`, `limit` and `hasNext`. Limits range from 1 to 100. Supplying `day` selects the complete report instead of paginated history.
- **Charts** — Use the chart selector independently of the summary tabs. Choose seven days, month to date or the full previous month. Points show daily averages, and missing days leave gaps.
- **Doctor access** — Registration creates patients only. The server checks the doctor's current assignment before serving each request, including cached reports. Doctors append `&patient=<id>` to the report query. Only a database administrator should provision doctors and manage the `assignments` table. Sign in again to refresh the patient list.
- **Redis** — PostgreSQL changes the patient's report revision on every insert, update and delete. Old keys become unreachable immediately and expire within five minutes. If Redis is unavailable, the API reads from PostgreSQL.
- **BullMQ** — The worker checks at 21:00 UTC each day and logs IDs of patients with fewer than four readings. It sends no messages. For a manual run with local Redis configured, start `npm run worker -- --now` and stop it with Ctrl+C after the log appears.

## Run locally without Docker

Use Node.js 24, npm and PostgreSQL 16 or newer. Start PostgreSQL and use a role with permission to create a database, or have an administrator provision an empty database.

```sh
git clone https://github.com/Muheet-Mehraj/sweety.git
cd sweety
npm ci
createdb sweety
cp .env.example .env
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Skip `createdb sweety` if the database already exists. Configure the following values in `.env` and keep that file private.

| Variable | Local configuration |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string, e.g. `postgres://USER:PASSWORD@localhost:5432/sweety` |
| `JWT_SECRET` | Paste the random value generated above |
| `PORT` | Defaults to `3000` |
| `REDIS_URL` | Optional for the app. Set to `redis://localhost:6379` with Redis 7 running for caching and `npm run worker` in a second terminal. |
| `NODE_ENV` | Use `development` locally |

Create the tables, optionally seed synthetic data in a development database, then build and start the app.

```sh
npm run setup
npm run seed
npm run build
npm start
```

Open http://localhost:3000. Express serves both the compiled React client and /api on PORT. Rebuild after client changes and restart after server changes.

After seeding, sign in with **demo@example.com** and **DemoOnly42**, or create an account. The seed skips an existing demo email. Try adding a dinner reading, changing its value, then deleting it.

## Project structure

Run all npm commands from the repository root. Vite builds the client into `client/dist/`. Express serves those files and the API on the same port.

```text
sweety/
├── client/
│   ├── index.html
│   └── src/
│       ├── components/
│       │   ├── Auth.jsx           # Sign-up and login forms
│       │   ├── ReadingDialog.jsx  # Add, edit and delete dialogs
│       │   ├── ReadingLog.jsx     # Selected day's four slots
│       │   ├── Summary.jsx        # Report tabs and statistics
│       │   └── Trend.jsx          # Seven-day chart
│       ├── lib/
│       │   ├── api.js            # Authenticated requests
│       │   └── dates.js          # Date labels
│       ├── main.jsx              # React entry point and app state
│       └── style.css
├── server/
│   ├── database/
│   │   ├── db.js                 # PostgreSQL connection pool
│   │   ├── schema.sql            # Tables and constraints
│   │   ├── schema.js             # Loads SQL for setup and tests
│   │   ├── setup.js              # Applies the schema
│   │   ├── demo.js               # Synthetic readings
│   │   └── seed.js               # Demo seed command
│   ├── api.js                    # Express routes and authentication
│   ├── reminders.js             # BullMQ scheduler and worker
│   ├── reports.js                # Summary calculations
│   └── server.js                 # HTTP server entry point
├── shared/readings.js            # Slot names and UTC date helpers
├── tests/
│   ├── api.test.js              # Integration tests with PGlite
│   └── form.test.jsx            # React Testing Library with jsdom
├── Dockerfile
├── .dockerignore
├── docker-compose.yml
├── scripts/capture.js            # Browser checks and screenshots
├── docs/screenshots/             # README images
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## API

Send JSON request bodies with `Content-Type: application/json`. Registration and login return a name and token. Include `Authorization: Bearer <token>` on all reading requests.

| Method | Path | Request |
| --- | --- | --- |
| POST | `/api/register` | Name, email and password as `name`, `email`, `password` |
| POST | `/api/login` | `email`, `password` |
| GET | `/api/readings?day=2026-10-15` | Fetch readings and summaries for the selected date |
| POST | `/api/readings` | Create a reading |
| PUT | `/api/readings/:id` | Replace the date, slot and value |
| DELETE | `/api/readings/:id` | Remove a reading by ID |

For example, this request body records an after-lunch reading.

```json
{ "day": "2026-10-15", "slot": 2, "value": 124 }
```

Slot IDs are `0` for morning (fasting), `1` for after breakfast, `2` for after lunch and `3` for after dinner.

## Tests

Run `npm test` after npm ci. React Testing Library checks editing and cancellation. Supertest exercises Express against a temporary PGlite PostgreSQL instance with the same schema. No local database credentials are needed. Tests cover validation, month and year boundaries, editing, deletion and isolation between users.

For an optional browser check on Linux with Chromium at /usr/bin/chromium, run `npm run build && npm run screenshots`. This uses synthetic data in memory, refreshes the screenshots and checks validation, adding, editing and deleting a fourth reading.

## Notes

- Dates use UTC. A reading is an integer in mg/dl. Four possible slot IDs and a unique owner/date/slot constraint enforce the daily limit even with simultaneous requests.
- GET /api/readings?day=YYYY-MM-DD returns the previous calendar month through the selected day inclusive, plus summaries. Each reading has equal weight. Empty summaries are null.
- bcrypt hashes passwords before storage. Passwords require at least eight characters and at most 72 UTF-8 bytes. Bearer tokens expire after eight hours. Sign-out removes the stored user and token from the current tab.
- This is a demonstration with synthetic data. Before handling real patient information I would add patient-specific time zones, rate limiting, revocable sessions with secure cookies, and a privacy and security review.
- The default seven-day trend ends on the selected date, including when a monthly summary is active. Each dot represents the average of that day's recorded values. Missing days leave gaps.
