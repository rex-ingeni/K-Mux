// 스킨 파일의 공통 뼈대: 그림 도구, 사람 몸, 자리와 이동. scripts/build-skins.js가 SKIN 자리에 skins/<이름>.js를 넣어
// 혼자 도는 파일로 묶는다. 그래서 여기를 고치면 모든 스킨의 version을 올려 다시 올려야 한다.
OfficeScenes.add('ship', (() => {
  'use strict';

  const H = 366, K = '#1d1a2b', TOP = 8, CYCLE = 1440, SPEED = 0.085;
  const DESK = { x: 12, y: 284, w: 104, h: 62 };
  const NO_PAD = { l: 0, r: 0, t: 0, b: 0 };

  function create({ doc, layout, cache }) {
    let g = null, PAD = NO_PAD, W = 0, RM = [], TB = [];
    let rooms = '', level = null, last = 0, backdrop = null;
    const where = new Map(), art = cache.create(12 * 1024 * 1024);
    const R = Math.round;
    const px = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(R(x), R(y), R(w), R(h));
    };
    const box = (x, y, w, h, c, o = K) => {
      px(x + 1, y, w - 2, h, o);
      px(x, y + 1, w, h - 2, o);
      px(x + 1, y + 1, w - 2, h - 2, c);
    };
    const el = (cx, cy, rx, ry, c) => {
      g.fillStyle = c;
      for (let y = -Math.ceil(ry); y <= ry; y++) {
        const w = R(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01))));
        if (w > 0) g.fillRect(R(cx - w), R(cy + y), w * 2, 1);
      }
    };
    const ring = (cx, cy, rx, ry, c, n = 60, s = 1, from = 0, to = 1) => {
      for (let i = 0; i < n; i++) {
        const a = (from + ((to - from) * i) / n) * Math.PI * 2;
        px(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, s, s, c);
      }
    };
    const po = (pts, c) => {
      g.fillStyle = c;
      const ys = pts.map(p => p[1]);
      for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
        const xs = [];
        pts.forEach((p, i) => {
          const q = pts[(i + 1) % pts.length];
          if (p[1] <= y + 0.5 !== q[1] <= y + 0.5) xs.push(p[0] + ((y + 0.5 - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
        });
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) g.fillRect(R(xs[i]), y, Math.max(1, R(xs[i + 1]) - R(xs[i])), 1);
      }
    };
    const ln = (x0, y0, x1, y1, w, c) => {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let i = 0; i <= n; i++) px(x0 + ((x1 - x0) * i) / n - w / 2, y0 + ((y1 - y0) * i) / n - w / 2, w, w, c);
    };
    const al = (a, f) => {
      const b = g.globalAlpha;
      g.globalAlpha = b * a;
      f();
      g.globalAlpha = b;
    };
    const add = (a, f) => {
      g.globalCompositeOperation = 'lighter';
      al(a, f);
      g.globalCompositeOperation = 'source-over';
    };
    const glow = (x, y, rr, c, a = 0.3) => {
      for (let i = 5; i > 0; i--) add(a / 5, () => el(x, y, (rr * i) / 5, (rr * i) / 5, c));
    };
    const rnd = s => () =>
      ((s = Math.imul(s ^ (s >>> 15), s | 1)), (s ^= s + Math.imul(s ^ (s >>> 7), s | 61)), (s ^ (s >>> 14)) >>> 0) / 4294967296;
    const clip = (x, y, w, h, f) => {
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      f();
      g.restore();
    };
    const wave = (t, p = 1) => Math.sin(t * Math.PI * 2 * p);
    function sheet(w, h, paint, line) {
      const canvas = doc.createElement('canvas'), before = g;
      canvas.width = w;
      canvas.height = h;
      g = canvas.getContext('2d', line ? { willReadFrequently: true } : undefined);
      paint();
      if (line) outline(w, h, line);
      g = before;
      return canvas;
    }
    function outline(w, h, color) {
      const { data } = g.getImageData(0, 0, w, h),
        edge = [];
      const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 0;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++)
          if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) edge.push([x, y]);
      g.fillStyle = color;
      for (const [x, y] of edge) g.fillRect(x, y, 1, 1);
    }
    const paper = (key, w, h, paint, line) => art.get(key, () => sheet(w, h, paint, line));
    function drawBack() {
      const key = [rooms, PAD.l, PAD.r, PAD.t, PAD.b].join('|');
      if (backdrop?.key !== key) {
        if (backdrop) cache.release(backdrop.canvas);
        backdrop = {
          key,
          canvas: sheet(W + PAD.l + PAD.r, H + PAD.t + PAD.b, () => {
            g.save();
            g.translate(PAD.l, PAD.t);
            scene.back();
            g.restore();
          }),
        };
      }
      g.drawImage(backdrop.canvas, -PAD.l, -PAD.t);
    }
    const put = (c, x, y, ox, oy, flip) => {
      if (!flip) return g.drawImage(c, R(x) - ox, R(y) - oy);
      g.save();
      g.translate(R(x), 0);
      g.scale(-1, 1);
      g.drawImage(c, -ox, R(y) - oy);
      g.restore();
    };

    /* ---- 사람: 관절을 가진 몸 하나에 의상과 소품을 입힌다 ---- */
    const FACES = ['#ffdcb8', '#f3bf93', '#c98a62', '#8b5a43'];
    const shade = (c, k) =>
      '#' +
      [1, 3, 5]
        .map(i =>
          Math.max(0, Math.min(255, R(parseInt(c.slice(i, i + 2), 16) * k)))
            .toString(16)
            .padStart(2, '0'),
        )
        .join('');
    function body(o) {
      const { skin, hair, style = 0, cloth, trim, pants, boot = '#2b2536', look = 0, sit } = o,
        hs = shade(hair, 1.35),
        cs = shade(cloth, 0.74);
      const [lh, rh] = o.hands || [
          [-7, -8],
          [7, -8],
        ],
        legs = o.legs || [[-3, 0], [3, 0]];
      o.back?.();
      if (o.cape)
        po([[-4, -18], [5, -18], [7 - look * 2, -4], [3 - look * 3, -2], [-9 - look * 2, -3]], o.cape);
      if (style === 1) {
        el(-look * 0.6, -21, 8.5, 10, hair);
        px(-8 - look * 0.6, -20, 4, 9, hair);
        px(5 - look * 0.6, -20, 3, 8, hair);
      }
      if (style === 2) {
        el(-9 - look * 0.4, -22, 3, 6, hair);
        el(9 - look * 0.4, -22, 3, 6, hair);
      }
      if (sit === 'side') {
        ln(-1, -8, 7, -8, 4, pants);
        ln(7, -8, 7, -2, 3.5, pants);
        px(5, -2, 6, 2, boot);
      } else if (sit === 'ground') {
        ln(-3, -9, -9, -5, 4, pants);
        ln(3, -9, 9, -5, 4, pants);
        px(-13, -7, 5, 4, boot);
        px(8, -7, 5, 4, boot);
      } else if (sit === 'front') {
        ln(-3, -7, -4, -2, 4, pants);
        ln(3, -7, 4, -2, 4, pants);
        px(-7, -2, 5, 2, boot);
        px(2, -2, 5, 2, boot);
      } else if (sit !== 'hide')
        for (const [i, [fx, fy]] of legs.entries()) {
          const hx = i ? 2.5 : -2.5;
          ln(hx, -9, (hx + fx) / 2 + (o.knee || 0), (-9 + fy) / 2, 3.6, pants);
          ln((hx + fx) / 2 + (o.knee || 0), (-9 + fy) / 2, fx, fy - 2, 3.2, pants);
          px(fx - 2, fy - 3, 5, 3, boot);
        }
      if (o.skirt)
        po([[-5, -11], [5, -11], [8, -5], [-8, -5]], o.skirt);
      px(-5, -18, 10, 10, cloth);
      px(3, -17, 2, 9, cs);
      o.chest?.();
      px(-5, -10, 10, 2, trim);
      const arm = (sx, [hx, hy]) => {
        ln(sx, -15.5, (sx + hx) / 2, (-15.5 + hy) / 2 + 1, 3.6, o.sleeve || cloth);
        ln((sx + hx) / 2, (-15.5 + hy) / 2 + 1, hx, hy, 3, o.sleeve || cloth);
        px(hx - 1.5, hy - 1.5, 3, 3, o.glove || skin);
      };
      if (!o.armsFront) {
        arm(-5, lh);
        arm(5, rh);
      }
      el(0, -26, 8.5, 8, hair);
      el(-1, -30, 5, 2.5, hs);
      px(-6 + look * 0.7, -27, 12, 6, skin);
      px(-5 + look * 0.7, -21, 10, 2, skin);
      px(-4 + look * 0.7, -19, 8, 1, shade(skin, 0.86));
      px(-7 + look * 0.4, -28, 14, 2, hair);
      if (style === 0) {
        px(-6 + look, -26, 3, 1, hair);
        px(1 + look, -26, 4, 1, hair);
      }
      if (style === 3) {
        for (const k of [-6, -2, 2, 6])
          po([[k - 2, -31], [k + 2, -31], [k + 1, -36]], hair);
        px(-1 + look, -26, 3, 2, hair);
      }
      if (style === 1) px(-7 + look * 0.4, -26, 2, 6, hair);
      if (style === 2) px(-4 + look, -26, 8, 1, hair);
      const e = R(look * 1.1);
      if (o.shut) {
        px(-4 + e, -23, 3, 1, K);
        px(2 + e, -23, 3, 1, K);
      } else {
        px(-4 + e, -25, 2, 4, K);
        px(2 + e, -25, 2, 4, K);
        px(-4 + e, -25, 1, 1, '#fff');
        px(2 + e, -25, 1, 1, '#fff');
      }
      px(-6 + e, -21, 2, 1, '#f09a8c');
      px(4 + e, -21, 2, 1, '#f09a8c');
      if (o.mouth) px(-1 + e, -21, 3, 2, '#8d2f3c');
      else px(-1 + e, -20, 2, 1, '#a5564e');
      o.hat?.();
      if (o.armsFront) {
        arm(-5, lh);
        arm(5, rh);
      }
      o.front?.(lh, rh);
    }
    const person = (key, x, y, o, flip) =>
      put(
        paper(
          'p|' + key,
          96,
          84,
          () => {
            g.translate(48, 66 - (o.up || 0));
            body(o);
          },
          K,
        ),
        x,
        y,
        48,
        66,
        flip,
      );
    /* 승인 대기는 어느 스킨이든 똑같이: 멈춰 서서 정면을 보고, 받을 것을 들어 보인다 */
    const asking = paint => ({
      look: 0,
      armsFront: true,
      hands: [[-6, -13], [6, -13]],
      front: () => {
        box(-6, -19, 12, 12, '#ffb02e');
        paint?.();
        px(-1, -17, 2, 5, K);
        px(-1, -11, 2, 2, K);
      },
    });
    const alarm = (x, y, t) => {
      add(0.2, () => {
        const top = TRAITS.alarmTop(y);
        po([[x - 7, top], [x + 7, top], [x + 17, y], [x - 17, y]], '#ffb02e');
      });
      al(0.5, () => el(x, y, 18, 4, '#ffb02e'));
    };
    const bang = (x, y, t) => {
      const j = (Math.floor(t / 260) % 2) * 2;
      box(x - 5, y - 52 - j, 10, 15, '#ffb02e');
      px(x - 1, y - 49 - j, 3, 6, K);
      px(x - 1, y - 41 - j, 3, 2, K);
    };
    const HAIRS = ['#4a3550', '#8a4f33', '#e0a84f', '#c4573c', '#a9b2c9', '#35527a', '#5b3a2e', '#d98fb0', '#3e6b57'];

    /* ---- 이동: 쉬는 곳 ↔ 문 ↔ 일터 ---- */
    function arrange(floor) {
      const next = JSON.stringify([floor.index, floor.width, floor.rooms.map(room => [room.id, room.width, room.theme])]);
      if (next === rooms) return;
      rooms = next;
      if (floor.index !== level) where.clear();
      level = floor.index;
      W = floor.width;
      const used = [];
      const pick = own => {
        const th = used.includes(own) ? ([0, 1, 2].find(t => !used.includes(t)) ?? own) : own;
        used.push(th);
        return th;
      };
      RM = [
        ...floor.rooms.map(room => ({
          id: room.id,
          x: room.x,
          w: room.width,
          th: pick(layout.THEMES.indexOf(room.theme) % 3),
          pods: podsOf(room),
        })),
        ...floor.vacant.map(room => ({ id: room.id, x: room.x, w: room.width, th: pick(used[0] ?? 0), pods: 0, vacant: true })),
      ];
      const from = 252, to = W - 90, count = Math.max(1, Math.floor((to - from) / TRAITS.tableGap));
      TB = Array.from({ length: count }, (_, i) => R(from + ((i + 0.5) * (to - from)) / count));
    }
    function seatsIn(room) {
      const seats = layout.seatsOf(room), desk = seats.find(seat => room.items[seat.item].kind === 'lead-desk');
      return { desk: desk?.id, order: seats.filter(seat => seat !== desk).map(seat => seat.id) };
    }
    const podsOf = room => Math.max(0, Math.ceil((seatsIn(room).order.length - 5) / 2));
    function slotOf(room, seatId) {
      const { desk, order } = seatsIn(room),
        at = order.indexOf(seatId);
      if (room.shared) return seatId === desk ? order.length : at;
      return seatId === desk ? 0 : at + 1;
    }
    /* 벽 장식 자리: 문과 문 사이 */
    const wall = f => {
      let n = 0;
      RM.forEach((room, i) => {
        const end = RM[i + 1] ? RM[i + 1].x + 70 : W - 90;
        for (let x = room.x + 146; x + 58 <= end; x += 72) f(x, n++);
      });
    };
    function restAt(w, rest) {
      if (rest[w.rest]) return;
      const used = new Set([...where.values()].map(other => other.rest));
      w.rest = rest.findIndex((_, i) => !used.has(i));
    }
    function retarget(w, spot, temp) {
      if (!w.path.length) {
        [w.x, w.y] = spot;
        return;
      }
      if (w.path.length > 1 && (temp || w.mark === 'rest')) w.path.at(-2)[0] = spot[0];
      w.path[w.path.length - 1] = spot;
    }
    function advance(w, step) {
      let dir = 0;
      while (w.path.length && step > 0) {
        const [x, y, jump] = w.path[0], far = Math.hypot(x - w.x, y - w.y);
        if (!jump) dir = x - w.x;
        if (jump || far <= step) {
          w.x = x;
          w.y = y;
          w.path.shift();
          if (!jump) step -= far;
        } else {
          w.x += ((x - w.x) / far) * step;
          w.y += ((y - w.y) / far) * step;
          step = 0;
        }
      }
      if (w.path.length) w.face = Math.abs(dir) > 1 ? Math.sign(dir) : 0;
    }
    function locate(S) {
      PAD = S.pad || NO_PAD;
      arrange(S.floor);
      const step = Math.min(100, Math.max(0, S.t - last)) * SPEED;
      last = S.t;
      const here = new Set(S.floor.seats.map(seat => seat.paneKey)), staff = [], gone = [];
      for (const key of where.keys()) if (!here.has(key)) where.delete(key);
      const rest = TB.flatMap(x => [[x - 34, 326], [x, 326], [x + 34, 326]]);
      for (const seat of S.floor.seats) {
        const key = seat.paneKey, p = S.people.get(key), temp = !!seat.temp;
        const room = S.floor.rooms.find(item => item.id === seat.roomId), at = RM.findIndex(item => item.id === seat.roomId),
          info = RM[at];
        const lead = !temp && room.lead === key, slot = temp ? 0 : slotOf(room, seat.seatId);
        let spot;
        if (temp) spot = [144 + seat.seatId.split(':')[1] * 34, 330];
        else {
          const [x, y] = scene.spot(info, slot);
          spot = [info.x + x, y];
        }
        if (p.activity === 'exited') {
          where.delete(key);
          gone.push({ key, x: spot[0], y: spot[1], th: info.th, lead });
          continue;
        }
        let w = where.get(key);
        if (!w) where.set(key, (w = {}));
        const place = temp ? 'temp' : seat.roomId + '@' + info.x;
        if (w.place !== place) Object.assign(w, { place, mark: null, path: [] });
        const home = p.activity === 'idle';
        if (home && w.rest !== -1) restAt(w, rest);
        if (!home) w.rest = undefined;
        const stand = home && w.rest < 0; // 쉼터가 다 차면 자기 자리에서 쉰다
        if (home && !stand) spot = rest[w.rest];
        const mark = home && !stand ? 'rest' : 'work';
        if (!w.mark) [w.x, w.y] = spot;
        else if (w.mark !== mark) {
          const route = ROUTE[home ? 'out' : 'back'];
          w.path = temp ? [[w.x, 302], [spot[0], 302], spot] : [...route(home ? spot[0] : w.x, info.x + 106, info.x), spot];
        } else if (w.to[0] !== spot[0] || w.to[1] !== spot[1]) retarget(w, spot, temp);
        w.mark = mark;
        w.to = spot;
        if (S.still && w.path.length) {
          [w.x, w.y] = spot;
          w.path = [];
        }
        advance(w, step);
        const index = layout.hashOf(key) % 5040;
        staff.push({
          key,
          p,
          act: p.activity === 'compacting' ? 'thinking' : p.activity,
          index,
          art: [index, lead, info.th, temp ? 't' : slot].join('.'),
          slot,
          ti: temp ? -1 : at,
          th: info.th,
          temp,
          lead,
          x: w.x,
          y: w.y,
          walking: w.path.length > 0,
          face: w.face || 0,
          home,
          stand,
        });
      }
      return { staff, gone };
    }
    const walkPose = t => {
      const f = Math.floor(t / 110) % 4;
      return {
        f,
        legs: [[[-5, 0], [5, -1]], [[-1, -2], [1, 0]], [[5, -1], [-5, 0]], [[1, 0], [-1, -2]]][f],
        hands: [[[-3, -8], [3, -9]], [[-6, -8], [6, -8]], [[-8, -9], [8, -8]], [[-6, -8], [6, -8]]][f],
        up: f % 2,
      };
    };
    const busyIn = (A, ti) => A.filter(a => a.ti === ti && !a.home && !a.walking && !['waiting', 'lost'].includes(a.act));
    const frameAt = (t, a) => Math.floor(((t + a.index * 410) % CYCLE) / 120); // 0..11

