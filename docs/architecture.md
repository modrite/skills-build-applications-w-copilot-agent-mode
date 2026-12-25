# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Keep React pages and shared API access in the frontend tier. Use the shared client for relative `/api` requests, and give each capability clear loading, empty, and accessible error states.
- Logic tier decision: Implement the Express API behavior in the service layer and keep routes responsible for HTTP status codes and response envelopes. Validate request data and references before persistence, returning deliberate 4xx responses for invalid or missing records.
- Data tier decision: Define required Mongoose fields and references for users, teams, activities, and workouts. Default team members to an empty array. Keep seeding idempotent and preserve unrelated application records.
- Activity tracking approach: Accept `userId`, `teamId`, `type`, and `minutes`; validate both IDs and confirm both records exist. Persist the linked activity with points computed from minutes and an occurrence timestamp, then return it through the existing API response shape.
- Team management approach: Require a non-empty name, accept the mascot and member IDs, and return created and listed teams with their submitted name, mascot, and members.
- Leaderboard approach: Aggregate activity points by team, sort totals highest-first, and assign ranks starting at 1. Return each row as `teamName`, `totalPoints`, and `rank`.
- Workout suggestions approach: Find the user by email and return a 4xx if absent. Prefer suggestions matching the user's fitness goal, using recent activity as a signal when appropriate; include a reason that explains the match.

## Test plan

Record the commands you run and what each failure means.

- Data tier: `npm run test:data --prefix octofit-tracker/backend` checks model validation and safe, idempotent seeding. Baseline: model required-field checks fail for User, Team, Activity, and Workout; the seed test passes. Model-test failures point to schema requirements/defaults; a seed-test failure points to fixture creation, preservation, or repeatability.
- API: `npm run test:api --prefix octofit-tracker/backend` checks request validation, persistence, leaderboard ordering, and workout recommendations. Baseline: all four contract tests fail: activity/team stubs return 501, leaderboard results are empty, and suggestions omit the expected reason. Failures here indicate route/service behavior or response-shape issues after the data contract is satisfied.
- Frontend: `npm test --prefix octofit-tracker/frontend` checks API-backed rendering and loading, empty, and error states. Baseline: all 15 contract tests fail across those behaviors. Failures indicate presentation/API-client integration or accessible state handling.
- Backend build: `npm run build --prefix octofit-tracker/backend` checks TypeScript compilation; failures indicate backend type or module integration issues.
- Frontend build: `npm run build --prefix octofit-tracker/frontend` checks TypeScript compilation and the Vite production build; failures indicate frontend type or bundling issues.
- Run in dependency order: data tests, API tests, frontend tests, then both builds. A lower-tier failure should be resolved before interpreting dependent-tier failures. The baseline counts above came from `npm test --prefix octofit-tracker/backend` and `npm test --prefix octofit-tracker/frontend`.
