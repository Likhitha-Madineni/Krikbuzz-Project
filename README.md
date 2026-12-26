# Krikbuzz Live — AI-Powered Real-Time Cricket Match Centre

Built for **India AI Open · Round 2 (Full Stack Developer · Build)**.

A production-style, mobile-first real-time cricket match centre featuring sub-second WebSocket fan-out, gap-free reconnect replay, PostgreSQL persistence with Flyway migrations, JWT role-based auth (`FAN` / `ADMIN`), over-by-over predictions with live leaderboard, rate-limited AI-moderated fan chat, asynchronous Gemini ball commentary, and grounded **Ask the Match** Q&A.

---

## Live Demo

**App, API and WebSocket on one address:** <https://krikbuzz-live-km3e.onrender.com>

- API check: <https://krikbuzz-live-km3e.onrender.com/api/health>
- WebSocket: `wss://krikbuzz-live-km3e.onrender.com/ws?matchId=demo&since=0`
- API docs: <https://krikbuzz-live-km3e.onrender.com/swagger-ui.html>

---

## Tech Stack

- **Frontend:** React 19, Vite, JavaScript, Tailwind CSS, React Router, Axios, Lucide React, PWA Service Worker
- **Backend:** Java 21, Spring Boot 3.4, Spring Security (JWT + BCrypt), Spring Data JPA / Hibernate, Spring WebSocket, SpringDoc OpenAPI (Swagger UI), Maven
- **Database:** PostgreSQL 16/18 + Flyway migrations (`V1` to `V5`)
- **AI:** Google Gemini API (`gemini-3.8-flash`) with strict DB-grounding & safe deterministic fallbacks
- **Scaling (Optional G1):** Redis Pub/Sub bridge for multi-instance WebSocket fan-out (`REDIS_ENABLED=true`)
- **Deployment:** one Docker service on Render (website + API + WebSocket) + Supabase (PostgreSQL)

---

## Folder Structure

```text
krikbuzz-live/
├── backend/                     # Java 21 + Spring Boot API, WebSocket hub & ball simulator
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/krikbuzz/
│       │   ├── ai/              # GeminiClient, AiCommentaryService, AiModerationService, AskMatchAiService
│       │   ├── config/          # AsyncConfig, DataInitializer, OpenApiConfig, RedisConfig, WebSocketConfig
│       │   ├── controller/      # Health, Auth, Match, Prediction, Chat, Ask, Simulate
│       │   ├── dto/             # Java record DTOs with Bean Validation
│       │   ├── entity/          # User, Match, Ball, AiCommentary, Prediction, ChatMessage, InningsSummary
│       │   ├── exception/       # ApiException, GlobalExceptionHandler
│       │   ├── repository/      # Spring Data JPA repositories
│       │   ├── security/        # JwtService, JwtAuthFilter, SecurityConfig, Role
│       │   ├── service/         # Auth, Scoreboard, MatchQuery, Prediction, RateLimit, Chat, InningsSummary
│       │   ├── simulator/       # BallSimulatorService (match "demo" every 2.2s, loops forever), Squads
│       │   └── websocket/       # MatchWebSocketHandler, SessionManager (buffered replay), WsEventPublisher
│       ├── main/resources/
│       │   ├── application.properties
│       │   └── db/migration/        # V1 schema + seed matches, V2-V5 changes
│       └── test/java/com/krikbuzz/
├── frontend/                    # React + Vite + Tailwind CSS + PWA
│   ├── public/                  # manifest.json, sw.js, icon.svg
│   └── src/
│       ├── components/          # Scoreboard, BallFeed, PredictionCard, Leaderboard, FanChat, AskMatch, AdminControls, Navbar
│       ├── context/             # AuthContext
│       ├── hooks/               # useMatchStream (WS + reconnect replay + offline cache)
│       ├── pages/               # OverviewPage, LiveMatchPage, LoginPage, SignupPage, ProfilePage, NotFoundPage
│       ├── routes/              # ProtectedRoute
│       ├── services/            # api.js (Axios + Bearer JWT), websocket.js
│       └── utils/               # formatters.js
├── scripts/
│   ├── contract-test.mjs        # checks a running server against the Round 2 contract
│   └── ws-load-test.mjs         # 50 concurrent WS clients (<1s) + reconnect replay verifier
├── Dockerfile                   # builds the website and server into one image
├── render.yaml                  # one-click Render setup
├── docker-compose.yml
├── .env.example
├── README.md
└── ARCHITECTURE.md
```

