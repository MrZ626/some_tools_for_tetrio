// No browser, network, local client or third-party dependencies.
const test = require('node:test');
const assert = require('node:assert/strict');
require('../docs/simulator/controls.js');
require('../docs/simulator/rules.js');
require('../docs/simulator/session.js');
const C = QPControls;
const R = QP2Rules(
  [0, 50, 150, 300, 450, 650, 850, 1100, 1350, 1650].map((v, i) => [
    v,
    '',
    '',
    [3.8, 3, 2.3, 1.7, 1.2, 0.8, 0.5, 0.5, 0.5, 0.2][i],
  ])
);
const { create, submit, stepTick, advance } = R;
const { Session, validate, defaults } = QP2Session;
const act = (s, action, params = {}) => submit(s, { action, ...params });
const key = (s, key, down = true) => act(s, 'key', { key, down });
const hit = (s, amount, height = 0) => act(s, 'hit', { amount, height });
const frame = (s) => advance(s, 10 - (s.tick % 10));
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, x + ' ≠ ' + y);

function prepareClear(s) {
  s.board = C.board();
  s.board[0] = C.row('G');
  s.board[0].fill('', 3, 7);
}
function delayedClear(s) {
  prepareClear(s);
  key(s, 'hard');
  frame(s);
  assert.equal(s.delay, 70);
  assert.equal(s.piece, null);
}
test('rMS applies held inputs on the spawn tick, hold before rotation before charged movement', () => {
  for (const [turn, rot] of [
    ['cw', 1],
    ['ccw', 3],
    ['half', 2],
  ]) {
    const s = create({ mods: ['rms'], current: 'I', hold: 'T', zeroGravity: true });
    delayedClear(s);
    const next = s.next[0];
    key(s, turn);
    key(s, 'left');
    key(s, 'hold');
    advance(s, 699);
    assert.equal(s.piece, null);
    stepTick(s);
    assert.equal(s.hold, next);
    assert.equal(s.held, true);
    assert.equal(s.piece.type, 'T');
    assert.equal(s.piece.rot, rot);
    assert.equal(s.piece.x, C.spawnPiece('T', s.rows).x - 1);
    key(s, 'hard', false);
    key(s, 'hard');
    frame(s);
    assert.equal(s.piece.rot, 0);
    assert.equal(s.held, false);
  }
});
test('rMS ignores released inputs and earlier holds, including a release on the spawn tick', () => {
  const s = create({ mods: ['rms'], current: 'I', hold: 'T' });
  key(s, 'cw');
  key(s, 'half');
  key(s, 'ccw');
  delayedClear(s);
  const first = s.next[0];
  key(s, 'hold');
  key(s, 'half', false);
  key(s, 'half');
  advance(s, 699);
  key(s, 'hold', false);
  key(s, 'half', false);
  stepTick(s);
  assert.equal(s.piece.type, first);
  assert.equal(s.hold, 'T');
  assert.equal(s.piece.rot, 0);
});
test('rMS empty hold and latest held rotation survive a mid-delay snapshot and replay', () => {
  const a = new Session(R);
  a.reset({ mods: ['rms'], current: 'I', zeroGravity: true });
  prepareClear(a.s);
  a.command({ action: 'key', key: 'hard', down: true });
  a.step();
  const [first, second] = a.s.next;
  a.command({ action: 'key', key: 'hold', down: true });
  a.advance(200);
  a.save('delay');
  for (const key of ['ccw', 'cw', 'half']) a.command({ action: 'key', key, down: true });
  a.advance(500);
  assert.equal(a.s.piece.type, second);
  assert.equal(a.s.hold, first);
  assert.equal(a.s.piece.rot, 2);
  const end = structuredClone(a.s);
  a.replayFrom('delay');
  a.advance(500);
  assert.deepEqual(a.s, end);
});

test('IN and rIN fade each lock in 200 ticks, only IN pulses for one second every five seconds', () => {
  for (const m of ['in', 'rin']) {
    const s = create({ mods: [m], current: 'O', zeroGravity: true });
    s.garbage = [];
    advance(s, 600);
    key(s, 'hard');
    frame(s);
    assert.equal(s.board[0][4], 'O');
    const alpha = () => R.cellAlpha(s, 4, 0);
    near(alpha(), 1);
    advance(s, 100);
    near(alpha(), 0.5);
    advance(s, 100);
    near(alpha(), 0);
    advance(s, 2999 - s.tick);
    near(alpha(), 0);
    stepTick(s);
    near(alpha(), m === 'in' ? 1 : 0);
    advance(s, 300);
    near(alpha(), m === 'in' ? 0.5 : 0);
    act(s, 'paint', { x: 5, y: 2, cell: 'T' });
    advance(s, 50);
    near(R.cellAlpha(s, 5, 2), 0.75);
    advance(s, 150);
    near(R.cellAlpha(s, 5, 2), m === 'in' ? 1 / 6 : 0);
    advance(s, 100);
    near(alpha(), 0);
    advance(s, 2400);
    near(alpha(), m === 'in' ? 1 : 0);
  }
});
test('invisibility timestamps follow clears, garbage rise and edits without affecting garbage visibility', () => {
  const s = create({ mods: ['rin'], current: 'O', zeroGravity: true });
  s.garbage = [];
  for (const y of [0, 1]) {
    s.board[y] = C.row('G');
    s.board[y].fill('', 4, 6);
  }
  act(s, 'paint', { x: 2, y: 2, cell: 'J' });
  key(s, 'hard');
  frame(s);
  assert.equal(s.board[0][2], 'J');
  near(R.cellAlpha(s, 2, 0), 0.95);
  assert.equal(s.placedAt.length, 40);
  s.rising.push({ row: C.row('G') });
  s.riseAt = 0;
  frame(s);
  near(R.cellAlpha(s, 2, 1), 0.9);
  near(R.cellAlpha(s, 0, 0, 3), 1);
  near(R.cellAlpha(s, 0, 0, 4), 0);
  act(s, 'paint', { x: 2, y: 1, cell: '' });
  assert.equal(s.placedAt[1][2], '');
  act(s, 'continue');
  assert.deepEqual(s.placedAt, C.board());
});
test('B2B shortcut charges without stepping or granting XP, Single releases Surge and replays', () => {
  const a = new Session(R);
  a.save('start');
  for (const amount of [1, 1, 10]) a.command({ action: 'addB2b', amount });
  assert.deepEqual([a.s.b2b, a.s.surge, a.s.xp, a.s.tick], [12, 9, 0, 0]);
  a.command({ action: 'single' });
  a.step();
  assert.equal(a.s.b2b, -1);
  assert.equal(a.s.surge, 0);
  assert.equal(a.s.attack.send, 10);
  const end = structuredClone(a.s);
  a.replayFrom('start');
  a.step();
  assert.deepEqual(a.s, end);
  const ras = create({ mods: ['ras'] });
  act(ras, 'addB2b', { amount: 4 });
  assert.equal(ras.surge, 4);
  const rdh = create({ mods: ['rdh'] });
  act(rdh, 'addB2b', { amount: 10 });
  assert.equal(rdh.b2b, -1);
});

