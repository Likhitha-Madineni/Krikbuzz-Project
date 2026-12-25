# Krikbuzz Live — System Architecture

## 1. High-Level Architecture Diagram

```mermaid
flowchart LR
    subgraph Client["React + Vite PWA (served by the backend)"]
        UI["Scoreboard / Ball Feed / Predictions / Chat / Ask AI"]
        SW["Service Worker (Offline Cache)"]
        WSClient["WebSocket Client (tracks lastSeq)"]
    end

    subgraph Backend["Spring Boot 3.4 + Java 21 (Render Docker)"]
        API["REST Controllers (/api/*)"]
        Sec["Spring Security + JWT Filter (FAN / ADMIN)"]
        Sim["BallSimulatorService (2.2s scheduler)"]
        Score["ScoreboardService (pure DB math)"]
        Pred["PredictionService (lock + tx score)"]
        Chat["ChatService (rate limit 5/10s)"]
        WS["MatchWebSocketHandler + SessionManager"]
        Pub["WsEventPublisher"]
        AI["Async AI Workers (Commentary, Summary, Ask, Moderation)"]
    end

    subgraph Data["Persistence & External Services"]
        PG["PostgreSQL + Flyway"]
        Redis["Redis Pub/Sub (Optional G1)"]
        Gemini["Google Gemini API"]
    end

    UI -->|HTTPS + Bearer JWT| Sec --> API
    WSClient <-->|WSS /ws?matchId=demo&since=N| WS
    Sim -->|1. Persist Ball seq| PG
    Sim -->|2. Commit -> Broadcast| Pub
    Pub -->|Local or Redis| WS
    Pub -.->|Optional G1| Redis -.-> WS
    Sim -.->|3. Async non-blocking| AI
    AI -->|Grounded prompts| Gemini
    AI -->|Persist commentary / summary| PG
    AI -.->|type: commentary| Pub
    API --> Score --> PG
    API --> Pred --> PG
    API --> Chat --> AI
    Chat --> PG
    Chat -->|type: chat| Pub
    UI --- SW
```

---

## 2. Normalized PostgreSQL Data Model

```mermaid
erDiagram
    USERS ||--o{ PREDICTIONS : places
    USERS ||--o{ CHAT_MESSAGES : sends
    MATCHES ||--o{ BALLS : records
    MATCHES ||--o{ PREDICTIONS : scopes
    MATCHES ||--o{ CHAT_MESSAGES : hosts
    MATCHES ||--o{ INNINGS_SUMMARIES : summarizes
    BALLS ||--o| AI_COMMENTARY : describes

    USERS {
        bigserial id PK
        varchar name
        varchar email UK
        varchar password_hash
        varchar role "FAN | ADMIN"
        timestamptz created_at
    }
    MATCHES {
        varchar id PK "demo, eng-vs-sa"
        varchar title
        varchar team_a
        varchar team_b
        int total_overs
        varchar status
        int current_innings
        int target_runs
        int last_seq "never restarts"
        varchar current_striker
        varchar current_non_striker
        varchar current_bowler
        boolean simulator_running
        int loop_count "run of the match"
    }
    BALLS {
        bigserial id PK
        varchar match_id FK
        int seq "UNIQUE(match_id, seq)"
        int loop_no "matches.loop_count"
        int innings
        int over_no
        int ball_in_over
        int runs_off_bat
        int extras_runs
        int total_runs
        varchar extra_type
        boolean is_legal
        boolean is_wicket
        varchar batter
        varchar non_striker
        varchar bowler
    }
    AI_COMMENTARY {
        bigserial id PK
        bigint ball_id UK
        varchar match_id FK
        int seq "UNIQUE(match_id, seq)"
        text commentary_text
        varchar source
    }
    PREDICTIONS {
        bigserial id PK
        varchar match_id FK
        int loop_no "UNIQUE(match, loop, user, innings, over)"
        bigint user_id FK
        int innings
        int over_no
        varchar bucket "0-5 | 6-10 | 11+"
        int actual_runs
        int points_awarded
        varchar status "PENDING | SCORED"
    }
    CHAT_MESSAGES {
        bigserial id PK
        varchar match_id FK
        bigint user_id FK
        varchar text
        varchar moderated_status
        varchar moderation_source
    }
    INNINGS_SUMMARIES {
        bigserial id PK
        varchar match_id FK
        int innings "UNIQUE(match_id, innings)"
        text summary_text
        text highlight_1
        text highlight_2
        text highlight_3
    }
```

Key database guarantees:
- `UNIQUE (match_id, seq)` on `balls` guarantees gap-free, duplicate-free sequence ordering.
- `UNIQUE (match_id, user_id, innings, over_no)` on `predictions` prevents race-condition double predictions even under concurrent POST requests.
- `PESSIMISTIC_WRITE` row lock (`findByIdForUpdate`) on `matches` during ball simulation guarantees strictly monotonic `seq` increments with zero collisions.
- `afterCommit` TransactionSynchronization guarantees a ball is **never** broadcast before PostgreSQL commits it.

---

## 3. Walkthrough Deep-Dives

### A. How a reconnecting fan gets missed balls with zero gaps or duplicates
When a client reconnects with `WS /ws?matchId=demo&since=N`, `MatchWebSocketHandler` avoids the classic read-then-subscribe race condition:

