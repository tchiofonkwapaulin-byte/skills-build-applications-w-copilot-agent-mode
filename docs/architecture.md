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

- Presentation tier decision: Implement route components and a shared API client under `octofit-tracker/frontend/src`. Each route will expose a loading status, render API failures in an accessible alert, and show a meaningful empty state.
- Logic tier decision: Implement Express routes and service functions under `octofit-tracker/backend/src`. Use route-level validation and service functions to return deliberate 4xx responses for invalid IDs or missing referenced records, never allow Mongoose cast errors to become 500 responses.
- Data tier decision: Implement required Mongoose fields and defaults in `octofit-tracker/backend/src/models`, then make `src/scripts/seed.ts` add only the representative fixtures needed for the API contracts and remain idempotent.
- Activity tracking approach: Require existing user/team references, a valid activity type, positive minutes, and compute positive points plus `occurredAt`. Return `400` for invalid input or missing references.
- Team management approach: Require `name` and `mascot`, default `members` to an empty array, and retain submitted team names and mascots in create/list responses.
- Leaderboard approach: Aggregate `Activity.points` by team, sort totals descending, return `teamName`, `totalPoints`, and a 1-based `rank`, and use a stable team-name tie order if totals are equal.
- Workout suggestions approach: Find the seeded user by email, inspect their recent activities and fitness goal, select matching workout focus(es), and include a reason that explains the user's recent activity or goal. Return a 4xx status for unknown emails.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Baseline: 4 model-validation tests fail; idempotent seed coverage passes.
  - Failures mean the User, Team, Activity, and Workout schemas lack required fields or constraints.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Baseline: all 4 API contract tests fail.
  - Activity and team failures mean service validation is still stubbed and returns `501`.
  - Leaderboard failure means team points aggregation and ranking are not implemented.
  - Workout failure means suggestions are not personalized by the requested user's goal or activity.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Baseline: all 15 presentation contract tests fail.
  - Failures mean route rendering, API loading states, empty states, accessible alerts, and the user-specific workout request are incomplete.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Run after implementing data and API contracts to catch TypeScript errors without changing behavior.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Run after implementing presentation routes and states to verify TypeScript and Vite integration.