test('every spawn rests its lowest occupied edge on the roof, including hold and the short board', () => {
  for (const mods of [[], ['rvl']]) {
    for (const type of 'IJLOSTZ5') {
      const s = create({ current: type, hold: type, mods, zeroGravity: true });
      const check = () => {
        assert.equal(s.piece.type, type);
        assert.equal(Math.min(...C.cells(s.piece).map(([, y]) => y)), s.rows, type);
        assert.equal(s.dead, false);
      };
      check();
      key(s, 'soft');
      stepTick(s);
      assert.equal(Math.min(...C.cells(s.piece).map(([, y]) => y)), s.rows - 1);
      key(s, 'hold');
      stepTick(s);
      check();
      s.next.unshift(type);
      key(s, 'hard');
      frame(s);
      check();
    }
  }
});
test('only overlap with occupied spawn cells ends a run, including on the first piece', () => {
  const board = C.board();
  board[19][4] = 'G';
  const s = create({ board, current: 'O', next: ['O'] });
  assert.equal(s.dead, false);
  assert.equal(C.landing(s).y, 20);
  key(s, 'hard');
  frame(s);
  assert.ok(s.dead && s.board[21][4] === 'O');
  const blocked = C.board();
  blocked[20][4] = 'G';
  assert.ok(create({ board: blocked, current: 'O' }).dead);
  blocked[20][4] = '';
  blocked[21][3] = 'G';
  assert.equal(create({ board: blocked, current: 'T' }).dead, false);
});
test('locking entirely above either roof away from the next piece is safe', () => {
  for (const mods of [[], ['rvl']]) {
    const s = create({ mods, current: 'O', next: ['O'], zeroGravity: true });
    s.board[s.rows - 1][0] = 'G';
    for (let i = 0; i < 4; i++) {
      key(s, 'left');
      key(s, 'left', false);
    }
    key(s, 'hard');
    frame(s);
    assert.equal(s.board[s.rows + 1][0], 'O');
    assert.equal(s.dead, false);
    assert.deepEqual(s.piece, C.spawnPiece('O', s.rows));
  }
});
test('an obstructed hold ends immediately, before other keys on the same tick', () => {
  const s = create({ current: 'I', hold: 'O' });
  s.board[21][4] = 'G';
  for (const k of ['hold', 'left', 'hard']) key(s, k);
  stepTick(s);
  assert.ok(s.dead);
  assert.deepEqual(s.piece, C.spawnPiece('O', 20));
  assert.equal(s.frozen, false);
});
function ceilingClear(s) {
  s.board[18][3] = 'G';
  s.board[19] = C.row('G');
  s.board[19].fill('', 3, 7);
}
function hardDrop(s) {
  key(s, 'hard');
  key(s, 'hard', false);
  frame(s);
}
test('successive clears rescue the player, but a non-clear ends protection even after a shortcut', () => {
  const s = create({ current: 'I', next: [...'IIOI'], zeroGravity: true });
  ceilingClear(s);
  s.board[21][3] = 'G';
  s.board[22] = s.board[19].slice();
  s.board[23] = s.board[19].slice();
  for (const combo of [0, 1]) {
    hardDrop(s);
    assert.equal(s.combo, combo);
    assert.equal(s.dead, false);
    assert.equal(C.cells(s.piece)[0][1], 21);
    assert.ok(!C.blocked(s, s.piece) && C.blocked(s, s.piece, 0, -1));
  }
  hardDrop(s);
  assert.equal(s.combo, 2);
  assert.deepEqual(s.piece, C.spawnPiece('O', 20));
  assert.equal(C.landing(s).y, 0);
  act(s, 'single');
  hardDrop(s);
  assert.ok(s.dead);
  assert.equal(s.piece.type, 'I');
});
test('clear protection lifts a replacement only as far as required, including rMS buffered hold and replay', () => {
  for (const mods of [[], ['rms']]) {
    const a = new Session(R);
    a.reset({ mods, current: 'I', next: ['I'], hold: 'O', zeroGravity: true });
    ceilingClear(a.s);
    for (const y of [21, 22, 23, 26]) a.s.board[y][4] = 'G';
    a.command({ action: 'key', key: 'hard', down: true });
    a.step();
    assert.equal(a.s.delay, mods.length ? 70 : 0);
    a.save('afterClear');
    a.command({ action: 'key', key: 'hold', down: true });
    const ticks = mods.length ? 700 : 1;
    a.advance(ticks);
    assert.equal(a.s.dead, false);
    assert.equal(a.s.piece.type, 'O');
    assert.equal(a.s.piece.y, 23);
    assert.equal(a.s.hold, 'I');
    assert.ok(!C.blocked(a.s, a.s.piece));
    const end = structuredClone(a.s);
    a.replayFrom('afterClear');
    a.advance(ticks);
    assert.deepEqual(a.s, end);
  }
});
test('the storage limit is not a ceiling for protected spawns or locking invisible pieces', () => {
  const s = create({ mods: ['in'], current: 'I', next: ['O', 'O'], zeroGravity: true });
  ceilingClear(s);
  for (let y = 21; y < 40; y++) s.board[y][4] = 'G';
  hardDrop(s);
  assert.equal(s.piece.y, 39);
  assert.ok(!s.dead && !C.blocked(s, s.piece));
  hardDrop(s);
  assert.equal(s.board[40][4], 'O');
  assert.equal(s.placedAt[40][4], s.tick);
  assert.ok(s.dead);
});
test('incoming and permanent rows can lift the active piece and preserve the highest occupied row', () => {
  const s = create({ mods: ['in'], current: 'O', zeroGravity: true });
  s.board[19][4] = 'G';
  act(s, 'paint', { x: 0, y: 39, cell: 'L' });
  s.rising.push({ row: C.row('G') });
  s.permanent = 19;
  s.solidAt = [1];
  frame(s);
  assert.equal(s.dead, false);
  assert.equal(s.permanent, 20);
  assert.equal(s.piece.y, 22);
  assert.equal(s.board[41][0], 'L');
  assert.equal(s.placedAt[41][0], 0);
  assert.ok(!C.blocked(s, s.piece));
});
test('rotation markers use matrix centers, including O and I grid intersections and I5', () => {
  for (const [type, x, y] of [
    ['T', 4.5, 20.5],
    ['I', 5, 20],
    ['O', 5, 21],
    ['5', 4.5, 20.5],
  ]) {
    const s = create({ current: type, zeroGravity: true });
    assert.deepEqual(C.pivot(s.piece), [x, y]);
    const origin = { ...s.piece };
    key(s, 'cw');
    stepTick(s);
    assert.deepEqual(C.pivot(s.piece), [x + s.piece.x - origin.x, y + s.piece.y - origin.y]);
    key(s, 'left');
    stepTick(s);
    assert.deepEqual(C.pivot(s.piece), [x + s.piece.x - origin.x, y + s.piece.y - origin.y]);
  }
});
test('extended preview spans bags without changing the queue, RNG or one-time I5', () => {
  const s = create({ seed: 42 });
  s.streak = 40;
  const original = structuredClone(s);
  const predicted = C.previewNext(s, 10);
  assert.equal(predicted.length, 10);
  assert.deepEqual(C.previewNext(s, 10), predicted);
  assert.deepEqual(s, original);
  assert.equal(predicted[6], '5');
  for (const next of predicted) {
    C.spawn(s);
    assert.equal(s.piece.type, next);
  }
  assert.equal(C.previewNext(create({ mods: ['rnh'] }), 10).length, 1);
  assert.deepEqual(C.previewNext(s, 0), []);
});

