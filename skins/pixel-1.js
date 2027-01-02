// 픽셀 우주: 팀 하나가 행성계 하나. 메인 세션은 행성, 서브 세션은 그 둘레를 도는 위성이다.
OfficeScenes.add('pixel', ({ doc, layout, cache }) => {
  const H = 366, CY = 142, PARK = 264, R = Math.round, TAU = Math.PI * 2, STEP = 90;
  const SUN = { x: 54, y: 316, r: 30 }, DESK = { x: 14, y: 278, w: 80, h: 78 }, NO = { l: 0, r: 0, t: 0, b: 0 };
  const AMBER = '#ffb02e';
  // 행성의 바탕색 네 단계와 무늬: sea 대륙, band 가스 띠, lava 용암, ice 얼음, rock 암석
  const WORLDS = {
    wood: { line: '#ffa06b', kind: 'lava', tones: ['#3a1a24', '#7a2e2c', '#c8512f', '#ffb454'] },
    carpet: { line: '#7cc0ff', kind: 'sea', tones: ['#1c4a9c', '#2f7fd6', '#4fae6a', '#f2f8ff'] },
    tile: { line: '#8fe6e0', kind: 'ice', tones: ['#3f8fa8', '#7cc8d8', '#c4eef2', '#ffffff'], ring: '#a9dfe6' },
    slate: { line: '#b9c0d8', kind: 'rock', tones: ['#4c5068', '#737a96', '#9aa2bd', '#cdd3e6'] },
    plum: { line: '#d39bff', kind: 'band', tones: ['#6a3b94', '#9a5cc4', '#d08ad8', '#ffd6ec'], ring: '#e3b8f2' },
    mint: { line: '#8ff0b6', kind: 'band', tones: ['#2a7a68', '#46ac84', '#8adba0', '#e6ffd0'] },
  };
  const MOONS = [
    ['rock', '#5d6178', '#888da6', '#b4b9cf', '#e2e6f5'], ['lava', '#57302c', '#95513a', '#d08a52', '#ffd08a'], ['ice', '#4a86a8', '#86c4dc', '#c6ecf6', '#ffffff'],
    ['sea', '#2b5fa8', '#4a95d8', '#6cc28a', '#eefaff'], ['band', '#8a5a9c', '#b884c4', '#e2b2d8', '#fff0f4'], ['rock', '#7a6a4c', '#a8946a', '#d2c092', '#f6ecc8'],
  ];
  const worldOf = (room) => Object.values(WORLDS)[(room.order || 0) % 6]; // 들어온 순서대로라 한 화면에서 겹치지 않는다
  const DEAD = ['rock', '#23263a', '#2f3349', '#3d425b', '#50566f'];
  let g = null, back = null, last = 0;
  const art = cache.create(12 * 1024 * 1024), where = new Map();

  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(R(x), R(y), w, h); };
  const al = (a, f) => { const b = g.globalAlpha; g.globalAlpha = b * a; f(); g.globalAlpha = b; };
  const disc = (x, y, r, c) => { g.fillStyle = c; for (let i = -Math.ceil(r); i <= r; i++) { const w = R(Math.sqrt(Math.max(0, r * r - i * i))); if (w) g.fillRect(R(x - w), R(y + i), w * 2, 1); } };
  // 번지는 빛. 단계가 원으로 보이지 않게 점을 섞어 그린 그림을 한 장 만들어 늘려 쓴다.
  const glow = (x, y, r, c, a) => {
    const size = Math.max(8, R(r / 4) * 4), [red, green, blue] = rgb(c);
    const pic = art.get(['glow', size, c].join('.'), () => picture(size * 2, size * 2, (i, j) => { const d = Math.hypot(i + 0.5 - size, j + 0.5 - size) / size, v = (1 - d) ** 2 * 10 + BAYER[(j % 4) * 4 + i % 4] / 16; return d < 1 && v >= 1 ? [red, green, blue, Math.floor(v) * 22] : null; }));
    g.globalCompositeOperation = 'lighter';
    al(Math.min(1, a), () => g.drawImage(pic, R(x - r), R(y - r), R(r * 2), R(r * 2)));
    g.globalCompositeOperation = 'source-over';
  };
  const arc = (x, y, rx, ry, c, n, from = 0, to = 1, s = 1) => { for (let i = 0; i < n; i++) { const a = (from + (to - from) * i / n) * TAU; px(x + Math.cos(a) * rx, y + Math.sin(a) * ry, s, s, c); } };
  const line = (x0, y0, x1, y1, c, gap = 1) => { const n = Math.max(1, Math.hypot(x1 - x0, y1 - y0) / gap); for (let i = 0; i <= n; i++) px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 1, 1, c); };

  const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function noise(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (v) => v * v * (3 - 2 * v), u = f(x - X), v = f(y - Y), w = f(z - Z), mix = (a, b, t) => a + (b - a) * t;
    const row = (j, k) => mix(hash(X, Y + j, Z + k), hash(X + 1, Y + j, Z + k), u);
    return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
  }
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function picture(w, h, each) {
    const canvas = doc.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d'), image = ctx.createImageData(w, h), { data } = image;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = each(x, y); if (c) { const i = (y * w + x) * 4; data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = c[3] ?? 255; } }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }
  // 공을 한 바퀴 frames장으로 돌린다. 빛은 왼쪽 아래(내 자리인 태양)에서 온다.
  function globe(r, [kind, ...tones], seed, frame, frames) {
    return art.get([r, kind, tones[1], seed, frame].join('.'), () => {
      const turn = frame / frames * TAU, co = Math.cos(turn), si = Math.sin(turn), colors = tones.map(rgb), big = r > 14, scale = big ? 2.3 : 1.5;
      return picture(r * 2, r * 2, (i, j) => {
        const x = (i + 0.5 - r) / r, y = (j + 0.5 - r) / r, d = x * x + y * y;
        if (d > 1) return null;
        const z = Math.sqrt(1 - d), a = x * co + z * si, b = z * co - x * si, n = noise(a * scale + seed, y * scale + 9, b * scale + 5) * 0.65 + noise(a * scale * 2.3 + seed, y * scale * 2.3, b * scale * 2.3) * 0.35;
        let tone = kind === 'band' ? Math.floor((Math.sin((y + (n - 0.5) * 0.45) * (big ? 11 : 7)) * 0.5 + 0.5) * 3.6)
          : kind === 'sea' ? (Math.abs(y) > 0.82 - n * 0.12 ? 3 : n > 0.54 ? 2 : n > 0.4 ? 1 : 0)
            : kind === 'lava' ? (Math.abs(n - 0.5) < 0.025 ? 3 : Math.abs(n - 0.5) < 0.06 ? 2 : n > 0.5 ? 1 : 0)
              : Math.floor(Math.max(0, Math.min(0.99, (n - 0.25) * 2)) * 4);
        const light = x * -0.62 + y * 0.42 + z * 0.66, dither = (BAYER[(j % 4) * 4 + i % 4] / 16 - 0.5) * 0.16, shade = Math.max(0, Math.min(3, Math.floor((light + dither + 0.25) * 3.4)));
        const base = colors[Math.max(0, Math.min(3, tone))], k = [0.3, 0.55, 0.82, 1.06][shade], ember = kind === 'lava' && tone === 3 && big;
        return base.map((v, q) => Math.min(255, v * (ember ? Math.max(k, 0.85) : k) + [7, 7, 20][q]));
      });
    });
  }
  function space(floor, pad) {
    const key = JSON.stringify([floor.width, floor.rooms.map((r) => [r.id, r.x, r.width, r.order, r.capacity, r.lead ? 1 : 0]), (floor.vacant || []).map((r) => r.x), pad]);
    if (back?.key === key) return back.canvas;
    if (back) cache.release(back.canvas);
    const w = floor.width + pad.l + pad.r, h = H + pad.t + pad.b;
    const deep = [[7, 8, 22], [13, 13, 36], [25, 20, 58], [46, 29, 84], [78, 44, 108]], teal = [[7, 8, 22], [10, 17, 40], [15, 32, 62], [22, 56, 88], [40, 92, 116]];
    // 성운은 두 점에 한 칸이라 반 크기로 계산해 키운다. 창 크기를 바꿀 때마다 다시 그리므로 가벼워야 한다.
    const ox = Math.ceil(pad.l / 2), oy = Math.ceil(pad.t / 2);
    const mist = picture(ox + Math.ceil((w - pad.l) / 2), oy + Math.ceil((h - pad.t) / 2), (i, j) => {
      const x = i - ox, y = j - oy, band = 1 - Math.min(1, Math.abs(y - 82 + (x - 170) * 0.22) / 130);
      const n = noise(x / 46 + 30, y / 34 + 30, 1) * 0.6 + noise(x / 17 + 30, y / 14 + 30, 2) * 0.28 + noise(x / 7 + 30, y / 7 + 30, 3) * 0.12;
      const v = (n - 0.33) * 8.2 * (0.35 + band * 0.85) + (BAYER[((y % 4 + 4) % 4) * 4 + (x % 4 + 4) % 4] / 16 - 0.5) * 0.9;
      return (noise(x / 70 + 50, y / 60 + 50, 7) > 0.52 ? teal : deep)[Math.max(0, Math.min(4, Math.floor(v)))];
    });
    const canvas = doc.createElement('canvas'), keep = g;
    canvas.width = w; canvas.height = h;
    g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(mist, pad.l - ox * 2, pad.t - oy * 2, mist.width * 2, mist.height * 2);
    cache.release(mist);
    for (let i = 0; i < w * h / 520; i++) { const a = hash(i, 1, 9), x = hash(i, 2, 9) * w, y = hash(i, 3, 9) * h; px(x, y, 1, 1, a > 0.93 ? '#ffffff' : a > 0.7 ? '#aeb8e8' : a > 0.35 ? '#6a72a8' : '#454b7c'); if (a > 0.985) { px(x - 1, y, 3, 1, '#dfe6ff'); px(x, y - 1, 1, 3, '#dfe6ff'); } }
    g.translate(pad.l, pad.t);
    for (const [x, y, s, c] of [[floor.width * 0.97, -46, 1.2, '#b58cff'], [floor.width * 0.06, -70, 0.8, '#7fd6ff'], [floor.width * 0.62, 420, 1, '#ff9ec4']]) {
      for (let i = 0; i < 260; i++) { const a = i / 260 * TAU * 1.6, far = i / 260 * 34 * s, arm = i % 2 * Math.PI; al(0.75 - i / 400, () => px(x + Math.cos(a + arm) * far + hash(i, 4, 4) * 3, y + Math.sin(a + arm) * far * 0.42 + hash(i, 5, 4) * 2, 1, 1, i < 50 ? '#ffffff' : c)); }
    }
    for (const room of floor.rooms) {
      const info = system(room);
      if (info.free) continue;
      for (const o of info.orbits) for (let i = 0; i < 220; i++) if (i % 4 < 2) { const [x, y] = onOrbit(info, o, i / 220 * TAU); al(0.34, () => px(x, y, 1, 1, info.world.line)); }
    }
    for (const room of floor.vacant || []) for (let i = 0; i < 260; i++) { const a = hash(i, 6, 1) * TAU, far = 0.55 + hash(i, 7, 1) * 0.45; al(0.35, () => px(room.x + room.width / 2 + Math.cos(a) * 78 * far, CY + Math.sin(a) * 50 * far, 1, 1, '#8b90b8')); }
    g = keep;
    back = { key, canvas };
    return canvas;
  }

  // 자리 번호를 궤도 위의 칸으로. 사람이 드나들어도 남은 위성은 제 칸에 있다.
  function system(room) {
    const ids = [], heads = [];
    (room.items || []).forEach((item, i) => {
      if (item.kind === 'lead-desk') heads.push(`${i}:0`);
      else if (item.kind === 'desk-side') for (const s of item.seats || [0, 1, 2, 3]) ids.push(`${i}:${s}`);
      else if (/^desk-/.test(item.kind)) ids.push(`${i}:0`);
    });
    const slots = new Map([...ids, ...heads].map((id, i) => [id, i])), count = Math.max(1, slots.size - (room.lead && heads.length ? 1 : 0));
    const cx = room.x + room.width / 2, wide = room.width / 2 - 22, r = room.width > 300 ? 30 : 25, rings = count > 8 ? 3 : count > 2 ? 2 : 1, orbits = [];
    const share = rings === 3 ? [0.22, 0.33, 0.45] : rings === 2 ? [0.35, 0.65] : [1];
    let used = 0;
    share.forEach((part, i) => {
      const n = i === rings - 1 ? count - used : Math.max(1, R(count * part)), t = rings === 1 ? 0.5 : i / (rings - 1);
      orbits.push({ from: used, n, rx: r + 30 + (wide - r - 30) * t, ry: r + 17 + (96 - r - 17) * t * (rings === 2 ? 0.78 : 1), ms: 64000 + i * 30000, off: i * 1.3 });
      used += n;
    });
    return { room, cx, r, orbits, slots, world: worldOf(room), free: room.shared, tilt: (layout.hashOf(room.id) % 5 - 2) * 0.05, seed: layout.hashOf(room.id) % 97 };
  }
  function onOrbit(info, o, a) {
    const x = Math.cos(a) * o.rx, y = Math.sin(a) * o.ry, c = Math.cos(info.tilt), s = Math.sin(info.tilt);
    return [info.cx + x * c - y * s, CY + x * s * 0.6 + y * c];
  }
  function place(S) {
    const step = Math.min(200, Math.max(0, S.t - last));
    last = S.t;
    const systems = new Map(S.floor.rooms.map((room) => [room.id, system(room)])), stars = [], parked = new Map(), here = new Set();
    for (const seat of S.floor.seats) {
      const key = seat.paneKey, p = S.people.get(key), info = systems.get(seat.roomId), lead = !seat.temp && info.room.lead === key, id = layout.hashOf(key) % 5040;
      const gone = p.activity === 'exited', act = p.activity;
      let at, r = 7, phase = 0;
      if (seat.temp) at = [150 + seat.seatId.split(':')[1] * 38, 328];
      else if (lead) { at = [info.cx, CY]; r = info.r; }
      else {
        const slot = info.slots.get(seat.seatId) ?? 0;
        if (info.free) {
          const cols = Math.max(2, Math.floor((info.room.width - 20) / 58)), row = Math.floor(slot / cols), gap = (info.room.width - 24) / cols;
          r = 11;
          at = [info.room.x + 12 + gap * (slot % cols + (row % 2 ? 0.68 : 0.32)), 74 + row * 62 + (S.still ? 0 : Math.sin(S.t / 2600 + id) * 3)];
        } else {
          const o = info.orbits.find((o) => slot < o.from + o.n) || info.orbits.at(-1);
          phase = (slot - o.from) / o.n * TAU + o.off + (S.still ? 0 : S.t / o.ms * TAU);
          at = onOrbit(info, o, phase);
          if (act === 'waiting') { // 승인을 기다리면 궤도에서 내려와 앞에 멈춰 선다
            const list = parked.get(info) || parked.set(info, []).get(info);
            list.push(key);
          }
        }
      }
      here.add(key);
      stars.push({ key, p, act, info, lead, temp: !!seat.temp, r, at, id, gone, phase, slot: seat.seatId });
    }
    for (const [info, list] of parked) list.forEach((key, i) => { stars.find((s) => s.key === key).at = [info.cx + (i - (list.length - 1) / 2) * Math.min(32, (info.room.width - 30) / list.length), PARK]; });
    for (const key of where.keys()) if (!here.has(key)) where.delete(key);
    for (const s of stars) {
      const mark = s.info.room.id + s.slot + s.info.cx, was = where.get(s.key), parkedNow = s.act === 'waiting';
      let w = was;
      if (!w || w.mark !== mark || S.still) where.set(s.key, w = { mark, dx: 0, dy: 0, parked: parkedNow });
      else if (w.parked !== parkedNow) { w.dx = w.x - s.at[0]; w.dy = w.y - s.at[1]; w.parked = parkedNow; }
      const ease = Math.exp(-step / 420);
      w.dx *= ease; w.dy *= ease;
      if (Math.hypot(w.dx, w.dy) < 0.6) w.dx = w.dy = 0;
      w.x = s.at[0] + w.dx; w.y = s.at[1] + w.dy;
      Object.assign(s, { x: w.x, y: w.y, moving: !!(w.dx || w.dy) });
    }
    return { systems, stars };
  }

  const zzz = (x, y, t, id) => { for (let i = 0; i < 2; i++) { const f = (t / 2600 + i * 0.5 + id * 0.13) % 1, X = R(x + 2 + f * 6), Y = R(y - f * 12); al(Math.sin(f * Math.PI) * 0.9, () => { px(X, Y, 3, 1, '#cdd6ff'); px(X + 1, Y + 1, 1, 1, '#cdd6ff'); px(X, Y + 2, 3, 1, '#cdd6ff'); }); } };
  const rocket = (x, y, dir) => { px(x - 1, y - 2, 2, 4, '#f4f6ff'); px(x - 1, y - 3, 2, 1, '#ff6b5e'); px(x - 2, y + 1, 1, 1, '#ff6b5e'); px(x + 1, y + 1, 1, 1, '#ff6b5e'); px(x - 1, y + 2, 2, dir ? 3 : 2, '#ffcf5c'); };
  const bang = (x, y) => { px(x - 6, y - 15, 12, 14, '#2b2536'); px(x - 5, y - 14, 10, 12, AMBER); px(x - 1, y - 12, 2, 5, '#2b2536'); px(x - 1, y - 5, 2, 2, '#2b2536'); px(x - 1, y - 1, 2, 2, AMBER); };

  function trail(s, t) {
    const o = s.info.orbits.find((o) => s.info.slots.get(s.slot) < o.from + o.n);
    if (!o) return;
    for (let i = 1; i < 22; i++) { const [x, y] = onOrbit(s.info, o, s.phase - (s.r + 1 + i * 1.5) / o.rx * 0.9); al((1 - i / 22) * 0.75, () => px(x, y, i < 9 ? 2 : 1, i < 9 ? 2 : 1, s.info.world.line)); }
  }
  function star(s, S) {
    const { x, y, r, act, id, lead, info } = s, t = S.t, frames = r > 14 ? 40 : 16, asleep = act === 'idle', c = info.world.line;
    const skin = s.gone ? DEAD : lead ? [info.world.kind, ...info.world.tones] : MOONS[id % MOONS.length];
    const spin = s.gone || act === 'waiting' || act === 'lost' || S.still ? id % frames : Math.floor(t / (asleep ? 700 : r > 14 ? 260 : 300) + id) % frames;
    const work = ['writing', 'command', 'reading-doc', 'reading-code', 'thinking', 'compacting'].includes(act);
    if (act === 'waiting') glow(x, y, r * 2.6, AMBER, 0.85 + Math.sin(t / 260) * 0.15);
    else if (work) glow(x, y, r * (lead ? 1.9 : 2.6), c, lead ? 0.8 : 0.75);
    if (s.temp && !s.gone) for (let i = 0; i < 26; i++) al((1 - i / 26) * 0.55, () => px(x + r + i - 2, y - i * 0.35 - 2 + hash(i, R(t / 120), 3) * 4, 2, 1, '#bfe9ff'));
    const ring = lead && info.world.ring && !s.gone;
    const half = (from) => { for (const [k, a] of [[1.45, 0.9], [1.58, 0.55], [1.74, 0.85]]) al(a * (asleep ? 0.45 : 1), () => arc(x, y, r * k, r * k * 0.24, info.world.ring, 150, from, from + 0.5)); };
    if (ring) half(0.5);
    const squeeze = act === 'compacting' ? 1 - 0.1 * (1 + Math.sin(t / 240)) : 1, pic = globe(r, skin, id % 97, spin, frames), d = R(r * 2 * squeeze);
    if (act === 'lost' && hash(R(t / 130), id, 1) > 0.72) al(0.35, () => g.drawImage(pic, R(x - r) + 2, R(y - r)));
    else g.drawImage(pic, R(x - d / 2), R(y - d / 2), d, d);
    if (asleep) al(0.52, () => disc(x, y, r, '#070816'));
    if (ring) half(0);
    if (s.gone) return;
    if (lead && !asleep && act !== 'lost') for (let i = 0; i < 16; i++) { const a = hash(i, id, 2) * TAU, f = Math.sqrt(hash(i, id, 3)) * 0.8, X = Math.cos(a) * f, Y = Math.sin(a) * f; if (X * -0.62 + Y * 0.42 < -0.05 && (i + R(t / 500)) % 5) px(x + X * r, y + Y * r, 1, 1, '#ffe08a'); } // 밤 쪽 도시 불빛
    if (!S.still) life(s, t);
    if (asleep) zzz(x + r * 0.7, y - r * 0.8, t, id);
    else if (act === 'writing') { // 만든 것을 행성으로 쏘아 보낸다. 행성은 둘레에 궤도 정거장을 짓는다
      if (lead) for (let i = 0; i < 24; i++) { const a = i / 24, on = (t / 130 + id) % 24 > i; if (i % 3) al(on ? 1 : 0.25, () => arc(x, y, r + 7, r + 7, on ? '#fff3c4' : c, 3, a, a + 0.03, 2)); }
      else if (!info.free && !s.temp && info.room.lead) { const dx = info.cx - x, dy = CY - y, far = Math.hypot(dx, dy), from = (r + 2) / far, to = 1 - (info.r + 3) / far; al(0.22, () => line(x + dx * from, y + dy * from, x + dx * to, y + dy * to, c, 3)); for (let i = 0; i < 3; i++) { const f = from + (to - from) * ((t / 1500 + i / 3 + id * 0.1) % 1); px(x + dx * f - 1, y + dy * f - 1, 2, 2, '#fff3c4'); } }
      else for (let i = 0; i < 4; i++) { const a = t / 420 + i * TAU / 4; px(x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4), 2, 2, '#fff3c4'); }
    } else if (act === 'command') { // 로켓 발사
      const f = (t / 1500 + id * 0.21) % 1, far = r + f * (lead ? 34 : 20), lean = (id % 5 - 2) * 0.16, X = x + Math.sin(lean) * far, Y = y - Math.cos(lean) * far;
      al(1 - f * f, () => { for (let i = 0; i < 9; i++) px(X - Math.sin(lean) * i + hash(i, R(t / 70), 1) * 3 - 1, Y + 4 + i, 2, 1, i < 3 ? '#ffcf5c' : '#9aa0c4'); rocket(X, Y, R(t / 90) % 2); });
      if (f > 0.4) { const k = (f - 0.4) / 0.6, X = x + (lean < 0 ? 1 : -1) * (r * 0.5 + 3), Y = y - r - (1 - k) * (lead ? 20 : 11); al(Math.min(1, (1 - k) * 4), () => { px(X - 1, Y - 4, 3, 1, '#ff8f7a'); px(X - 2, Y - 3, 5, 1, '#f4f6ff'); px(X, Y - 1, 1, 2, '#9aa0c4'); }); } // 다 쓴 추진체는 낙하산을 펴고 내려온다
      if (f < 0.16) glow(x, y - r, r * 0.8, '#ffcf5c', 0.8);
    } else if (act === 'reading-code' || act === 'reading-doc') { // 표면을 훑는 탐사 빛
      const f = Math.sin(t / 620 + id), Y = y + f * r * 0.85, w = Math.sqrt(Math.max(0, r * r - (Y - y) ** 2));
      al(0.85, () => px(x - w, Y, R(w * 2), 1, '#8ff6ff')); al(0.3, () => px(x - w, Y - 2, R(w * 2), 4, '#8ff6ff'));
      for (const k of [-1, 1]) al(0.8, () => arc(x, y, r + 4, r + 4, '#8ff6ff', 8, k < 0 ? 0.44 : -0.06, k < 0 ? 0.56 : 0.06));
    } else if (act === 'thinking') for (let i = 0; i < (lead ? 14 : 8); i++) { const a = t / 900 + i * TAU / (lead ? 14 : 8), k = r + 5 + Math.sin(t / 500 + i * 2) * 2; al(0.45 + 0.55 * (i % 3) / 2, () => px(x + Math.cos(a) * k, y + Math.sin(a) * k * 0.62, i % 3 ? 1 : 2, i % 3 ? 1 : 2, '#dcb8ff')); }
    else if (act === 'compacting') for (let i = 0; i < 12; i++) { const f = 1 - (t / 900 + i / 12) % 1, a = i * 2.4; al(1 - f, () => px(x + Math.cos(a) * (r + f * 14), y + Math.sin(a) * (r + f * 14), 1, 1, '#ffd470')); }
    else if (act === 'lost') { for (let i = 0; i < 3; i++) px(x - r + hash(i, R(t / 110), 4) * r, y - r + hash(i, R(t / 110), 5) * r * 2, R(4 + hash(i, R(t / 110), 6) * r), 1, '#ff5a4f'); }
    else if (act === 'waiting') { al(0.9, () => arc(x, y, r + 4, r + 4, AMBER, lead ? 40 : 18, 0, 1, lead ? 2 : 1)); bang(x, y - r - 4); }
    (s.p.interns || []).slice(0, 4).forEach((_, i, all) => { const a = (S.still ? 0 : t / 1400) + i * TAU / all.length, X = x + Math.cos(a) * (r + 8), Y = y + Math.sin(a) * (r + 8) * 0.5; px(X - 1, Y - 1, 2, 2, '#9cf1d5'); px(X - 3, Y, 1, 1, '#5fb8d8'); px(X + 2, Y, 1, 1, '#5fb8d8'); });
  }
  // 천체 위의 작은 살림. 자세히 봐야 보이는 크기로만 둔다
  const person = (x, y, c = '#f4f6ff') => { px(x, y - 3, 1, 1, '#ffd9b0'); px(x, y - 2, 1, 2, c); };
  function life(s, t) {
    const { act, id, lead, r } = s, at = (a) => [R(s.x + Math.sin(a) * r), R(s.y - Math.cos(a) * r) + 1], hop = (n) => Math.abs(Math.sin(t / n + id)) > 0.7 ? 1 : 0;
    if (act === 'idle') { // 텐트를 치고 모닥불을 피운다
      const [x, y] = at(-0.5), lit = Math.floor(t / 170 + id) % 3;
      px(x, y - 3, 1, 1, '#e8b27a'); px(x - 1, y - 2, 3, 1, '#d08a5a'); px(x - 2, y - 1, 5, 1, '#a8643f');
      px(x + 4, y - 1 - (lit ? 1 : 0), 1, lit ? 2 : 1, lit > 1 ? '#ffe08a' : '#ff9f45');
    } else if (act === 'writing') { // 한 층씩 탑을 쌓는다
      const [x, y] = at(0.5), tall = Math.floor(t / 800 + id) % (lead ? 9 : 5);
      for (let i = 0; i <= tall; i++) px(x - 1, y - 1 - i, 3, 1, i % 2 ? '#8f9ac4' : '#cdd6f5');
      if (Math.floor(t / 400) % 2) px(x, y - 2 - tall, 1, 1, '#ffb02e');
      person(x - 4, y - hop(160), '#ffb454');
    } else if (act === 'reading-code' || act === 'reading-doc') { // 천문대가 고개를 돌린다
      const [x, y] = at(-0.45), look = Math.floor(t / 900 + id) % 3 - 1;
      px(x - 2, y - 2, 5, 2, '#aeb8dc'); px(x - 1, y - 3, 3, 1, '#dfe6ff'); px(x + look, y - 4, 1, 2, '#8ff6ff');
    } else if (act === 'thinking') { const [x, y] = at(Math.sin(t / 1900 + id) * 0.45); person(x, y, '#dcb8ff'); } // 서성인다
    else if (act === 'command') { const [x, y] = at(0.75), up = (t / 1500 + id * 0.21) % 1 < 0.3 ? Math.floor(t / 110) % 2 : 0; person(x, y - up, '#8fd0ff'); if (lead) person(x - 3, y - 1 - (1 - up) * ((t / 1500 + id * 0.21) % 1 < 0.3 ? 1 : 0), '#ffc27a'); } // 발사를 보며 폴짝인다
    else if (act === 'waiting') { const [x, y] = at(0.8), f = Math.floor(t / 220) % 2; person(x, y); px(x + 1, y - 6 + f, 1, 4, '#9aa0c4'); px(x + 2, y - 6 + f, 2, 2, AMBER); } // 깃발을 흔든다
  }
  // 천체 사이를 오가는 연락선. 한 번 다녀오고 한참 쉰다
  function ferry(a, b, t, every, last, c) {
    const turn = Math.floor(t / every), f = (t % every) / last;
    if (f >= 1) return;
    const [p, q] = turn % 2 ? [b, a] : [a, b], dx = q.x - p.x, dy = q.y - p.y, far = Math.hypot(dx, dy) || 1, k = f * f * (3 - 2 * f), from = p.r / far, to = 1 - q.r / far;
    const spot = (k) => { const v = from + (to - from) * k; return [p.x + dx * v, p.y + dy * v - Math.sin(v * Math.PI) * Math.min(26, far * 0.16)]; };
    const [x, y] = spot(k), side = dx < 0 ? 1 : -1;
    al(Math.min(1, Math.sin(f * Math.PI) * 5) * 0.9, () => {
      for (let i = 1; i < 6; i++) { const [X, Y] = spot(Math.max(0, k - i * 2.2 / far)); al(0.5 - i * 0.08, () => px(X, Y, 1, 1, c)); }
      px(x - 1, y - 1, 3, 2, '#dfe6ff'); px(x - side, y - 1, 1, 1, '#7fd6ff'); if (Math.floor(t / 260) % 2) px(x + side, y, 1, 1, '#ffcf5c');
    });
  }
  function traffic(found, t) {
    const leads = found.stars.filter((s) => s.lead && !s.gone).sort((a, b) => a.x - b.x);
    leads.slice(1).forEach((s, i) => ferry(leads[i], s, t + i * 9000, 23000, 12000, '#aeb8e8'));
    for (const lead of leads) {
      const moons = found.stars.filter((s) => s.info === lead.info && !s.lead && !s.temp && !s.gone && s.act !== 'idle');
      if (moons.length) ferry(lead, moons[(lead.id + Math.floor((t + lead.id * 7) / 30000)) % moons.length], t + lead.id * 7, 15000, 5200, lead.info.world.line);
    }
  }
  // 멀리 지나가는 것들: 비행접시와 줄 풀린 우주인. 배경보다 조금 밝은 정도다
  function passing(S, w, h, pad) {
    const t = S.t, go = (every, last, from) => { const k = (t + from) % every / last; return k < 1 ? k : null; }, ufo = go(52000, 13000, 40000), man = go(83000, 30000, 20000);
    if (ufo !== null) { const x = R(ufo * (w + 30) - 15 - pad.l), y = R(h * 0.16 - pad.t + Math.sin(ufo * 22) * 5); al(0.75, () => { px(x - 1, y - 2, 3, 1, '#bff5ff'); px(x - 2, y - 1, 5, 1, '#aeb8dc'); px(x - 4, y, 9, 1, '#7c86ac'); px(x - 3 + Math.floor(t / 180) % 4 * 2, y, 1, 1, '#ffcf5c'); }); }
    if (man !== null) { const x = R(w - man * (w + 20) + 10 - pad.l), y = R(h * 0.84 - pad.t + Math.sin(man * 9) * 9), q = Math.floor(t / 1100) % 4, d = [[0, -1], [1, 0], [0, 1], [-1, 0]][q]; al(0.75, () => { px(x - 1, y - 1, 3, 3, '#c9d1ee'); px(x - 1 + d[0] * 2, y - 1 + d[1] * 2, 3, 3, '#f4f6ff'); px(x + d[0] * 2, y + d[1] * 2, 1, 1, '#5f8fd8'); for (let i = 0; i < 7; i++) al(0.5, () => px(x + 3 + i, y + Math.sin(i + t / 500) * 1.5, 1, 1, '#9aa0c4')); }); }
  }
  function sun(S, busy) {
    const { x, y, r } = SUN, t = S.still ? 0 : S.t, hot = S.calls;
    glow(x, y, r * (3.1 + Math.sin(t / 900) * 0.1), hot ? '#ff8a1e' : '#ff9f3a', 0.9);
    for (let i = 0; i < 150; i++) { // 넘실거리는 불꽃
      const a = i / 150 * TAU, k = 1 + 9 * Math.max(0, noise(Math.cos(a) * 4 + 9, Math.sin(a) * 4 + 9, t / 900) - 0.28) * (hot ? 1.9 : 1.2);
      for (let n = 0; n < k; n++) px(x + Math.cos(a) * (r + n - 1), y + Math.sin(a) * (r + n - 1), 2, 2, n < 2 ? '#ffd76a' : n < 4 ? '#ff9f45' : '#e0562e');
    }
    const frame = Math.floor(t / 320) % 24;
    g.drawImage(art.get('sun' + frame, () => picture(r * 2, r * 2, (i, j) => { const X = (i + 0.5 - r) / r, Y = (j + 0.5 - r) / r, d = X * X + Y * Y; if (d > 1) return null; const n = noise(X * 3 + 20 + Math.cos(frame / 24 * TAU), Y * 3 + 20 + Math.sin(frame / 24 * TAU), 3) + (BAYER[(j % 4) * 4 + i % 4] / 16 - 0.5) * 0.12 - d * 0.18; return n > 0.58 ? [255, 250, 214] : n > 0.4 ? [255, 222, 120] : n > 0.25 ? [255, 180, 70] : [243, 128, 48]; })), x - r, y - r);
    if (hot) bang(x, y - r - 2 - (S.still ? 0 : Math.abs(Math.sin(t / 260)) * 3));
  }
  const bodies = ({ stars }) => stars.map((s) => ({ key: s.key, x: s.x, y: s.y + s.r + 2, h: s.r * 2 + 4, w: Math.max(20, s.r * 2 + 4), home: s.act === 'idle', gone: s.gone, dir: s.moving ? 'walk' : 'f' }));

  return {
    floats: true, wide: 0.5, desk: DESK,
    bodies: (S) => bodies(place(S)),
    draw(ctx, S) {
      const pad = S.pad || NO, found = place(S), busy = found.stars.filter((s) => !['idle', 'waiting', 'exited', 'lost'].includes(s.act)).length;
      g = ctx;
      g.drawImage(space(S.floor, pad), -pad.l, -pad.t);
      const w = S.floor.width + pad.l + pad.r, h = H + pad.t + pad.b;
      for (let i = 0; i < 34; i++) { const f = S.still ? 0.6 : 0.5 + 0.5 * Math.sin(S.t / 700 + i * 1.7); al(f, () => { const x = hash(i, 8, 8) * w - pad.l, y = hash(i, 9, 8) * h - pad.t; px(x, y, 1, 1, '#ffffff'); if (i % 6 === 0) { px(x - 1, y, 3, 1, '#cfd8ff'); px(x, y - 1, 1, 3, '#cfd8ff'); } }); }
      const shoot = (S.t % 7000) / 900, n = Math.floor(S.t / 7000);
      if (!S.still && shoot < 1) for (let i = 0; i < 30; i++) al((1 - i / 30) * Math.sin(shoot * Math.PI), () => px(hash(n, 1, 5) * w * 0.8 - pad.l + shoot * 130 - i, hash(n, 2, 5) * h * 0.5 - pad.t + shoot * 52 - i * 0.4, 1, 1, '#ffffff'));
      for (const info of found.systems.values()) if (!info.room.lead && !info.free) glow(info.cx, CY, 26, info.world.line, 0.5); // 팀장 없는 팀은 성운을 돈다
      for (const s of found.stars) if (!s.lead && !s.info.free && !s.temp && !s.moving && ['writing', 'command', 'reading-code', 'reading-doc', 'thinking'].includes(s.act)) trail(s, S.t);
      if (!S.still) { passing(S, w, h, pad); traffic(found, S.t); }
      sun(S, busy);
      [...found.stars].sort((a, b) => a.y - b.y).forEach((s) => star(s, S));
      g = null;
      const signs = [...S.floor.rooms, ...(S.floor.vacant || [])].map((room) => ({ ...(room.vacant ? { kind: 'vacant' } : { roomId: room.id }), x: room.x + room.width / 2, y: room.vacant ? CY : 14, max: 120, color: room.vacant ? '#8b90b8' : worldOf(room).line, size: 7.6 }));
      if (S.floor.seats.some((seat) => seat.temp)) signs.push({ kind: 'temp', x: 188, y: 356, max: 100, color: '#8b90b8', size: 6.4 });
      return { bodies: bodies(found), signs };
    },
    dispose() { art.clear(); if (back) cache.release(back.canvas); back = null; where.clear(); },
  };
});
