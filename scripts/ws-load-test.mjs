/**
 * Krikbuzz Live — 50-client WebSocket fan-out (<1s) & reconnect replay verifier.
 *
 * Uses Node 22 built-in WebSocket (no extra npm install needed!).
 * Usage:
 *   node scripts/ws-load-test.mjs
 *   node scripts/ws-load-test.mjs wss://your-backend.onrender.com/ws demo 50
 */

const WS_BASE = process.argv[2] || 'ws://localhost:8080/ws';
const MATCH_ID = process.argv[3] || 'demo';
const CLIENT_COUNT = Number(process.argv[4] || 50);

const url = `${WS_BASE}?matchId=${encodeURIComponent(MATCH_ID)}&since=0`;
console.log(`Connecting ${CLIENT_COUNT} concurrent WebSocket clients to ${url} ...`);

const clients = [];
const receivedByClient = new Map();
const arrivalTimestampsBySeq = new Map();
let connected = 0;

function record(clientId, msg) {
  if (msg.type !== 'ball') return;
  const list = receivedByClient.get(clientId);
  if (list.includes(msg.seq)) {
    throw new Error(`DUPLICATE seq=${msg.seq} received by client ${clientId}!`);
  }
  if (list.length > 0 && msg.seq <= list[list.length - 1]) {
    throw new Error(`OUT-OF-ORDER seq=${msg.seq} after ${list[list.length - 1]} on client ${clientId}!`);
  }
  list.push(msg.seq);

  if (!arrivalTimestampsBySeq.has(msg.seq)) {
    arrivalTimestampsBySeq.set(msg.seq, []);
  }
  arrivalTimestampsBySeq.get(msg.seq).push(Date.now());
}

for (let i = 0; i < CLIENT_COUNT; i++) {
  receivedByClient.set(i, []);
  const ws = new WebSocket(url);
  ws.addEventListener('open', () => {
    connected++;
    if (connected === CLIENT_COUNT) {
      console.log(`All ${CLIENT_COUNT} clients connected! Waiting 10s for live deliveries...`);
    }
  });
  ws.addEventListener('message', (event) => {
    const data = JSON.parse(event.data);
    record(i, data);
  });
  ws.addEventListener('error', (err) => {
    console.error(`Client ${i} error:`, err.message || err);
  });
  clients.push(ws);
}

setTimeout(() => {
  let maxSpreadMs = 0;
  let liveSeqsChecked = 0;

  for (const [seq, times] of arrivalTimestampsBySeq.entries()) {
    if (times.length === CLIENT_COUNT) {
      const spread = Math.max(...times) - Math.min(...times);
      if (spread > maxSpreadMs) maxSpreadMs = spread;
      liveSeqsChecked++;
    }
  }

  console.log('\n--- 50-Client Fan-Out Report ---');
  console.log(`Connected clients : ${connected}/${CLIENT_COUNT}`);
  console.log(`Full-fanout balls : ${liveSeqsChecked}`);
  console.log(`Max fan-out spread: ${maxSpreadMs} ms (target < 1000 ms)`);

  // Reconnect replay test: connect a fresh client from since = (maxSeq - 2)
  const sampleList = receivedByClient.get(0) || [];
  const lastSeq = sampleList.length > 0 ? sampleList[sampleList.length - 1] : 0;
  const since = Math.max(0, lastSeq - 2);

  const replayUrl = `${WS_BASE}?matchId=${encodeURIComponent(MATCH_ID)}&since=${since}`;
  const replayed = [];
  const rws = new WebSocket(replayUrl);
  rws.addEventListener('message', (event) => {
    const data = JSON.parse(event.data);
    if (data.type === 'ball') replayed.push(data.seq);
  });

  setTimeout(() => {
    const strictlyOrdered = replayed.every((s, idx) => idx === 0 || s > replayed[idx - 1]);
    const allAfterSince = replayed.every((s) => s > since);
    console.log('\n--- Reconnect Replay Report ---');
    console.log(`Since seq         : ${since}`);
    console.log(`Replayed seqs     : [${replayed.join(', ')}]`);
    console.log(`Strictly ordered  : ${strictlyOrdered}`);
    console.log(`All seq > since   : ${allAfterSince}`);

    rws.close();
    clients.forEach((c) => c.close());
    process.exit(connected === CLIENT_COUNT && maxSpreadMs < 1000 && strictlyOrdered ? 0 : 1);
  }, 2500);
}, 10000);