test('zero gravity overrides GV and rGV, keeps the clock and manual drops, and suspends lock', () => {
  for (const mods of [[], ['gv'], ['rgv']]) {
    const s = create({ mods, zeroGravity: true, current: 'T', config: { ...C.defaults, soft: 0 } });
    const start = structuredClone(s.piece);
    assert.equal(R.parameters(s).g, 0);
    advance(s, 3600);
    assert.deepEqual(s.piece, start);
    assert.equal(s.frame, 360);
    assert.ok(s.height > 0);
    key(s, 'soft');
    frame(s);
    key(s, 'soft', false);
    advance(s, 1800);
    assert.equal(s.piece.y, C.landing(s).y);
    assert.equal(s.lock, 0);
    assert.equal(s.pieces, 0);
    key(s, 'hard');
    frame(s);
    assert.equal(s.pieces, 1);
  }
});

test('zero gravity can freeze a nearly complete lock, then resume it across a replay', () => {
  const a = new Session(R);
  a.reset({ mods: ['rgv'] });
  a.advance(230);
  assert.equal(a.s.lock, 23);
  a.save('before');
  a.command({ action: 'edit', values: { zeroGravity: true } });
  a.advance(600);
  assert.equal(a.s.lock, 23);
  assert.equal(a.s.pieces, 0);
  a.save('frozen');
  a.command({ action: 'edit', values: { zeroGravity: false } });
  a.step();
  assert.equal(a.s.pieces, 1);
  const after = structuredClone(a.s);
  a.replayFrom('before');
  a.advance(610);
  assert.deepEqual(a.s, after);
  a.load('frozen');
  assert.ok(a.s.zeroGravity);
  a.step();
  assert.equal(a.s.pieces, 0);
});

test('last clear is shared by shortcuts and actual clears, independent of AS and log retention', () => {
  const s = create({ current: 'I', limit: 1, zeroGravity: true });
  act(s, 'tsd');
  frame(s);
  assert.deepEqual(s.lastResult, { type: 'T', kind: 'spin', lines: 2, pc: false });
  s.board[0] = C.row('G');
  s.board[0].fill('', 3, 7);
  key(s, 'hard');
  frame(s);
  assert.deepEqual(s.lastResult, { type: 'I', kind: '', lines: 1, pc: true });
  key(s, 'hard', false);
  key(s, 'hard');
  frame(s);
  assert.equal(s.lastResult.pc, true);
  assert.equal(s.combo, -1);
  assert.equal(s.lastClear, '');
});

test('mods lock on play, stepping and load, remain locked when paused, unlock at reset', () => {
  const a = new Session(R);
  a.changeMods(['as', 'gv']);
  assert.deepEqual(a.s.mods, ['as', 'gv']);
  a.play();
  assert.equal(a.canChangeMods, false);
  a.changeMods([]);
  assert.deepEqual(a.s.mods, ['as', 'gv']);
  a.pause();
  a.changeMods(['rex']);
  assert.deepEqual(a.s.mods, ['as', 'gv']);
  a.save('run');
  a.reset();
  assert.equal(a.canChangeMods, true);
  a.step();
  assert.equal(a.canChangeMods, false);
  a.reset();
  a.load('run');
  assert.equal(a.canChangeMods, false);
  a.reset();
  a.changeMods(['rnh']);
  assert.deepEqual(a.s.mods, ['rnh']);
});

