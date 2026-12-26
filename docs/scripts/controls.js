// Board coordinates are in cells, with (0, 0) at the bottom left.
// Clock-independent geometry and the 600 Hz input kernel. No rewards here.
globalThis.QPControls = (() => {
  'use strict';
  const defaults = { das: 73, arr: 16, soft: 16, conflict: 'last' };
  const shapes = {
    T: ['.T.', 'TTT', '...'],
    S: ['.SS', 'SS.', '...'],
    Z: ['ZZ.', '.ZZ', '...'],
    J: ['J..', 'JJJ', '...'],
    L: ['..L', 'LLL', '...'],
    O: ['OO', 'OO'],
    I: ['....', 'IIII', '....', '....'],
    5: ['.....', '.....', '55555', '.....', '.....'],
  };
  const rotations = {};
  for (const [name, rows] of Object.entries(shapes)) {
    let pts = [];
    rows.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c !== '.') pts.push([x, rows.length - 1 - y]);
      })
    );
    rotations[name] = Array.from({ length: 4 }, () => {
      const face = pts;
      pts = pts.map(([x, y]) => [y, rows.length - 1 - x]);
      return face;
    });
  }

  // SRS offsets, subtracted between the old and new rotation states.
  const normal = [
    [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
    ],
    [
      [0, 0],
      [1, 0],
      [1, -1],
      [0, 2],
      [1, 2],
    ],
    [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
    ],
    [
      [0, 0],
      [-1, 0],
      [-1, -1],
      [0, 2],
      [-1, 2],
    ],
  ];
  const long = [
    [
      [0, 0],
      [-1, 0],
      [2, 0],
      [-1, 0],
      [2, 0],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 0],
      [1, 1],
      [1, -2],
    ],
    [
      [0, 0],
      [2, 0],
      [-1, 0],
      [2, -1],
      [-1, -1],
    ],
    [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, -2],
      [0, 1],
    ],
  ];
  const half = [
    [
      [0, 0],
      [0, 1],
      [1, 1],
      [-1, 1],
      [1, 0],
      [-1, 0],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 2],
      [1, 1],
      [0, 2],
      [0, 1],
    ],
    [
      [0, 0],
      [0, -1],
      [-1, -1],
      [1, -1],
      [-1, 0],
      [1, 0],
    ],
    [
      [0, 0],
      [-1, 0],
      [-1, 2],
      [-1, 1],
      [0, 2],
      [0, 1],
    ],
  ];
  const row = (cell = '') => Array(10).fill(cell);
  const initialRows = 40;
  const board = (height = initialRows) => Array.from({ length: height }, () => row());
  function extendBoard(s, height) {
    while (s.board.length < height) {
      s.board.push(row());
      s.placedAt?.push(row());
    }
  }
  const cells = (p) => rotations[p.type][p.rot].map(([x, y]) => [x + p.x, y + p.y]);
  // Rotation matrices include padding. Their centers are measured from grid edges.
  function pivot(p) {
    const halfSize = shapes[p.type].length / 2;
    return [p.x + halfSize, p.y + halfSize];
  }
  // The allocated rows are storage, not a ceiling. Rows above the stack are empty.
  const solid = (s, x, y) => x < 0 || x >= 10 || y < 0 || !!s.board[y]?.[x];
  const blocked = (s, p, dx = 0, dy = 0) =>
    rotations[p.type][p.rot].some(([x, y]) => solid(s, x + p.x + dx, y + p.y + dy));
  function landing(s) {
    const p = { ...s.piece };
    while (!blocked(s, p, 0, -1)) p.y--;
    return p;
  }

  // Separate deterministic streams keep bag shuffles independent of holes and rounding.
  function random(s, stream) {
    const x = (s.rng[stream] = (Math.imul(s.rng[stream], 1664525) + 1013904223) >>> 0);
    return x / 4294967296;
  }
  function refill(s, minimum = 6) {
    const pick = (str) => str[Math.floor(random(s, 'bag') * str.length)];
    while (s.next.length < minimum) {
      if (s.mods.includes('rnh')) {
        s.next.push(pick('IJLOSTZ'));
        continue;
      }
      const shuffle = (list) => {
        for (let i = list.length - 1; i > 0; i--) {
          const j = Math.floor(random(s, 'bag') * (i + 1));
          [list[i], list[j]] = [list[j], list[i]];
        }
        return list;
      };
      const pieces = shuffle([...'IJLOSTZ']);
      const bag = [];
      const penalty = s.streak / (s.mods.some((m) => m === 'vl' || m === 'rvl') ? 2 : 1);
      if (penalty >= 20) bag.push('O');
      if (penalty >= 30) bag.push(pick('LJ'));
      if (penalty >= 40) bag.push(pick('SZ'));
      if (penalty >= 50) bag.push(pick('LJ'), pick('TI'));
      if (penalty >= 60) bag.push(pick('SZ'));
      if (s.streak >= 40 && !s.usedI5) {
        s.next.push('5');
        s.usedI5 = true;
      }
      s.next.push(...pieces, ...shuffle(bag));
    }
  }
  // Predict the next bag without committing its RNG, streak penalty or one-off I5.
  function previewNext(s, count) {
    if (s.mods.includes('rnh')) count = Math.min(1, count);
    const next = s.next.slice(0, count);
    if (next.length < count) refill({ ...s, next, rng: { ...s.rng } }, count);
    return next.slice(0, count);
  }
  function spawnPiece(type, rows) {
    const x = Math.floor((10 - shapes[type].length) / 2);
    const y = rows - Math.min(...rotations[type][0].map(([, dy]) => dy));
    return { type, x, y, rot: 0, kick: -1 };
  }
  function takeNext(s) {
    refill(s);
    return s.next.shift();
  }
  const canHold = (s) => !s.held && !s.mods.some((m) => m === 'nh' || m === 'rnh');
  function swapHold(s, type) {
    const old = s.hold;
    s.hold = type;
    s.held = true;
    return old;
  }
  function spawn(s, type) {
    if (!type) type = takeNext(s);
    refill(s);
    s.piece = spawnPiece(type, s.rows);
    s.gravityLeft = s.lock = s.resets = 0;
    // A real line clear protects this turn, including delayed entry and hold.
    // Only an obstructed, unprotected spawn can end a run.
    while (blocked(s, s.piece)) {
      if (!s.lastPlacementCleared) {
        s.dead = true;
        return;
      }
      s.piece.y++;
    }
  }
  const turns = { cw: 1, ccw: -1, half: 2 };
  function spawnAfterDelay(s) {
    // Released keys have left the map. A key held from the previous piece
    // must not fire again, even when another clear follows immediately.
    const pressed = (key) => s.keys[key] > s.delayStart;
    const held = pressed('hold') && canHold(s) ? swapHold(s, takeNext(s)) : null;
    spawn(s, held);
    if (s.dead) return;
    const key = Object.keys(s.keys).findLast((k) => turns[k] && pressed(k));
    if (key) rotate(s, turns[key]);
    repeat(s);
  }
  function move(s, dx, dy) {
    const p = s.piece;
    if (blocked(s, p, dx, dy)) return false;
    if (dx && s.lock && s.resets < 15) {
      s.lock = 0;
      s.resets++;
    }
    p.x += dx;
    p.y += dy;
    p.kick = -1;
    return true;
  }
  function drop(s) {
    while (move(s, 0, -1)) {}
  }
  // Resolve instant descent before the first step and after every cell.
  // Only gravity() advances the lock timer, once per rule frame.
  function shift(s, sweep = false) {
    const instant = (s.keys.soft && s.config.soft === 0) || (!s.zeroGravity && s.mods.includes('rgv'));
    if (instant) drop(s);
    let moved = false;
    while (move(s, s.dir, 0)) {
      moved = true;
      if (instant) drop(s);
      if (!sweep) break;
    }
    return moved;
  }
  function rotate(s, turn) {
    const p = s.piece;
    const next = (p.rot + turn + 4) % 4;
    const offsets = 'I5'.includes(p.type) ? long : normal;
    const kicks =
      turn === 2
        ? half[p.rot]
        : offsets[p.rot].map(([x, y], i) => [x - offsets[next][i][0], y - offsets[next][i][1]]);
    for (let i = 0; i < kicks.length; i++) {
      let [dx, dy] = kicks[i];
      if (p.type === '5' && Math.abs(dx) === 1) dx *= 2;
      if (p.type === 'O' && i) break;
      if (blocked(s, { ...p, rot: next }, dx, dy)) continue;
      if (s.lock && s.resets < 15) {
        s.lock = 0;
        s.resets++;
      }
      Object.assign(p, { rot: next, x: p.x + dx, y: p.y + dy, kick: i, turn });
      break;
    }
  }
  function spin(s, p) {
    if (p.kick < 0 || (s.mods.includes('rdh') && p.type !== 'T')) return '';
    if (p.type === 'T' && !s.mods.includes('rnh')) {
      const corners = [
        [0, 2],
        [2, 2],
        [2, 0],
        [0, 0],
      ].map(([x, y]) => solid(s, p.x + x, p.y + y));
      if (corners.filter(Boolean).length >= 3) {
        return (corners[p.rot] && corners[(p.rot + 1) % 4]) || (p.kick === 4 && p.turn !== 2)
          ? 'spin'
          : 'mini';
      }
    }
    const stuck = [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
    ].every(([x, y]) => blocked(s, p, x, y));
    return stuck ? (s.mods.some((m) => m === 'as' || m === 'ras') ? 'spin' : 'mini') : '';
  }
  function lock(s) {
    const p = s.piece,
      squares = cells(p),
      kind = spin(s, p);
    extendBoard(s, Math.max(...squares.map(([, y]) => y)) + 1);
    const col = 'I5'.includes(p.type) ? squares[0][0] : p.x + 1;
    const stack =
      p.type === 'I' &&
      p.rot % 2 &&
      (col < 2 || col > 7) &&
      squares.every(([x, y]) => s.board[y][x ^ 1] === 'I');
    for (const [x, y] of squares) {
      s.board[y][x] = p.type;
      if (s.placedAt) s.placedAt[y][x] = s.tick;
    }
    let lines = 0,
      dig = 0;
    s.board = s.board.filter((r, y) => {
      if (r.includes('') || r.includes('#') || r.some((c) => typeof c === 'number')) return true;
      if (r.includes('G')) dig++;
      if (s.placedAt) s.placedAt.splice(y - lines, 1);
      lines++;
      return false;
    });
    extendBoard(s, initialRows);
    const pc = !!lines && s.board.every((r) => r.every((c) => !c || c === '#'));
    s.lastPlacementCleared = lines > 0;
    s.piece = null;
    s.held = false;
    return { lines, kind, type: p.type, col, pc, dig, stack };
  }
  function gravity(s, g, delay) {
    if (!s.piece) return false;
    s.gravityLeft += g;
    while (s.gravityLeft >= 1) {
      s.gravityLeft--;
      if (!move(s, 0, -1)) {
        s.gravityLeft = 0;
        break;
      }
    }
    if (!blocked(s, s.piece, 0, -1)) return false;
    return ++s.lock >= delay;
  }

  function edge(s, key, down) {
    const keys = s.keys;
    if (down === !!keys[key]) return;
    if (down) keys[key] = s.tick;
    else delete keys[key];
    const active = s.piece && !s.frozen;
    if (key === 'left' || key === 'right') {
      const dir = key === 'left' ? -1 : 1;
      const was = s.dir;
      if (keys.left && keys.right) s.dir = s.config.conflict === 'last' ? dir : 0;
      else s.dir = keys.left ? -1 : keys.right ? 1 : 0;
      if (s.dir !== was) {
        s.shiftAt = s.tick + s.config.das;
        if (active && s.dir) shift(s);
      }
    } else if (down && active) {
      if (key === 'soft') move(s, 0, -1);
      if (turns[key]) rotate(s, turns[key]);
      if (key === 'hold' && canHold(s)) spawn(s, swapHold(s, s.piece.type));
      if (key === 'hard') {
        const target = landing(s);
        if (target.y !== s.piece.y) target.kick = -1;
        s.piece = target;
        s.frozen = true;
        s.pending.push({ action: 'lock' });
      }
    }
  }
  function repeat(s) {
    if (!s.piece || s.frozen) return;
    const { arr, soft } = s.config;
    if (s.dir && s.tick >= s.shiftAt) {
      if (shift(s, arr === 0) && arr > 0) s.shiftAt = s.tick + arr;
    }
    if (s.keys.soft) {
      const held = s.tick - s.keys.soft;
      if (soft === 0) drop(s);
      else if (held && held % soft === 0) move(s, 0, -1);
    }
  }
  return {
    defaults,
    row,
    board,
    cells,
    pivot,
    blocked,
    landing,
    random,
    previewNext,
    spawnPiece,
    spawn,
    spawnAfterDelay,
    lock,
    gravity,
    edge,
    repeat,
    spin,
  };
})();