1. **Register in `BUFFERING` mode first** inside `MatchWebSocketSessionManager` (with `lastSentSeq = N`). Any live ball published while we query PostgreSQL is appended to that session's bounded per-client queue instead of being dropped or overtaking replayed balls.
2. **Query PostgreSQL** for all rows `WHERE match_id = ? AND seq > N ORDER BY seq ASC`.
3. **Send DB replay** in ascending order, advancing `lastSentSeq`.
4. **Flush buffered live frames** strictly skipping any `seq <= lastSentSeq`.
5. **Switch session to `LIVE` mode** (atomically under the session's `ReentrantLock`). Every future broadcast still checks `seq > lastSentSeq`.

Result: every missed ball arrives strictly once, in exact ascending `seq` order, before any new live delivery.

**Across a match restart:** `seq` keeps counting when the demo match loops, and the run that just ended is kept. A fan who reconnects after the restart gets the end of the old match followed by the new one. Older runs are deleted.

**Slow viewers:** each session has its own bounded send queue, drained by a sender thread. A frozen phone cannot delay the simulator or other fans. If it falls 500 frames behind it is disconnected and resumes from its last `seq`.

### B. How we stop the AI from inventing cricket stats
1. **Ball commentary (`AiCommentaryService`):** Runs on its own worker thread after the live ball is already broadcast. One Gemini request covers all balls since the last request, to stay within the per-minute quota, and only while someone is watching. After five minutes without a new viewer the batches get bigger, to save the daily quota. Lines quoting a number that is not in the ball's facts are replaced by a line built from those facts. Receives ONLY the exact delivery facts (`over`, `batter`, `bowler`, `runs`, `extras`, `wicket`, `score`).
2. **Ask the Match (`AskMatchAiService`):**
   - Step 1: Deterministic out-of-scope guardrail rejects questions about weather, salaries, pitch temperature, umpires, career records, etc.
   - Core questions (score, wickets, run rate, top scorer, who is batting, bowling or on strike) are answered directly from the records and never reach Gemini.
   - Step 2: Java `ScoreboardService` computes all stats (`topScorer`, `mostBoundariesBatter`, `topBowler`, `previousOver`, `runRate`, `extras`, full batting/bowling cards) directly from PostgreSQL `balls`.
   - Step 3: Gemini receives ONLY that verified JSON facts object plus the last few chat messages, with strict instructions to take every stat from it and decline otherwise. It uses its own models (`GEMINI_ASK_MODELS`), because Gemini quotas are per model.
   - Step 4: If Gemini is unavailable, a deterministic DB-backed responder returns the exact same verified facts.

### C. What breaks first at 100,000 concurrent fans (and how we scale)
1. **First bottleneck — single-instance WebSocket memory & outbound fan-out:**
   - One Spring Boot instance holding 100,000 open servlet WebSocket threads/connections saturates heap, file descriptors, and outbound serialization CPU.
   - **Fix:** Horizontal scaling across multiple stateless pods behind an L4/L7 load balancer, using **Redis Pub/Sub** (already implemented behind `REDIS_ENABLED=true`!) or Kafka/NATS so only the simulator writes once and every pod fans out to its local subset of sockets. Also pre-serialize each ball JSON **once** per match rather than per client.
2. **Second bottleneck — PostgreSQL read storm on reconnect (`since=0`):**
   - After a brief CDN/ISP blip, 50,000 fans reconnecting simultaneously with `since=N` would hammer Postgres for the exact same `balls` rows.
   - **Fix:** Keep a hot ring buffer of the latest 200 serialized ball payloads in Redis (`ZADD` / `LPUSH` keyed by `seq`), only falling back to Postgres for very old replays, plus a Postgres read replica.
3. **Third bottleneck — in-memory chat rate limiter & AI API quotas:**
   - Our `RateLimitService` is per-JVM right now — across N pods a user gets `N × 5` msgs/10s. Move sliding-window counters to Redis (`INCR` + `EXPIRE` or Lua script) and queue Gemini calls with token-bucket throttling.
4. **Fourth bottleneck — Scoreboard recomputation on `getBallsSince`:**
   - At high ball counts (e.g., ODI 300+ balls), store a materialized scoreboard snapshot per innings (or cache in Redis by `(matchId, seq)`) instead of recomputing from all balls on every replay request.

---

## 4. Key Trade-offs

| Decision | Benefit | Trade-off |
|---|---|---|
| Raw Spring `TextWebSocketHandler` instead of STOMP/Socket.IO | Matches required `/ws?matchId=<id>&since=<seq>` contract exactly; tiny payload; works with standard WS load testers | Manual room management & reconnect buffering |
| Plain Java records instead of Lombok | Zero annotation-processor friction across JDK 21–25; immediately readable in walkthrough | Slightly more boilerplate in JPA entities |
| Server-side `RateLimitService` (`ConcurrentHashMap`) | Zero external dependency for single-instance deployment | Needs Redis migration for strict multi-instance rate limiting |
| Async AI commentary (own worker thread, one request per few balls) | Live ball delivery stays <1s even if Gemini takes 3–5s or times out | Commentary arrives about 2–5s after the ball |
| Keep only the current and previous run of the looping demo match | Small database, and reconnects across a restart have no gaps | Older balls are not kept. Leaderboard points are |
| One service serves the website, API and WebSocket | One link, no CORS, simple to deploy | The website and API scale together |
| A paused demo match resumes after 2 minutes | The live link always has a running match, even with public admin logins | Admins cannot stop the demo for long |
| Store who bats and bowls next on `matches` | "Who is bowling?" is a database fact, correct between overs and after wickets | Three extra columns updated on every ball |
| Pre-built deterministic fallback in AI services | Demo remains grounded and crash-proof if API key hits free-tier quota | Less expressive than live Gemini prose when key is absent |
