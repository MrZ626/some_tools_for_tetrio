'use strict';
// Lazy view adapter. All listeners and animation work belong to one mounted panel.
globalThis.createQP2Lab = ({
  t,
  floors,
  hyperEntryRank,
  levelColor,
  modIcon,
  modLabel,
  modName,
  boosterArt,
  boostFillPolygon,
  createTowerView,
  syncMusic,
}) => {
  const R = QP2Rules(floors, hyperEntryRank),
    C = QPControls;
  const session = new QP2Session.Session(R);
  const codes = ['ex', 'nh', 'ms', 'gv', 'vl', 'dh', 'in', 'as', '2p'];
  const colors = {
    I: '#59dcea',
    5: '#40edcf',
    J: '#688cff',
    L: '#ff993c',
    O: '#ffda46',
    S: '#7fd055',
    T: '#c68aff',
    Z: '#f85b6c',
    G: '#9296a8',
    '#': '#564b58',
  };
  const names = {
    new: '新实验|New run',
    reset: '重置|Reset',
    play: '开始|Start',
    run: '运行中|Running',
    pause: '暂停|Pause',
    paused: '已暂停|Paused',
    ready: '未开局|Ready',
    resume: '继续|Resume',
    dead: '已死亡|Top out',
    continue: '清场继续|Clear field',
    tick: '子帧|Tick',
    step: '下一帧|Step',
    research: '研究模式|Research mode',
    zeroGravity: '0 重力|Zero gravity',
    simulation: '模拟设置|Simulation',
    battle: '模拟对战|Simulate battle',
    rpm: '平均 RPM|Base RPM',
    stability: '稳定性 (%)|Stability (%)',
    batchSize: '每组上限|Batch size',
    wave: '敌方出手|Enemy wave',
    enemyBank: '敌方蓄攻|Stored',
    enemySent: '累计发来|Sent total',
    autoKO: '模拟击杀|Simulate KOs',
    koCharge: '击杀蓄力|KO charge',
    koDelay: '击杀延迟|KO delay',
    koRisk: '蓄力减半|Charge halved',
    koDifficulty: '击杀难度 (%)|KO difficulty (%)',
    koBuffer: '待结算击杀|Queued KOs',
    koCount: '模拟击杀数|Simulated KOs',
    quick: '快捷事件|Quick events',
    board: '场地|Board',
    system: '规则|Rules',
    input: '按键|Key',
    left: '左移|Left',
    right: '右移|Right',
    soft: '软降|Soft drop',
    hard: '硬降|Hard drop',
    cw: '顺时针|Clockwise',
    ccw: '逆时针|Counterclockwise',
    half: '180°|180°',
    hold: '暂存|Hold',
    single: '消一|Single',
    double: '消二|Double',
    triple: '消三|Triple',
    quad: '消四|Quad',
    tsd: 'TSD|TSD',
    mini: 'Mini|Mini',
    pc: '全消|PC',
    zero: 'Spin 0|Spin 0',
    spin: '旋转|Spin',
    kill: '击杀|KO',
    ally: '队友|Ally',
    down: '队友失能|Disable ally',
    revive: '复活队友|Revive ally',
    difficulty: '复活难度|Revive tier',
    noRevive: '禁用复活|No revives',
    backfire: '反击|Backfire',
    config: '设置|Settings',
    save: '保存|Save',
    load: '读档|Load',
    replay: '回放|Replay',
    cancelBtn: '取消|Cancel',
    seed: '种子|Seed',
    mods: '模组|Mods',
    edit: '编辑状态|Edit state',
    paint: '编辑场地|Paint',
    current: '当前块|Piece',
    height: '高度|Altitude',
    rank: '浮点等级|Rank',
    xp: '原始经验|Raw XP',
    drain: '经验流失|XP drain',
    bonus: '待释放高度|Buffered',
    fatigue: '疲劳|Fatigue',
    promote: '升级|Promoted',
    demote: '降级|Demoted',
    booster: '推进器|Booster',
    grace: '受击保护|Grace',
    weight: '受击权重|Weight',
    interval: '衰减倒计时|Decay in',
    hit: '受击|Hit',
    receive: '受击倍率|Incoming',
    red: '红条|Pending',
    windup: '多段攻击|Windup',
    streak: '连续抵消|Cancel streak',
    penalty: '抵消惩罚|Penalty',
    wait: '等待时间|Wait',
    lines: '消行|Lines',
    base: '基础|Base',
    raw: '攻击|Attack',
    cancel: '抵消|Cancel',
    send: '发送|Send',
    out: '对外|Out',
    b2b: 'B2B|B2B',
    combo: 'Combo|Combo',
    surge: 'Surge|Surge',
    mess: '混乱度|Messiness',
    favor: '易挖度|Favor',
    center: '垃圾集中|Center',
    lock: '锁定|Lock',
    dig: '挖掘|Dig',
    rise: '上涨|Rise',
    stale: '超时|Stale',
    column: '换列|Column',
    stack: '重复堆叠|Stack',
    scatter: '全散|Scatter',
    permanent: '实心行|Solid rows',
    rng: '随机状态|RNG',
    next: '后续序列|Next',
    piece: '当前块|Piece',
    das: '移动延迟|DAS',
    arr: '移动间隔|ARR',
    conflict: '方向冲突|Conflict',
    neutral: '抵消|Neutral',
    last: '后按优先|Last pressed',
    lockedUntil: '保护截止帧|Protected until',
    limit: '日志上限|Log limit',
    precision: '小数位|Decimals',
    previews: '等大预览数量|Full-size previews',
    ghost: '影子|Ghost',
    addB2b: '长按增加 B2B|Hold to increase B2B',
    release: '释放|Release',
    on: '开|On',
    off: '关|Off',
    start: '局内时间|Run time',
    frame: '帧|Frame',
  };
  const L = (k) => (names[k] ? t(...names[k].split('|').reverse()) : k);
  const escape = (v) =>
    String(v)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const keycap = (k) =>
    ({ ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Space', Period: '.' })[k] ||
    k.replace(/^Key/, '');
  const fmt = (v, d = session.preferences.precision) => {
    if (typeof v === 'boolean') return L(v ? 'on' : 'off');
    if (typeof v !== 'number') return typeof v === 'object' ? JSON.stringify(v) : String(v);
    if (!Number.isFinite(v)) return String(v);
    return Math.abs(v) >= 1e7 ? v.toExponential(3) : String(Number(v.toFixed(d)));
  };
  const time = (s) =>
    [Math.floor(s.frame / 3600), Math.floor(s.frame / 60) % 60]
      .map((v) => String(v).padStart(2, '0'))
      .join(':') +
    '.' +
    String(Math.floor((s.tick % 600) / 6)).padStart(2, '0');
  const modList = (s) => s.mods.map(modLabel).join(' + ') || t('Standard', '标准');
  const btn = (id, label, cls = '') =>
    `<button type="button" data-do="${id}" class="${cls}">${label}</button>`;
  const out = (k) => `<b data-value="${k}">—</b>`;
  const meter = (k, label = L(k)) => `<div><span>${label}</span>${out(k)}</div>`;
  const number = (id, value, min, max, step = 1) =>
    `<input type="number" name="${id}" value="${value}" min="${min}" max="${max}" step="${step}" required>`;
  const toggle = (key, hint) =>
    `<button type="button" data-do="${key}" role="switch" aria-checked="false" aria-describedby="lab-${hint}">${L(key)}<i aria-hidden="true"></i></button>`;
  const simInput = (key) => `<label>${L(key)}${number(key, session.s.sim[key], ...R.simLimits[key])}</label>`;
  const rngName = (key) => L({ bag: 'next', hole: 'board', round: 'raw' }[key] || key);
  const steps = [0.1, 0.25, 0.5, 1, 2, 4, 8, 16];
  let panel,
    abort,
    drawTower,
    raf,
    dialog,
    charging,
    reverse = false,
    painting = false,
    brush = 'G',
    musicKey = '';
  const cursor = { x: 4, y: 0 };
  let logs,
    displayCount = 20,
    reading,
    paintPointer,
    breakFrame = 0,
    batching = false;
  const $ = (q) => panel.querySelector(q);
  const el = (id) => $('#lab-' + id);
  const control = (id) => $('[data-do="' + id + '"]');
  const listen = (node, event, handler) => node.addEventListener(event, handler, { signal: abort.signal });
  const set = (node, str) => {
    if (node.textContent !== String(str)) node.textContent = str;
  };
  const warn = (text) => {
    el('notice').textContent = text;
  };
  const confirmChange = () =>
    !session.dirty || confirm(t('Replace the unsaved experiment?', '替换尚未保存的实验？'));
  function markup() {
    return `<div class="lab-bar">
      <div class="lab-time"><strong id="lab-status" role="status"></strong>${out('clock')}<span>${L('frame')} ${out('frame')}</span></div>
      <div class="lab-transport">
        ${btn('play', '▶ ' + L('play'), 'primary')}${btn('tick', '+0.1f')}${btn('step', '+1f')}${btn('second', '+1s')}
        <select id="lab-speed" aria-label="${t('Playback speed', '播放速度')}">${steps.map((v) => `<option value="${v}" ${session.speed === v ? 'selected' : ''}>${v}×</option>`).join('')}</select>
      </div>
      <div class="lab-tools">${btn('new', '＋ ' + L('new'))}${btn('reset', L('reset'))}${btn('settings', '⚙ ' + L('config'))}</div>
    </div>
    <p id="lab-notice" role="status"></p>
    <div class="lab-layout">
      <div class="lab-readings">
        <div class="lab-box lab-sim">
          ${toggle('battle', 'battle-hint')}
          <div class="lab-options">${['rpm', 'stability', 'batchSize'].map(simInput).join('')}</div>
          <p id="lab-battle-hint">${t('Live RPM = base RPM × weight ÷ 3. At 100% stability, waves arrive every 3 s.', '实际 RPM = 平均 RPM × 权重 ÷ 3。稳定性 100% 时每 3 秒一波。')}</p>
          <div class="lab-pairs lab-live">
            ${meter('rate', t('Live RPM', '实际 RPM'))}${meter('waveIn', t('Next wave', '下次出手'))}
            ${meter('enemyBank')}${meter('enemySent')}
          </div>
          <div class="lab-section">${toggle('autoKO', 'ko-hint')}</div>
          <div class="lab-row lab-risk">${simInput('koDifficulty')}<span>${t('Chance to halve charge each second', '每秒蓄力减半概率')}</span></div>
          <p id="lab-ko-hint">${t('Sent attacks build charge. Above 26, spend 26 for a KO in 0.62–2.6 s.', '发送攻击累积蓄力。超过 26 后扣除 26，延迟 0.62–2.6 秒击杀。')}</p>
          <div class="lab-row lab-charge"><span>${L('koCharge')}</span><div class="lab-meter"><i></i></div>${out('koCharge')}</div>
          <div class="lab-pairs">${meter('koBuffer')}${meter('koCount')}</div>
        </div>
        <div class="lab-box lab-stats">
          <div class="lab-row"><strong>${t('Incoming damage', '受击与保护')}</strong>${out('receive')}</div>
          <div class="lab-pairs">${meter('weight')}${meter('interval')}</div>
          <div class="lab-row"><span>${L('grace')}</span><div class="lab-meter"><i></i></div>${out('grace')}</div>
          <div class="lab-pairs lab-section">${meter('streak')}${meter('penalty')}${meter('reason', t('Last change', '最近变化'))}${meter('wait')}
            ${meter('mess', 'X / Y')}${meter('favor')}${meter('center')}${meter('dig')}</div>
        </div>
      </div>
      <div class="lab-center">
        <div class="lab-box lab-stage">
          <div class="tower-view" aria-hidden="true"></div>
          <svg class="lab-pause" viewBox="0 0 500 500" aria-hidden="true">
            <circle cx="250" cy="250" r="42" fill="#080a10" fill-opacity=".4"/>
            <g fill="white" opacity=".68">
              <rect x="232" y="228" width="12" height="44" rx="3"/>
              <rect x="256" y="228" width="12" height="44" rx="3"/>
            </g>
          </svg>
          <div class="lab-row lab-floor"><strong id="lab-floor"></strong>
            <span id="lab-blighted" role="status" hidden>BLIGHTED</span>${out('special')}
            <div id="lab-active-mods" role="img" hidden></div>
          </div>
          <div class="lab-field">
            <div class="lab-rail">
              <span class="lab-caption">HOLD</span>
              <div class="lab-hold-slot">
                <canvas id="lab-hold" width="250" height="130" role="img"></canvas>
                <span id="lab-hold-state"></span>
              </div>
              <div class="lab-history">
                <div>${out('lastResult')}</div>
                <div>${out('combo')} combo</div>
                <div>B2B x ${out('b2b')}</div>
                <div class="lab-surge">
                  <svg viewBox="-256 -256 512 512" aria-hidden="true">
                    ${[0, 30, 60].map((angle) => `<polygon points="180,0 0,180 -180,0 0,-180" transform="rotate(${angle})"/>`).join('')}
                  </svg>
                  <span class="lab-sr">Surge </span>${out('surge')}
                </div>
              </div>
            </div>
            <div class="lab-well">
              <div id="lab-danger" role="meter" aria-label="${L('red')}" aria-valuemin="0"></div>
              <div id="lab-grace" role="meter" aria-label="${L('grace')}" aria-valuemin="0" aria-valuemax="18"></div>
              <div id="lab-streak" role="meter" aria-label="${L('streak')}" aria-valuemin="0" aria-valuemax="60"><i></i><i></i><i></i></div>
              <div id="lab-board" tabindex="0" role="img" aria-describedby="lab-help">
                <canvas id="lab-blocks" width="500" height="1150" aria-hidden="true"></canvas>
              </div>
              <span id="lab-help" class="lab-sr"></span>
            </div>
            <div class="lab-mods" role="group" aria-label="${L('mods')}">
              <div class="lab-switch">${btn('normal', t('Upright', '正位'))}${btn('reverse', t('Reversed', '逆位'))}</div>
              <div id="lab-modgrid"></div>
              <div class="lab-row"><span id="lab-selected"></span>${btn('clearMods', t('Clear', '清除'), 'plain')}</div>
            </div>
            <div class="lab-rail">
              <span class="lab-caption">NEXT</span>
              <canvas id="lab-next" width="250" height="620" role="img"></canvas>
              <canvas id="lab-extra" width="250" height="280" role="img"></canvas>
            </div>
          </div>
          <div class="lab-alt">
            ${boosterArt()}
            <div class="lab-row">${out('level')}<span>XP　${out('xp')}</span></div>
          </div>
        </div>
        <div class="lab-box lab-counts">${['base', 'raw', 'cancel', 'send', 'out'].map((k) => meter(k)).join('')}</div>
        <div class="lab-box lab-stats lab-booster">
          <div class="lab-row"><strong>${L('booster')}</strong>${out('mult')}</div>
          <div class="lab-pairs">${meter('climb', t('Climb', '自动爬升'))}${meter('bonus')}
            ${meter('drain')}${meter('shield', t('XP lock', '经验保护'))}
            ${meter('fatigue', t('Promo fatigue', '升级疲劳'))}${meter('change', t('Rank change', '等级变化'))}</div>
        </div>
      </div>
      <div class="lab-events">
        <div class="lab-box lab-quick">
          <div class="lab-row"><strong>${L('quick')}</strong>${out('pending')}</div>
          <div class="lab-grid">${Object.keys(R.eventNames)
            .map((k) => btn(k, L(k)))
            .join('')}</div>
          <div class="lab-row lab-actions">${btn('kill', L('kill'))}${btn('ally', L('down'))}</div>
          <div class="lab-row lab-actions">${btn('addB2b', L('addB2b'))}</div>
          <p id="lab-duo"></p>
          <div class="lab-row lab-section"><strong>Windup</strong>${out('windup')}</div>
          <div class="lab-row lab-hit">
            <label>${t('Attack', '攻击量')}${number('damage', 11, 1, 100000)}</label>
            <label>${t('Attacker (m)', '对方高度 (m)')}${number('attacker', 0, 0, 1000000, 'any')}</label>
            ${btn('hit', L('hit'), 'danger')}
          </div>
          <div id="lab-queue"></div>
          <div class="lab-row lab-red"><span>${L('red')}</span>${out('red')}</div>
        </div>
        <div class="lab-box lab-tools-board">
          <div class="lab-row"><strong>${L('board')}</strong><span>${L('seed')} ${out('seed')}</span></div>
          <div class="lab-row lab-physics"><span>${t('Gravity', '重力')} ${out('g')}</span><span>${L('lock')} ${out('lock')}</span></div>
          ${toggle('research', 'research-hint')}
          <p id="lab-research-hint">${t('Show more previews and the rotation center. Disable gravity and auto-lock.', '显示拓展 NEXT 和旋转中心，关闭重力和自动锁定。')}</p>
          <div class="lab-row lab-actions">${btn('edit', L('edit'))}${btn('paint', L('paint'))}</div>
          <div id="lab-paint" hidden></div>
        </div>
      </div>
    </div>
    <div class="lab-box lab-bottom">
      <div class="lab-row"><strong>${t('Snapshots', '实验快照')}</strong><span>${t('Cleared on refresh', '刷新页面后清空')}</span></div>
      <div class="lab-row lab-save"><input id="lab-slot" maxlength="36" aria-label="${t('Slot name', '栏位名')}" placeholder="${t('Slot name', '栏位名')}">${btn('save', L('save'))}
        <select id="lab-slots" aria-label="${t('Snapshots', '实验快照')}"></select>${btn('load', L('load'))}${btn('replay', L('replay'))}</div>
      <div id="lab-slotinfo"></div>
    </div>
    <details class="lab-box lab-bottom" open>
      <summary>${t('State & frame inspection', '内部变量与逐帧检查')}</summary>
      <div id="lab-inspect"></div>
      <div class="lab-row lab-advance"><label>${t('Frames', '步进帧数')} ${number('frames', 60, 1, 36000)}</label>${btn('advance', t('Advance', '步进'))}
        <label>${t('Stop at frame (0 = off)', '断点帧（0 关闭）')} ${number('stop', breakFrame, 0, 99999999)}</label></div>
    </details>
    <div class="lab-box lab-bottom">
      <div class="lab-row"><strong>${t('Event log', '帧级事件记录')}</strong>${out('range')}</div>
      <div id="lab-log"></div>${btn('more', t('Show older entries', '显示更早记录'), 'plain')}
    </div>
    <p class="lab-note">${t('Local simulation. No server targeting. Consecutive hits in a frame use one attacker. PC represents a double. Select a log entry for calculations.', '本地模拟，不推测服务器目标分配。同帧连续受击按同一攻击者合并。快捷全消按消二计算。点开日志可查看结算过程。')}</p>
    <dialog id="lab-dialog" aria-labelledby="lab-title"></dialog>`;
  }
  function drawBlock(ctx, x, y, size, cell, ghost = false) {
    const color = colors[cell] || '#f9b35d';
    ctx.fillStyle = ghost ? color + '22' : color;
    ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
    if (ghost) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, size - 4, size - 4);
    } else {
      ctx.fillStyle = '#fff4';
      ctx.fillRect(x + 2, y + 1, size - 4, size * 0.1);
      ctx.fillStyle = '#0003';
      ctx.fillRect(x + 2, y + size * 0.87, size - 4, size * 0.1);
      if (typeof cell === 'number') {
        ctx.font = 'bold 27px system-ui';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#431f0a';
        ctx.fillText(cell, x + size / 2, y + size * 0.7);
      }
    }
  }
  // A regular preview canvas is five cells across, exactly half the well.
  // Cache its piece list so normal playback need not repaint unchanged previews.
  function preview(canvas, list, label, small = false) {
    const key = list.join('');
    if (canvas.dataset.pieces === key) return;
    canvas.dataset.pieces = key;
    canvas.setAttribute('aria-label', label + ' · ' + (list.filter(Boolean).join(' ') || t('Empty', '空')));
    const pitch = small ? 56 : 124;
    const w = small ? 23 : 50;
    canvas.hidden = list.length === 0;
    canvas.height = pitch * list.length;
    if (canvas.hidden) return;
    const ctx = canvas.getContext('2d');
    list.forEach((type, i) => {
      if (!type) return;
      const pts = C.cells({ type, rot: 0, x: 0, y: 0 });
      const xs = pts.map(([x]) => x),
        ys = pts.map(([, y]) => y);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      for (const [x, y] of pts)
        drawBlock(ctx, 125 + (x - cx - 0.5) * w, (i + 0.5) * pitch + (cy - y - 0.5) * w, w, type);
    });
  }
  function lastResult(result) {
    if (!result) return '';
    const { pc, lines, type, kind } = result;
    const clear = L(['', 'single', 'double', 'triple', 'quad'][lines]) || t(lines + ' lines', '消' + lines);
    if (pc) return L('pc') + ' · ' + lines;
    if (!kind) return clear;
    if (type === 'T' && lines === 2 && kind === 'spin') return 'TSD';
    return type + ' ' + L(kind) + ' ' + lines;
  }
  function drawHistory(s) {
    reading.lastResult.parentElement.hidden = !s.lastResult;
    for (const k of ['combo', 'b2b', 'surge']) reading[k].parentElement.hidden = s[k] <= 0;
    if (s.surge <= 0) return;
    const badge = reading.surge.parentElement;
    const n = s.surge;
    const reversed = s.mods.includes('ras');
    // Full-saturation HSV at value 1 is HSL at lightness 0.5.
    const hue = reversed
      ? 0.76 + (0.926 - 0.76) * Math.max(0, Math.min(1, (n - 4) / 22))
      : 26 / (n + 22) + 1.3;
    const lightness = reversed ? 0.5 : Math.min(1, (n + 260) / 680);
    const alpha = reversed ? 0.16 : n < 8 ? 0.26 : 1;
    badge.style.setProperty('--surge-color', `hsl(${hue}turn 100% ${lightness * 100}%)`);
    badge.style.setProperty('--surge-alpha', alpha * 0.62);
    badge.style.setProperty('--surge-angle', (s.tick / 600) * 2.6 + 'rad');
  }
  function drawMeters(s) {
    const bar = el('danger');
    const red = R.red(s);
    const groups = R.redSegments(s);
    const signature = [s.rows, ...groups].join(',');
    if (bar.dataset.groups !== signature) {
      bar.dataset.groups = signature;
      let left = s.rows;
      const parts = [];
      for (const n of groups) {
        const rows = Math.min(left, n);
        parts.push(`<i style="height:${(100 * rows) / s.rows}%"></i>`);
        left -= rows;
        if (!left) break;
      }
      bar.innerHTML = parts.join('');
      bar.style.height = s.rows * 5 + '%';
      bar.style.setProperty('--row-height', 100 / s.rows + '%');
      bar.setAttribute('aria-valuemax', s.rows);
      bar.setAttribute('aria-valuenow', Math.min(red, s.rows));
      const desc =
        t(red + ' pending lines', '待上涨 ' + red + ' 行') +
        (groups.length > 1 ? ' · ' + groups.join(' + ') : '');
      bar.setAttribute('aria-valuetext', desc);
      bar.title = desc;
    }
    const grace = el('grace'),
      streak = el('streak');
    const fill = (node, count) => node.style.setProperty('--fill', count * 5 + '%');
    fill(grace, s.grace);
    for (const [i, node] of [...streak.children].entries()) {
      const count = Math.max(0, Math.min(20, s.streak - i * 20));
      node.hidden = i > 0 && !count;
      fill(node, count);
    }
    for (const [key, node, limit] of [
      ['grace', grace, 18],
      ['streak', streak, 60],
    ]) {
      node.setAttribute('aria-valuenow', Math.min(limit, s[key]));
      node.setAttribute('aria-valuetext', s[key]);
      node.title = L(key) + ' · ' + s[key];
    }
  }
  function redSummary(s) {
    const parts = [];
    for (let i = 0; i < s.garbage.length;) {
      const { amount, due } = s.garbage[i];
      const wait = Math.max(0, due - s.frame);
      let count = 1;
      while (
        s.garbage[i + count]?.amount === amount &&
        Math.max(0, s.garbage[i + count].due - s.frame) === wait
      )
        count++;
      parts.push(amount + (count > 1 ? '×' + count : '') + '@' + wait + 'f');
      i += count;
    }
    return R.red(s) + (parts.length ? ' · ' + parts.join(' ') : '');
  }
  function draw(s) {
    const field = el('board'),
      canvas = el('blocks'),
      ctx = canvas.getContext('2d');
    // The transparent part of the canvas extends above the playable field.
    // Reserve room for a vertical I5 and grow further for kicks or high stacks.
    const active = s.piece ? C.cells(s.piece) : [];
    const stack = s.board.findLastIndex((row) => row.some(Boolean)) + 1;
    const top = Math.max(s.rows + 3, stack, ...active.map(([, y]) => y + 1));
    const offset = (top - s.rows) * 50;
    if (canvas.height !== top * 50) canvas.height = top * 50;
    field.style.aspectRatio = '10 / ' + s.rows;
    field.parentElement.style.marginTop = Math.max(0, top - 20) * 10 + '%';
    ctx.setTransform(1, 0, 0, 1, 0, offset);
    ctx.clearRect(0, -offset, 500, canvas.height);
    ctx.fillStyle = '#fff1';
    for (let x = 1; x < 10; x++) ctx.fillRect(x * 50, 0, 1, s.rows * 50);
    for (let y = 1; y < s.rows; y++) ctx.fillRect(0, y * 50, 500, 1);
    field.classList.toggle('blighted', s.blighted);
    el('blighted').hidden = !s.blighted;
    let depth = 0;
    for (let y = stack - 1; y >= 0; y--) {
      const r = s.board[y];
      if (r.includes('G')) depth++;
      r.forEach((c, x) => {
        if (!c) return;
        const alpha = painting ? 1 : R.cellAlpha(s, x, y, depth);
        if (!alpha) return;
        ctx.globalAlpha = alpha;
        drawBlock(ctx, x * 50, (s.rows - y - 1) * 50, 50, c);
      });
    }
    ctx.globalAlpha = 1;
    if (s.piece) {
      const piece = (cells, ghost) =>
        cells.forEach(([x, y]) => drawBlock(ctx, x * 50, (s.rows - y - 1) * 50, 50, s.piece.type, ghost));
      if (session.preferences.ghost && !s.mods.includes('rnh')) piece(C.cells(C.landing(s)), true);
      piece(active, false);
      if (s.zeroGravity) {
        const [cx, cy] = C.pivot(s.piece);
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx * 50 - 2.5, (s.rows - cy) * 50 - 2.5, 5, 5);
      }
    }
    const noHold = R.mod(s, 'nh');
    preview(el('hold'), [noHold ? '' : s.hold], L('hold'));
    el('hold').classList.toggle('used', s.held);
    set(el('hold-state'), noHold ? t('Off', '禁用') : s.hold ? '' : '—');
    const count = session.preferences.previews;
    const extra = s.zeroGravity ? (count === 6 ? 3 : 5) : 0;
    const next = C.previewNext(s, count ? count + extra : 0);
    preview(el('next'), next.slice(0, count), L('next'));
    preview(el('extra'), next.slice(count), t('Further pieces', '后续预览'), true);
    drawHistory(s);
    drawMeters(s);
    const piece = s.piece;
    if (painting) {
      const { x, y } = cursor;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4;
      ctx.strokeRect(x * 50 + 3, (s.rows - y - 1) * 50 + 3, 44, 44);
      const content = s.board[y][x] || t('Empty', '空');
      set(
        el('cursor'),
        t(`Column ${x + 1}, row ${y + 1}`, `第 ${x + 1} 列，第 ${y + 1} 行`) + ' · ' + content
      );
      field.setAttribute('aria-label', L('paint'));
    } else {
      const position = piece ? `${piece.type} · x${piece.x} y${piece.y} R${piece.rot}` : '—';
      field.setAttribute(
        'aria-label',
        L('board') + ' · 10 × ' + s.rows + ' · ' + L('current') + ' ' + position
      );
    }
  }

  function renderMods() {
    const s = session.s;
    control('normal').setAttribute('aria-pressed', !reverse);
    control('reverse').setAttribute('aria-pressed', reverse);
    el('modgrid').innerHTML = codes
      .map((code) => {
        const key = (reverse ? 'r' : '') + code,
          name = modName(key);
        return `<button type="button" data-mod="${key}" aria-pressed="${s.mods.includes(key)}" aria-label="${modLabel(key)} · ${escape(name)}">${modIcon(key)}${modLabel(key)}</button>`;
      })
      .join('');
    set(el('selected'), modList(s));
    const icons = el('active-mods');
    icons.innerHTML = s.mods.map(modIcon).join('');
    icons.setAttribute('aria-label', modList(s));
    icons.title = s.mods.map(modName).join(' · ');
    updateModLock();
  }
  function updateModLock() {
    const locked = !session.canChangeMods;
    for (const b of panel.querySelectorAll('.lab-mods button')) b.disabled = locked;
  }
  function renderKeyHelp() {
    const bindings = session.preferences.bindings;
    set(
      el('help'),
      Object.entries(bindings)
        .map(([k, v]) => L(k) + ' ' + keycap(v))
        .join(' · ')
    );
  }
  function renderSlots(selected) {
    el('slots').innerHTML = [...session.slots.keys()]
      .map((name) => `<option>${escape(name)}</option>`)
      .join('');
    if (selected) el('slots').value = selected;
    slotInfo();
  }
  function slotInfo() {
    const name = el('slots').value,
      state = session.slots.get(name)?.state;
    control('load').disabled = !state;
    control('replay').disabled = !session.canReplay(name);
    set(
      el('slotinfo'),
      state
        ? `${L('frame')} ${state.frame}.${state.tick % 10}　${time(state)}　${fmt(state.height)} m　Lv.${fmt(state.rank)}　${modList(state)}`
        : t(
            'Save a starting point, then replay the inputs since that snapshot.',
            '先保存起点，再回放从该快照开始的操作。'
          )
    );
  }
  function renderLog(s) {
    set(reading.range, `${L('frame')} ${s.log[0]?.frame ?? 0}–${s.frame} · ${s.log.length}/${s.limit}`);
    if (logs === s.log.at(-1)) return;
    logs = s.log.at(-1);
    const box = el('log');
    const opened = new Set([...box.querySelectorAll('details[open]')].map((d) => d.dataset.id));
    const rows = s.log
      .slice(-displayCount)
      .reverse()
      .map((event) => {
        const { tick, frame, order, source, steps, name } = event;
        const id = frame + '-' + order;
        const detail = steps
          .map(
            ([k, a, expr, b]) =>
              `<div><span>${L(k)}</span><code>${escape(fmt(a))}　${escape(L(expr))}　→　${escape(fmt(b))}</code></div>`
          )
          .join('');
        return `<details data-id="${id}" ${opened.has(id) ? 'open' : ''}><summary><code>${frame}.${tick % 10}　#${order}</code><span>${L(source)}</span><b>${L(name)}</b></summary>
        <div class="lab-trace"><div>${L('tick')} ${tick}</div>${detail}</div></details>`;
      });
    box.innerHTML = rows.join('');
    control('more').hidden = s.log.length <= displayCount;
  }
  function inspect(s, p) {
    const last = s.lastFrame,
      q = s.rng;
    const fields = [
      [L('rank'), fmt(s.rank, 6)],
      [
        'XP',
        last ? `${fmt(last.xp)} − ${fmt(last.loss)} → ${fmt(last.afterDrain)} → ${fmt(s.xp)}` : fmt(s.xp),
      ],
      [L('height'), fmt(s.height, 6) + ' m'],
      [L('release'), fmt(last?.release ?? 0) + ' m'],
      [L('current'), s.piece ? `${s.piece.type} · x${s.piece.x} y${s.piece.y} R${s.piece.rot}` : '—'],
      [L('next'), s.next.join(' ')],
      ...Object.entries(q).map(([key, value]) => ['RNG · ' + rngName(key), value]),
      [L('koBuffer'), s.koBuffer.map((due) => due - s.frame + 'f').join(' · ') || '—'],
      [
        'DAS / ARR / ' + L('soft'),
        [s.config.das, s.config.arr, s.config.soft].map((n) => n / 10 + 'f').join(' / '),
      ],
      [L('wait'), p.wait + 'f'],
      [L('tick'), s.tick],
      ['X / Y', fmt(p.inner * 100) + '% / ' + fmt(p.outer * 100) + '%'],
      [
        L('rise'),
        s.rising.map((_, i) => Math.max(0, s.riseAt + i * s.entryDelay - s.frame) + 'f').join(' · ') || '—',
      ],
      [t('Penalty cap', '惩罚上限'), p.cap === Infinity ? '∞' : p.cap],
      [
        t('Columns · I / SZ / JL', '列记录 · I / SZ / JL'),
        Object.values(s.columns)
          .map((a) => a.map((x) => x + 1).join(',') || '—')
          .join(' / '),
      ],
      [L('fatigue'), s.effects.map(([k, v]) => L(k) + ' ' + v).join(' · ') || '—'],
      [t('Rank history', '跳级记录'), s.jumps.map((x) => fmt(x)).join(' → ') || '—'],
      [t('Hyperspeed eligible', '速通资格'), L(s.speedrun ? 'on' : 'off')],
      [
        t('Pending inputs', '待结算输入'),
        [...s.pending, ...s.edges].map((e) => L(e.key || e.action)).join(' · ') || '—',
      ],
    ];
    if (s.ahead.length) fields.push([t('Holes', '洞位'), s.ahead.map((n) => n + 1).join(' → ')]);
    if (s.mods.includes('rdh')) fields.push(['BLIGHTED', L(s.blighted ? 'on' : 'off')]);
    if (R.mod(s, '2p'))
      fields.push(
        [t('Ally send', '队友对外'), s.allyOut],
        [L('bonus'), s.contribution.map((n) => fmt(n)).join(' / ')]
      );
    const html =
      fields.map(([k, v]) => `<div><span>${k}</span><b>${escape(v)}</b></div>`).join('') +
      (s.wow ? `<b class="lab-error">${t('…Wow!', '……哇！')}</b>` : '');
    if (el('inspect').innerHTML !== html) el('inspect').innerHTML = html;
  }
  function musicState() {
    if (!panel || !session.active || session.s.dead) return null;
    const s = session.s;
    return { floor: R.floor(s), hyper: s.hyper, expert: s.mods.some((m) => m === 'ex' || m.startsWith('r')) };
  }
  function render() {
    if (!panel) return;
    const { s, running, active, replay } = session,
      p = R.parameters(s),
      f = R.floor(s),
      l = Math.floor(s.rank);
    const floor = floors[f - 1],
      ally = R.mod(s, '2p');
    const state = s.dead
      ? 'dead'
      : replay && running
        ? 'replay'
        : running || batching
          ? 'run'
          : active
            ? 'paused'
            : 'ready';
    set(el('status'), L(state));
    panel.dataset.state = state;
    const play = s.dead ? 'continue' : running || batching ? 'pause' : active ? 'resume' : 'play';
    set(control('play'), (running || batching ? 'Ⅱ ' : '▶ ') + L(play));
    const idle = !running && !batching && !s.dead;
    for (const k of ['tick', 'step', 'second', 'advance']) control(k).disabled = !idle;
    const blocked = !!(s.dead || replay || batching);
    for (const b of panel.querySelectorAll('.lab-quick button')) b.disabled = blocked;
    const modsLocked = !session.canChangeMods;
    $('.lab-mods').hidden = modsLocked || painting;
    el('active-mods').hidden = !modsLocked || !s.mods.length;
    if (control('normal').disabled !== modsLocked) updateModLock();
    for (const key of ['research', 'battle', 'autoKO']) {
      control(key).disabled = blocked;
      control(key).setAttribute('aria-checked', String(key === 'research' ? s.zeroGravity : s.sim[key]));
    }
    for (const input of panel.querySelectorAll('.lab-sim input')) {
      input.disabled = blocked;
      const value = s.sim[input.name];
      if (document.activeElement !== input && input.valueAsNumber !== value) input.value = value;
    }
    control('ally').disabled = !ally || blocked;
    control('edit').disabled = blocked || s.frozen;
    control('paint').disabled = blocked || s.frozen;
    control('addB2b').disabled = blocked || s.mods.includes('rdh');
    set(control('ally'), L(s.allyDown ? 'revive' : 'down'));
    set(
      el('duo'),
      ally
        ? `${L('difficulty')} ${s.difficulty + f} · ${s.noRevive ? L('noRevive') : s.allyDown ? t('Solo', '单人行动') : t('Mirroring', '同步行动')}`
        : ''
    );
    const values = {
      clock: time(s),
      frame: s.frame + '.' + (s.tick % 10),
      seed: s.seed,
      level: 'Lv.' + fmt(l),
      mult: '×' + fmt(l / 4),
      xp: s.xp.toFixed(2) + ' / ' + fmt(4 * l),
      climb: fmt(R.climb(s)) + ' m/s',
      bonus: fmt(s.bonus) + ' m',
      drain: fmt(R.drain(s) * 60) + '/s',
      shield: Math.max(0, s.lockedUntil - s.frame) + 'f',
      fatigue: s.fatigue,
      change: s.promoted === null ? '—' : L(s.promoted ? 'promote' : 'demote'),
      receive: '×' + fmt(p.receive),
      grace: s.grace + ' / 18',
      weight: s.weight,
      rate: fmt(R.incomingRate(s), 2),
      waveIn: s.sim.battle && s.sim.rpm && s.waveIn ? fmt(s.waveIn / 60, 2) + ' s' : '—',
      enemyBank: fmt(R.banked(s), 2),
      enemySent: s.enemySent,
      koCharge: fmt(s.koCharge, 2) + ' / ' + R.koThreshold,
      koBuffer: s.koBuffer.length,
      koCount: s.koCount,
      interval: s.grace ? Math.max(0, p.interval - s.frame + s.hitAt) + 'f' : '—',
      red: redSummary(s),
      windup: Math.max(0, s.windupUntil - s.frame) + 'f',
      streak: s.streak,
      reason: L(s.reason) || '—',
      penalty: '+' + fmt(p.penalty),
      wait: p.wait + 'f',
      mess: fmt(p.inner * 100, 1) + '/' + fmt(p.outer * 100, 1) + '%',
      favor: p.favor,
      center: L(p.center ? 'on' : 'off'),
      dig: s.dig,
      lastResult: lastResult(s.lastResult),
      b2b: Math.max(0, s.b2b),
      combo: Math.max(0, s.combo),
      surge: s.surge,
      ...s.attack,
      g: fmt(p.g, 4) + ' G',
      lock: s.zeroGravity ? L('off') : s.lock + '/' + p.lock + 'f',
      pending: `${t('Queued', '待结算')} ${s.edges.length + s.pending.length}`,
      special: s.delay
        ? 'ARE ' + s.delay + 'f'
        : s.hyper
          ? 'HYPER'
          : s.ahead.length
            ? '↥ ' + s.ahead.map((n) => n + 1).join(' → ')
            : '',
    };
    for (const [key, v] of Object.entries(values)) {
      if (!reading[key]) continue;
      set(reading[key], v);
      reading[key].classList.toggle('lab-error', /NaN|Infinity/.test(v) || (key === 'xp' && s.xp < 0));
    }
    drawTower(s.height);
    if (panel.dataset.floor !== String(f)) {
      panel.dataset.floor = f;
      panel.style.setProperty('--floor', floor[4]);
      set(el('floor'), 'F' + f + '　' + t(floor[1], floor[2]));
    }
    const art = $('.booster-art');
    art.style.setProperty('--level-color', levelColor(l));
    art.style.setProperty('--xp-color', levelColor(l + 1));
    art.classList.toggle('sign-mismatch', l * s.xp < 0);
    const text = $('#boost-altitude');
    set(text, s.height.toFixed(1) + ' m');
    text.style.fontSize = Math.min(76, 600 / text.textContent.length) + 'px';
    for (const shape of art.querySelectorAll('[data-tier]'))
      shape.classList.toggle('lit', l >= +shape.dataset.tier);
    $('#boost-fill polygon').setAttribute(
      'points',
      boostFillPolygon(Number.isFinite(s.rank) ? s.rank - l : 0)
    );
    $('.lab-stats .lab-meter i').style.width = (100 * s.grace) / 18 + '%';
    $('.lab-charge .lab-meter i').style.width = (100 * s.koCharge) / R.koThreshold + '%';
    const queue =
      s.windup.map((part) => `<span>${part.amount} <b>${part.at - s.frame}f</b></span>`).join('') ||
      `<span>${t('No incoming waves', '暂无预警')}</span>`;
    if (el('queue').innerHTML !== queue) el('queue').innerHTML = queue;
    draw(s);
    if (el('inspect').parentElement.open) inspect(s, p);
    renderLog(s);
    const music = JSON.stringify(musicState());
    if (musicKey !== music) {
      musicKey = music;
      syncMusic(false);
    }
  }

  function form(title, html, onSave, footer = '') {
    pause();
    dialog.innerHTML = `<form><div class="lab-row"><h2 id="lab-title">${title}</h2>${btn('close', '×')}</div>
      ${html}<p class="lab-error" role="alert"></p>
      <div class="lab-row lab-footer">${footer}${btn('close', L('cancelBtn'))}<button class="primary">${L('save')}</button></div></form>`;
    const f = dialog.querySelector('form');
    control('close').setAttribute('aria-label', t('Close', '关闭'));
    for (const b of f.querySelectorAll('[data-do=close]')) b.onclick = () => dialog.close();
    f.onsubmit = (event) => {
      event.preventDefault();
      const error = onSave(f.elements);
      if (error) f.querySelector('[role=alert]').textContent = error;
      else {
        dialog.close();
        refresh();
      }
    };
    if (!dialog.open) dialog.showModal();
  }
  function settings(reset = false) {
    const prefs = reset ? QP2Session.defaults : session.preferences;
    const binds = { ...prefs.bindings };
    const fields = [
      ['das', 0, 50],
      ['arr', 0, 20],
      ['soft', 0, 20],
      ['previews', 0, 6],
      ['precision', 1, 6],
      ['limit', 20, 1000],
    ];
    form(
      '⚙ ' + L('config'),
      `<div class="lab-form">${fields
        .map(([k, min, max], i) => {
          const scale = i < 3 ? 10 : 1;
          return `<label>${L(k)} ${scale === 10 ? '(f)' : ''}${number(k, prefs[k] / scale, min, max, 1 / scale)}
        <span>${min}–${max} · ${t('default', '默认')} ${QP2Session.defaults[k] / scale}</span></label>`;
        })
        .join('')}
      <label>${L('conflict')}<select name="conflict">${['last', 'neutral'].map((k) => `<option value="${k}" ${prefs.conflict === k ? 'selected' : ''}>${L(k)}</option>`).join('')}</select></label>
      <label>${L('ghost')}<input name="ghost" type="checkbox" ${prefs.ghost ? 'checked' : ''}></label></div>
      <p>${t('0f repeats instantly. Held 0f soft drop or rGV 20G settles the piece after each sideways step. Click a binding and press a key. Changes apply at the current tick.', '间隔为 0 时立即重复。按住 0 帧软降或启用 rGV 的 20G 时，每横移一格都会先落到底。点击键位后按下新键，保存后在当前刻生效。')}</p>
      <div class="lab-bindings">${Object.keys(binds)
        .map((k) => `<label>${L(k)}${btn('bind-' + k, keycap(binds[k]))}</label>`)
        .join('')}</div>`,
      (v) => {
        if (new Set(Object.values(binds)).size !== Object.keys(binds).length)
          return t(
            'Duplicate keys. Set a different key for each action.',
            '键位冲突，请为每个动作设置不同按键。'
          );
        const next = { bindings: binds, conflict: v.conflict.value, ghost: v.ghost.checked };
        fields.forEach(([k], i) => (next[k] = Math.round(v[k].valueAsNumber * (i < 3 ? 10 : 1))));
        session.settings(next);
        warn(
          session.persistent
            ? ''
            : t('Settings are available until refresh only.', '无法写入本地存储，设置仅本次有效。')
        );
      },
      btn('defaults', t('Restore defaults', '恢复默认'))
    );
    control('defaults').onclick = () => settings(true);
    for (const k of Object.keys(binds)) {
      const b = control('bind-' + k);
      b.onclick = () => {
        b.textContent = '…';
        b.focus();
      };
      b.onblur = () => set(b, keycap(binds[k]));
      b.onkeydown = (e) => {
        if (['Escape', 'Tab', 'Unidentified'].includes(e.code) || e.repeat) return;
        e.preventDefault();
        binds[k] = e.code;
        set(b, keycap(e.code));
      };
    }
  }
  function edit(fresh = false) {
    const s = session.s;
    const text = (k, v) => `<input name="${k}" value="${escape(v)}" autocomplete="off">`;
    const initial = {
      rank: 1,
      xp: 0,
      height: 0,
      bonus: 0,
      streak: 0,
      grace: 0,
      b2b: -1,
      combo: -1,
      surge: 0,
      fatigue: 0,
      lockedUntil: 0,
    };
    const fields = Object.keys(initial);
    const values = fresh ? initial : s;
    form(
      fresh ? L('new') : L('edit'),
      `
      <p>${modList(s)} · ${t('Altitude and buffered altitude can be negative. Zero XP is allowed. Rank and XP also accept NaN and ±Infinity.', '高度和待释放高度可填负数。允许空经验，等级与经验也可填 NaN、±Infinity。')}</p>
      <div class="lab-form">
      ${fresh ? `<label>${L('seed')}${number('seed', s.seed, 0, 4294967295)}</label>` : ''}
      ${fields.map((k) => `<label>${k === 'fatigue' ? t('Promotion fatigue', '升级疲劳') : L(k)}${text(k, values[k])}</label>`).join('')}
      <label>${L('current')}${text('current', fresh ? '' : s.piece?.type || '')}</label>
      <label>${L('hold')}${text('hold', fresh ? '' : s.hold)}</label>
      <label>${L('next')}${text('next', fresh ? '' : s.next.join(''))}</label>
      ${
        fresh
          ? ''
          : Object.entries(s.rng)
              .map(([k, v]) => `<label>RNG · ${rngName(k)}${number(k, v, 0, 4294967295)}</label>`)
              .join('')
      }
      </div><p>${t('Pieces: IJLOSTZ, 5 = I5. Empty next queue uses the seed. −1 starts a fresh Combo or B2B chain.', '方块可填 IJLOSTZ，5 代表 I5。序列留空时按种子生成。Combo 和 B2B 填 −1 表示尚未起连。')}</p>`,
      (v) => {
        const data = {};
        for (const k of fields) {
          const str = v[k].value.trim(),
            n = Number(str);
          const valid = ['rank', 'xp'].includes(k)
            ? !Number.isNaN(n) || str === 'NaN'
            : ['height', 'bonus'].includes(k)
              ? Number.isFinite(n)
              : Number.isSafeInteger(n) &&
                n >= (['b2b', 'combo'].includes(k) ? -1 : 0) &&
                (k !== 'grace' || n <= 18);
          if (!str || !valid) return L(k) + ' · ' + t('Invalid value', '数值无效');
          if (fresh || !Object.is(s[k], n)) data[k] = n;
        }
        const pieces = (k) => v[k].value.toUpperCase().replace(/\s/g, '');
        const cur = pieces('current'),
          hold = pieces('hold'),
          next = pieces('next');
        if (!/^[IJLOSTZ5]{0,512}$/.test(next) || !/^[IJLOSTZ5]?$/.test(cur) || !/^[IJLOSTZ5]?$/.test(hold))
          return t('Invalid piece sequence.', '方块序列无效。');
        if (fresh) {
          if (!confirmChange()) return t('Cancelled', '已取消');
          session.reset({
            ...data,
            mods: s.mods,
            seed: v.seed.valueAsNumber,
            hold,
            current: cur,
            next: [...next],
          });
        } else {
          if (cur !== s.piece?.type && (cur || s.piece)) {
            if (!cur || !s.piece)
              return t(
                'A piece is required outside line delay.',
                '消行延迟期间不能换块，其余时间当前块不能为空。'
              );
            data.piece = session.active
              ? { ...s.piece, type: cur, rot: 0, kick: -1 }
              : C.spawnPiece(cur, s.rows);
            if (C.blocked(s, data.piece)) return t('Piece overlaps the board.', '方块与场地重叠。');
          }
          if (hold !== s.hold) data.hold = hold;
          if (next !== s.next.join('')) data.next = [...next];
          const rng = Object.fromEntries(Object.keys(s.rng).map((k) => [k, v[k].valueAsNumber]));
          if (Object.keys(rng).some((k) => rng[k] !== s.rng[k])) data.rng = rng;
          if (Object.keys(data).length) session.command({ action: 'edit', values: data });
        }
      },
      btn('negative', t('EX · Lv.6000', '专家 · Lv.6000'))
    );
    control('negative').onclick = () => {
      if (!confirmChange()) return;
      session.reset({ rank: 6000, mods: ['ex'], seed: s.seed });
      dialog.close();
      refresh();
    };
  }

  function paintMode(on) {
    painting = on;
    $('.lab-mods').hidden = on || !session.canChangeMods;
    paintPointer = null;
    el('paint').hidden = !on;
    el('board').classList.toggle('painting', on);
    control('paint').setAttribute('aria-pressed', on);
    if (on) {
      cursor.y = Math.min(cursor.y, session.s.rows - 1);
      const help = t(
        'Arrows move, Space paints, Delete erases. Esc finishes.',
        '方向键移动，空格绘制，Delete 擦除，Esc 完成。'
      );
      set(el('help'), help);
      el('paint').innerHTML =
        ['G', ...'IJLOSTZ', '#', '']
          .map(
            (c) =>
              `<button type="button" data-brush="${c}" aria-pressed="${c === brush}" aria-label="${c === 'G' ? t('Garbage', '垃圾格') : c === '#' ? L('permanent') : c || t('Eraser', '橡皮擦')}" style="--brush:${colors[c] || '#fff'}">${c || '×'}</button>`
          )
          .join('') +
        btn('done', t('Done', '完成')) +
        `<p>${help}</p><span id="lab-cursor" role="status"></span>`;
      pause();
      el('board').focus({ preventScroll: true });
    } else renderKeyHelp();
  }
  function paint(e) {
    const s = session.s,
      rect = el('board').getBoundingClientRect();
    const x = Math.floor((10 * (e.clientX - rect.left)) / rect.width),
      y = s.rows - 1 - Math.floor((s.rows * (e.clientY - rect.top)) / rect.height);
    if (x < 0 || x >= 10 || y < 0 || y >= s.rows) return;
    Object.assign(cursor, { x, y });
    paintCell(e.buttons === 2 ? '' : brush);
  }
  function paintCell(cell) {
    const { x, y } = cursor,
      s = session.s;
    if (s.board[y][x] !== cell && !(s.piece && C.cells(s.piece).some(([a, b]) => a === x && b === y)))
      session.command({ action: 'paint', x, y, cell });
    render();
  }
  function refresh(showReverse = session.s.mods[0]?.startsWith('r') || false) {
    clearInterval(charging);
    logs = null;
    reverse = showReverse;
    paintMode(false);
    renderMods();
    slotInfo();
    render();
  }
  function pause() {
    cancelAnimationFrame(raf);
    batching = false;
    clearInterval(charging);
    session.pause();
    render();
  }
  function syncClock(now) {
    if (!session.running) return;
    const remaining = breakFrame * 10 - session.s.tick;
    if (
      remaining > 0 &&
      session.last !== null &&
      remaining <= 600 &&
      session.budget + (now - session.last) * 0.6 * session.speed >= remaining
    ) {
      session.advance(remaining);
      pause();
      return;
    }
    session.pump(now);
  }
  function frame(now) {
    if (!panel || !session.running) return;
    syncClock(now);
    render();
    if (session.running) raf = requestAnimationFrame(frame);
  }
  function play() {
    if (session.s.dead) {
      session.command({ action: 'continue' });
      pause();
    } else if (session.running || batching) pause();
    else {
      paintMode(false);
      session.play();
      render();
      raf = requestAnimationFrame(frame);
    }
  }
  function advance(ticks) {
    if (session.running || session.s.dead) return;
    const s = session.s;
    const remaining = breakFrame * 10 - s.tick;
    if (remaining > 0) ticks = Math.min(remaining, ticks);
    session.advance(Math.min(600, ticks));
    batching = ticks > 600 && !s.dead && s === session.s;
    render();
    if (batching && panel) {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => advance(ticks - 600));
    }
  }
  function click(e) {
    const b = e.target.closest('button');
    if (!b || dialog.open || b.disabled || dialog.contains(b)) return;
    if (batching && b !== control('play')) pause();
    syncClock(performance.now());
    const { s } = session,
      { do: id, mod, brush: cell } = b.dataset;
    if (id === 'research') {
      session.command({ action: 'edit', values: { zeroGravity: !s.zeroGravity } });
      return render();
    }
    if (id === 'battle' || id === 'autoKO') {
      session.command({ action: 'simulation', key: id, value: !s.sim[id] });
      return render();
    }
    if (cell !== undefined) {
      brush = cell;
      paintMode(true);
      return;
    }
    if (mod || id === 'clearMods') {
      if (!session.canChangeMods) return;
      const selected = s.mods.includes(mod);
      let mods = [];
      if (mod && !selected) mods = reverse || s.mods[0]?.startsWith('r') ? [mod] : [...s.mods, mod];
      if (selected) mods = s.mods.filter((m) => m !== mod);
      if (s.mods.join() === mods.join() || !confirmChange()) return;
      session.changeMods(mods);
      refresh(reverse);
      if (mod && !e.detail) $('[data-mod="' + mod + '"]').focus({ preventScroll: true });
      return;
    }
    const name = el('slots').value;
    const input = (k) => $('[name="' + k + '"]');
    if (id === 'play') return play();
    if (id === 'settings') return settings();
    if (id === 'edit' || id === 'new') return edit(id === 'new');
    if (id === 'normal' || id === 'reverse') {
      reverse = id === 'reverse';
      return renderMods();
    }
    if (id === 'reset') {
      pause();
      if (!confirmChange()) return;
      session.reset({ mods: s.mods, seed: s.seed });
      return refresh();
    }
    if (id === 'paint' || id === 'done') paintMode(!painting);
    if (id === 'tick') advance(1);
    if (id === 'step') advance(10 - (s.tick % 10));
    if (id === 'second') advance(600);
    if (id === 'advance' && input('frames').reportValidity())
      advance(+input('frames').value * 10 - (s.tick % 10));
    if (id === 'hit') {
      if (!input('damage').reportValidity() || !input('attacker').reportValidity()) return;
      session.command({ action: 'hit', amount: +input('damage').value, height: +input('attacker').value });
    }
    if (id in R.eventNames || id === 'ally' || id === 'kill') session.command({ action: id });
    if (id === 'addB2b' && !e.detail) session.command({ action: id, amount: 1 });
    if (id === 'save') {
      const label = el('slot').value.trim() || t('Slot ', '快照 ') + (session.slots.size + 1);
      if (session.slots.has(label) && !confirm(t('Overwrite this slot?', '覆盖该快照？'))) return;
      session.save(label);
      el('slot').value = '';
      renderSlots(label);
    }
    if (id === 'load' || id === 'replay') {
      pause();
      if (id === 'load') {
        if (!confirmChange()) return;
        session.load(name);
      } else {
        session.replayFrom(name);
        if (session.running) raf = requestAnimationFrame(frame);
      }
      return refresh();
    }
    if (id === 'more') {
      displayCount += 30;
      logs = null;
    }
    render();
  }

  function press(key, down) {
    if (batching) pause();
    syncClock(performance.now());
    if (session.replay || session.s.dead || painting) return;
    session.command({ action: 'key', key, down });
    if (!session.running) render();
  }
  function keyboard(e) {
    if (dialog.open || e.ctrlKey || e.altKey || e.metaKey) return;
    const down = e.type === 'keydown';
    if (painting && down && e.target === el('board')) {
      switch (e.code) {
        case 'ArrowLeft':
          cursor.x = Math.max(0, cursor.x - 1);
          break;
        case 'ArrowRight':
          cursor.x = Math.min(9, cursor.x + 1);
          break;
        case 'ArrowUp':
          cursor.y = Math.min(session.s.rows - 1, cursor.y + 1);
          break;
        case 'ArrowDown':
          cursor.y = Math.max(0, cursor.y - 1);
          break;
        case 'Space':
          paintCell(brush);
          break;
        case 'Delete':
        case 'Backspace':
          paintCell('');
          break;
        case 'Escape':
          paintMode(false);
          break;
        default:
          return;
      }
      e.preventDefault();
      draw(session.s);
      return;
    }
    const key = Object.keys(session.preferences.bindings).find(
      (k) => session.preferences.bindings[k] === e.code
    );
    if (!key) return;
    const active = panel.contains(e.target) || e.target === document.body;
    if (down && (!active || e.target.closest('input,select,textarea,[contenteditable]'))) return;
    if (!down && !session.s.keys[key] && !session.s.edges.some((v) => v.key === key)) return;
    if (down && e.target.closest('button,summary,a') && (e.code === 'Space' || e.code === 'Enter')) return;
    e.preventDefault();
    if (e.repeat) return;
    if (key === 'pause') {
      if (down) play();
    } else if (key === 'step') {
      if (down) advance(10 - (session.s.tick % 10));
    } else press(key, down);
  }
  function mount(node) {
    panel = node;
    abort = new window.AbortController();
    panel.classList.add('lab');
    panel.innerHTML = markup();
    drawTower = createTowerView($('.tower-view'));
    dialog = el('dialog');
    reading = Object.fromEntries(
      [...panel.querySelectorAll('[data-value]')].map((b) => [b.dataset.value, b])
    );
    control('tick').title = t('Next tick (1/600 s)', '下一子帧（1/600 秒）');
    control('step').title = t('Next rule frame', '下一规则帧');
    control('second').title = t('Advance exactly 600 ticks', '前进 600 刻');
    for (const id of ['tick', 'step', 'second']) {
      const button = control(id);
      button.setAttribute('aria-label', button.textContent + ' · ' + button.title);
    }
    if (!session.persistent)
      warn(t('Settings cannot be stored on this device.', '本地存储不可用，设置仅本次有效。'));
    renderSlots();
    refresh();
    listen(panel, 'click', (e) => {
      click(e);
      if (
        (e.detail || e.target.closest('[data-do="play"],[data-do="done"]')) &&
        !dialog.open &&
        e.target.closest('button') &&
        panel.isConnected
      )
        el('board').focus({ preventScroll: true });
    });
    const b2b = control('addB2b');
    const stopCharging = () => clearInterval(charging);
    const startCharging = () => {
      stopCharging();
      const start = performance.now();
      const add = () => {
        syncClock(performance.now());
        if (b2b.disabled || session.s.dead || session.replay || batching) return stopCharging();
        session.command({ action: 'addB2b', amount: performance.now() - start < 1200 ? 1 : 10 });
        render();
      };
      charging = setInterval(add, 60);
      add();
    };
    listen(b2b, 'pointerdown', (e) => {
      if (b2b.disabled || e.button !== 0 || !e.isPrimary) return;
      b2b.setPointerCapture(e.pointerId);
      startCharging();
    });
    for (const event of ['lostpointercapture', 'pointercancel', 'blur']) listen(b2b, event, stopCharging);
    for (const event of ['keydown', 'keyup'])
      listen(b2b, event, (e) => {
        if (e.code !== 'Space' && e.code !== 'Enter') return;
        e.preventDefault();
        if (event === 'keyup') stopCharging();
        else if (!e.repeat) startCharging();
      });
    listen(el('board'), 'pointerdown', (e) => {
      if (!painting) return;
      el('board').setPointerCapture(e.pointerId);
      paintPointer = e.pointerId;
      paint(e);
    });
    listen(el('board'), 'pointermove', (e) => {
      if (painting && e.pointerId === paintPointer) paint(e);
    });
    listen(el('board'), 'lostpointercapture', () => (paintPointer = null));
    listen(el('board'), 'contextmenu', (e) => {
      if (painting) e.preventDefault();
    });
    listen(b2b, 'contextmenu', (e) => e.preventDefault());
    listen(el('slots'), 'change', slotInfo);
    listen($('.lab-sim'), 'change', ({ target }) => {
      const key = target.name;
      if (!Object.hasOwn(R.simLimits, key)) return;
      syncClock(performance.now());
      if (!target.reportValidity() || session.s.dead || session.replay || batching) {
        target.value = session.s.sim[key];
        return;
      }
      if (target.valueAsNumber !== session.s.sim[key]) {
        session.command({ action: 'simulation', key, value: target.valueAsNumber });
        render();
      }
    });
    listen(el('speed'), 'change', () => {
      session.speed = Number(el('speed').value);
      el('board').focus({ preventScroll: true });
    });
    listen($('[name="stop"]'), 'change', (e) => {
      if (e.target.reportValidity()) breakFrame = e.target.valueAsNumber;
    });
    listen(document, 'keydown', keyboard);
    listen(document, 'keyup', keyboard);
    listen(window, 'blur', pause);
    listen(document, 'visibilitychange', () => {
      if (document.hidden) pause();
    });
  }
  function unmount() {
    if (!panel) return;
    batching = false;
    cancelAnimationFrame(raf);
    clearInterval(charging);
    session.pause();
    abort.abort();
    drawTower = null;
    panel = null;
    musicKey = '';
  }
  return { mount, unmount, musicState };
};
