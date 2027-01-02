// 스킨 파일의 공통 뼈대: 그림 도구, 사람 몸, 자리와 이동. scripts/build-skins.js가 SKIN 자리에 skins/<이름>.js를 넣어
// 혼자 도는 파일로 묶는다. 그래서 여기를 고치면 모든 스킨의 version을 올려 다시 올려야 한다.
OfficeScenes.add('idol', (() => {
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

const TEAM = ['#ff5d9e', '#4f8dff', '#a06bff'];
const TRAITS = { wide: 0.5, tableGap: 120, sitFoot: 13, leadFoot: 1, leadHeight: 40, alarmTop: y => (y > 250 ? 252 : TOP + 4) };
const ROUTE = {
  out: (x, dx, left) => [[left + 24, 122], [dx, 288, 1], [dx, 298], [x, 298]],
  back: (x, dx, left) => [[x, 298], [dx, 298], [dx, 288], [left + 24, 122, 1]],
};
function idol() {
  const PAIR = [
      [40, 154],
      [74, 138],
      [22, 126],
      [108, 152],
      [140, 136],
      [172, 154],
      [204, 138],
    ],
    pair = i => PAIR[i] || [204 + 32 * (i - 6), i % 2 ? 154 : 138],
    spot = ({ w, pods }, s) => {
      if (!s) return [w / 2, 166];
      const far = pair(2 + pods)[0], [a, b] = pair((s - 1) >> 1), d = a * Math.min(1, (w / 2 - 20) / far);
      return [w / 2 + (s % 2 ? -d : d), b];
    },
    BEAT = 240;
  const heart = (x, y, s, c) => {
    el(x - s * 0.5, y - s * 0.3, s * 0.55, s * 0.5, c);
    el(x + s * 0.5, y - s * 0.3, s * 0.55, s * 0.5, c);
    po([[x - s, y - s * 0.15], [x + s, y - s * 0.15], [x, y + s]], c);
  };
  const starry = (x, y, s, c) =>
    po(
      Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? s * 0.45 : s;
        return [x + Math.cos(a) * r, y + Math.sin(a) * r];
      }),
      c,
    );
  const LOGO = [
    (x, y, s, c) => heart(x, y, s, c),
    (x, y, s, c) => starry(x, y, s, c),
    (x, y, s, c) =>
      po([[x, y - s], [x + s * 0.8, y], [x, y + s], [x - s * 0.8, y]], c),
  ];
  /* 층 바깥: 위는 공연장 천장과 위층 객석, 양옆은 막과 스피커, 아래는 앞줄 관객(draw에서) */
  const BALCONY = 58;
  const tiers = () => (PAD.t > 150 ? 2 : PAD.t > 46 ? 1 : 0);
  const around = () => {
    const { l, r, t, b } = PAD, left = -l, all = W + l + r, mid = W / 2;
    px(left, -t, all, H + t + b, '#0b0716');
    for (let y = -t, i = 0; y < 0; y += 18, i++) px(left, y, all, 18, shade('#1d1438', 0.45 + 0.55 * Math.min(1, (i * 18) / (t + 1))));
    if (t > 20) {
      for (const f of [0.4, 0.62, 0.84, 1.06, 1.3]) {
        ring(mid, 20, all * 0.62 * f, (t + 20) * f, '#3b2f66', 900, 2, 0.5, 1);
        ring(mid, 23, all * 0.62 * f, (t + 20) * f, '#271d49', 900, 1, 0.5, 1);
      }
      for (let k = -5; k <= 5; k++) ln(mid + k * all * 0.035, 10, mid + k * all * 0.16, -t, 1, '#32275a');
    }
    for (let n = 0; n < tiers(); n++) {
      const y = -14 - n * BALCONY;
      px(left, y - 30, all, 30, '#130c26');
      for (let row = 0; row < 3; row++)
        for (let x = left + (row % 2) * 5; x < left + all; x += 10) el(x + 4, y - 20 + row * 8, 3.4, 4, ['#2c2148', '#35284f', '#241b3d'][(x + row) % 3 | 0] || '#2c2148');
      px(left, y, all, 12, '#2a1f4c');
      px(left, y, all, 2, '#5f4f95');
      px(left, y + 10, all, 2, '#1a1233');
      for (let x = left + 6; x < left + all; x += 24) px(x, y + 5, 12, 2, '#40326f');
    }
    for (const [from, w, side] of [[left, l, -1], [W, r, 1]]) {
      if (w <= 0) continue;
      clip(from, 0, w, 236, () => {
        px(from, 0, w, 236, '#2b1030');
        for (let x = 0; x < w; x += 9) {
          px(from + x, 0, 5, 236, '#4a1c4a');
          px(from + x + 1, 0, 1, 236, '#6d2f66');
        }
        for (let x = 0; x < w; x += 27) el(from + x + 13, 0, 15, 12, '#5d2557');
        px(from, 184, w, 2, '#6d2f66');
        px(from, 194, w, 42, '#0b0716');
        const sx = side < 0 ? -32 : W + 4;
        for (let j = 0; j < 4; j++) {
          box(sx, 56 + j * 32, 28, 31, '#26213b');
          el(sx + 14, 68 + j * 32, 8, 7, '#0d0a16');
          el(sx + 14, 68 + j * 32, 5, 4.5, '#4a4468');
          el(sx + 14, 81 + j * 32, 4, 3, '#0d0a16');
        }
      });
    }
  };
  /* 뒷모습 관객 한 줄. 한 폭을 그려 두고 이어 붙인다 */
  const STRIP = 154;
  const crowd = (row, pose, color) =>
    paper(['crowd', row % 3, pose, color].join('|'), STRIP, 62, () => {
      const hair = [['#2c2140', '#3a2b4f', '#252a48'], ['#241b36', '#302442', '#1f2340'], ['#1c152b', '#271d37', '#191c33']][row % 3];
      for (let i = 0; i < 7; i++) {
        const x = 11 + i * 22, hc = hair[(i * 2 + row) % 3], up = pose && (i + pose) % 2 ? 2 : 0, y = 32 - up;
        if ((i + row * 2) % 3 === 0) {
          const sway = pose ? (pose === 1 ? -3 : 3) : 0, sx = x + 9;
          ln(x + 6, y + 8, sx, y - 10, 3, hc);
          ln(sx, y - 10, sx + sway, y - 18, 1.5, '#e9e4f2');
          if (pose) al(0.25, () => el(sx + sway, y - 23, 7, 7, color));
          el(sx + sway, y - 23, 4, 4.5, pose ? color : shade(color, 0.45));
          if (pose) px(sx + sway - 1, y - 26, 2, 2, '#fff');
        }
        el(x, y + 22, 12, 13, shade(hc, 0.8));
        el(x, y, 8, 9, hc);
        px(x - 4, y - 6, 5, 2, shade(hc, 1.35));
      }
    });
  const audience = (t, on, hot) => {
    const { l, r, b } = PAD;
    if (b < 6) return;
    const colors = RM.length ? RM.map(m => TEAM[m.th]) : TEAM;
    px(-l, H, W + l + r, 4, '#59607a');
    px(-l, H + 4, W + l + r, b, '#0b0716');
    for (let x = -l + 10; x < W + r; x += 46) px(x, H + 4, 3, Math.min(b, 16), '#3c435f');
    const beat = Math.floor(t / BEAT);
    for (let row = 0, y = H + 2; y < H + b + 4; row++, y += 21) {
      const pose = on ? 1 + ((beat + row) % 2) : 0, lift = hot && (beat + row) % 2 ? 3 : 0, shift = (row * 37) % STRIP;
      for (let x = -l - shift, i = 0; x < W + r; x += STRIP, i++) g.drawImage(crowd(row, pose, colors[(i + row) % colors.length]), R(x), R(y - lift));
      /* 뒤로 갈수록 어두워야 무대가 먼저 보인다 */
      if (row) al(0.13, () => px(-l, y - 12, W + l + r, H + b - y + 12, '#0b0716'));
    }
  };
  /* 위층 객석의 응원봉과 천장의 레이저 */
  const heights = (t, on, hot) => {
    if (!on) return;
    const { l, r } = PAD, all = W + l + r, beat = Math.floor(t / BEAT), colors = RM.map(m => TEAM[m.th]);
    for (let n = 0; n < tiers(); n++)
      for (let i = 0; i < all / 15; i++) {
        const k = i * 7 + n * 5;
        px(-l + 4 + i * 15 + ((beat + k) % 2) * 2, -42 - n * BALCONY + ((k * 3) % 17), 2, 4, (k + beat) % 5 ? colors[i % colors.length] : '#fff');
      }
    if (PAD.t > 46)
      for (let i = 0; i < 6; i++) {
        const x = -l + (all * (i + 0.5)) / 6, lean = wave(t / 5200 + i * 0.21) * 60;
        add(hot ? 0.3 : 0.16, () => po([[x, -PAD.t], [x + 2, -PAD.t], [x + lean + 4, 0], [x + lean, 0]], colors[i % colors.length]));
      }
  };
  const back = () => {
    const left = -PAD.l, all = W + PAD.l + PAD.r, from = step => -Math.ceil(PAD.l / step) * step, to = W + PAD.r;
    around();
    px(0, 0, W, H, '#120c22');
    RM.forEach(({ x, w: RW, th: i }) =>
      clip(x, 8, RW, 228, () => {
        const C = TEAM[i], m = x + RW / 2;
        px(x, 8, RW, 228, '#150f29');
        for (let k = 0; k < RW; k += 10) {
          px(x + k, 11, 10, 1, '#7f86a8');
          px(x + k, 18, 10, 1, '#7f86a8');
          ln(x + k, k % 20 ? 11 : 18, x + k + 10, k % 20 ? 18 : 11, 1, '#5d6384');
        }
        px(x, 100, RW, 84, '#2a2150');
        for (let k = -Math.ceil(RW / 18); k <= RW / 18; k++) ln(m + k * 9, 100, m + k * 19, 184, 1, '#372c66');
        for (const y of [106, 115, 128, 146, 170]) px(x, y, RW, 1, '#372c66');
        al(0.35, () =>
          po([[x + 40, 100], [x + RW - 40, 100], [x + RW - 12, 130], [x + 12, 130]], shade(C, 0.5)),
        );
        for (const k of [2, RW - 42]) {
          px(x + k, 96, 40, 8, shade(C, 0.45));
          px(x + k, 96, 40, 1, C);
        }
        px(x, 184, RW, 10, '#0e0919');
        px(x, 184, RW, 2, C);
        px(x, 194, RW, 42, '#0b0716');
        for (const k of [3, RW - 23]) {
          box(x + k, 52, 20, 48, '#26213b');
          for (let j = 0; j < 3; j++) {
            el(x + k + 10, 61 + j * 15, 7, 6, '#0d0a16');
            el(x + k + 10, 61 + j * 15, 4.5, 4, '#4a4468');
            px(x + k + 9, 60 + j * 15, 2, 2, '#8d86b5');
          }
        }
      }),
    );
    for (const a of [0, ...RM.map(v => v.x + v.w)]) {
      px(a, 0, 8, 250, '#1f1836');
      px(a + 1, 0, 1, 250, '#4a3f78');
      px(a + 6, 0, 1, 250, '#4a3f78');
    }
    px(0, 0, W, 8, '#1f1836');
    /* 대기실 */
    px(left, 236, all, 52, '#f3dfe6');
    for (let k = from(20); k < to; k += 20) px(k, 248, 10, 36, '#f8e9ee');
    px(left, 236, all, 12, '#3a2d5c');
    px(left, 237, all, 1, '#6b58a0');
    px(left, 282, all, 6, '#c98fa6');
    px(left, 288, all, 78, '#d9c3b4');
    for (let y = 288, r = 0; y < H; y += 13, r++) {
      px(left, y, all, 1, '#c5ab9b');
      for (let k = from(54) + ((r * 31) % 54); k < to; k += 54) px(k, y, 1, 13, '#c5ab9b');
    }
    al(0.18, () => px(left, 288, all, 4, '#000'));
    /* 양옆에는 장비 상자 */
    for (const x of [-46, W + 8])
      for (const [dx, y, w, h] of [[0, 318, 38, 26], [5, 296, 28, 22]]) {
        box(x + dx, y, w, h, '#3c435f');
        px(x + dx + 2, y + 2, w - 4, 2, '#7f86a8');
        px(x + dx + w / 2 - 4, y + h / 2, 8, 3, '#c9d0dc');
      }
    RM.forEach(({ x, th: i }) => {
      const d = x + 106;
      box(d - 17, 246, 34, 42, '#1c1430');
      for (let k = -14; k < 15; k += 5) {
        px(d + k, 249, 4, 39, k < -4 || k > 4 ? TEAM[i] : '#0e0919');
        px(d + k + 3, 249, 1, 39, shade(TEAM[i], 0.6));
      }
      LOGO[i](d, 244, 5, '#fff');
    });
    const MIR = [];
    wall((x, n) => {
      if (n !== 1) MIR.push(x, x + 30);
    });
    for (const x of MIR) {
      box(x, 251, 26, 30, '#fff');
      px(x + 4, 255, 18, 22, '#bfe3f2');
      ln(x + 7, 272, x + 16, 259, 2, '#e8f8ff');
      for (let k = 0; k < 5; k++) {
        px(x + 2 + k * 5, 252, 2, 2, '#ffd970');
      }
      for (let k = 0; k < 4; k++) {
        px(x + 1, 257 + k * 6, 2, 2, '#ffd970');
        px(x + 23, 257 + k * 6, 2, 2, '#ffd970');
      }
    }
    g.save();
    g.translate(W - 684, 0);
    px(600, 252, 74, 3, '#8791b5');
    px(602, 252, 2, 50, '#8791b5');
    px(671, 252, 2, 50, '#8791b5');
    ['#ff5d9e', '#ffffff', '#4f8dff', '#ffd257', '#a06bff', '#2b2536', '#ff8fb8', '#e9e4f2'].forEach((c, i) => {
      const x = 606 + i * 8;
      px(x + 2, 255, 1, 2, '#59607a');
      box(x - 1, 257, 9, 24 + (i % 3) * 4, c);
      px(x + 2, 260, 1, 16, shade(c, 0.8));
      px(x + 5, 262, 1, 2, '#fff');
    });
    g.restore();
    wall((x, n) => {
      if (n === 1) {
        box(x, 254, 54, 26, '#2b2440');
        px(x + 3, 257, 48, 20, '#4b3a7a');
        starry(x + 27, 267, 8, '#ffd257');
      }
    });
    box(124, 316, 108, 32, '#8f7ab8');
    px(126, 318, 104, 1, '#c9b8ea');
  };
  const sofa = (x, c) => {
    al(0.2, () => px(x - 52, 342, 104, 4, '#000'));
    box(x - 54, 306, 108, 22, shade(c, 0.8));
    px(x - 52, 307, 104, 2, shade(c, 1.15));
    box(x - 50, 322, 100, 14, c);
    px(x - 49, 323, 98, 2, shade(c, 1.2));
    px(x - 17, 324, 1, 11, shade(c, 0.75));
    px(x + 17, 324, 1, 11, shade(c, 0.75));
    box(x - 58, 314, 11, 26, shade(c, 0.9));
    box(x + 47, 314, 11, 26, shade(c, 0.9));
  };
  function look(a) {
    const C = TEAM[a.th], lead = a.lead, n = a.index;
    return {
      skin: FACES[[0, 1, 0, 2, 0, 1, 0, 0, 2][n % 9]],
      hair: ['#f08a3c', '#5a3fb0', '#2f2a44', '#ff7fb4', '#3a6fd8', '#e8c04e', '#7a4a32', '#4fb8a8', '#2f2a44'][n % 9],
      style: [3, 2, 0, 1, 3, 0, 2, 1, 1][n % 9],
      cloth: lead ? C : '#ffffff',
      trim: '#ffd257',
      sleeve: lead ? C : n % 2 ? shade(C, 1.1) : '#ffffff',
      pants: lead ? '#ffffff' : n % 3 ? C : '#2b2440',
      skirt: n % 3 === 1 ? shade(C, 0.9) : null,
      boot: lead ? '#ffd257' : '#ffffff',
      cape: null,
      chest: () => {
        if (lead) {
          px(-2, -18, 4, 8, '#fff');
          px(-5, -18, 3, 2, '#ffd257');
          px(2, -18, 3, 2, '#ffd257');
        } else {
          px(-5, -15, 10, 2, C);
          px(-1, -18, 2, 3, C);
        }
        px(-3, -13, 1, 1, '#ffe98a');
        px(2, -12, 1, 1, '#ffe98a');
      },
      hat: () => {
        if (lead) {
          po([[-6, -33], [-7, -39], [-3, -36], [0, -41], [3, -36], [7, -39], [6, -33]], '#ffd257');
          px(-1, -36, 2, 2, '#ff5d9e');
        }
        px(7, -25, 2, 3, K);
      },
    };
  }
  const DANCE = [
    { hands: [[-10, -31], [10, -31]], legs: [[-7, 0], [7, 0]], up: 1 },
    { hands: [[-7, -9], [13, -33]], legs: [[-4, 0], [9, 0]], look: 1, up: 0 },
    { hands: [[-14, -17], [14, -17]], legs: [[-8, 0], [8, 0]], up: 0 },
    { hands: [[-13, -33], [7, -9]], legs: [[-9, 0], [4, 0]], look: -1, up: 0 },
    { hands: [[4, -14], [-4, -14]], legs: [[-3, 0], [4, 0]], armsFront: true, shut: true },
    { hands: [[-5, -36], [5, -36]], legs: [[-2, -1], [3, -1]], up: 4, mouth: true },
    { hands: [[-12, -12], [6, -20]], legs: [[-8, 0], [6, 0]], look: -2, armsFront: true },
    { hands: [[-6, -20], [12, -12]], legs: [[-6, 0], [8, 0]], look: 2, armsFront: true },
  ];
  const note = (x, y, c) => {
    px(x, y, 3, 2, c);
    px(x + 2, y - 6, 1, 7, c);
    px(x + 2, y - 6, 3, 2, c);
  };
  const gone = (x, y) => {
    el(x, y, 7, 2, '#00000050');
    px(x - 5, y - 1, 10, 2, '#6b6788');
    px(x, y - 22, 1, 21, '#9a96b8');
    el(x, y - 24, 2.5, 3, '#4a4664');
  };
  return {
    spot,
    back,
    gone,
    sign: { dx: 39, y: 242, max: 56, color: '#ffffff' },
    temp: '#5b4a78',
    plate: (x, y, i) => {
      box(x - 34, y - 7, 62, 13, '#120c22', TEAM[i]);
    },
    draw(S, A) {
      const t = S.t, beat = Math.floor(t / BEAT), L = [], top = [];
      const busy = RM.flatMap((_, ti) => busyIn(A, ti)), loud = busy.some(a => a.act === 'command');
      heights(t, busy.length > 0, loud);
      top.push(() => audience(t, busy.length > 0, loud));
      RM.forEach(({ x, w: RW, th }, ti) => {
        const C = TEAM[th], m = x + R(RW / 2), SW = RW - 54, team = busyIn(A, ti), on = team.length > 0,
          hot = team.some(a => a.act === 'command'), b = (t % BEAT) / BEAT;
        box(x + 27, 23, SW, 74, '#0a0714', '#4a3f78');
        if (on) {
          px(x + 29, 25, SW - 4, 70, shade(C, 0.33));
          clip(x + 29, 25, SW - 4, 70, () => {
            for (let i = 0; i < 4; i++) {
              const u = (i / 4 + t / 2400) % 1;
              al(0.22 * (1 - u), () => LOGO[th](m, 60, 14 + u * 70, i % 2 ? C : '#ffffff'));
            }
          });
          px(x + 27, 22, SW, 2, '#4a3f78');
          for (let i = 0; i < (SW - 8) / 7; i++) {
            const h = 3 + Math.abs(wave(t / 1000 + i * 0.13) * wave(t / 620 + i * 0.07)) * 24;
            px(x + 31 + i * 7, 94 - h, 5, h, i % 4 ? C : '#fff');
          }
          LOGO[th](m, 55, 16 + (1 - b) * 3, '#fff');
          LOGO[th](m, 55, 12 + (1 - b) * 3, C);
        } else al(0.3, () => LOGO[th](m, 60, 14, C));
        px(x, 8, RW, 3, '#150f29');
        px(x + 20, 97, RW - 40, 3, '#0e0919');
        for (let i = 0; i < Math.floor(RW / 26); i++) {
          const lx = R(x + 15 + (i * (RW - 30)) / (Math.floor(RW / 26) - 1));
          box(lx - 4, 17, 8, 7, '#3c435f');
          px(lx - 2, 23, 4, 2, on ? '#fff6c2' : '#59607a');
          if (on) {
            const sw = wave(t / 3800 + i * 0.13) * 34,
              c = [C, '#ffffff', '#ffd6ec', '#bfe0ff'][(i + Math.floor(beat / 4)) % 4];
            clip(x, 8, RW, 176, () =>
              add(hot ? 0.15 : 0.09, () =>
                po([[lx - 1, 25], [lx + 2, 25], [lx + sw + 15, 182], [lx + sw - 15, 182]], c),
              ),
            );
          }
        }
        for (let i = 0; i < (RW - 6) / 12; i++)
          px(x + 5 + i * 12, 187, 4, 3, on && (i + beat) % 3 === 0 ? '#fff6c2' : on ? shade(C, 0.8) : '#2b2440');
        if (hot)
          for (const k of [16, RW - 16]) {
            const h = 26 + wave(t / 300 + k) * 9;
            add(0.4, () => el(x + k, 180 - h / 2, 10, h * 0.62, '#ff8a2e'));
            po([[x + k - 6, 184], [x + k + 6, 184], [x + k + wave(t / 190) * 4, 184 - h * 1.5]], '#ff8a2e');
            po([[x + k - 3, 184], [x + k + 3, 184], [x + k + wave(t / 150) * 2, 184 - h]], '#ffe98a');
          }
        if (hot)
          top.push(() => {
            for (let i = 0; i < (34 * RW) / 212; i++) {
              const y = (i * 37 + t / 22) % 172;
              px(
                x + ((i * 61 + 8 + wave(t / 1500 + i) * 8) % (RW - 6)) + 2,
                10 + y,
                2 + (i % 2),
                3 - (i % 2),
                [C, '#ffd257', '#fff', '#8ff2ff'][i % 4],
              );
            }
          });
        /* 관객은 앞줄에서 뒷모습으로 */
        top.push(() =>
          clip(x, 180, RW, 55, () => {
            for (const row of [0, 1])
              for (let i = 0; i < RW / 17.6 - row; i++) {
                const cx = x + 10 + i * 17.6 + row * 8.5, n = i * 7 + row * 13 + th * 5,
                  jump = on ? ((beat + i) % 2) * (hot ? 3 : 1.5) : 0,
                  cy = 211 + row * 15 - jump, hc = ['#3b2d4f', '#4a3a5c', '#2f3552', '#54395a'][n % 4];
                if (!on && n % 3 === 0) continue;
                if (on && n % 3 === 0) {
                  const sway = wave(t / (BEAT * 8) + i * 0.03) * 5, sx = cx + 7, c = n % 5 === 0 ? '#fff' : C;
                  ln(cx + 5, cy + 2, sx + sway * 0.4, cy - 9, 3, hc);
                  add(0.22, () => el(sx + sway, cy - 19, 6, 6, c));
                  ln(sx + sway * 0.4, cy - 9, sx + sway * 0.8, cy - 15, 1.5, '#e9e4f2');
                  el(sx + sway, cy - 19, 3.5, 3.5, c);
                  px(sx + sway - 1, cy - 21, 2, 2, '#fff');
                }
                el(cx, cy + 14, 9, 8, shade(hc, 0.75));
                el(cx, cy, 6.5, 7, hc);
                px(cx - 3, cy - 5, 4, 2, shade(hc, 1.35));
              }
          }),
        );
        if (!on) L.push({ y: 101, f: () => al(0.45, () => px(x, 97, RW, 90, '#07040f')) });
      });
      for (const a of A) {
        const base = look(a), act = a.act, C = TEAM[a.th];
        if (a.walking) {
          const w = walkPose(t);
          L.push({
            y: a.y,
            f: () => person(['w', a.art, w.f, a.face].join(), a.x, a.y, { ...base, ...w, look: a.face ? 2 : 0 }, a.face < 0),
          });
          continue;
        }
        if (a.home) {
          const s = Math.floor(t / 520 + a.index * 1.3) % 8, sip = s < 2, kind = a.index % 3;
          L.push({
            y: a.y + (a.stand ? 0 : 12),
            f: () =>
              person(['r', a.stand, a.art, sip, kind].join(), a.x, a.y + (a.stand ? 0 : 12), {
                ...base,
                sit: 'front',
                look: kind === 1 ? -1 : 1,
                shut: kind === 2 && !sip,
                armsFront: true,
                hands:
                  kind === 0
                    ? sip
                      ? [[-6, -9], [4, -18]]
                      : [[-6, -9], [7, -11]]
                    : kind === 1
                      ? [[-3, -13], [3, -13]]
                      : [[-8, -11], [8, -11]],
                front: (l, r) => {
                  if (kind === 0) {
                    px(r[0] - 1, r[1] - 7, 4, 8, '#9fe0ff');
                    px(r[0], r[1] - 9, 2, 2, '#fff');
                  } else if (kind === 1) {
                    box(-4, -17, 8, 6, '#2b3350');
                    px(-3, -16, 6, 4, '#8ff2ff');
                  } else {
                    px(-7, -19, 14, 3, '#bfe0ff');
                    px(-7, -19, 3, 8, '#bfe0ff');
                  }
                },
              }),
          });
          continue;
        }
        if (act === 'waiting') {
          L.push(
            { y: a.y - 1, f: () => alarm(a.x, a.y, t) },
            { y: a.y, f: () => person('ask' + a.art, a.x, a.y, { ...base, ...asking() }) },
          );
          top.push(() => bang(a.x, a.y, t));
          continue;
        }
        if (act === 'lost') {
          L.push({ y: a.y, f: () => person('lost' + a.art, a.x, a.y, base) });
          continue;
        }
        if (a.temp) {
          const i = (beat >> 1) % 8;
          L.push({
            y: a.y,
            f: () =>
              person(['tr', a.art, i].join(), a.x, a.y, {
                ...base,
                hat: null,
                ...DANCE[i],
                up: 0,
                cloth: '#e9e4f2',
                sleeve: '#e9e4f2',
                pants: '#59607a',
                skirt: null,
                chest: null,
              }),
          });
          continue;
        }
        let o, key;
        if (act === 'writing') {
          const i = beat % 8;
          o = { ...DANCE[i], up: (DANCE[i].up || 0) + (t % BEAT < BEAT / 2 ? 1 : 0) };
          key = 'd' + i + (t % BEAT < BEAT / 2);
        } else if (act === 'command') {
          const i = Math.floor(t / 120) % 12, j = Math.floor(i / 2);
          o =
            j < 3
              ? {
                  look: [-2, 0, 2][j],
                  hands: [[[-12, -15], [5, -13]], [[-8, -12], [8, -12]], [[-5, -13], [12, -15]]][j],
                  legs: [[-3, 0], [3, 0]],
                  armsFront: true,
                }
              : {
                  hands: [[-12, -33], [12, -33]],
                  legs:
                    j === 4
                      ? [[-9, -4], [9, -4]]
                      : [[-7, 0], [7, 0]],
                  up: [0, 0, 0, 6, 12, 4][j],
                  mouth: true,
                };
          key = 'k' + j;
        } else if (act === 'thinking') {
          const i = beat % 2;
          o = { shut: true, look: 1, hands: [[-7, -8], [8, -24]], legs: [[-3, 0], [3 + i, 0]], up: 0, armsFront: true };
          key = 'h' + i;
        } else {
          const i = Math.floor(beat / 2) % 4;
          o = {
            mouth: beat % 2 === 0,
            look: [0, 1, 0, -1][i],
            hands: [[[-13, -14], [-13, -20], [-10, -28], [-12, -18]][i], [3, -17]],
            legs: [[-5, 0], [5, 0]],
            armsFront: true,
            front: (l, r) => {
              ln(r[0], r[1], r[0], r[1] + 5, 3, '#59607a');
              el(r[0], r[1] - 2, 2.5, 2.5, '#e9e4f2');
            },
          };
          key = 's' + i + (beat % 2);
        }
        L.push(
          {
            y: a.y - 0.5,
            f: () => {
              add(0.16, () =>
                po([[a.x - 4, 25], [a.x + 4, 25], [a.x + 15, a.y], [a.x - 15, a.y]], a.lead ? '#fff3c4' : '#ffffff'),
              );
              al(0.45, () => el(a.x, a.y, a.lead ? 18 : 14, 4, a.lead ? '#fff3c4' : C));
            },
          },
          { y: a.y, f: () => person([a.art, key].join(), a.x, a.y, { ...base, ...o }) },
        );
        if (act.startsWith('reading'))
          top.push(() => {
            for (let i = 0; i < 3; i++) {
              const u = (t / 1500 + i / 3) % 1;
              al(1 - u, () => note(a.x + 10 + u * 12 + wave(u + i) * 4, a.y - 24 - u * 24, i % 2 ? '#fff' : C));
            }
          });
        if (act === 'thinking')
          top.push(() => {
            for (let i = 0; i < 3; i++) ring(a.x + 9, a.y - 24, 4 + i * 3, 4 + i * 3, '#fff', 8, 1, -0.12, 0.12);
          });
        if (a.p.interns?.length)
          L.push({
            y: a.y + 4,
            f: () => {
              const ix = a.x - 20, iy = a.y + 5 - (beat % 2) * 2;
              put(
                paper(
                  'mini' + (beat % 2) + a.th,
                  40,
                  40,
                  () => {
                    g.translate(20, 36);
                    el(-5, -20, 2.5, 5, '#fff');
                    el(5, -20, 2.5, 5, '#fff');
                    px(-5, -21, 1, 5, '#ffb3d0');
                    px(5, -21, 1, 5, '#ffb3d0');
                    el(0, -12, 7, 6, '#fff');
                    el(0, -4, 5, 4.5, C);
                    px(-3, -13, 2, 3, K);
                    px(2, -13, 2, 3, K);
                    px(-1, -10, 2, 1, '#ff7fb4');
                    ln(-5, -5, -8, beat % 2 ? -11 : -3, 2, '#fff');
                    ln(5, -5, 8, beat % 2 ? -3 : -11, 2, '#fff');
                    px(-4, -1, 3, 2, '#fff');
                    px(2, -1, 3, 2, '#fff');
                  },
                  K,
                ),
                ix,
                iy,
                20,
                36,
              );
            },
          });
      }
      TB.forEach((x, i) => L.push({ y: 300.5, f: () => sofa(x, ['#e0709a', '#6f8fe0', '#9a7ad0'][i % 3]) }));
      L.push({
        y: 334,
        f: () => {
          al(0.2, () => px(14, 346, 102, 4, '#000'));
          [0, 1, 2].forEach(i => {
            const on = RM[i] && busyIn(A, i).length, x = 16 + i * 32, th = RM[i]?.th ?? i;
            box(x, 288, 30, 22, '#1c1430');
            px(x + 2, 290, 26, 18, on ? shade(TEAM[th], 0.6) : '#2b2440');
            if (on) {
              LOGO[th](x + 15, 298, 5, '#fff');
              px(x + 4, 305, 4 + ((beat * 5 + i * 7) % 18), 2, '#fff');
            }
          });
          box(12, 312, 102, 12, '#3d3658');
          px(13, 313, 100, 1, '#7a70a5');
          for (let i = 0; i < 15; i++) {
            px(17 + i * 6, 315, 1, 7, '#1c1430');
            px(16 + i * 6, 316 + ((i * 5 + Math.floor(t / 400)) % 5), 3, 2, ['#ff5d9e', '#8ff2ff', '#ffd257'][i % 3]);
          }
          box(12, 323, 102, 22, '#2b2544');
          px(18, 328, 90, 2, '#ff5d9e');
          if (S.calls) {
            const j = Math.floor(t / 260) % 2;
            add(0.3, () => el(63, 306, 28, 12, '#ffb02e'));
            box(55, 297 - j, 16, 14, '#ffb02e');
            px(62, 299 - j, 2, 6, K);
            px(62, 307 - j, 2, 2, K);
          }
        },
      });
      L.sort((a, b) => a.y - b.y).forEach(i => i.f());
      top.forEach(f => f());
    },
  };
}
const scene = idol();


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