test('9 → 10 → 11 → 20 → 600 → 36000 integer ticks, no dropped edges', () => {
  const s = create(),
    x = s.piece.x;
  advance(s, 9);
  assert.equal(s.frame, 0);
  key(s, 'left');
  key(s, 'left', false);
  key(s, 'right');
  stepTick(s);
  assert.deepEqual([s.tick, s.frame, s.piece.x], [10, 1, x]);
  key(s, 'right', false);
  stepTick(s);
  assert.equal(s.keys.right, undefined);
  assert.equal(s.frame, 1);
  advance(s, 9);
  assert.equal(s.frame, 2);
  advance(s, 580);
  assert.equal(s.frame, 60);
  // Place the second piece at the wall to avoid topping out before a minute.
  key(s, 'left');
  advance(s, 800);
  key(s, 'left', false);
  advance(s, 34600);
  assert.deepEqual([s.tick, s.frame], [36000, 3600]);
});
test('raw XP, exact step, single promotion, protection expiration and fatigue reset', () => {
  const a = new Session(R),
    s = a.s;
  a.command({ action: 'xp', amount: 4.05 });
  assert.equal(s.rank, 1);
  a.advance(9);
  a.step();
  assert.equal(s.tick, 10);
  assert.equal(s.lockedUntil, 301);
  assert.equal(s.fatigue, 1);
  const xp = s.xp;
  advance(s, 2990);
  assert.equal(s.xp, xp);
  frame(s);
  near(s.xp, xp - 0.005);
  a.xp(2);
  assert.equal(s.fatigue, 0);
  assert.equal(a.running, false);
  const large = create({ xp: 100 });
  frame(large);
  assert.equal(large.lastFrame.t, 2);
  assert.ok(large.rank > 10);
});
test('Lv.600 and EX Lv.6000 drain, demotion and unbounded negative rank', () => {
  const s = create({ rank: 600 });
  frame(s);
  assert.equal(s.lastFrame.afterDrain, -300.5);
  assert.equal(s.xp, 2095.5);
  const ex = create({ rank: 6000, mods: ['ex'] });
  advance(ex, 880);
  assert.ok(ex.rank < 0 && ex.xp < 0);
  frame(ex);
  assert.equal(ex.rank, -86);
  act(ex, 'xp', { amount: R.drain(ex) + 0.1 });
  frame(ex);
  const xp = ex.xp;
  assert.ok(xp > 344);
  advance(ex, 110);
  assert.ok(ex.xp > xp && ex.wow);
  const jumps = ex.jumps.slice();
  advance(ex, 50);
  assert.deepEqual(ex.jumps, jumps);
});
test('a negative-rank send releases negative altitude separately from natural descent', () => {
  const a = new Session(R);
  a.reset({ rank: -4, height: 0, zeroGravity: true });
  a.save('start');
  a.command({ action: 'quad' });
  a.step();
  const { s } = a;
  assert.equal(s.attack.send, 4);
  assert.equal(s.lastFrame.release, -0.4);
  near(s.bonus, -3.6);
  near(s.height, -0.4 + s.lastFrame.v / 60);
  assert.equal(R.floor(s), 1);
  a.step(20);
  const expected = structuredClone(s);
  a.replayFrom('start');
  a.advance(210);
  assert.deepEqual(a.s, expected);
});
test('negative buffered altitude uses the same per-frame cap and final fraction as positive altitude', () => {
  const s = create({ bonus: -200, height: 2 });
  frame(s);
  assert.equal(s.lastFrame.release, -10);
  assert.equal(s.bonus, -190);
  assert.ok(s.height < 0);
  act(s, 'edit', { values: { bonus: -0.05, height: -10 } });
  frame(s);
  assert.equal(s.lastFrame.release, -0.05);
  assert.equal(s.bonus, 0);
  act(s, 'kill');
  frame(s);
  assert.ok(s.lastFrame.release > 0);
});
test('altitude slows at the floor and the bonus release is capped', () => {
  const s = create({ height: 49, rank: 4, xp: 2 });
  frame(s);
  assert.equal(s.height, 49);
  s.bonus = 200;
  frame(s);
  assert.equal(s.height, 59);
  assert.equal(s.bonus, 190);
  const ex = create({ mods: ['rex'], height: 50 });
  frame(ex);
  assert.equal(ex.height, 50);
});
test('hard drop freezes the landing, hold and second drop cannot rewrite it', () => {
  const s = create({ current: 'I' }),
    next = s.next.slice();
  key(s, 'hard');
  key(s, 'left');
  key(s, 'hold');
  key(s, 'hard', false);
  key(s, 'hard');
  advance(s, 9);
  assert.equal(s.piece.y, -2);
  assert.equal(s.piece.x, 3);
  assert.equal(s.pieces, 0);
  stepTick(s);
  assert.equal(s.pieces, 1);
  assert.equal(s.piece.type, next[0]);
  assert.equal(s.hold, '');
});
test('DAS, ARR=0, opposition, soft drop, hold lock, wall kick', () => {
  const s = create({ config: { ...C.defaults, das: 3, arr: 0, soft: 0 }, current: 'T' });
  key(s, 'left');
  advance(s, 3);
  assert.equal(s.piece.x, 2);
  stepTick(s);
  assert.equal(s.piece.x, 0);
  key(s, 'right');
  stepTick(s);
  assert.equal(s.piece.x, 1);
  key(s, 'right', false);
  stepTick(s);
  assert.equal(s.piece.x, 0);
  key(s, 'hold');
  stepTick(s);
  assert.equal(s.hold, 'T');
  key(s, 'hold', false);
  key(s, 'hold');
  key(s, 'soft');
  stepTick(s);
  assert.equal(s.hold, 'T');
  assert.equal(s.piece.y, C.landing(s).y);
  const k = create({ current: 'T' });
  Object.assign(k.piece, { rot: 1, x: -1 });
  key(k, 'ccw');
  stepTick(k);
  assert.deepEqual([k.piece.x, k.piece.rot], [0, 0]);
});
// An O starts on a four-row platform. It must fall into the two-column
// gap before it can cross the low barrier on the other side.
function ledge(options) {
  const s = create({ current: 'O', config: { ...C.defaults, das: 0, arr: 0, soft: 0 }, ...options });
  for (let y = 0; y < 4; y++) {
    s.board[y][4] = s.board[y][5] = 'G';
    if (y < 2) s.board[y][1] = s.board[y][8] = 'G';
  }
  return s;
}
test('zero ARR retries instant soft drop between every horizontal cell in both directions', () => {
  for (const [dir, x] of [
    ['right', 6],
    ['left', 2],
  ]) {
    const s = ledge({ zeroGravity: true });
    key(s, 'soft');
    stepTick(s);
    assert.equal(s.piece.y, 4);
    key(s, dir);
    stepTick(s);
    assert.deepEqual([s.piece.x, s.piece.y], [x, 0]);
    advance(s, 30);
    assert.deepEqual([s.piece.x, s.piece.y, s.lock], [x, 0, 0]);
  }
});
test('20G takes precedence over a zero-ARR sweep without speeding up the lock timer', () => {
  const s = ledge({ mods: ['rgv'] });
  frame(s);
  assert.deepEqual([s.piece.y, s.lock], [4, 1]);
  key(s, 'right');
  stepTick(s);
  assert.deepEqual([s.piece.x, s.piece.y, s.resets, s.lock], [6, 0, 1, 0]);
  advance(s, 238);
  assert.deepEqual([s.pieces, s.lock], [0, 23]);
  stepTick(s);
  assert.equal(s.pieces, 1);
});
test('instant descent checks the first key edge and each delayed repeat, including after hold', () => {
  for (const mods of [[], ['rgv']]) {
    const config = { ...C.defaults, das: 4, arr: 3, soft: mods.length ? 16 : 0 };
    const s = ledge({ mods, config, hold: 'O' });
    s.board[4][6] = 'G';
    if (!mods.length) key(s, 'soft');
    key(s, 'hold');
    key(s, 'right');
    stepTick(s);
    assert.deepEqual([s.piece.x, s.piece.y], [4, 4]);
    s.board[4][6] = '';
    advance(s, 4);
    assert.deepEqual([s.piece.x, s.piece.y], [5, 4]);
    advance(s, 3);
    assert.deepEqual([s.piece.x, s.piece.y], [6, 0]);
  }
});
test('normal lateral sweeps still work when soft drop is released or 20G is disabled', () => {
  for (const mods of [[], ['rgv']]) {
    const s = ledge({ mods, zeroGravity: true });
    key(s, 'soft');
    stepTick(s);
    key(s, 'soft', false);
    key(s, 'left');
    stepTick(s);
    assert.deepEqual([s.piece.x, s.piece.y], [0, 4]);
  }
  const s = ledge({ config: { ...C.defaults, arr: 0, das: 0 } });
  key(s, 'soft');
  key(s, 'right');
  stepTick(s);
  assert.deepEqual([s.piece.x, s.piece.y], [8, s.rows - 1]);
});
test('shortcut and board quad settle identically, shortcut leaves the board and bag alone', () => {
  const a = create({ current: 'I' }),
    b = structuredClone(a);
  a.board[0][0] = 'L';
  for (let y = 1; y <= 4; y++) {
    a.board[y] = C.row('L');
    a.board[y][4] = '';
  }
  // Cover the gap at the bottom so the I lands across rows 1..4.
  a.board[0][4] = 'J';
  a.piece.rot = 1;
  a.piece.x = 2;
  const before = structuredClone(b);
  key(a, 'hard');
  act(b, 'quad');
  frame(a);
  frame(b);
  for (const key of ['attack', 'rank', 'xp', 'bonus', 'b2b', 'combo', 'streak', 'height', 'columns'])
    assert.deepEqual(a[key], b[key], key);
  assert.equal(b.attack.raw, 4);
  assert.ok(b.xp > 2);
  for (const key of ['board', 'next', 'hold', 'piece']) assert.deepEqual(b[key], before[key]);
  assert.equal(b.pieces, 0);
});
test('physical PC, garbage excavation, T-Spin and Mini use board geometry', () => {
  const s = create({ current: 'I' });
  s.board[0] = C.row('G');
  s.board[0].fill('', 3, 7);
  key(s, 'hard');
  frame(s);
  assert.equal(s.dig, 1);
  assert.equal(s.log.find((e) => e.source === 'board').name, 'pc');
  const t = create({ current: 'T' });
  Object.assign(t.piece, { y: 0, kick: 1 });
  t.board[0][3] = t.board[2][3] = t.board[2][5] = 'G';
  assert.equal(C.spin(t, t.piece), 'spin');
  t.board[2][5] = '';
  t.board[0][5] = 'G';
  assert.equal(C.spin(t, t.piece), 'mini');
  t.piece.kick = -1;
  assert.equal(C.spin(t, t.piece), '');
});
test('windup queues two waves, red segments and grace appear at 60+30i', () => {
  const s = create();
  hit(s, 4);
  hit(s, 7);
  frame(s);
  assert.deepEqual(
    s.windup.map((p) => [p.amount, p.at]),
    [
      [4, 61],
      [4, 91],
      [3, 121],
    ]
  );
  assert.equal(s.windupUntil, 211);
  hit(s, 8);
  frame(s);
  assert.equal(s.windup[3].at, 271);
  advance(s, 580);
  assert.equal(R.red(s), 0);
  frame(s);
  assert.equal(s.grace, 4);
  assert.equal(R.red(s), 4);
  act(s, 'quad');
  frame(s);
  assert.equal(R.red(s), 0);
  assert.equal(s.attack.cancel, 4);
  assert.equal(s.streak, 4);
});
test('the opponent banks weighted RPM each frame, including changes in the middle of a wave', () => {
  const s = create({ zeroGravity: true, sim: { battle: true, stability: 100 } });
  s.board[15][0] = 'G';
  advance(s, 9);
  assert.equal(R.banked(s), 0);
  advance(s, 141);
  near(R.banked(s), 0.25);
  assert.equal(R.incomingRate(s), 30);
  advance(s, 300);
  near(R.banked(s), 0.5);
  s.board[15][0] = '';
  advance(s, 150);
  assert.equal(R.incomingRate(s), 60);
  near(R.banked(s), 0.625);
  advance(s, 1200);
  assert.equal(s.enemySent, 2);
  near(R.banked(s), 0.625);
  act(s, 'simulation', { key: 'battle', value: false });
  advance(s, 600);
  assert.equal(R.banked(s), 0);
  assert.equal(s.enemySent, 2);
  assert.equal(R.incomingRate(s), 0);
});

