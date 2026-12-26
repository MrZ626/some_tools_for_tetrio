// All simulation state is plain data. The only time source is the integer tick.
globalThis.QP2Rules = (floors, hyperEntry) => {
  'use strict';
  hyperEntry ??= [8, 8, 9, 9, 10];
  const C = globalThis.QPControls;
  const has = (s, m) => s.mods.includes(m);
  const mod = (s, m) => has(s, m) || has(s, 'r' + m);
  const reversed = (s) => s.mods[0]?.startsWith('r');
  const floor = (s) => Math.max(1, floors.findLastIndex((f) => s.height >= f[0]) + 1);
  const level = (s) => Math.floor(s.rank);
  const red = (s) => s.garbage.reduce((sum, g) => sum + g.amount, s.rising.length);
  // Keep a packet intact even when only part of it is in the rise queue.
  function redSegments(s) {
    const sizes = [];
    let previous;
    function append(group, amount) {
      if (group === previous && sizes.length) sizes[sizes.length - 1] += amount;
      else sizes.push(amount);
      previous = group;
    }
    for (const { group } of s.rising) append(group, 1);
    for (const { group, amount } of s.garbage) append(group, amount);
    return sizes;
  }
  const simDefaults = {
    battle: false,
    rpm: 60,
    stability: 70,
    batchSize: 4,
    autoKO: false,
    koDifficulty: 10,
  };
  const simLimits = { rpm: [0, 600], stability: [0, 100], batchSize: [1, 16], koDifficulty: [0, 100] };
  // Half-point weights give sixths of an RPM-frame, so no fractions are lost.
  const unitsPerLine = 6 * 3600;
  const incomingRate = (s) => (s.sim.battle ? (s.sim.rpm * s.weight) / 3 : 0);
  const banked = (s) => s.enemyBank / unitsPerLine;
  const koThreshold = 26;
  function validOption(key, value) {
    if (key === 'battle' || key === 'autoKO') return typeof value === 'boolean';
    if (!Object.hasOwn(simLimits, key) || !Number.isInteger(value)) return false;
    const [min, max] = simLimits[key];
    return value >= min && value <= max;
  }
  const dugRows = (s) => s.board.filter((r) => r.includes('G')).length;
  // 600 ticks/s. The IN pulse brightens the stack without dimming fresh placements.
  function cellAlpha(s, x, y, depth) {
    if (!s.placedAt) return 1;
    const cell = s.board[y][x];
    if (cell === 'G') return has(s, 'rin') && depth > 3 ? 0 : 1;
    if (cell === '#' || typeof cell === 'number') return 1;
    const placed = s.placedAt[y][x];
    const fade = placed === '' ? 0 : 1 - (s.tick - placed) / 200;
    const pulse = has(s, 'in') ? 1 - (s.tick % 3000) / 600 : 0;
    return Math.max(0, fade, pulse);
  }
  const round = (s, x) => Math.floor(x) + (x % 1 > C.random(s, 'round') ? 1 : 0);
  const eventNames = {
    single: [1, '', 'L'],
    double: [2, '', 'O'],
    triple: [3, '', 'J'],
    quad: [4, '', 'I'],
    tsd: [2, 'spin', 'T'],
    mini: [1, 'mini', 'T'],
    pc: [2, '', 'O'],
    zero: [0, 'spin', 'T'],
  };
  function log(s, name, steps = [], source = 'system') {
    if (s.logFrame !== s.frame) {
      s.logFrame = s.frame;
      s.order = 0;
    }
    s.log.push({ name, source, steps, tick: s.tick, frame: s.frame, order: ++s.order });
    if (s.log.length > s.limit) s.log.splice(0, s.log.length - s.limit);
  }

  function create({ mods = [], seed = 626, config = C.defaults, limit = 150, sim, ...initial } = {}) {
    const s = {
      tick: 0,
      frame: 0,
      mods: [...mods],
      seed,
      config: { ...config },
      log: [],
      limit,
      cursor: 0,
      keys: {},
      dir: 0,
      shiftAt: 0,
      frozen: false,
      edges: [],
      pending: [],
      delay: 0,
      delayStart: 0,
      rng: {
        bag: seed >>> 0,
        hole: (seed ^ 0x9e3779b9) >>> 0,
        round: (seed ^ 0x85ebca6b) >>> 0,
        wave: (seed ^ 0xc2b2ae35) >>> 0,
        koDelay: (seed ^ 0x27d4eb2f) >>> 0,
        koRisk: (seed ^ 0x165667b1) >>> 0,
      },
      sim: { ...simDefaults },
      enemyBank: 0,
      enemySent: 0,
      waveIn: 0,
      koCharge: 0,
      koBuffer: [],
      koFrames: 0,
      koCount: 0,
      board: C.board(),
      placedAt: mods.some((m) => m === 'in' || m === 'rin') ? C.board(initial.board?.length) : null,
      rows: mods.includes('rvl') ? 14 : 20,
      piece: null,
      next: [],
      held: false,
      hold: '',
      dead: false,
      lastPlacementCleared: false,
      usedI5: false,
      pieces: 0,
      dig: 0,
      blighted: false,
      lastClear: '',
      lastResult: null,
      zeroGravity: false,
      rank: 1,
      xp: 0,
      fatigue: 0,
      lockedUntil: 0,
      promoted: null,
      height: 0,
      bonus: 0,
      hyper: false,
      speedrun: false,
      negativeJumps: 0,
      jumps: [],
      wow: false,
      b2b: -1,
      combo: -1,
      surge: 0,
      streak: 0,
      reason: '',
      staleTime: 0,
      stalePieces: 0,
      columns: { I: [], SZ: [], JL: [] },
      sz: [],
      attack: { base: 0, raw: 0, cancel: 0, send: 0, out: 0 },
      weight: 3,
      grace: 0,
      hitAt: 0,
      windup: [],
      windupUntil: 0,
      garbage: [],
      groupId: 0,
      hole: null,
      ahead: [],
      rising: [],
      riseAt: 0,
      entryDelay: 5,
      entryBump: 12,
      cap: 8,
      multiplier: 1,
      fullScatter: false,
      floorSince: 0,
      pressure: 0,
      permanent: 0,
      effects: [],
      allyDown: false,
      aloneSince: 0,
      difficulty: 0,
      noRevive: false,
      duoMess: 0,
      contribution: [0, 0],
      allyOut: 0,
      ...initial,
    };
    for (const [key, value] of Object.entries(sim || {})) {
      if (validOption(key, value)) s.sim[key] = value;
    }
    if (has(s, 'rms')) {
      for (let y = 1; y < 12; y++) {
        if (y % 4)
          s.board[y] = [...(y % 4 === 2 ? '.G.G..G.G.' : '.GGG..GGG.')].map((c) => (c === '.' ? '' : c));
      }
    }
    if (has(s, 'rdh')) {
      for (let y = 0; y < 12; y++) s.board[y] = C.row().map((_, x) => ((x + y) % 2 ? '' : 'G'));
    }
    if (has(s, 'rvl')) s.ahead = [chooseHole(s), chooseHole(s)];
    if (has(s, 'rin') || has(s, 'ras')) addRed(s, has(s, 'rin') ? 3 : 10, 0);
    C.spawn(s, initial.current);
    updateHyper(s);
    log(s, 'new', [
      ['seed', seed, '→', s.rng.bag],
      ['mods', '—', '→', mods.join(' ') || '—'],
    ]);
    return s;
  }

  function updateHyper(s) {
    const f = floor(s);
    s.hyper = f < 10 && Number.isFinite(s.rank) && level(s) >= (s.hyper ? 7 : hyperEntry[f - 1]);
    s.speedrun = s.hyper && !s.mods.length;
  }
  function speedFactor(s) {
    return has(s, 'r2p') && s.allyDown ? Math.max(0, 1 - (s.frame - s.aloneSince) / 60) : 1;
  }
  function climb(s, t = level(s)) {
    const f = floor(s);
    if (has(s, 'rex')) return -(f * f + f + 10) / 20;
    const distance = (floors[f]?.[0] ?? Infinity) - s.height;
    return (t / 4) * Math.max(0, Math.min(1, distance / 5 - 0.2)) * speedFactor(s);
  }
  const drain = (s) => ((mod(s, 'ex') || has(s, 'r2p') ? 5 : 3) * (level(s) ** 2 + level(s))) / 3600;
  function booster(s) {
    const before = s.rank,
      xp = s.xp,
      height = s.height,
      f = floor(s);
    let t = level(s);
    const loss = s.frame >= s.lockedUntil ? drain(s) : 0;
    s.xp -= loss;
    const afterDrain = s.xp;
    if (has(s, 'r2p') && t >= 4) {
      t = 4;
      s.xp = Math.min(s.xp, 15.95);
    }
    let change = '';
    if (s.xp < 0) {
      if (t <= 1) s.xp = 0;
      else {
        s.xp += 4 * (t - 1);
        t--;
        s.promoted = false;
        change = 'demote';
      }
    } else if (s.xp >= 4 * t) {
      s.xp -= 4 * t;
      s.lockedUntil = s.frame + Math.max(60, 60 * (5 - s.fatigue));
      s.fatigue++;
      t++;
      s.promoted = true;
      change = 'promote';
    }
    if (s.promoted && s.xp >= 2 * (t - 1)) s.fatigue = 0;
    s.rank = t + s.xp / (4 * t);
    const v = climb(s, t);
    s.height += v / 60;
    if (has(s, 'rex')) s.height = Math.max(floors[f - 1][0], s.height);
    // Lab extension: release negative sends with the same cap and tail as gains.
    const release = Math.abs(s.bonus) <= 0.05 ? s.bonus : Math.max(-10, Math.min(10, s.bonus * 0.1));
    s.height += release;
    s.bonus -= release;
    if (floor(s) !== f) s.floorSince = s.frame;
    updateHyper(s);
    const jump = level(s) !== Math.floor(before);
    if (jump && !s.wow) {
      s.negativeJumps = level(s) < 0 ? s.negativeJumps + 1 : 0;
      s.jumps.push(level(s));
      if (s.jumps.length > 12) s.jumps.shift();
      if (s.negativeJumps >= 10) s.wow = true;
    }
    s.lastFrame = { before, xp, loss, afterDrain, t, release, v, height };
    if (change || jump || s.log.at(-1)?.frame === s.frame) {
      log(s, change || 'booster', [
        ['drain', xp, '− ' + loss, afterDrain],
        ['xp', afterDrain, change === 'promote' ? '− 4L' : change === 'demote' ? '+ 4(L−1)' : '→', s.xp],
        ['rank', before, 'L + XP / 4L', s.rank],
        ['height', height, '+ v/60 + ' + release, s.height],
      ]);
    }
  }

  function parameters(s) {
    const f = floor(s),
      ex = mod(s, 'ex'),
      ms = mod(s, 'ms'),
      vl = mod(s, 'vl');
    const g = s.zeroGravity
      ? 0
      : has(s, 'rgv')
        ? 20
        : (has(s, 'gv') ? 0.5 + 0.3 * (f - 1) : 0.02) +
          (has(s, 'rdh') || has(s, 'ras') ? 0 : (s.frame / 60) * 0.0005);
    const lock = has(s, 'gv')
      ? [30, 29, 28, 27, 26, 24, 22, 20, 18, 16][f - 1]
      : has(s, 'rgv')
        ? [24, 22, 20, 18, 16, 15, 14, 13, 12, 11][f - 1]
        : 30;
    let wait = ex ? 66 - 6 * f : 165 - 15 * f;
    if (reversed(s) && !ex) wait = has(s, 'rms') || has(s, 'rvl') || has(s, 'rdh') ? 75 : Math.min(75, wait);
    if (s.streak >= 25 && !vl) wait = Math.floor(wait / 2);
    const interval = has(s, 'rex') ? 66 - 6 * f : Math.round(floors[f - 1][3] * 60);
    const favor = has(s, 'rvl') ? 50 : (ex ? 0 : 33) - 3 * f - (ms ? 25 : 0);
    let inner = f * (ex ? 0.05 : 0.03) + (has(s, 'rms') ? 1 : ms ? 0.25 : has(s, 'ras') ? 0.3 : 0);
    if (has(s, 'r2p')) inner = s.duoMess;
    const center = has(s, 'rvl') || (f <= 5 && inner <= 0.15) || (has(s, 'r2p') && inner < 0.1);
    if (!ms && !(has(s, 'rex') && s.frame >= 21600) && !has(s, 'r2p')) inner -= s.grace * 0.015;
    inner = s.fullScatter ? 1 : Math.max(0, inner);
    const receive = (s.multiplier + s.pressure) * (has(s, 'rvl') ? 3 : vl ? 2 : 1);
    const factor = vl && !mod(s, 'as') ? 0.0003 : !vl && mod(s, 'as') ? 0.002 : 0.001;
    let cap = f <= 7 ? f + 3 : Infinity;
    if (s.windupUntil && s.windupUntil >= s.frame) cap = Math.min(cap, 6);
    return {
      g,
      lock,
      wait,
      interval,
      favor,
      center,
      inner,
      outer: s.fullScatter ? 1 : inner * 2.5,
      receive,
      penalty: factor * s.streak ** 2,
      cap: cap * (vl ? 2 : 1),
    };
  }

  function chooseHole(s) {
    const { center, favor } = parameters(s);
    const bottom = s.board.find((r) => r.includes(''));
    const ref = bottom?.includes('G') ? bottom.indexOf('') : -1;
    const cols = C.row().map((_, x) => {
      const h = s.board.findLastIndex((r) => r[x]) + 1;
      return { x, score: h + (h && ref >= 0 ? 5 * Math.abs(x - ref) : 0), tie: C.random(s, 'hole') };
    });
    cols.sort((a, b) => a.score - b.score || a.tie - b.tie);
    cols.forEach((c, i) => {
      c.weight = center && (c.x < 2 || c.x > 7) ? 0 : Math.max(0, 10 + favor * (1 - i / 4.5));
    });
    let value = C.random(s, 'hole') * cols.reduce((v, c) => v + c.weight, 0);
    return cols.find((c) => (value -= c.weight) < 0)?.x ?? (center ? 4 : 0);
  }
  function garbageRow(s, first) {
    const rnd = () => C.random(s, 'hole');
    if (has(s, 'rdh')) {
      const r = C.row(),
        count = rnd() < 0.5 ? 3 : 4;
      for (let i = 0; i < count; i++) {
        const empty = r.flatMap((c, x) => (c ? [] : [x]));
        r[empty[Math.floor(rnd() * empty.length)]] = 'G';
      }
      return r;
    }
    const p = parameters(s);
    if (s.hole === null || rnd() < (first ? p.outer : p.inner)) {
      if (s.ahead.length) {
        s.hole = s.ahead.shift();
        s.ahead.push(chooseHole(s));
      } else s.hole = chooseHole(s);
    }
    const r = C.row('G');
    r[s.hole] = '';
    if (has(s, 'rnh')) {
      const flip = 0.05 * (floor(s) + 1);
      if (!s.side || rnd() < flip) s.side = s.side ? -s.side : 1;
      if (s.hole === 9 || s.hole === 0) s.side = s.hole === 0 ? 1 : -1;
      r[s.hole + s.side] = '';
    }
    if (has(s, 'dh') && rnd() < 0.5) r[(s.hole + 1 + Math.floor(rnd() * 9)) % 10] = '';
    return r;
  }
  function insert(s, r) {
    if (!s.board.at(-1).some(Boolean)) {
      s.board.pop();
      s.placedAt?.pop();
    }
    s.board.unshift(r);
    s.placedAt?.unshift(C.row());
    // The stack moved by exactly one row. Carry an obstructed piece with it.
    if (s.piece && C.blocked(s, s.piece)) s.piece.y++;
  }
  function streak(s, n, reason) {
    s.streak = Math.max(0, s.streak + n);
    s.reason = reason;
    if (n < 0 || reason === 'dig') {
      s.staleTime = s.frame;
      s.stalePieces = 0;
    }
  }
  function pushGarbage(s, row) {
    const old = s.streak;
    insert(s, row);
    streak(s, -3, 'rise');
    log(s, 'rise', [
      ['red', red(s) + 1, '− 1', red(s)],
      ['streak', old, '− 3', s.streak],
    ]);
  }
  function rise(s) {
    const max = has(s, 'rdh') ? 2 : s.cap;
    let count = 0;
    while (s.garbage.length && s.garbage[0].due <= s.frame && count < max) {
      const g = s.garbage[0];
      const row = garbageRow(s, !g.started);
      g.started = true;
      if (!--g.amount) s.garbage.shift();
      if (mod(s, 'ex')) pushGarbage(s, row);
      else {
        s.rising.push({ row, group: g.group });
        s.riseAt = Math.max(s.riseAt, s.frame + s.entryDelay);
      }
      count++;
    }
  }
  function addRed(s, amount, wait) {
    s.garbage.push({ amount, due: s.frame + wait, started: false, group: ++s.groupId });
    s.grace = Math.min(18, s.grace + (has(s, 'rvl') ? Math.floor(amount / 3) : amount));
    s.hitAt = s.frame;
    s.stalePieces = 0;
  }
  function receive(s, hits, source = 'quick') {
    const { wait, receive, cap, penalty } = parameters(s);
    const steps = [],
      old = s.grace;
    let total = 0;
    for (const hit of hits) {
      const h = s.height,
        a = Math.max(Math.min(3500, hit.height), Math.min(2000, h - 1000));
      const factor = h > a ? 1 + (0.004 * (h - a) ** 2) / (h + a) : 1;
      const base = hit.amount * factor * (s.allyDown ? 1.5 : 1);
      const amount = Math.max(base, Math.min(cap, base + penalty));
      const [mine, other] = s.contribution;
      const share = mine / (mine + other);
      const protectedAmount =
        amount * (share <= 0.2 ? 0.55 + share : 1) * (1 - Math.max(0, s.grace - 8) * 0.05);
      const actual = round(s, protectedAmount * receive);
      steps.push(
        ['height', hit.amount, '× ' + factor + (s.allyDown ? ' × 1.5' : ''), base],
        ['penalty', base, '+ ' + penalty + ' ≤ ' + cap, amount],
        ['grace', amount, '× ' + protectedAmount / amount, protectedAmount],
        ['receive', protectedAmount, '× ' + receive + ' ≈', actual]
      );
      total += actual;
    }
    const vl = mod(s, 'vl');
    if (total >= (vl ? 16 : 8)) {
      const budget = (16 + Math.max(0, Math.floor((s.height - 3500) / 500))) * (vl ? 2 : 1);
      const start = Math.max(s.windupUntil, s.frame);
      const parts = [];
      for (let i = 0, left = total; i < 4 && left > 0; i++) {
        const n = Math.min(left, Math.floor(budget / 4) + (i >= 4 - (budget % 4) ? 1 : 0));
        parts.push(n);
        s.windup.push({ amount: n, at: start + 60 + 30 * i, wait });
        left -= n;
      }
      s.windupUntil = start + 120 + 30 * parts.length;
      steps.push(['windup', total, '≤ ' + budget, parts.join(' + ')]);
    } else if (total > 0) addRed(s, total, wait);
    steps.push(['grace', old, '≤ 18', s.grace]);
    log(s, 'hit', steps, source);
  }

  function configureSimulation(s, { key, value }) {
    if (!validOption(key, value) || s.sim[key] === value) return;
    const before = s.sim[key];
    s.sim[key] = value;
    if (key === 'stability' || key === 'battle') s.waveIn = 0;
    if (key === 'battle' && !value) s.enemyBank = 0;
    if (key === 'autoKO' && !value) {
      s.koCharge = s.koFrames = 0;
      s.koBuffer.length = 0;
    }
    log(s, 'simulation', [[key, before, '→', value]], 'edit');
  }
  function wavePeriod(s) {
    // Three seconds on average, ±80% jitter at minimum stability.
    const spread = 144 * (1 - s.sim.stability / 100);
    return 180 + Math.round((2 * C.random(s, 'wave') - 1) * spread);
  }
  function simulateBattle(s) {
    if (!s.sim.rpm) return;
    s.enemyBank += Math.round(incomingRate(s) * 6);
    if (!s.waveIn) s.waveIn = wavePeriod(s);
    if (--s.waveIn) return;
    s.waveIn = wavePeriod(s);
    const amount = Math.floor(banked(s));
    if (!amount) return;
    s.enemyBank -= amount * unitsPerLine;
    s.enemySent += amount;
    const groups = [];
    for (let left = amount; left > 0; left -= s.sim.batchSize) {
      const size = Math.min(left, s.sim.batchSize);
      groups.push(size);
      // Each packet gets its own protection, rounding and Windup calculation.
      receive(s, [{ amount: size, height: s.height }], 'battle');
    }
    log(
      s,
      'wave',
      [
        ['rpm', s.sim.rpm, '× ' + s.weight + ' / 3', incomingRate(s)],
        ['batchSize', amount, '→', groups.join(' + ')],
        ['enemySent', s.enemySent - amount, '+ ' + amount, s.enemySent],
      ],
      'battle'
    );
  }

  function kill(s, source) {
    const value = (((has(s, 'rex') ? 8 : 15) * level(s)) / 4) * speedFactor(s);
    const count = mod(s, '2p') && !s.allyDown ? 2 : 1;
    const old = s.bonus;
    for (let i = 0; i < count; i++) {
      s.contribution[i] += value;
      s.bonus += value;
    }
    log(s, 'kill', [['bonus', old, '+ ' + value + ' × ' + count, s.bonus]], source);
  }
  function simulateKO(s) {
    const decay = Math.min(Math.abs(s.height), 6200) / 2600 / 60;
    s.koCharge = Math.max(0, s.koCharge - decay);
    while (s.koCharge > koThreshold) {
      s.koCharge -= koThreshold;
      const seconds = 0.62 + (2.6 - 0.62) * C.random(s, 'koDelay') ** 2;
      const due = s.frame + Math.ceil(seconds * 60);
      s.koBuffer.push(due);
      log(
        s,
        'koDelay',
        [
          ['koCharge', s.koCharge + koThreshold, '− ' + koThreshold, s.koCharge],
          ['frame', s.frame, '+ ' + (due - s.frame), due],
        ],
        'autoKO'
      );
    }
    if (++s.koFrames === 60) {
      s.koFrames = 0;
      if (s.koCharge > 0 && C.random(s, 'koRisk') < s.sim.koDifficulty / 100) {
        const old = s.koCharge;
        s.koCharge /= 2;
        log(s, 'koRisk', [['koCharge', old, '× ½', s.koCharge]], 'autoKO');
      }
    }
    // Later attacks can mature first. Consume every due KO exactly once.
    for (let i = s.koBuffer.length - 1; i >= 0; i--) {
      if (s.koBuffer[i] > s.frame) continue;
      s.koBuffer.splice(i, 1);
      s.koCount++;
      kill(s, 'autoKO');
    }
  }

  function award(s, n, send, actor, steps) {
    const xp = s.xp,
      bonus = s.bonus;
    let height = send ? (level(s) * n) / 4 : 0;
    const gap = (floors[floor(s)]?.[0] ?? Infinity) - s.height - height - s.bonus;
    if (gap >= 0 && gap <= 2) height += 3;
    height *= speedFactor(s);
    s.bonus += height;
    s.contribution[actor] += height;
    if (!(has(s, 'ras') && s.height >= 800 && s.dig < 5)) s.xp += n + 0.05;
    steps.push(['xp', xp, '+ ' + n + ' + 0.05', s.xp]);
    if (height) steps.push(['bonus', bonus, '+ ' + height, s.bonus]);
  }
  function recordColumn(s, id, col) {
    const cols = s.columns[id],
      i = cols.indexOf(col);
    if (i >= 0) cols.splice(i, 1);
    cols.push(col);
    if (cols.length > 2) {
      cols.shift();
      streak(s, id === 'I' ? -4 : -2, 'column');
    }
  }
  function history(s, { lines, kind, type, col, dig, stack }) {
    if (stack) streak(s, 3, 'stack');
    if (dig) streak(s, -s.streak, 'dig');
    if (lines && kind && type === 'I') streak(s, -2, 'spin');
    if (lines === 4) {
      streak(s, -3, 'quad');
      recordColumn(s, 'I', col);
    }
    if (lines && kind && 'SZJL'.includes(type)) {
      const sz = 'SZ'.includes(type);
      recordColumn(s, sz ? 'SZ' : 'JL', col);
      if (sz) {
        if (s.sz.filter((c) => c === type).length >= 5) streak(s, 2, 'stack');
        s.sz.push(type);
        if (s.sz.length > 6) s.sz.shift();
      }
    }
  }
  function allSpin(s, { lines, kind, type }, steps) {
    if (!mod(s, 'as') || !(lines || kind)) return;
    const rev = has(s, 'ras');
    const key = rev ? (kind ? 'spin' + lines : 'void') : lines + kind + (kind ? type : '');
    if (s.lastClear === key) {
      const count = rev ? 20 : 1;
      for (let i = 0; i < count; i++) {
        const r = C.row('G'),
          x = Math.floor(C.random(s, 'hole') * 10);
        r[x] = floor(s) + 5;
        if (has(s, 'dh') && C.random(s, 'hole') < 0.5)
          r[(x + 1 + Math.floor(C.random(s, 'hole') * 9)) % 10] = '';
        insert(s, r);
      }
      steps.push(['penalty', key, '+', count]);
    } else if (lines) {
      for (const r of s.board) {
        const x = r.findIndex((c) => typeof c === 'number');
        if (x >= 0 && --r[x] === 0) r[x] = '';
      }
    }
    s.lastClear = key;
  }
  function setB2B(s, value) {
    s.b2b = value;
    s.surge = value >= 4 ? value - (has(s, 'ras') ? 0 : 3) : 0;
  }
  // Both the physical board and the event palette report the same placement facts.
  function settle(s, fact, name, source) {
    const { lines: n, type, dig = 0, pc = false } = fact;
    let kind = fact.kind;
    if (has(s, 'rnh') && kind) kind = 'mini';
    if (has(s, 'rdh') && type !== 'T') kind = '';
    if (n) s.lastResult = { lines: n, type, kind, pc };
    const ras = has(s, 'ras'),
      duo = mod(s, '2p'),
      mirror = duo && !s.allyDown;
    const spinZero = ras && kind && !n && s.b2b >= 4;
    const old = { streak: s.streak, b2b: s.b2b, combo: s.combo, surge: s.surge };
    const steps = [
      ['lines', type, kind || '→', n],
      ['dig', s.dig, '+ ' + dig, s.dig + dig],
    ];
    s.dig += dig;
    history(s, { ...fact, kind });
    s.combo = n ? s.combo + 1 : -1;
    const special = n >= 4 || !!kind || pc;
    let release = 0;
    if (!has(s, 'rdh') && (n || spinZero)) {
      if (special && !(ras && !kind)) setB2B(s, s.b2b + (pc ? 2 : 1));
      else {
        release = s.surge;
        setB2B(s, -1);
      }
    }
    let base = kind === 'spin' ? n * 2 : n >= 4 ? n : Math.max(0, n - 1);
    if (n === 1 && !kind && !s.combo && !reversed(s) && !mod(s, 'ex')) base++;
    const extra = n && s.b2b >= 1 ? (ras && s.b2b >= 4 ? 2 : 1) : 0;
    const combo = 1 + Math.max(0, s.combo) * 0.25;
    const scaled = Math.max((base + extra) * combo, s.combo > 1 ? Math.log1p(1.25 * s.combo) : 0);
    let raw = round(s, scaled);
    if (ras && !kind) raw = 0;
    if (spinZero) raw = 2;
    if (has(s, 'rdh') && n) {
      if (s.blighted) raw = round(s, raw * 1.75) + (dig ? 0 : 1);
      else if (!dig) raw = 0;
      s.blighted = dig > 0;
    }
    steps.push(
      ['base', n, '→', base],
      ['b2b', old.b2b, '→', s.b2b],
      ['combo', old.combo, '→', s.combo],
      ['surge', old.surge, '− ' + release, s.surge],
      ['raw', base, '(+ ' + extra + ') × ' + combo + ' ≈', raw]
    );
    s.attack = { base, raw: 0, cancel: 0, send: 0, out: 0 };
    s.allyOut = 0;
    for (let i = 0; i <= (mirror ? 1 : 0); i++) {
      if (i) steps.push(['ally', '2P', '→', n]);
      if (n && !mod(s, 'ex')) award(s, Math.min(2, n), false, i, steps);
    }
    // Each burst is cancelled and awarded separately, including the 0.05 XP.
    function fight(power) {
      if (power <= 0) return;
      const capacity = power * (has(s, 'vl') ? 2 : 1);
      const queued = Math.min(capacity, s.rising.length);
      s.rising.splice(0, queued);
      let remaining = capacity - queued;
      while (remaining > 0 && s.garbage.length) {
        const g = s.garbage[0],
          used = Math.min(remaining, g.amount);
        g.amount -= used;
        remaining -= used;
        if (!g.amount) s.garbage.shift();
      }
      const cancel = capacity - remaining;
      const send = Math.max(0, power - cancel);
      const out = duo ? round(s, send / 2) : send;
      s.attack.raw += power;
      s.attack.cancel += cancel;
      s.attack.send += send;
      s.attack.out += out;
      steps.push(
        ['cancel', red(s) + cancel, '− ' + cancel, red(s)],
        ['send', power, '− ' + cancel, send],
        ['out', send, duo ? '× ½' : '× 1', out]
      );
      if (cancel) streak(s, cancel, 'cancel');
      for (let i = 0; i <= (mirror ? 1 : 0); i++) {
        if (i) {
          const ally = round(s, send / 2);
          s.allyOut += ally;
          steps.push(['ally', send, '× ½', ally]);
        }
        if (cancel) award(s, mod(s, 'ex') || has(s, 'rvl') || has(s, 'r2p') ? 0 : cancel, false, i, steps);
        if (send) award(s, send, true, i, steps);
      }
      if (has(s, 'r2p')) {
        const recoil = round(s, power / 2);
        for (let i = 0; i < recoil; i++) insert(s, garbageRow(s, !i));
        steps.push(['backfire', power, '× ½', recoil]);
      }
    }
    const third = Math.round(release / 3);
    if (release) [third, third, release - 2 * third].forEach(fight);
    fight(raw);
    if (pc) {
      streak(s, 3, 'pc');
      if (!ras || kind) fight(3);
    }
    allSpin(s, { ...fact, kind }, steps);
    if (s.sim.autoKO && s.attack.send > 0) {
      const charge = s.koCharge;
      s.koCharge += s.attack.send;
      steps.push(['koCharge', charge, '+ ' + s.attack.send, s.koCharge]);
    }
    steps.push(['streak', old.streak, '→', s.streak]);
    log(s, name, steps, source);
  }

  function place(s) {
    const fact = C.lock(s);
    s.frozen = false;
    s.pieces++;
    if (++s.stalePieces >= 75) {
      streak(s, 5, 'stale');
      s.stalePieces = 0;
    }
    const name = fact.pc
      ? 'pc'
      : fact.kind === 'mini'
        ? 'mini'
        : fact.kind
          ? fact.type === 'T' && fact.lines === 2
            ? 'tsd'
            : fact.lines
              ? 'spin'
              : 'zero'
          : ['lock', 'single', 'double', 'triple', 'quad'][fact.lines] || 'lines';
    settle(s, fact, name, 'board');
    if (has(s, 'rdh')) {
      while (dugRows(s) < 4) insert(s, garbageRow(s, true));
    }
    if (!fact.lines) rise(s);
    if (fact.lines) s.riseAt = Math.max(s.riseAt, s.frame + s.entryBump);
    if (has(s, 'rms') && fact.lines) {
      s.delay = 70;
      s.delayStart = s.tick;
    } else C.spawn(s);
  }
  function action(s, e) {
    const a = e.action;
    if (a === 'lock') return place(s);
    if (eventNames[a]) {
      const [lines, kind, type] = eventNames[a];
      return settle(s, { lines, kind, type, pc: a === 'pc', col: e.col ?? 4 }, a, 'quick');
    }
    if (a === 'kill') return kill(s, 'quick');
    if (a === 'ally' && mod(s, '2p')) {
      const before = s.difficulty;
      s.allyDown = !s.allyDown;
      if (s.allyDown) s.aloneSince = s.frame;
      else s.difficulty += floor(s) < 6 ? 1 : floor(s) < 10 ? 2 : 3;
      log(
        s,
        s.allyDown ? 'down' : 'revive',
        [['difficulty', before, '+ F', s.difficulty + floor(s)]],
        'quick'
      );
    }
  }
  const schedules = {
    normal: {
      480: ['permanent', 2],
      540: ['receive', 0.25],
      600: ['permanent', 3],
      660: ['receive', 0.25],
      720: ['permanent', 5],
    },
    rex: {
      360: ['scatter', 1],
      420: ['receive', 0.25],
      480: ['permanent', 3],
      540: ['receive', 0.25],
      600: ['permanent', 5],
      660: ['scatter', 2],
      720: ['permanent', 12],
    },
    r2p: {
      60: ['mess', 5],
      90: ['mess', 15],
      120: ['mess', 30],
      150: ['mess', 20],
      180: ['mess', 0],
      210: ['mess', 10],
      240: ['mess', 25],
      270: ['difficulty', 3],
      300: ['mess', 10],
      330: ['permanent', 4],
      360: ['mess', 30],
      390: ['mess', 40],
      420: ['mess', 50],
      450: ['mess', 60],
      480: ['receive', 0.25],
      510: ['noRevive', 1],
      570: ['mess', 20],
      600: ['mess', 10],
      630: ['permanent', 12],
    },
  };
  // Permanent rows in the fatigue tables have individual frame timestamps.
  const rowOffsets = [0, 30, 60, 110, 160, 220, 280, 350, 420, 500, 580, 650];
  function timers(s) {
    if (s.grace > 0 && s.frame - s.hitAt >= parameters(s).interval) {
      s.grace--;
      s.hitAt = s.frame;
      log(s, 'grace', [['grace', s.grace + 1, '− 1', s.grace]]);
    }
    if (s.frame % 15 === 0) {
      const high = s.board.findLastIndex((r) => r.some(Boolean)) + 1 + red(s);
      s.weight = 3 + [10800, 18000, 25200].filter((v) => s.frame >= v).length;
      if (!reversed(s) && !mod(s, 'ex') && high >= 16) s.weight -= 1.5;
      if (['rms', 'rdh', 'ras'].includes(s.mods[0])) s.weight -= Math.min(2.5, 0.5 * dugRows(s));
    }
    const stale = s.frame - s.staleTime;
    if (stale && stale % 1800 === 0) {
      streak(s, 5, 'stale');
      log(s, 'stale', [['streak', s.streak - 5, '+ 5', s.streak]]);
    }
    const stay = s.frame - s.floorSince;
    if (has(s, 'rex') && stay > 3600) s.pressure += 0.005 / 60;
    const item = (schedules[s.mods[0]] || schedules.normal)[s.frame / 60];
    if (item?.[0] === 'permanent') s.solidAt = rowOffsets.slice(0, item[1]).map((offset) => s.frame + offset);
    if (s.solidAt?.[0] === s.frame) {
      s.solidAt.shift();
      insert(s, C.row('#'));
      s.permanent++;
      log(s, 'permanent', [['permanent', s.permanent - 1, '+ 1', s.permanent]]);
    }
    if (!item) return;
    const [key, n] = item;
    s.effects.push(item);
    switch (key) {
      case 'receive':
        s.multiplier += n;
        break;
      case 'mess':
        s.duoMess = n / 100;
        break;
      case 'scatter':
        s.fullScatter = n === 2;
        break;
      case 'difficulty':
        s.difficulty += n;
        break;
      case 'noRevive':
        s.noRevive = true;
        break;
    }
    log(s, 'fatigue', [[key, s.frame / 60 + 's', '→', n]]);
  }

  function stepQP2Frame(s) {
    while (s.windup.length && s.windup[0].at <= s.frame) {
      const part = s.windup.shift(),
        old = red(s);
      addRed(s, part.amount, part.wait);
      log(s, 'windup', [['red', old, '+ ' + part.amount, red(s)]]);
    }
    if (s.rising.length && s.riseAt <= s.frame && !s.frozen) {
      pushGarbage(s, s.rising.shift().row);
      s.riseAt = s.frame + s.entryDelay;
    }
    if (!s.dead && s.delay && --s.delay === 0) C.spawnAfterDelay(s);
    if (!s.dead && s.sim.battle) simulateBattle(s);
    const hits = [];
    let placed = false;
    while (!s.dead && s.pending.length) {
      const e = s.pending.shift();
      if (e.action === 'hit') hits.push(e);
      else {
        if (hits.length) receive(s, hits.splice(0));
        action(s, e);
        if (e.action === 'lock') placed = true;
      }
    }
    if (hits.length) receive(s, hits);
    // Zero gravity freezes both automatic fall and lock delay, including on the ground.
    // Manual drops have already been handled through the input queue.
    if (!s.dead && !placed && !s.zeroGravity) {
      const p = parameters(s);
      if (C.gravity(s, p.g, p.lock)) place(s);
    }
    if (s.dead) return;
    if (s.sim.autoKO) simulateKO(s);
    booster(s);
    timers(s);
  }

  // An event submitted at tick k is consumed on k+1. Immediate edits and raw
  // XP are cursor-ordered at k. Replay runs these exact commands again.
  function submit(s, e) {
    s.cursor++;
    switch (e.action) {
      case 'simulation':
        configureSimulation(s, e);
        break;
      case 'edit': {
        const entries = Object.entries(e.values);
        const steps = entries.map(([k, v]) => [k, s[k], '→', v]);
        Object.assign(s, structuredClone(e.values));
        updateHyper(s);
        log(s, 'edit', steps, 'edit');
        break;
      }
      case 'config':
        s.config = { ...e.config };
        log(
          s,
          'config',
          Object.entries(e.config).map(([k, v]) => [k, '', '→', v]),
          'edit'
        );
        break;
      case 'xp':
        s.xp += e.amount;
        log(s, 'xp', [['xp', s.xp - e.amount, '+ ' + e.amount, s.xp]], 'quick');
        break;
      case 'addB2b': {
        if (has(s, 'rdh')) break;
        const { b2b, surge } = s;
        setB2B(s, Math.max(0, b2b) + e.amount);
        log(
          s,
          'addB2b',
          [
            ['b2b', b2b, '→', s.b2b],
            ['surge', surge, '→', s.surge],
          ],
          'quick'
        );
        break;
      }
      case 'paint':
        s.board[e.y][e.x] = e.cell;
        if (s.placedAt) s.placedAt[e.y][e.x] = e.cell ? s.tick : '';
        log(s, 'paint', [['board', e.x + 1, e.y + 1, e.cell || '·']], 'edit');
        break;
      case 'release':
        s.keys = {};
        s.dir = 0;
        for (const key of new Set(s.edges.filter((v) => v.action === 'key').map((v) => v.key)))
          s.edges.push({ action: 'key', key, down: false });
        break;
      case 'continue':
        s.board = C.board();
        if (s.placedAt) s.placedAt = C.board();
        s.delay = 0;
        s.dead = false;
        s.lastPlacementCleared = false;
        s.frozen = false;
        s.pending = s.pending.filter((v) => v.action !== 'lock');
        if (!s.piece) C.spawn(s);
        log(s, 'continue');
        break;
      default:
        s.edges.push({ ...e, sequence: s.cursor });
    }
  }
  function stepTick(s) {
    if (s.dead) return;
    s.tick++;
    if (s.tick % 10 === 0) s.frame++;
    for (const e of s.edges) {
      if (e.action === 'key') {
        C.edge(s, e.key, e.down);
        log(s, e.key, [['tick', s.tick, e.down ? '↓' : '↑', e.sequence]], 'input');
        if (s.dead) break;
      } else s.pending.push(e);
    }
    s.edges.length = 0;
    if (!s.dead) {
      C.repeat(s);
      if (s.tick % 10 === 0) stepQP2Frame(s);
    }
    if (s.dead) log(s, 'dead');
  }
  function advance(s, n) {
    for (let i = 0; i < n && !s.dead; i++) stepTick(s);
  }
  return {
    create,
    submit,
    stepTick,
    advance,
    parameters,
    red,
    redSegments,
    cellAlpha,
    simLimits,
    incomingRate,
    banked,
    koThreshold,
    drain,
    climb,
    floor,
    mod,
    updateHyper,
    eventNames,
  };
};