---

## Feature Completion Status

| Req | Feature | Status |
|---|---|---|
| **M1** | Auth & Roles (`FAN` / `ADMIN`, BCrypt, JWT, server-enforced) | Complete |
| **M2** | Live feed, ball simulator (`demo`, every 2.2s, loops forever), exact DB scoreboard | Complete |
| **M3** | WebSocket `/ws?matchId=<id>&since=<seq>`, <1s fan-out, buffered gap-free reconnect replay | Complete |
| **M4** | Over predictions (`0-5`, `6-10`, `11+`), locking, unique constraint, +10/+3 scoring, leaderboard that keeps points when the demo match restarts | Complete |
| **M5** | Realtime fan chat, 5 msgs / 10s rate limit (`429`), AI moderation (`422`, never broadcast) | Complete |
| **M6a** | Async one-line commentary per ball (never blocks live feed). Written by Gemini while someone is watching; falls back to a line built from the ball's recorded facts when Gemini is unavailable or out of quota | Complete |
| **M6b** | Grounded "Ask the Match" Q&A from PostgreSQL stats + out-of-scope refusal | Complete |
| **M7** | Responsive mobile-first broadcast-style UI, skeletons, empty/error states, ARIA/keyboard | Complete |
| **G1** | Redis Pub/Sub bridge for multi-instance WebSocket scaling (`REDIS_ENABLED=true`) | Implemented; not yet tested end to end |
| **G2** | AI innings summary with 3 grounded highlights when innings ends | Complete |
| **Extra** | "While you were away": a returning fan sees what they missed (balls, runs, wickets), built from the reconnect replay | Complete |
| **Bonus** | PWA offline scorecard (`sw.js` + `manifest.json` + localStorage fallback). Opens offline after one visit | Complete |
| **Bonus** | Browser notifications for wickets (while the match page is open) | Complete |
| **Bonus** | Voice "Ask the match" (Web Speech API) | Implemented; not yet tested end to end |

---

## Demo Test Accounts

Public demo logins for evaluation. They protect no real data.

| Role | Email | Password |
|---|---|---|
| **FAN** | `fan@krikbuzz.live` | `Fan@123` |
| **ADMIN** | `admin@krikbuzz.live` | `Admin@123` |

The accounts are created on startup from `DEMO_FAN_PASSWORD` and `DEMO_ADMIN_PASSWORD`. Set both variables to the values above to use these logins locally. An account without a password is not created.

If someone pauses the demo match, it resumes by itself after 2 minutes.

---

## Required API Contract

| Method & Route | Auth | Description |
|---|---|---|
| `GET /api/health` | Public | Returns `{ "status": "ok" }` |
| `POST /api/auth/signup` | Public | `{name, email, password}` → `{token, user}` (always `FAN`) |
| `POST /api/auth/login` | Public | `{email, password}` → `{token, user}` |
| `GET /api/matches` | Public | Lists matches with live DB score snapshots |
| `GET /api/matches/:id/balls?since=<seq>` | Public | Returns `{balls: [...]}` strictly after `seq` + scoreboard |
| `WS /ws?matchId=<id>&since=<seq>` | Public | Replays missed `seq > since` in order, then streams live `type:"ball"` |
| `POST /api/matches/:id/predictions` | Bearer | `{innings, over, bucket}` (`0-5`, `6-10`, `11+`) |
| `GET /api/matches/:id/leaderboard` | Public | Live ranked prediction leaderboard |
| `POST /api/matches/:id/chat` | Bearer | `{text}` — `429` if >5/10s, `422` if abusive |
| `POST /api/matches/:id/ask` | Public | `{question, history?}` → `{answer, source, grounded, refused, facts}` |
| `POST /api/matches/:id/simulate` | **ADMIN** | Step / force ball / start / pause / reset simulator |

Interactive OpenAPI / Swagger UI is available at `http://localhost:8080/swagger-ui.html`.

---

## Local Setup