test('stable three-second waves preserve fractional RPM over a minute and jitter only changes timing', () => {
  for (const stability of [0, 100]) {
    const s = create({ mods: ['ex'], zeroGravity: true, sim: { battle: true, rpm: 59, stability } });
    advance(s, 36000);
    assert.equal(s.enemySent + R.banked(s), 59);
    const waves = s.log.filter((e) => e.name === 'wave');
    if (stability === 100) {
      assert.equal(s.enemySent, 59);
      assert.deepEqual(
        waves.map((e) => e.frame),
        Array.from({ length: 20 }, (_, i) => (i + 1) * 180)
      );
    } else {
      const gaps = waves.slice(1).map((e, i) => e.frame - waves[i].frame);
      assert.ok(new Set(gaps).size > 1);
      assert.ok(gaps.every((n) => n >= 36 && n <= 324));
    }
  }
});

test('batch size splits a wave into real packets and group boundaries survive rising and cancellation', () => {
  const options = { battle: true, rpm: 220, stability: 100, batchSize: 4 };
  const s = create({ zeroGravity: true, sim: options, cap: 6 });
  advance(s, 1799);
  assert.equal(R.red(s), 0);
  stepTick(s);
  assert.equal(s.enemySent, 11);
  assert.deepEqual(R.redSegments(s), [4, 4, 3]);
  assert.equal(s.grace, 11);
  assert.equal(s.windup.length, 0);
  act(s, 'simulation', { key: 'battle', value: false });
  advance(s, 1500);
  key(s, 'hard');
  frame(s);
  assert.equal(s.rising.length, 6);
  assert.deepEqual(R.redSegments(s), [4, 4, 3]);
  act(s, 'quad');
  frame(s);
  assert.deepEqual(R.redSegments(s), [4, 3]);
  advance(s, 40);
  assert.deepEqual(R.redSegments(s), [3, 3]);
  const whole = create({ zeroGravity: true, sim: { ...options, batchSize: 11 } });
  advance(whole, 1800);
  assert.equal(R.red(whole), 0);
  assert.deepEqual(
    whole.windup.map((p) => p.amount),
    [4, 4, 3]
  );
});