const TEAM = ['#ff8a4c', '#4cc3ff', '#8ee06a'];
const TRAITS = { wide: 0.55, tableGap: 106, sitFoot: 17, leadFoot: 20, leadHeight: 54, alarmTop: y => (y > 250 ? 252 : TOP + 4) };
const ROUTE = {
  out: (x, dx) => [[dx, 230], [dx, 288, 1], [dx, 298], [x, 298]],
  back: (x, dx) => [[x, 298], [dx, 298], [dx, 288], [dx, 230, 1]],
};
function ship() {
  const fitX = ({ w, pods }, x) => R(50 + ((x - 50) * (w - 100)) / (layout.roomWidth(pods) - 100));
  const deckX = ({ pods }) => 106 + 58 * (pods >> 1) - (pods === 1 ? 2 : 0);
  const capX = m => fitX(m, deckX(m));
  const spot = (m, s) => {
    if (!s) return [capX(m), 186];
    if (s === 5) return [Math.max(capX(m) - 27, fitX(m, deckX(m) - 27)), 136];
    if (s < 5) return [s % 2 ? 50 : m.w - 50, s < 3 ? 148 : 206];
    const k = (s - 6) >> 1, left = k % 2 === 1, n = (k >> 1) + 1;
    return [fitX(m, left ? 50 + 58 * n : layout.roomWidth(m.pods) - 50 - 58 * n), s % 2 ? 206 : 148];
  };
  const faceLeft = (m, s) => s === 5 || spot(m, s)[0] < capX(m),
    M = { top: '#9aa7c6', hi: '#cfd9ee', side: '#4b5674', low: '#323b56', dark: '#161d36' },
    C1 = '#5fd4ff';
  const PLANET = [['#4f8fe0', '#7fb8f5', '#2f63ad'], ['#d98a5a', '#f2b88a', '#a35f3a'], ['#58b98f', '#8fe0bb', '#36836a']];
  /* 층 바깥: 우주를 나는 배의 단면. 위는 갑판, 왼쪽은 엔진, 오른쪽은 뱃머리, 아래는 행성 */
  const around = () => {
    const { l, r, t, b } = PAD, left = -l, all = W + l + r, q = rnd(91);
    px(left, -t, all, H + t + b, '#070a1e');
    for (const [fx, y, rx, ry, c] of [[0.2, -t * 0.62, 150, 46, '#3a2a78'], [0.28, -t * 0.55, 90, 26, '#5a3a98'], [0.8, -t * 0.4, 170, 38, '#1d3f78'], [0.72, -t * 0.46, 90, 20, '#2a5a98']])
      for (let i = 4; i; i--) al(0.1, () => el(left + all * fx, y, (rx * i) / 4, (ry * i) / 4, c));
    for (let i = 0; i < (all * (H + t + b)) / 900; i++) px(left + q() * all, -t + q() * (H + t + b), q() < 0.12 ? 2 : 1, 1, q() < 0.25 ? '#ffffff' : '#7583b8');
    if (t > 110) {
      const x = left + all * 0.84, y = -t * 0.68;
      el(x, y, 21, 21, '#d98a5a');
      el(x - 4, y - 5, 14, 13, '#f2b88a');
      for (const k of [-7, 1, 9]) px(x - 17, y + k, 32, 2, '#b06a42');
      ring(x, y, 34, 8, '#e8d2b0', 220, 2, 0.02, 0.48);
    }
    if (b > 24) {
      const x = W * 0.62, rx = all * 0.7, y = H + b + 130;
      for (const [grow, a] of [[12, 0.1], [7, 0.16], [3, 0.3]]) al(a, () => el(x, y, rx + grow * 2, 130 + Math.min(b - 22, 74) + grow, '#7fd0ff'));
      const top = 130 + Math.min(b - 22, 74);
      el(x, y, rx, top, '#2f63ad');
      el(x - 20, y + 5, rx - 26, top - 5, '#3f7fd0');
      for (let i = 0; i < 26; i++) al(0.8, () => el(x + (q() - 0.5) * rx * 1.3, H + b - q() * Math.min(b - 30, 60) + 6, 14 + q() * 26, 2 + q() * 4, i % 3 ? '#58b98f' : '#e9f3ff'));
    }
    /* 선체 */
    px(W, 0, 10, H, M.side);
    px(W, 0, 1, H, M.dark);
    const nose = Math.max(0, Math.min(r - 10, 74)), plate = (y, h) => {
      px(-12, y, W + 24, h, M.side);
      for (let x = -4; x < W + 8; x += 34) px(x, y, 1, h, M.low);
    };
    if (r > 8) {
      po([[W + 8, -12], [W + 20, -8], [W + nose, H * 0.5], [W + nose, H * 0.64], [W + 20, H + 8], [W + 8, H + 12]], M.dark);
      po([[W + 8, -10], [W + 19, -6], [W + nose - 3, H * 0.51], [W + nose - 3, H * 0.63], [W + 19, H + 6], [W + 8, H + 10]], M.side);
      po([[W + 8, -10], [W + 15, -8], [W + nose * 0.62, H * 0.5], [W + 8, H * 0.5]], '#66739a');
      for (const y of [70, 130, 190]) { box(W + 13, y, 8, 20, '#9fe6ff'); px(W + 14, y + 1, 2, 18, '#fff'); }
      if (nose > 36) { el(W + nose - 9, H * 0.57, 4, 12, '#fff6c2'); }
    }
    plate(-12, 12);
    px(-12, -12, W + 24, 2, M.hi);
    plate(H, 12);
    px(-12, H + 10, W + 24, 2, M.dark);
    if (l > 0) {
      px(-12, 0, 12, H, M.side);
      px(-12, 0, 2, H, M.top);
      for (const y of ENGINES) {
        po([[-12, y - 26], [-24, y - 20], [-24, y + 20], [-12, y + 26]], M.top);
        po([[-24, y - 15], [-36, y - 23], [-36, y + 23], [-24, y + 15]], M.dark);
        po([[-25, y - 13], [-34, y - 20], [-34, y + 20], [-25, y + 13]], M.low);
      }
    }
    if (t > 30) {
      const a = W * 0.28, z = W * 0.66;
      po([[a - 16, -12], [a + 4, -32], [z - 10, -32], [z + 24, -12]], M.dark);
      po([[a - 13, -12], [a + 5, -30], [z - 11, -30], [z + 20, -12]], M.top);
      for (let x = a + 14; x < z - 16; x += 18) { px(x, -25, 11, 6, M.dark); px(x + 1, -24, 9, 4, (x | 0) % 3 ? '#ffe9a8' : '#9fe6ff'); }
      if (t > 66) {
        px(a + 22, -62, 2, 30, M.top);
        px(a + 21, -64, 4, 3, '#ff6f5a');
        po([[z - 46, -54], [z - 18, -46], [z - 30, -36]], M.hi);
        ln(z - 32, -42, z - 32, -30, 2, M.top);
        el(z - 40, -55, 2, 2, C1);
      }
    }
    if (b > 20) {
      po([[30, H + 12], [58, H + 24], [W - 58, H + 24], [W - 30, H + 12]], M.low);
      for (let x = 70; x < W - 66; x += 26) px(x, H + 17, 10, 2, C1);
    }
  };
  const ENGINES = [70, 300];
  /* 일하는 사람이 많을수록 별이 빨리 지나가고 엔진 불꽃이 길어진다 */
  const sailing = { t: null, far: 0 };
  const voyage = (t, count) => {
    const { l, r, t: up, b } = PAD;
    sailing.far += Math.min(200, Math.max(0, t - (sailing.t ?? t))) * (0.012 + 0.016 * Math.min(6, count));
    sailing.t = t;
    const all = W + l + r, long = count ? 4 + Math.min(6, count) * 2 : 1;
    const zones = [[-up, Math.max(0, up - 68)], [H + 28, Math.max(0, Math.min(b - 28, 30))]];
    for (const [from, h] of zones)
      for (let i = 0; i < Math.min(36, (all * h) / 2600); i++) {
        const near = 1 + (i % 3) * 0.7, x = all - ((i * 131 + sailing.far * near) % (all + 20));
        px(-l + x, from + ((i * 47) % Math.max(1, h)), long * near, 1, i % 4 ? '#8fa0d8' : '#ffffff');
      }
    if (l > 38 && count)
      for (const y of ENGINES) {
        const reach = Math.min(l - 36, 16 + Math.min(6, count) * 6 + wave(t / 170 + y) * 4);
        add(0.35, () => po([[-36, y - 20], [-36, y + 20], [-36 - reach, y]], '#4cc3ff'));
        po([[-36, y - 13], [-36, y + 13], [-36 - reach * 0.7, y]], '#9fe6ff');
        po([[-36, y - 6], [-36, y + 6], [-36 - reach * 0.4, y]], '#ffffff');
      }
  };
  const back = () => {
    around();
    px(0, 0, W, H, '#232b42');
    RM.forEach(m =>
      clip(m.x, 8, m.w, 228, () => {
        const { x, w: RW, th: i } = m,
          c = capX(m);
        px(x, 8, RW, 228, '#2c3550');
        px(x, 104, RW, 132, '#3c4763');
        for (let k = -24; k <= 24; k++) ln(x + c + k * 13, 104, x + c + k * 24, 236, 1, '#333d57');
        for (const y of [112, 124, 140, 162, 190, 222]) px(x, y, RW, 1, '#333d57');
        for (const k of [-1, 1]) {
          const a = x + c + k * 42, b = x + c + k * 48;
          ln(a, 104, b, 236, 2, TEAM[i]);
        }
        el(x + c, 193, 47, 20, '#1b2238');
        el(x + c, 190, 46, 19, '#4b5674');
        el(x + c, 189, 45, 18, '#39435f');
        ring(x + c, 189, 44, 17, TEAM[i], 260, 1);
        el(x + c, 187, 37, 14, '#1b2238');
        el(x + c, 185, 36, 13, '#66739a');
        el(x + c, 185, 34, 12, '#505c80');
        for (const k of [-1, 1]) {
          px(x + c + k * 24 - 4, 181, 8, 1, '#7f8db5');
          px(x + c + k * 26 - 4, 187, 8, 1, '#3f4a6a');
        }
      }),
    );
    for (const a of [0, ...RM.map(v => v.x + v.w)]) {
      px(a, 0, 8, 250, M.low);
      px(a + 1, 0, 1, 250, '#56617f');
      for (let y = 16; y < 236; y += 24) px(a + 4, y, 2, 2, '#8d99b8');
    }
    px(0, 0, W, 8, M.low);
    px(0, 236, W, 52, '#39435f');
    px(0, 236, W, 12, '#232b42');
    px(0, 237, W, 1, '#56617f');
    for (let k = 0; k < W; k += 38) {
      px(k, 250, 1, 34, '#2c3550');
      px(k + 1, 250, 1, 34, '#4b5674');
    }
    px(0, 252, W, 3, '#566284');
    px(0, 256, W, 1, '#232b42');
    px(0, 282, W, 6, '#566284');
    px(0, 284, W, 1, C1);
    px(0, 288, W, 78, '#46516e');
    for (let y = 288, r = 0; y < H; y += 16, r++) {
      px(0, y, W, 1, '#39435c');
      for (let k = (r % 2) * 20; k < W; k += 40) px(k, y, 1, 16, '#39435c');
    }
    al(0.2, () => px(0, 288, W, 4, '#000'));
    RM.forEach(({ x, th: i }) => {
      const d = x + 106;
      box(d - 17, 244, 34, 44, M.side);
      px(d - 13, 248, 26, 40, '#10172c');
      px(d - 13, 248, 26, 3, TEAM[i]);
      el(d, 288, 15, 3, TEAM[i]);
    });
    wall((a, n) => {
      a += 8;
      el(a + 14, 267, 16, 14, K);
      el(a + 14, 267, 15, 13, M.top);
      el(a + 14, 267, 11, 10, '#0a1030');
      for (let i = 0; i < 9; i++) px(a + 6 + ((i * 7) % 17), 260 + ((i * 5) % 14), 1, 1, '#fff');
      el(a + 19, 271, 4, 4, '#c98ad8');
    });
    box(124, 334, 108, 12, M.low);
    px(126, 335, 104, 1, '#8ee06a');
    g.save();
    g.translate(W - 684, 0);
    for (const a of [602, 640]) {
      box(a, 252, 34, 84, M.top);
      box(a + 4, 258, 26, 62, '#9fe6ff');
      al(0.5, () => px(a + 7, 260, 4, 56, '#fff'));
      px(a + 5, 308, 24, 11, '#6b4a33');
      px(a + 5, 308, 24, 2, '#8a6244');
      ln(a + 17, 308, a + 17, 274, 2, '#2f7a45');
      for (const [k, y, c] of [[-5, 300, 0], [5, 294, 1], [-5, 286, 1], [5, 280, 0], [0, 272, 1]])
        el(a + 17 + k, y, 5, 3, c ? '#58b96a' : '#3f9a55');
      for (const [k, y] of [[-6, 293], [6, 287], [-4, 279]])
        el(a + 17 + k, y, 2, 2, a > 620 ? '#ffd257' : '#ff6f5a');
      px(a + 12, 325, 10, 4, '#8ee06a');
    }
    g.restore();
  };
  const table = (x, t) => {
    al(0.25, () => px(x - 46, 343, 92, 4, '#000'));
    box(x - 48, 320, 96, 9, M.top);
    px(x - 47, 321, 94, 2, M.hi);
    px(x - 46, 326, 92, 1, C1);
    box(x - 8, 329, 16, 14, M.side);
    box(x - 18, 341, 36, 5, M.low);
    box(x - 26, 315, 16, 5, '#e9eef8');
    px(x - 24, 314, 4, 3, '#8ee06a');
    px(x - 18, 314, 5, 3, '#ff9a5c');
    box(x + 10, 315, 16, 5, '#e9eef8');
    px(x + 12, 314, 5, 3, '#ffd257');
  };
  function look(a) {
    const C = TEAM[a.th], n = a.index, cap = a.lead;
    return {
      skin: FACES[[0, 1, 0, 2, 0, 1, 3, 0, 1][n % 9]],
      hair: HAIRS[(n + 2) % 9],
      style: [0, 1, 3, 1, 0, 2, 3, 2, 1][n % 9],
      cloth: cap ? '#f5f7fc' : C,
      sleeve: cap ? '#f5f7fc' : C,
      trim: cap ? '#e6bb52' : '#2b3350',
      pants: cap ? '#26315c' : '#2b3350',
      boot: '#161d36',
      cape: cap ? shade(C, 0.85) : null,
      chest: () => {
        if (cap) {
          px(-1, -18, 2, 8, '#26315c');
          px(-5, -18, 3, 2, '#e6bb52');
          px(2, -18, 3, 2, '#e6bb52');
          px(-4, -14, 2, 2, '#ff6f5a');
        } else {
          px(-5, -18, 10, 2, '#2b3350');
          px(2, -15, 2, 2, '#fff');
        }
      },
      hat: () => {
        if (cap) {
          po([[-10, -29], [10, -29], [11, -36], [0, -39], [-11, -36]], '#f5f7fc');
          px(-9, -31, 18, 3, '#26315c');
          px(-10, -28, 20, 2, K);
          px(-2, -35, 4, 4, '#ffd257');
        } else {
          px(-9, -26, 2, 6, '#2b3350');
          px(-8, -33, 16, 1, '#2b3350');
          px(-10, -25, 3, 4, '#e9eef8');
          ln(-8, -20, -3, -18, 1, '#e9eef8');
        }
      },
    };
  }
  const fly = new Map();
  const view = (S, A, ti) => {
    const t = S.t, { th, w: RW } = RM[ti],
      x = RM[ti].x + 6,
      y = 14, w = RW - 12, h = 80, team = busyIn(A, ti),
      on = team.length > 0, has = k => team.some(a => a.act === k), st = fly.get(ti) || { d: 0, r: 0, at: t };
    const dt = Math.min(100, Math.max(0, t - st.at));
    st.at = t;
    st.d += dt * (on ? 0.012 + 0.012 * team.length : 0);
    const roll = has('writing') ? wave(t / 4200) : 0;
    st.r += (roll - st.r) * Math.min(1, dt / 250);
    fly.set(ti, st);
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    ['#060919', '#0a0f2a', '#10173c', '#182050'].forEach((c, i) => px(x, y + i * 20, w, 20, c));
    const cx = x + w / 2 + st.r * 22, cy = y + 38;
    al(0.25, () => {
      el(cx - 60, cy - 10, 50, 16, ['#5a3a9a', '#2f6a8a', '#8a3a6a'][th]);
      el(cx + 50, cy + 16, 60, 14, ['#2f5aa0', '#6a3a8a', '#3a7a6a'][th]);
    });
    for (let i = 0; i < (80 * w) / 200; i++) {
      const a = i * 2.399 + st.r * 0.25, z = (i * 0.137 + st.d * 0.06) % 1, r = 6 + z * z * w * 0.75,
        sx = cx + Math.cos(a) * r * 1.3, sy = cy + Math.sin(a) * r * 0.8,
        len = on ? z * z * (5 + team.length * 4) : 0;
      ln(sx, sy, sx + Math.cos(a) * len * 1.3, sy + Math.sin(a) * len * 0.8, z > 0.75 ? 2 : 1, z > 0.5 ? '#fff' : '#8c9ad6');
    }
    const P = PLANET[th], pr = 19, ox = cx + [-46, 50, -50][th], oy = cy + [6, -4, -2][th];
    el(ox, oy, pr, pr, P[0]);
    el(ox - 4, oy - 5, pr - 7, pr - 8, P[1]);
    for (const k of [-8, 2, 9]) px(ox - Math.sqrt(pr * pr - k * k) + 2, oy + k, Math.sqrt(pr * pr - k * k) * 1.5, 2, P[2]);
    if (th === 1) {
      ln(ox - 32, oy + 6, ox + 32, oy - 6, 2, '#f6dca8');
    }
    al(0.35, () => {
      el(ox + 7, oy + 5, pr - 7, pr - 7, '#060919');
    });
    const rock = (rx, ry, s) => {
      el(rx, ry, s, s * 0.85, '#7d7488');
      el(rx - s * 0.3, ry - s * 0.3, s * 0.5, s * 0.4, '#a59cb0');
      px(rx + s * 0.2, ry, s * 0.4, s * 0.3, '#5a5266');
    };
    const shot = has('command'), u = (t % 1440) / 1440, rx = cx + [44, -44, 46][th], ry = cy - 6 + wave(t / 3000) * 4;
    if (!shot || u < 0.5) rock(rx, ry, 9);
    rock(cx + 78, cy + 22, 5);
    rock(cx - 84, cy - 22, 4);
    if (shot) {
      if (u > 0.28 && u < 0.5)
        for (const s of [0, w]) {
          add(0.5, () => ln(x + s, y + h, rx, ry, 5, '#ff5a6a'));
          ln(x + s, y + h, rx, ry, 2, '#fff');
        }
      if (u >= 0.5 && u < 0.85) {
        const b = (u - 0.5) / 0.35;
        add(1 - b, () => {
          el(rx, ry, 8 + b * 20, 7 + b * 16, '#ff9a3c');
          el(rx, ry, 5 + b * 9, 5 + b * 8, '#fff3c4');
        });
        for (let i = 0; i < 8; i++) px(rx + Math.cos(i * 0.8) * b * 30, ry + Math.sin(i * 0.8) * b * 24, 3, 3, '#a59cb0');
      }
    }
    if (team.some(a => a.act.startsWith('reading'))) {
      const sx = x + ((t / 14) % w);
      add(0.25, () => px(sx - 16, y, 16, h, '#5fffd0'));
      px(sx, y, 1, h, '#b0ffe8');
      al(0.9, () => {
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          px(ox + a * 24 - (a > 0 ? 6 : 0), oy + b * 22, 7, 1, '#8fffd8');
          px(ox + a * 24, oy + b * 22 - (b > 0 ? 6 : 0), 1, 7, '#8fffd8');
        }
      });
    }
    if (has('thinking'))
      for (let i = 0; i < 16; i++) {
        const v = i / 16;
        px(cx - 90 + v * 190, cy + 26 - Math.sin(v * 3.1) * 40, 3, 2, (i + Math.floor(t / 120)) % 4 ? '#ffd257' : '#fff');
      }
    if (!on) al(0.45, () => px(x, y, w, h, '#05070f'));
    g.restore();
    for (const k of w > 300 ? [w * 0.2, w * 0.4, w * 0.6 + 12, w * 0.8 + 12].map(R) : [w / 2 - 34, w / 2 + 46]) {
      const d = k < w / 2 ? -1 : 1;
      ln(x + k - 6, y, x + k - 6 + d * 16, y + h, 5, M.side);
      ln(x + k - 7, y, x + k - 7 + d * 16, y + h, 1, M.top);
    }
    for (const [a, b, c, d] of [[-2, -4, w + 4, 4], [-2, h, w + 4, 4], [-4, -2, 4, h + 4], [w, -2, 4, h + 4]])
      px(x + a, y + b, c, d, M.side);
    px(x - 2, y + h, w + 4, 1, M.hi);
    for (let i = 0; i < (w - 8) / 8; i++)
      px(
        x + 4 + i * 8,
        99,
        5,
        3,
        on && (i * 7 + Math.floor(t / 200)) % 5 < 3 ? [C1, '#8ee06a', '#ffd257', TEAM[th]][i % 4] : M.dark,
      );
  };
  const station = (x, y, act, t, C, live) => {
    /* 오른쪽을 본 기준: 계기는 x+22 */ const A = '#ffb02e',
      on = live ? (act === 'waiting' ? A : C1) : '#3c4866';
    al(0.25, () => px(x + 10, y - 1, 34, 4, '#000'));
    po([[x + 16, y - 17], [x + 40, y - 22], [x + 40, y], [x + 20, y]], M.side);
    po([[x + 12, y - 18], [x + 38, y - 24], [x + 40, y - 20], [x + 14, y - 14]], M.top);
    for (let i = 0; i < 4; i++)
      px(
        x + 18 + i * 5,
        y - 18 - i,
        3,
        2,
        live ? [C, '#ffd257', '#8ee06a', '#ff6f5a'][(i + Math.floor(t / 300)) % 4] : M.dark,
      );
    px(x + 22, y - 9, 16, 2, on);
    box(x + 31, y - 46, 12, 24, M.dark, M.side);
    if (!live) return;
    al(0.9, () => px(x + 33, y - 44, 8, 20, act === 'waiting' ? '#7a4a08' : '#0f3a5c'));
    for (let i = 0; i < 5; i++) px(x + 34, y - 42 + i * 4, 2 + ((i * 3 + Math.floor(t / 200)) % 5), 2, on);
  };
  const gone = (x, y) => {
    el(x, y, 8, 2, '#00000050');
    px(x - 6, y - 12, 12, 9, '#59647f');
    px(x - 5, y - 20, 10, 9, '#6d7996');
    px(x - 1, y - 3, 2, 3, '#3a4258');
    px(x - 2, y - 17, 4, 2, '#39425a');
  };
  return {
    spot,
    back,
    gone,
    sign: { dx: 39, y: 242, max: 56, color: '#eaf6ff' },
    temp: '#eaf6ff',
    plate: (x, y, i) => {
      box(x - 34, y - 7, 62, 13, '#10172c', TEAM[i]);
    },
    draw(S, A) {
      const t = S.t, L = [], top = [];
      voyage(t, RM.reduce((sum, _, ti) => sum + busyIn(A, ti).length, 0));
      RM.forEach((m, ti) => {
        const { th, w: RW } = m,
          c0 = capX(m);
        view(S, A, ti);
        const here = A.filter(a => a.ti === ti && !a.home && !a.walking), x = m.x, on = here.length > 0;
        /* 함장석과 키는 비어 있어도 항상 있다 */
        const lead = here.find(a => a.slot === 0), act0 = lead?.act,
          turn = act0 === 'writing' ? (Math.round(wave(t / 4200) * 4) / 4) * 0.8 : 0,
          hc = !lead ? '#46557c' : act0 === 'waiting' ? '#ffb02e' : act0 === 'command' ? '#ff6f5a' : C1, cx = x + c0,
          T = TEAM[th], lit = lead ? hc : '#3c4866';
        L.push({
          y: 176,
          f: () => {
            /* 높은 등받이와 날개 */
            for (const k of [-1, 1]) {
              po([[cx + k * 11, 146], [cx + k * 19, 139], [cx + k * 20, 158], [cx + k * 15, 172], [cx + k * 10, 172]], K);
              po([[cx + k * 11, 148], [cx + k * 18, 142], [cx + k * 18, 157], [cx + k * 14, 170], [cx + k * 11, 170]], M.top);
              ln(cx + k * 18, 143, cx + k * 18, 156, 1, M.hi);
              ln(cx + k * 15, 148, cx + k * 14, 165, 1, lit);
            }
            po([[cx - 10, 135], [cx + 10, 135], [cx + 14, 142], [cx + 13, 176], [cx - 13, 176], [cx - 14, 142]], K);
            po([[cx - 9, 136], [cx + 9, 136], [cx + 13, 142], [cx + 12, 176], [cx - 12, 176], [cx - 13, 142]], '#e3e9f5');
            po([[cx - 7, 139], [cx + 7, 139], [cx + 10, 144], [cx + 9, 176], [cx - 9, 176], [cx - 10, 144]], shade(T, 0.5));
            px(cx - 5, 136, 10, 2, '#e6bb52');
            for (let y = 148; y < 174; y += 7) px(cx - 9, y, 18, 1, shade(T, 0.36));
          },
        });
        /* 양손 조종간은 함장 뒤, 곡면 콘솔은 함장 앞 */
        L.push({
          y: 186.4,
          f: () => {
            for (const k of [-1, 1]) {
              const gx = cx + k * 15, gy = 175 + k * Math.sin(turn) * 9;
              ln(cx + k * 17, 186, gx, gy + 3, 4, K);
              ln(cx + k * 17, 186, gx, gy + 3, 2, M.top);
              box(gx - 3, gy - 6, 6, 11, lead ? '#f4f7fc' : M.top);
              px(gx - 1, gy - 5, 2, 2, lit);
            }
          },
        });
        L.push({
          y: 187,
          f: () => {
            const edge = k => {
              const u = k / 29;
              return 182 + Math.sqrt(Math.max(0, 1 - u * u)) * 11;
            };
            for (let k = -30; k <= 30; k++) {
              const y = edge(k), h = 9 + (1 - Math.abs(k) / 30) * 2;
              px(cx + k, y - 5, 1, h + 7, K);
            }
            for (let k = -29; k <= 29; k++) {
              const y = edge(k), h = 9 + (1 - Math.abs(k) / 30) * 2, s = Math.abs(k) > 20;
              px(cx + k, y - 4, 1, 1, '#f4f7fc');
              px(cx + k, y - 3, 1, 4, '#14203c');
              px(cx + k, y + 1, 1, 1, M.hi);
              px(cx + k, y + 2, 1, h - 2, s ? '#8492b5' : '#b9c4dd');
              px(cx + k, y + 3 + (h - 4) / 2, 1, 1, lit);
              px(cx + k, y + h - 1, 1, 1, '#5c688a');
            }
            if (lead) {
              for (let k = -25; k <= 25; k += 4)
                if (Math.abs(k) > 6)
                  px(
                    cx + k,
                    edge(k) - 2,
                    3,
                    1 + ((k * 3 + Math.floor(t / 260)) % 2),
                    [hc, '#8ee06a', '#ffd257'][Math.abs(k * 5 + Math.floor(t / 700)) % 3],
                  );
              add(0.22, () => el(cx, 191, 11, 3, hc));
            }
            po([[cx - 5, 196], [cx + 5, 196], [cx, 202]], K);
            po([[cx - 4, 196], [cx + 4, 196], [cx, 201]], lead ? T : M.side);
          },
        });
        /* 콘솔 위 홀로그램: 키를 꺾는 만큼 배가 기운다 */
        if (lead)
          L.push({
            y: 187.2,
            f: () => {
              const hy = 187, c = Math.cos(turn), s = Math.sin(turn), q = (a, b) => [cx + a * c - b * s, hy + a * s + b * c];
              add(0.16, () =>
                po([[cx - 12, hy - 5], [cx + 12, hy - 5], [cx + 4, hy + 5], [cx - 4, hy + 5]], hc),
              );
              po([q(0, -9), q(5, -1), q(12, 4), q(0, 4), q(-12, 4), q(-5, -1)], '#14203c');
              po([q(0, -7), q(3, -1), q(9, 3), q(0, 2), q(-9, 3), q(-3, -1)], hc);
              po([q(0, -6), q(2, 0), q(0, 1), q(-2, 0)], '#fff');
            },
          });
        for (const s of [1, 2, 3, 4, ...Array.from({ length: m.pods * 2 }, (_, i) => i + 6)]) {
          const a = here.find(p => p.slot === s), [lx, sy] = spot(m, s), sx = x + lx, left = faceLeft(m, s);
          L.push(
            {
              y: sy + 1,
              f: () => {
                g.save();
                if (left) {
                  g.translate(sx * 2, 0);
                  g.scale(-1, 1);
                }
                station(sx, sy, a?.p.activity, t, TEAM[th], !!a);
                g.restore();
              },
            },
            {
              y: sy - 1,
              f: () => {
                const d = left ? 1 : -1;
                px(sx - 3, sy - 5, 6, 5, M.low);
                box(sx - 9, sy - 2, 18, 4, M.low);
                box(sx - 9, sy - 10, 18, 6, '#dfe5f1');
                box(sx + d * 10 - 4, sy - 27, 8, 22, '#dfe5f1');
                px(sx + d * 10 - 2, sy - 24, 4, 14, TEAM[th]);
                px(sx - 7, sy - 9, 14, 2, '#fff');
              },
            },
          );
        }
        if (!on) L.push({ y: 232, f: () => al(0.4, () => px(x, 98, RW, 138, '#0a0e1c')) });
      });
      for (const a of A) {
        const base = look(a), act = a.act, fr = frameAt(t, a), C = TEAM[a.th];
        if (a.walking) {
          const w = walkPose(t);
          L.push({
            y: a.y,
            f: () => person(['w', a.art, w.f, a.face].join(), a.x, a.y, { ...base, ...w, look: a.face ? 2 : 0 }, a.face < 0),
          });
          continue;
        }
        if (a.home) {
          const s = Math.floor(t / 480 + a.index * 1.9) % 8, sip = s < 2, doze = a.index % 3 === 2;
          L.push({
            y: a.y - (a.stand ? 0 : 8),
            f: () =>
              person(['r', a.stand, a.art, sip, doze].join(), a.x, a.y + (a.stand ? 0 : 4), {
                ...base,
                sit: a.stand ? (!a.slot && !a.temp ? null : 'front') : 'hide',
                shut: doze,
                look: a.index % 2 ? 1 : -1,
                armsFront: true,
                hands: doze
                  ? [[-5, -11], [5, -11]]
                  : sip
                    ? [[-6, -10], [4, -19]]
                    : [[-6, -10], [7, -11]],
                front: (l, r) => {
                  if (!doze) {
                    px(r[0] - 2, r[1] - 6, 6, 7, '#fff');
                    px(r[0] - 2, r[1] - 4, 6, 2, C);
                  }
                },
              }),
          });
          continue;
        }
        if (act === 'waiting') {
          L.push(
            { y: a.y - 2, f: () => alarm(a.x, a.y, t) },
            {
              y: a.y + (a.slot || a.temp ? 0 : 0.45),
              f: () =>
                person('ask' + a.art, a.x, a.y - (a.slot ? 2 : 0), {
                  ...base,
                  ...asking(),
                  sit: a.slot && a.slot !== 5 ? 'front' : null,
                }),
            },
          );
          top.push(() => bang(a.x, a.y, t));
          continue;
        }
        if (act === 'lost') {
          L.push({
            y: a.y + (a.slot || a.temp ? 0 : 0.45),
            f: () =>
              person('lost' + a.art, a.x, a.y - (a.slot ? 2 : 0), { ...base, sit: a.slot && a.slot !== 5 ? 'front' : null }),
          });
          continue;
        }
        if (a.temp) {
          const j = Math.floor(t / 420 + a.index) % 3;
          L.push(
            {
              y: a.y,
              f: () => {
                box(a.x - 9, a.y - 24, 18, 20, '#dfe5f1');
                px(a.x - 7, a.y - 22, 14, 14, C);
              },
            },
            {
              y: a.y + 0.5,
              f: () =>
                person(['tmp', a.art, j].join(), a.x, a.y - 1, {
                  ...base,
                  sit: 'front',
                  armsFront: true,
                  hands: [[-5, -12], [5, -12 - (j % 2)]],
                  front: () => {
                    box(-7, -17, 14, 9, '#2b3350');
                    px(-5, -15, 10, 5, '#5fd4ff');
                    px(-4, -14, 3 + j * 2, 1, '#fff');
                  },
                }),
            },
          );
          continue;
        }
        if (a.slot === 5 && act !== 'waiting') {
          const j = Math.floor(t / 320) % 4, tap = act === 'writing' || act === 'command';
          L.push({
            y: a.y,
            f: () =>
              person(['xo', a.art, act, j].join(), a.x, a.y, {
                ...base,
                look: [0, 1, 0, -1][j],
                armsFront: true,
                hands: tap
                  ? [[-5, -12], [3, -12 - (j % 2) * 2]]
                  : act === 'thinking'
                    ? [[-5, -11], [2, -19]]
                    : [[-6, -12], [6, -12]],
                front: () => {
                  if (act !== 'thinking') {
                    box(-8, -17, 14, 9, '#2b3350');
                    px(-6, -15, 10, 5, act === 'command' ? '#ff6f5a' : act === 'writing' ? '#5fd4ff' : '#8fffd8');
                    px(-5, -14, 2 + j * 2, 1, '#fff');
                  }
                },
              }),
          });
          continue;
        }
        if (a.slot === 0) {
          let o, key, yy = 186.5;
          const sway = Math.round(wave(t / 4200) * 4);
          if (act === 'writing') {
            const u = (sway / 4) * 0.8;
            o = {
              look: R(sway / 2),
              armsFront: true,
              hands: [[-15 * Math.cos(u), -10 - 12 * Math.sin(u)], [15 * Math.cos(u), -10 + 12 * Math.sin(u)]],
            };
            key = 'h' + sway;
            yy = 186.5;
          } else if (act === 'command') {
            const p = fr > 2 && fr < 9;
            o = { mouth: p, look: 1, armsFront: true, hands: p ? [[-7, -9], [17, -27]] : [[-7, -9], [8, -14]] };
            key = 'c' + p;
            yy = 186.5;
          } else if (act === 'thinking') {
            o = { look: -1, armsFront: true, hands: [[3, -11], [2, -18]] };
            key = 't';
          } else {
            const j = Math.floor(t / 300) % 4;
            o = { look: 2, armsFront: true, hands: [[-7, -9], [14, -18 + (j % 2) * 2]] };
            key = 'v' + j;
            top.push(() => {
              al(0.55, () => px(a.x + 16, a.y - 34, 24, 22, '#1f8fc9'));
              px(a.x + 16, a.y - 34, 24, 1, '#c9f6ff');
              px(a.x + 16, a.y - 13, 24, 1, '#c9f6ff');
              for (let i = 0; i < 4; i++) px(a.x + 19, a.y - 30 + i * 4, 6 + ((i * 5 + j * 2) % 12), 2, '#eaffff');
            });
          }
          L.push({ y: yy, f: () => person([a.art, key].join(), a.x, a.y, { ...base, ...o }) });
        } else {
          const left = faceLeft(RM[a.ti], a.slot), d = left ? -1 : 1;
          let hands, key = act + fr, o = {};
          if (act === 'writing') {
            const u = R(wave(t / 2100) * 4);
            hands = [[13, -16 - u], [15, -14 + u]];
            key = 'y' + u;
            L.push({
              y: a.y + 2,
              f: () => {
                const hx = a.x + d * 15;
                ln(hx + d * 3, a.y - 16, hx, a.y - 20, 3, M.top);
                ln(hx - d * 2, a.y - 22 - u, hx + d * 2, a.y - 15 + u, 4, K);
                ln(hx - d * 2, a.y - 22 - u, hx + d * 2, a.y - 15 + u, 2, '#ff6f5a');
              },
            });
          } else if (act === 'command') {
            const p = fr > 2 && fr < 6;
            hands = p
              ? [[12, -17], [17, -17]]
              : [[8, -25], [14, -19]];
            o.mouth = p;
            key = 'b' + p;
            if (p)
              L.push({
                y: a.y + 2,
                f: () => {
                  add(0.6, () => el(a.x + d * 18, a.y - 19, 7, 5, '#ff5a6a'));
                  px(a.x + d * 18 - 2, a.y - 20, 5, 3, '#ff5a6a');
                },
              });
          } else if (act === 'thinking') {
            hands = [[2, -18], [12, -16]];
            key = 't';
            top.push(() => {
              const cx = a.x + d * 24, cy = a.y - 40;
              for (let i = 0; i < 5; i++) {
                const q = i * 1.26 + t / 2600, n = q + 1.26;
                ln(cx + Math.cos(q) * 10, cy + Math.sin(q) * 7, cx + Math.cos(n) * 10, cy + Math.sin(n) * 7, 1, '#ffd257');
                px(cx + Math.cos(q) * 10 - 1, cy + Math.sin(q) * 7 - 1, 3, 3, '#fff3c4');
              }
            });
          } else {
            const j = Math.floor(t / 260) % 3;
            hands = [[10, -14], [15, -19 - j]];
            key = 'r' + j;
            top.push(() => {
              const cx = a.x + d * 24, cy = a.y - 40, q = t / 500;
              al(0.6, () => el(cx, cy, 12, 11, '#0d5a4a'));
              ring(cx, cy, 12, 11, '#8fffd8', 60);
              ring(cx, cy, 6, 5.5, '#4fcfa8', 26);
              ln(cx, cy, cx + Math.cos(q) * 11, cy + Math.sin(q) * 10, 1, '#d5fff0');
              px(cx + 4, cy - 5, 2, 2, '#fff');
              px(cx - 6, cy + 3, 2, 2, '#ffd257');
            });
          }
          L.push({
            y: a.y,
            f: () =>
              person(
                [a.art, key].join(),
                a.x,
                a.y - 2,
                { ...base, ...o, look: 2, sit: 'side', hands, armsFront: true },
                left,
              ),
          });
        }
        if (a.p.interns?.length)
          top.push(() => {
            const ix = a.x - 30, iy = a.y - 34 + wave(t / 1600) * 3;
            add(0.3, () => el(ix, iy + 10, 5, 4, C1));
            put(
              paper(
                'drone',
                30,
                26,
                () => {
                  g.translate(15, 13);
                  el(0, 0, 8, 6, '#eef2fa');
                  px(-5, -2, 10, 4, K);
                  px(-3, -1, 2, 2, C1);
                  px(2, -1, 2, 2, C1);
                  ln(0, -6, 0, -9, 1, '#8d99b8');
                  px(-1, -11, 3, 2, '#ff6f5a');
                  ln(-8, 2, -11, 5, 2, '#8d99b8');
                  ln(8, 2, 11, 5, 2, '#8d99b8');
                },
                K,
              ),
              ix,
              iy,
              15,
              13,
            );
          });
      }
      for (const x of TB) L.push({ y: 325, f: () => table(x, t) });
      L.push({
        y: 334,
        f: () => {
          al(0.25, () => px(16, 345, 98, 4, '#000'));
          po([[22, 318], [106, 318], [114, 330], [14, 330]], M.top);
          px(23, 319, 82, 1, M.hi);
          box(14, 329, 100, 15, M.side);
          px(18, 334, 92, 2, S.calls ? '#ffb02e' : C1);
          al(0.3, () =>
            po([[34, 318], [94, 318], [110, 290], [18, 290]], '#2a9bd6'),
          );
          al(0.6, () => {
            px(18, 290, 92, 1, '#c9f6ff');
            ring(64, 306, 34, 8, '#8fdcff', 60);
          });
          [0, 1, 2].forEach(i => {
            const sx = 36 + i * 28, sy = 304 + wave(t / 2400 + i * 0.3) * 2,
              wait = A.some(a => a.ti === i && a.act === 'waiting'),
              on = RM[i] && busyIn(A, i).length, c = wait ? '#ffb02e' : on ? TEAM[RM[i].th] : '#7f8cab';
            if (wait && Math.floor(t / 260) % 2) add(0.4, () => el(sx, sy, 12, 9, '#ffb02e'));
            po([[sx, sy - 7], [sx + 4, sy + 1], [sx + 9, sy + 5], [sx, sy + 3], [sx - 9, sy + 5], [sx - 4, sy + 1]], c);
            px(sx - 1, sy - 3, 2, 3, '#fff');
            if (on) px(sx - 1, sy + 5, 2, 3 + (Math.floor(t / 90) % 3), '#8ff2ff');
          });
          if (S.calls) {
            const j = Math.floor(t / 260) % 2;
            box(56, 275 - j, 16, 14, '#ffb02e');
            px(63, 277 - j, 2, 6, K);
            px(63, 285 - j, 2, 2, K);
          }
        },
      });
      L.sort((a, b) => a.y - b.y).forEach(i => i.f());
      top.forEach(f => f());
    },
  };
}
const scene = ship();


    function footOf(a) {
      if (a.walking) return 1;
      if (a.home && !a.stand) return TRAITS.sitFoot;
      return a.slot === 0 && !a.temp ? TRAITS.leadFoot : 1;
    }
    const bodiesOf = ({ staff, gone }) => [
      ...staff.map(a => ({
        key: a.key,
        x: a.x,
        y: a.y + footOf(a),
        h: a.slot === 0 && !a.temp ? TRAITS.leadHeight : 40,
        home: a.home,
        gone: false,
        dir: a.walking ? 'walk' : 'f',
      })),
      ...gone.map(({ key, x, y }) => ({ key, x, y: y + 1, h: 26, home: false, gone: true, dir: 'f' })),
    ];
    const signs = () => [
      ...RM.map(m => ({
        ...(m.vacant ? { kind: 'vacant' } : { roomId: m.id }),
        x: m.x + scene.sign.dx,
        y: scene.sign.y,
        max: scene.sign.max,
        color: scene.sign.color,
        size: 7.2,
      })),
      { kind: 'temp', x: 178, y: 354, max: 100, color: scene.temp, size: 6.4 },
    ];
    return {
      wide: TRAITS.wide,
      desk: DESK,
      bodies: S => bodiesOf(locate(S)),
      draw(ctx, S) {
        const found = locate(S);
        g = ctx;
        drawBack();
        RM.forEach(m => scene.plate(m.x + 42, 242, m.th));
        found.gone.sort((a, b) => a.y - b.y).forEach(({ x, y, th, lead }) => scene.gone(x, y, TEAM[th], lead));
        scene.draw(S, found.staff);
        g = null;
        return { bodies: bodiesOf(found), signs: signs() };
      },
      dispose() {
        art.clear();
        if (backdrop) cache.release(backdrop.canvas);
        backdrop = null;
      },
    };
  }

  return create;
})());