### 1. Configure Environment
Copy `.env.example` to `.env` in the project root and fill in your PostgreSQL credentials, `JWT_SECRET`, `GEMINI_API_KEY`, and the two demo passwords. The backend reads this file on startup; real environment variables take priority. It is git-ignored, so never commit it.

### 2. Start PostgreSQL
Option A — Docker Compose:
```bash
docker compose up -d postgres
```
Option B — Local PostgreSQL 18 (`psql`):
```sql
CREATE DATABASE krikbuzz;
```

### 3. Run the Backend (Spring Boot)
```bash
cd backend
mvn spring-boot:run
```
Flyway automatically creates all 7 tables and seeds the `demo` match on first boot.

### 4. Run the Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 5. Useful `psql` Verification Queries
```sql
SELECT id, status, current_innings, last_seq, loop_count FROM matches;
SELECT seq, innings, over_no, ball_in_over, is_legal, total_runs, is_wicket, event_summary FROM balls ORDER BY seq DESC LIMIT 10;
SELECT innings, over_no, bucket, actual_runs, points_awarded, status FROM predictions ORDER BY created_at DESC;
SELECT id, text, moderation_source, created_at FROM chat_messages ORDER BY created_at DESC LIMIT 10;
```

---

## Running Tests

### Backend Unit & Integration Tests (uses H2 PG-mode, zero external DB needed)
```bash
cd backend
mvn test
```

### Contract Test (against a running server)
```bash
node scripts/contract-test.mjs http://localhost:8080
```
Checks auth, roles, the live feed, 50 WebSocket clients, reconnect replay, predictions, chat and Ask the match. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to include the admin role.

### 50-Client WebSocket Fan-Out & Reconnect Replay Test
```bash
node scripts/ws-load-test.mjs ws://localhost:8080/ws demo 50
```
Against a live deployed backend:
```bash
node scripts/ws-load-test.mjs wss://<your-backend>/ws demo 50
```

---

## Deployment (one service, one link)

The root `Dockerfile` builds the React app into the Spring Boot server, so the website, REST API and WebSocket share one address.

1. **Database (Supabase):** create a project with the Data API off. Copy the host and user from **Connect > Session pooler**. Flyway creates the tables on first start.
2. **App (Render):** choose **New > Blueprint** and pick this repository. `render.yaml` sets everything up and asks for:
   - `DB_URL` = `jdbc:postgresql://<host>:5432/postgres?sslmode=require`
   - `DB_USERNAME`, `DB_PASSWORD`, `GEMINI_API_KEY`
   - `DEMO_ADMIN_PASSWORD`, `DEMO_FAN_PASSWORD` (use the values from the test logins above)
3. **Keep it awake:** Render's free plan sleeps after 15 minutes without traffic. Point an uptime monitor at `/api/health` every 5 minutes, or use a paid instance.
4. **Check it:** `node scripts/contract-test.mjs https://<live link>`

---

## AI Usage Log

- **Development assistance:** Used AI coding assistance to scaffold layered Spring Boot boilerplate, React components, Tailwind styling, Flyway SQL migration, and unit tests, then reviewed and structured every module for full walkthrough ownership.
- **Audit and fixes (Claude Code):** ran an M1-M7 functional audit against real PostgreSQL and wrote fixes and regression tests for what it found. Main fixes: balls stopping for connected viewers after a match restart, one frozen viewer delaying everyone, predictions accepted after an over had started, a batter being skipped, incorrect HTTP error codes, mobile layout overflow, and grounded answers for "who is batting/bowling".
- **Interface redesign (Claude Code):** rebuilt the React screens from my design mockup, and added the last-result bar and the "While you were away" summary.
- **Runtime AI (Google Gemini API):**
  - `AiCommentaryService`: one-line commentary per ball strictly from verified ball fields (async, non-blocking). One request covers several balls to stay within the free per-minute quota.
  - `AskMatchAiService`: core questions (score, wickets, run rate, who is batting or bowling) are answered directly from PostgreSQL. Gemini words other answers using only those computed statistics, with out-of-scope refusals.
  - `AiModerationService`: hybrid rule-filter + Gemini chat moderation returning HTTP `422` for abuse.
  - `InningsSummaryService`: 3-highlight innings summary on innings end.