test('KO charge uses sent attack after cancellation, without counting the ally or manual KOs', () => {
  const s = create({ mods: ['2p'], sim: { autoKO: true } });
  hit(s, 2);
  act(s, 'quad');
  act(s, 'kill');
  frame(s);
  assert.equal(s.attack.send, 2);
  assert.equal(s.koCharge, 2);
  assert.equal(s.koCount, 0);
  const real = create({ current: 'I', sim: { autoKO: true } });
  real.board[0] = [...'GGG....GGG'].map((c) => (c === '.' ? '' : c));
  key(real, 'hard');
  frame(real);
  assert.ok(real.attack.send > 0);
  assert.equal(real.koCharge, real.attack.send);
});

test('KO scheduling uses strict >26 and a squared random delay for every threshold crossed', () => {
  const s = create({ sim: { autoKO: true, koDifficulty: 0 }, koCharge: 26, zeroGravity: true });
  frame(s);
  assert.equal(s.koBuffer.length, 0);
  s.height = 0;
  s.koCharge = 79;
  const clone = structuredClone(s);
  const due = Array.from(
    { length: 3 },
    () => 2 + Math.ceil(60 * (0.62 + 1.98 * C.random(clone, 'koDelay') ** 2))
  );
  frame(s);
  assert.equal(s.koCharge, 1);
  assert.deepEqual(s.koBuffer, due);
  for (let f = 3; f <= 159; f++) {
    frame(s);
    assert.equal(s.koCount, due.filter((end) => end <= f).length);
  }
  assert.equal(s.koBuffer.length, 0);
  assert.equal(s.log.filter((e) => e.name === 'kill' && e.source === 'autoKO').length, 3);
  near(s.contribution[0], (3 * 15) / 4);
});

test('altitude drain is absolute and capped, and difficulty rolls once per active second', () => {
  for (const koDifficulty of [0, 100]) {
    const s = create({ height: 8000, koCharge: 20, sim: { autoKO: true, koDifficulty } });
    advance(s, 599);
    near(s.koCharge, 20 - ((6200 / 2600) * 59) / 60);
    stepTick(s);
    near(s.koCharge, (20 - 6200 / 2600) * (koDifficulty ? 0.5 : 1));
    assert.equal(s.log.filter((e) => e.name === 'koRisk').length, koDifficulty ? 1 : 0);
  }
  const s = create({ height: -2600, koCharge: 10, sim: { autoKO: true } });
  frame(s);
  near(s.koCharge, 10 - 1 / 60);
  s.koCharge = 0.001;
  frame(s);
  assert.equal(s.koCharge, 0);
});

