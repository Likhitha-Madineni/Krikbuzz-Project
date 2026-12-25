/**
 * Checks a running Krikbuzz Live server against the Round 2 contract. Node 22+, nothing to install.
 *
 *   node scripts/contract-test.mjs http://localhost:8080
 *   node scripts/contract-test.mjs https://your-app.onrender.com
 *
 * Set ADMIN_EMAIL and ADMIN_PASSWORD to also check the admin role.
 * It creates two test fans and posts a few chat messages. Takes about 2 minutes.
 */
const BASE = (process.argv[2] || 'http://localhost:8080').replace(/\/$/, '');
const WS = BASE.replace(/^http/, 'ws') + '/ws?matchId=demo&since=';
const CLIENTS = Number(process.argv[3] || 50);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failed = 0;
function check(area, name, ok, detail = '') {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${area}  ${name}${detail === '' ? '' : `  (${detail})`}`);
}
async function call(method, path, { body, token } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, json };
}
function listen(since) {
  const viewer = { balls: [], arrivedAt: new Map() };
  viewer.ws = new WebSocket(WS + since);
  viewer.ready = new Promise((resolve, reject) => {
    viewer.ws.onopen = resolve;
    viewer.ws.onerror = () => reject(new Error('WebSocket failed'));
  });
  viewer.ws.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.type !== 'ball') return;
    viewer.balls.push(message);
    viewer.arrivedAt.set(message.seq, Date.now());
  };
  return viewer;
}
const inOrder = (balls) => balls.every((b, i) => i === 0 || b.seq === balls[i - 1].seq + 1);

const run = Date.now();
const fan = { email: `fan.${run}@example.com`, password: 'Contract@123', name: 'Contract Fan' };

// Auth and roles
const health = await call('GET', '/api/health');
check('API ', 'GET /api/health', health.status === 200 && health.json?.status === 'ok');
const signup = await call('POST', '/api/auth/signup', { body: fan });
check('Auth', 'signup returns token and user', signup.status < 300 && signup.json?.token && signup.json?.user, signup.status);
const login = await call('POST', '/api/auth/login', { body: fan });
const token = login.json?.token;
check('Auth', 'login returns token and user', login.status === 200 && token && login.json.user);
const wrong = await call('POST', '/api/auth/login', { body: { ...fan, password: 'nope-nope' } });
check('Auth', 'wrong password rejected', wrong.status === 401, wrong.status);
const again = await call('POST', '/api/auth/signup', { body: fan });
check('Auth', 'duplicate email rejected', again.status === 409, again.status);
const fanSim = await call('POST', '/api/matches/demo/simulate', { token, body: {} });
const anonSim = await call('POST', '/api/matches/demo/simulate', { body: {} });
check('Auth', 'simulate refused for fan and guest', fanSim.status === 403 && anonSim.status === 401, `${fanSim.status}, ${anonSim.status}`);
if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  const admin = await call('POST', '/api/auth/login', { body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } });
  const step = await call('POST', '/api/matches/demo/simulate', { token: admin.json?.token, body: {} });
  check('Auth', 'simulate allowed for admin', step.status === 200, step.status);
}

// Live feed
const matches = await call('GET', '/api/matches');
check('Feed', 'GET /api/matches lists demo', JSON.stringify(matches.json).includes('"demo"'));
const all = (await call('GET', '/api/matches/demo/balls?since=0')).json;
const seqs = (all?.balls || []).map((b) => b.seq);
check('Feed', 'balls in sequence', inOrder(all?.balls || []), `${seqs[0]}..${seqs.at(-1)}`);

// Realtime: every ball to every client within a second, compared with the first client that got it
const viewers = Array.from({ length: CLIENTS }, () => listen(0));
await Promise.all(viewers.map((v) => v.ready));
await sleep(4000);
const from = Date.now();
const dropped = listen(0);
await dropped.ready;
await sleep(1500);
const lastSeq = dropped.balls.at(-1)?.seq ?? 0;
dropped.ws.close();
await sleep(12000);
const back = listen(lastSeq);
await sleep(6000);
const live = viewers[0].balls.filter((b) => viewers[0].arrivedAt.get(b.seq) > from).slice(0, -1);
const spreads = live.map((b) => {
  const times = viewers.map((v) => v.arrivedAt.get(b.seq) ?? Infinity);
  return Math.max(...times) - Math.min(...times);
});
check('Live', `${CLIENTS} clients get every ball within 1 s`, live.length > 3 && Math.max(...spreads) < 1000, `${live.length} balls, slowest ${Math.max(...spreads)} ms`);
const gaps = live.slice(1).map((b, i) => viewers[0].arrivedAt.get(b.seq) - viewers[0].arrivedAt.get(live[i].seq));
check('Live', 'a ball at least every 3 s', Math.max(...gaps) <= 3000, `slowest ${Math.max(...gaps)} ms`);
check('Live', 'reconnect gets every missed ball in order', back.balls[0]?.seq === lastSeq + 1 && inOrder(back.balls) && back.balls.length > 4,
  `left at ${lastSeq}, got ${back.balls[0]?.seq}..${back.balls.at(-1)?.seq}`);

// Predictions: pick the next over, then wait for it to be scored
const board = () => viewers[0].balls.at(-1).scoreboard;
while (board().nextPredictableOver > board().totalOvers) await sleep(1000);
const target = { innings: board().currentInnings, over: board().nextPredictableOver, bucket: '6-10' };
const first = await call('POST', '/api/matches/demo/predictions', { token, body: target });
const second = await call('POST', '/api/matches/demo/predictions', { token, body: { ...target, bucket: '11+' } });
check('Pred', 'one prediction per over', first.status < 300 && second.status === 409, `${first.status}, ${second.status}`);
const bad = await call('POST', '/api/matches/demo/predictions', { token, body: { ...target, bucket: '7-9' } });
check('Pred', 'unknown bucket rejected', bad.status === 400, bad.status);
const started = viewers[0].balls.at(-1);
const late = await call('POST', '/api/matches/demo/predictions', { token, body: { innings: started.innings, over: started.overNo, bucket: '0-5' } });
check('Pred', 'over already started is locked', late.status === 409, late.status);

// Chat
const chat = (text, t = token) => call('POST', '/api/matches/demo/chat', { token: t, body: { text } });
const burst = [];
for (let i = 1; i <= 6; i += 1) burst.push((await chat(`What a match, ball ${i}!`)).status);
check('Chat', 'sixth quick message gets 429', burst.slice(0, 5).every((s) => s < 300) && burst[5] === 429, burst.join(' '));
const other = (await call('POST', '/api/auth/signup', { body: { ...fan, email: `fan2.${run}@example.com` } })).json.token;
const abuse = await chat('you are a worthless idiot, go die', other);
check('Chat', 'abuse gets 422', abuse.status === 422, abuse.status);

// Ask the match
const ask = async (question) => (await call('POST', '/api/matches/demo/ask', { token, body: { question } })).json;
const top = await ask('Who is the top scorer?');
check('AI  ', 'top scorer comes from the data', top.answer.includes(top.facts.topScorer.name), top.answer);
const career = await ask("What is Virat Kohli's career average?");
check('AI  ', 'refuses what the data cannot answer', career.refused === true, career.answer);

const isTarget = (b) => b.innings === target.innings && b.overNo === target.over;
const deadline = Date.now() + 60000;
while (Date.now() < deadline && !viewers[0].balls.some((b) => b.seq > started.seq && isTarget(b) && b.isLegal && b.ballInOver === 6)) await sleep(500);
await sleep(500);
const runs = viewers[0].balls.filter((b) => b.seq > started.seq && isTarget(b)).reduce((sum, b) => sum + b.totalRuns, 0);
const expected = runs >= 6 && runs <= 10 ? 10 : 3;
const row = (await call('GET', '/api/matches/demo/leaderboard')).json.leaderboard.find((e) => e.userId === signup.json.user.id);
check('Pred', 'scored on the live leaderboard', row?.totalPoints === expected, `over went for ${runs}, got ${row?.totalPoints} points`);

viewers.forEach((v) => v.ws.close());
back.ws.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
