# Recurring Appointment Scheduler

This workspace contains an Angular app (standalone components) and a lightweight Express backend that demonstrate a production-oriented Recurring Appointment Scheduler similar to Outlook recurrences.

Quick summary
- Angular 21 standalone components
- Angular Signals for simple state
- Angular Material (planned) + Tailwind utilities available
- Backend: Express.js with in-memory storage (backend/server.js)

Run locally (from project root `task-scheduler`):

1) Install dependencies

```powershell
npm install
```

2) Start backend

```powershell
npm run start:backend
# or use nodemon
npx nodemon backend/server.js
```

3) Start Angular dev server

```powershell
npm start
# or
npx ng serve
```

API Endpoints
- POST /appointments → create and store recurrence rule
- GET /appointments → list rules
- GET /appointments/:id/slots → generate timeslots for a given rule

Recurrence algorithm (summary)
- Supports DAILY, WEEKLY (multi-select weekdays), MONTHLY (date-based or nth-weekday), custom interval, and end conditions (never, on date, after N occurrences).
- Uses efficient stepping: daily increments for DAILY, week-chunk walks for WEEKLY, and month jumps for MONTHLY.
- Handles month-end overflow by adjusting to the month's last day when needed.
- Avoids runaway generation with a configurable `maxSlots` cap.
- For production-grade timezone and DST support, integrate Luxon/date-fns-tz or use Temporal API.

Notes and next steps
- Angular Material packages were added as dependencies; run `npm install` to fetch them and import components as needed.
- The backend currently uses in-memory storage. For persistence, replace with MongoDB + Mongoose and switch endpoints accordingly.
- Tests: add unit tests for the recurrence engine (happy path and edge cases) before production rollout.
# TaskScheduler

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.8.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