test('simulation options are bounded, individually switchable and preserved on reset', () => {
  const a = new Session(R);
  assert.equal(a.s.sim.battle, false);
  assert.equal(a.s.sim.autoKO, false);
  for (const [key, value] of [
    ['battle', true],
    ['autoKO', true],
    ['batchSize', 3],
    ['batchSize', 0],
    ['rpm', -1],
    ['stability', 101],
    ['koDifficulty', NaN],
  ]) {
    a.command({ action: 'simulation', key, value });
  }
  assert.deepEqual(a.s.sim, {
    battle: true,
    autoKO: true,
    batchSize: 3,
    rpm: 60,
    stability: 70,
    koDifficulty: 10,
  });
  a.s.koCharge = 30;
  a.step();
  assert.equal(a.s.koBuffer.length, 1);
  a.command({ action: 'simulation', key: 'autoKO', value: false });
  assert.equal(a.s.koCharge, 0);
  assert.equal(a.s.koBuffer.length, 0);
  assert.ok(R.banked(a.s) > 0);
  a.reset();
  assert.equal(a.s.sim.batchSize, 3);
  assert.equal(R.banked(a.s), 0);
});

test('replay restores simulation settings, RNG, delayed KOs, timed changes and incoming packets', () => {
  const a = new Session(R);
  a.reset({ zeroGravity: true, sim: { battle: true, autoKO: true, rpm: 135 } });
  a.advance(9);
  for (let i = 0; i < 6; i++) a.command({ action: 'quad' });
  a.step();
  assert.ok(a.s.koBuffer.length);
  a.save('pending');
  a.advance(618);
  a.command({ action: 'simulation', key: 'batchSize', value: 2 });
  a.command({ action: 'simulation', key: 'koDifficulty', value: 80 });
  a.advance(4302);
  assert.ok(a.s.koCount > 0 && a.s.enemySent > 0);
  const expected = structuredClone(a.s);
  a.replayFrom('pending');
  a.advance(4920);
  assert.equal(a.replay, null);
  assert.deepEqual(a.s, expected);
});

test('streak modifies wait and damage, protection decays, garbage rises on lock', () => {
  const s = create({ streak: 25 });
  assert.equal(R.parameters(s).wait, 75);
  assert.equal(R.parameters(s).penalty, 0.625);
  hit(s, 2);
  frame(s);
  const n = R.red(s);
  advance(s, 750);
  key(s, 'hard');
  frame(s);
  assert.equal(s.rising.length, n);
  advance(s, 50 * n);
  assert.equal(R.red(s), 0);
  assert.equal(s.board.filter((r) => r.includes('G')).length, n);
  assert.equal(s.streak, 25 - 3 * n);
  advance(s, (229 - s.frame) * 10);
  assert.equal(s.grace, n - 1);
});
test('2P mirrors each contribution once and shares a single clock', () => {
  const s = create({ mods: ['2p'] });
  act(s, 'kill');
  frame(s);
  near(s.bonus, 6.75);
  assert.equal(s.frame, 1);
  act(s, 'ally');
  act(s, 'kill');
  frame(s);
  near(s.bonus, 9.45);
  act(s, 'ally');
  frame(s);
  assert.equal(s.difficulty, 1);
  assert.equal(s.allyDown, false);
});
test('ordinary and reversed modifier behavior', () => {
  const s = create({ mods: ['nh', 'vl', 'ms', 'gv', 'in', 'dh', 'as'] });
  key(s, 'hold');
  hit(s, 4);
  act(s, 'quad');
  frame(s);
  assert.equal(s.hold, '');
  assert.equal(s.attack.cancel, 8);
  assert.equal(R.parameters(s).favor, 5);
  assert.ok(R.parameters(s).g >= 0.5);
  act(s, 'quad');
  frame(s);
  assert.ok(s.board[0].some((c) => typeof c === 'number'));
  assert.equal(R.parameters(create({ mods: ['rgv'] })).g, 20);
  assert.equal(create({ mods: ['rvl'] }).rows, 14);
  assert.equal(create({ mods: ['rms'] }).board.filter((r) => r.includes('G')).length, 9);
  assert.equal(create({ mods: ['rdh'] }).board.filter((r) => r.includes('G')).length, 12);
  assert.equal(R.red(create({ mods: ['rin'] })), 3);
  assert.equal(R.red(create({ mods: ['ras'] })), 10);
  assert.equal(R.parameters(create({ mods: ['ex'], height: 150 })).center, false);
  const r = create({ mods: ['rnh'] });
  act(r, 'tsd');
  frame(r);
  assert.equal(r.attack.base, 1);
  const duo = create({ mods: ['r2p'], rank: 4, xp: 30 });
  frame(duo);
  assert.ok(duo.rank < 5);
});
test('surge builds and breaks. Timed fatigue inserts permanent lines only once', () => {
  const s = create();
  for (let i = 0; i < 5; i++) {
    act(s, 'quad');
    frame(s);
  }
  assert.equal(s.surge, 1);
  act(s, 'double');
  frame(s);
  assert.equal(s.surge, 0);
  s.tick = 287999;
  s.frame = 28799;
  advance(s, 11);
  assert.equal(s.permanent, 1);
  advance(s, 290);
  assert.equal(s.permanent, 2);
  assert.deepEqual(s.board[0], C.row('#'));
});
test('rAS penalty alone is safe. A blocked spawn stops fast forward and clearing keeps resources and time', () => {
  const a = new Session(R);
  a.reset({ mods: ['ras'], current: 'O', next: ['O'], zeroGravity: true });
  a.play();
  a.command({ action: 'single' });
  a.command({ action: 'single' });
  a.step();
  assert.equal(a.s.board.filter((row) => row.includes('G')).length, 20);
  assert.ok(!a.s.dead && a.running);
  a.command({ action: 'key', key: 'hard', down: true });
  a.advance(600);
  assert.equal(a.running, false);
  assert.equal(a.s.tick, 20);
  const before = structuredClone(a.s);
  a.command({ action: 'continue' });
  assert.equal(a.s.dead, false);
  for (const k of ['tick', 'height', 'xp', 'rank', 'dig', 'garbage', 'rng', 'attack'])
    assert.deepEqual(a.s[k], before[k]);
  assert.ok(a.s.board.every((r) => r.every((c) => !c)));
});
test('tick 9 snapshot isolates RNG, held keys, pending action, nonfinite values and preferences', () => {
  const a = new Session(R);
  a.command({ action: 'key', key: 'left', down: true });
  a.command({ action: 'quad' });
  a.advance(9);
  a.save('a');
  a.advance(1);
  const expected = structuredClone(a.s);
  a.s.rng.hole = 0;
  a.s.board[0][1] = 'J';
  a.s.next.length = 0;
  a.load('a');
  a.advance(1);
  assert.deepEqual(a.s, expected);
  a.load('a');
  a.advance(1);
  assert.deepEqual(a.s, expected);
  Object.assign(a.s, { xp: -Infinity, rank: NaN, height: Infinity });
  a.save('b');
  a.reset();
  a.load('b');
  assert.ok(Number.isNaN(a.s.rank));
  assert.equal(a.s.xp, -Infinity);
  assert.equal(a.s.height, Infinity);
  assert.equal(a.running, false);
});
test('same tick replay at different speeds and display rates reproduces the complete state', () => {
  const a = new Session(R);
  a.command({ action: 'hit', amount: 4, height: 0 });
  a.advance(9);
  a.save('start');
  a.command({ action: 'key', key: 'left', down: true });
  a.advance(90);
  a.command({ action: 'key', key: 'left', down: false });
  a.command({ action: 'key', key: 'hard', down: true });
  a.advance(5);
  a.command({ action: 'edit', values: { xp: -6, streak: 24 } });
  a.command({ action: 'config', config: { ...C.defaults, arr: 0 } });
  a.xp(10.05);
  a.advance(1610);
  a.command({ action: 'key', key: 'hard', down: false });
  a.command({ action: 'key', key: 'hard', down: true });
  a.advance(280);
  const expected = structuredClone(a.s);
  for (const [speed, hz] of [
    [0.25, 30],
    [1, 60],
    [4, 120],
    [16, 144],
  ]) {
    a.speed = speed;
    a.replayFrom('start');
    for (let i = 0; a.running && i < 5000; i++) a.pump((i * 1000) / hz);
    assert.deepEqual(a.s, expected);
  }
});
test('settings schema only accepts known, bounded data', () => {
  const invalid = validate({ das: 63, arr: -1, ghost: false, unknown: 'x', bindings: { left: 'Space' } });
  assert.equal(invalid.das, 63);
  assert.equal(invalid.arr, defaults.arr);
  assert.equal(invalid.ghost, false);
  assert.equal(invalid.unknown, undefined);
  assert.deepEqual(invalid.bindings, defaults.bindings);
});

