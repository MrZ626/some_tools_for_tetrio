globalThis.QP2Session = (() => {
  'use strict';
  const defaults = {
    ...QPControls.defaults,
    ghost: true,
    previews: 5,
    precision: 3,
    limit: 150,
    bindings: {
      left: 'ArrowLeft',
      right: 'ArrowRight',
      soft: 'ArrowDown',
      hard: 'Space',
      cw: 'ArrowUp',
      ccw: 'KeyZ',
      half: 'KeyA',
      hold: 'KeyC',
      pause: 'KeyP',
      step: 'Period',
    },
  };
  const storeKey = 'qp2.lab.settings.v1';
  function validate(raw) {
    const p = structuredClone(defaults);
    for (const [key, min, max] of [
      ['das', 0, 500],
      ['arr', 0, 200],
      ['soft', 0, 200],
      ['previews', 0, 6],
      ['precision', 1, 6],
      ['limit', 20, 1000],
    ]) {
      const x = raw?.[key];
      if (Number.isInteger(x) && x >= min && x <= max) p[key] = x;
    }
    if (typeof raw?.ghost === 'boolean') p.ghost = raw.ghost;
    if (['last', 'neutral'].includes(raw?.conflict)) p.conflict = raw.conflict;
    if (raw?.bindings) {
      const keys = Object.keys(p.bindings);
      const values = keys.map((k) => raw.bindings[k] ?? p.bindings[k]);
      if (
        new Set(values).size === keys.length &&
        values.every(
          (v) =>
            typeof v === 'string' &&
            /^[A-Za-z][A-Za-z0-9]{1,30}$/.test(v) &&
            !['Escape', 'Tab', 'Unidentified'].includes(v)
        )
      ) {
        keys.forEach((k, i) => (p.bindings[k] = values[i]));
      }
    }
    return p;
  }
  const handling = ({ das, arr, soft, conflict }) => ({ das, arr, soft, conflict });
  class Session {
    constructor(engine) {
      this.engine = engine;
      this.slots = new Map();
      this.speed = 1;
      this.running = false;
      this.persistent = true;
      this.serial = 0;
      this.preferences = validate();
      try {
        this.preferences = validate(JSON.parse(localStorage.getItem(storeKey)));
      } catch {
        this.persistent = false;
      }
      this.reset();
    }
    reset(options = {}) {
      this.pause();
      this.s = this.engine.create({
        sim: this.s?.sim,
        ...options,
        config: handling(this.preferences),
        limit: this.preferences.limit,
      });
      this.active = false;
      this.dirty = false;
      this.events = [];
      this.runId = ++this.serial;
      this.replay = null;
    }
    get canChangeMods() {
      return !this.active && !this.s.dead && !this.replay;
    }
    changeMods(mods) {
      if (!this.canChangeMods) return;
      const { seed, zeroGravity } = this.s;
      this.reset({ mods, seed, zeroGravity });
    }
    settings(options) {
      this.preferences = validate(options);
      try {
        localStorage.setItem(storeKey, JSON.stringify(this.preferences));
        this.persistent = true;
      } catch {
        this.persistent = false;
      }
      this.s.limit = this.preferences.limit;
      this.s.log = this.s.log.slice(-this.s.limit);
      const config = handling(this.preferences);
      if (Object.keys(config).some((k) => config[k] !== this.s.config[k]))
        this.command({ action: 'config', config });
    }
    command(event) {
      if (this.replay) return;
      const input = structuredClone(event);
      this.events.push({ tick: this.s.tick, input });
      this.engine.submit(this.s, input);
      this.dirty = true;
    }
    play() {
      if (this.s.dead) return;
      this.running = true;
      this.active = true;
      this.resetClock();
    }
    resetClock() {
      this.last = null;
      this.budget = 0;
    }
    pause() {
      this.running = false;
      this.resetClock();
      if (
        this.s &&
        !this.replay &&
        (Object.keys(this.s.keys).length || this.s.edges.some((e) => e.action === 'key'))
      )
        this.command({ action: 'release' });
    }
    pump(now) {
      if (!this.running) return;
      if (this.last !== null) this.budget += Math.max(0, now - this.last) * 0.6 * this.speed;
      this.last = Math.max(now, this.last ?? now);
      const count = Math.min(600, Math.floor(this.budget + 1e-8));
      this.budget -= count;
      if (count) this.advance(count);
    }
    advance(ticks) {
      this.active = true;
      this.dirty = true;
      if (!this.replay) this.engine.advance(this.s, ticks);
      else {
        for (let i = 0; i < ticks && this.replay; i++) {
          this.engine.stepTick(this.s);
          this.replayInputs();
        }
      }
      if (this.s.dead) this.pause();
    }
    step(frames = 1) {
      this.advance(frames * 10 - (this.s.tick % 10));
    }
    xp(amount) {
      this.command({ action: 'xp', amount });
      this.step();
      // This boundary was simulated explicitly. Don't also spend wall time on it.
      this.resetClock();
    }
    save(name) {
      this.slots.set(name, { state: structuredClone(this.s), id: this.runId, events: this.events.slice() });
      this.dirty = false;
    }
    load(name) {
      const slot = this.slots.get(name);
      this.running = false;
      this.resetClock();
      this.replay = null;
      this.s = structuredClone(slot.state);
      this.s.limit = this.preferences.limit;
      this.runId = slot.id;
      this.events = slot.events.slice();
      this.active = true;
      this.dirty = false;
    }
    // Immutable input records are shared by the prefix of each branch.
    canReplay(name) {
      const slot = this.slots.get(name);
      return (
        slot &&
        slot.id === this.runId &&
        slot.state.tick <= this.s.tick &&
        slot.events.every((v, i) => this.events[i] === v)
      );
    }
    replayFrom(name) {
      if (!this.canReplay(name)) return;
      const replay = { events: this.events, end: this.s.tick };
      this.load(name);
      this.replay = replay;
      this.play();
      this.replayInputs();
    }
    replayInputs() {
      const { events, end } = this.replay;
      while (events[this.s.cursor]?.tick === this.s.tick) {
        const record = events[this.s.cursor];
        this.events.push(record);
        this.engine.submit(this.s, record.input);
      }
      if (this.s.tick >= end || this.s.dead) {
        this.running = false;
        this.replay = null;
        this.resetClock();
      }
    }
  }
  return { Session, defaults, validate, storeKey };
})();