test('music hysteresis is distinct from eligibility and uses the settled floor', () => {
  const s = create({ mods: ['ex'], rank: 8, xp: 1 });
  assert.equal(s.hyper, true);
  assert.equal(s.speedrun, false);
  act(s, 'edit', { values: { height: 1350, rank: 7 } });
  assert.equal(s.hyper, true);
  act(s, 'edit', { values: { height: 1650 } });
  assert.equal(s.hyper, false);
  assert.equal(R.floor(s), 10);
  const normal = create({ rank: 9, height: 300 });
  assert.ok(normal.speedrun && normal.hyper);
  act(normal, 'edit', { values: { rank: 6 } });
  assert.ok(!normal.speedrun && !normal.hyper);
});

test('penalty bag starts with the one-time I5, then a shuffled seven and extras', () => {
  const s = create({ streak: 40 });
  assert.equal(s.piece.type, '5');
  assert.equal(s.next.length, 10);
  assert.equal(s.next.slice(0, 7).sort().join(''), 'IJLOSTZ');
  assert.ok(s.next.slice(7).includes('O'));
  assert.ok(s.usedI5);
  const vl = create({ streak: 40, mods: ['vl'] });
  assert.equal(vl.next.length, 8);
});

test('garbage can still be cancelled while rising, EX inserts instantly', () => {
  for (const mods of [[], ['ex']]) {
    const s = create({ mods });
    hit(s, 4);
    frame(s);
    advance(s, R.parameters(s).wait * 10);
    key(s, 'hard');
    frame(s);
    if (mods.length) {
      assert.equal(s.rising.length, 0);
      assert.equal(s.board.filter((r) => r.includes('G')).length, 4);
    } else {
      assert.equal(s.rising.length, 4);
      act(s, 'quad');
      frame(s);
      assert.equal(s.attack.cancel, 4);
      assert.equal(s.rising.length, 0);
    }
  }
});

test('frame boundary and partial second starting mid-frame do not overlap', () => {
  const a = new Session(R);
  a.advance(9);
  a.advance(600);
  assert.equal(a.s.tick, 609);
  a.step(3);
  assert.equal(a.s.tick, 630);
  a.play();
  a.pump(1000);
  a.pump(1015);
  a.xp(4.05);
  assert.equal(a.s.tick, 640);
  a.pump(1016);
  assert.equal(a.s.tick, 640);
  a.pause();
  a.play();
  a.pump(91000);
  assert.equal(a.s.tick, 640);
});

test('rAS suppresses XP above 800 m, rDH needs garbage, rEX pressure is continuous', () => {
  const a = create({ mods: ['ras'], height: 800 });
  act(a, 'tsd');
  frame(a);
  assert.equal(a.xp, 0);
  const b = create({ mods: ['rdh'] });
  act(b, 'quad');
  frame(b);
  assert.equal(b.attack.raw, 0);
  const c = create({ mods: ['rex'] });
  c.tick = 36000;
  c.frame = 3600;
  frame(c);
  near(c.pressure, 0.005 / 60);
});
