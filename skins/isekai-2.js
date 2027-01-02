// 스킨 파일의 공통 뼈대: 그림 도구, 사람 몸, 자리와 이동. scripts/build-skins.js가 SKIN 자리에 skins/<이름>.js를 넣어
// 혼자 도는 파일로 묶는다. 그래서 여기를 고치면 모든 스킨의 version을 올려 다시 올려야 한다.
OfficeScenes.add('isekai', (() => {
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

const TEAM = ['#d0473c', '#3f7fd0', '#4f9a4c'];
const TRAITS = { wide: true, tableGap: 106, sitFoot: 17, leadFoot: 1, leadHeight: 40, alarmTop: () => -PAD.t };
const ROUTE = { out: (x, dx) => [[dx, 232], [dx, 298], [x, 298]], back: (x, dx) => [[x, 298], [dx, 298], [dx, 232]] };
function isekai() {
  const spot = ({ w, pods }, s) => {
    const F = w - 132;
    if (!s) return [F, 188];
    if (s === 5) return [F + 8, 146];
    const step = (F - 20) / (2 + pods), c = s < 3 ? 1 : s < 5 ? 2 : 3 + ((s - 6) >> 1),
      low = s < 5 ? s % 2 === 0 : s % 2 === 1;
    return [R(F - step * c), c % 2 ? (low ? 224 : 154) : low ? 196 : 142];
  };
  const pine = (x, y, h, a, b) => {
    px(x - 2, y - 8, 4, 8, '#6b432a');
    for (let k = 0; k < 3; k++)
      po(
        [
          [x, y - h + k * h * 0.22],
          [x + h * (0.2 + k * 0.07), y - h * 0.55 + k * h * 0.22],
          [x - h * (0.2 + k * 0.07), y - h * 0.55 + k * h * 0.22],
        ],
        k % 2 ? a : b,
      );
  };
  const ROUGH = y => Math.round(Math.sin(y * 0.31) * 3 + Math.sin(y * 0.11 + 2) * 5);
  const bush = (x, y, s, a = '#3f8a46', b = '#58a858') => {
    el(x, y - s * 0.5, s, s * 0.62, a);
    el(x - s * 0.5, y - s * 0.35, s * 0.6, s * 0.45, a);
    el(x + s * 0.55, y - s * 0.3, s * 0.55, s * 0.42, a);
    el(x - s * 0.2, y - s * 0.75, s * 0.55, s * 0.3, b);
  };
  const rock = (x, y, s) => {
    po(
      [[x - s, y], [x - s * 0.8, y - s * 0.7], [x - s * 0.2, y - s * 1.1], [x + s * 0.6, y - s * 0.8], [x + s, y]],
      '#7f8794',
    );
    po(
      [[x - s * 0.7, y - s * 0.6], [x - s * 0.2, y - s], [x + s * 0.4, y - s * 0.75], [x - s * 0.1, y - s * 0.5]],
      '#a9b1bd',
    );
  };
  const back = () => {
    const q = rnd(9);
    /* 하늘, 산, 성: 층 전체에 하나 */
    for (const k of [22, 17, 13]) al(0.22, () => el(54, 30, k, k, '#fff3bf'));
    el(54, 30, 10, 10, '#fff3bf');
    const castle = RM[0].x + RM[0].w - 46;
    for (const [a, h] of [[-12, 30], [0, 46], [12, 34]]) {
      px(castle + a - 5, 86 - h, 10, h, '#ece4d4');
      px(castle + a + 3, 86 - h, 2, h, '#cfc4ae');
      po([[castle + a - 7, 86 - h], [castle + a + 7, 86 - h], [castle + a, 70 - h]], '#4f6fbd');
      px(castle + a - 1, 94 - h, 3, 4, '#4a4f6b');
    }
    px(castle - 20, 74, 40, 12, '#ddd3bf');
    /* 땅: 들판, 유적, 숲이 경계 없이 이어진다 */
    const SOIL = ['#73b558', '#86a869', '#4b8f63'], DARK = ['#67a74d', '#7a9c5e', '#428359'],
      LITE = ['#84c467', '#96b578', '#5a9f70'];
    RM.forEach((m, i) => {
      for (let y = 92; y < 270; y += 2) {
        const a = i ? m.x - 4 + ROUGH(y + i * 40) : 0;
        px(a, y, W - a, 2, SOIL[m.th]);
      }
    });
    RM.forEach(m => {
      for (let i = 0; i < m.w / 5; i++) {
        const a = m.x + 10 + q() * (m.w - 20), b = 100 + q() * 148;
        el(a, b, 5 + q() * 9, 1.5, i % 2 ? DARK[m.th] : LITE[m.th]);
        px(a + 6, b - 2, 1, 3, LITE[m.th]);
        px(a + 8, b - 1, 1, 2, LITE[m.th]);
      }
    });
    /* 야영지: 같은 땅이 흙으로 바뀐다 */
    for (let x = 0; x < W; x += 2) {
      const y = 264 + Math.sin(x * 0.05) * 3 + Math.sin(x * 0.17) * 2;
      px(x, y, 2, H - y, '#c69f6c');
      px(x, y, 2, 2, '#a98350');
    }
    for (let i = 0; i < W / 5; i++) {
      const a = q() * W, b = 276 + q() * 86;
      el(a, b, 4 + q() * 12, 1.5, i % 2 ? '#b99160' : '#d3ae7c');
      if (i % 6 === 0) el(a, b + 4, 2, 1.2, '#9d9484');
    }
    for (let i = 0; i < W / 26; i++) {
      const a = q() * W;
      if (PAD.b < 15) {
        px(a, H - 5, 1, 5, '#6fb055');
        px(a + 2, H - 7, 1, 7, '#84c467');
        px(a + 4, H - 4, 1, 4, '#6fb055');
      }
    }
    /* 사냥터마다 길 하나: 야영지에서 안쪽까지 */
    RM.forEach((m, mi) => {
      const g0 = m.x + 106, far = m.th === 0 && !mi ? castle : m.th === 1 ? m.x + m.w / 2 : m.x + 60;
      for (let y = 272; y > (m.th === 1 ? 236 : 94); y--) {
        const u = Math.max(0, (262 - y) / 168), s = u * u * (3 - 2 * u), w = 34 * (1 - u) ** 1.2 + 5,
          n = 1 + ((m.w - 212) / 110) * u, cx = g0 + (far - g0) * (s * 0.55 + u ** 4 * 0.45) + Math.sin(u * 9) * 8 * (1 - u);
        px(cx - (w / 2) * n, y, w * n, 1, '#c69f6c');
        if (y < 262) px(cx - (w / 4) * n, y, w * 0.3 * n, 1, '#d3ae7c');
      }
    });
    RM.forEach(m => {
      const { x, w, th } = m;
      if (th === 0) {
        for (const [a, b, h] of [[14, 108, 36], [34, 102, 28]])
          pine(x + a, b, h, '#2f6b3a', '#438a48');
        for (let i = 0; i < w / 9; i++) {
          const a = x + 8 + q() * (w - 16), b = 104 + q() * 140;
          px(a, b, 2, 2, ['#fff', '#ffd257', '#ff8fb0'][i % 3]);
          px(a, b + 2, 1, 2, '#4f8f42');
        }
      }
      if (th === 1) {
        /* 무너진 유적: 하늘이 비친다 */
        const c = x + w / 2;
        for (let v = 0; v < 6; v++)
          for (let k = -12; k < 12; k++) {
            const ys = [104, 115, 130, 150, 176, 208, 244], y = ys[v], y2 = ys[v + 1] - 2,
              at = (n, yy) => c + n * (17 + (yy - 95) * 0.14);
            if (at(k, y) < x + 16 || at(k + 1, y2) > x + w - 12 || q() < 0.42) continue;
            po(
              [[at(k, y) + 1, y], [at(k + 1, y) - 1, y], [at(k + 1, y2) - 1, y2], [at(k, y2) + 1, y2]],
              ['#a9ad9f', '#9fa496', '#b3b7a8'][Math.floor(q() * 3)],
            );
            px(at(k, y) + 2, y, at(k + 1, y) - at(k, y) - 4, 1, '#c6cabb');
          }
        const col = (a, h, cap) => {
          el(a, 108, 10, 3, '#5f7a4c');
          px(a - 6, 106 - h, 12, h, '#b4b8ab');
          px(a - 6, 106 - h, 3, h, '#d3d6c9');
          px(a + 3, 106 - h, 3, h, '#8d9286');
          for (let y = 112 - h; y < 104; y += 9) px(a - 6, y, 12, 1, '#9a9f92');
          px(a - 8, 103, 16, 4, '#9a9f92');
          if (cap) {
            px(a - 9, 102 - h, 18, 5, '#c6cabb');
            px(a - 9, 106 - h, 18, 1, '#8d9286');
          } else
            po([[a - 6, 107 - h], [a - 2, 100 - h], [a + 1, 105 - h], [a + 5, 102 - h], [a + 6, 108 - h]], '#b4b8ab');
          px(a - 6, 92 - h * 0.3, 4, 3, '#5f9a4c');
          px(a - 5, 95 - h * 0.3, 2, 8, '#5f9a4c');
        };
        for (let a = x + 24, i = 0; a < x + w - 14; a += (w - 44) / Math.round((w - 44) / 42), i++)
          if (Math.abs(a - c) > 26) col(R(a), [44, 26, 52, 18, 38][i % 5], i % 2 === 0);
        col(c - 20, 58, 1);
        col(c + 20, 58, 1);
        px(c - 31, 38, 62, 9, '#c6cabb');
        px(c - 31, 46, 62, 2, '#8d9286');
        px(c - 26, 33, 52, 6, '#b4b8ab');
        el(c, 42, 4, 3, '#6fe8ff');
        px(c - 24, 48, 3, 9, '#5f9a4c');
        px(c + 14, 48, 2, 6, '#5f9a4c');
        for (const [a, b] of [[40, 246], [w - 26, 118], [w - 60, 112]]) {
          px(x + a, b - 6, 14, 7, '#a9ad9f');
          px(x + a, b - 6, 14, 2, '#c6cabb');
        }
      }
      if (th === 2) {
        /* 깊은 숲 */ for (let i = 0; i < w / 11; i++)
          pine(x + 6 + i * 11 + q() * 5, 100 + q() * 4, 48 + q() * 34, '#245a48', '#2f6d54');
        for (let i = 0; i < w / 15; i++) pine(x + 8 + i * 15 + q() * 6, 108 + q() * 5, 32 + q() * 20, '#2c6b50', '#3a8060');
        for (let a = x + 6; a < x + w - 4; a += 10) bush(a, 114 + (a % 3), 8, '#2c6b50', '#3a8060');
        for (let i = 0; i < w / 16; i++) {
          const a = x + 14 + q() * (w - 28), b = 124 + q() * 116;
          px(a, b - 4, 2, 5, '#f0ead8');
          el(a + 1, b - 5, 4, 2.5, i % 2 ? '#8fe8ff' : '#d3a8ff');
          px(a - 1, b - 7, 2, 1, '#fff');
        }
      }
    });
    /* 사냥터 사이는 바위와 덤불로 */
    [0, ...RM.map(m => m.x + m.w + 4)].forEach((x, n, all) => {
      const edge = n === 0 || n === all.length - 1, th = RM[Math.min(n, RM.length - 1)].th;
      for (let y = 108, i = 0; y < 252; y += 11 + q() * 8, i++) {
        const a = x + (edge ? 0 : ROUGH(y + n * 40)) + (q() - 0.5) * 5;
        if ((i + n) % 3 === 1) rock(a, y, 6 + q() * 3);
        else if ((i + n) % 5 === 2)
          pine(a, y, 30 + q() * 10, th === 2 ? '#245a48' : '#2f6b3a', th === 2 ? '#3a8060' : '#438a48');
        else bush(a, y, 7 + q() * 3, th === 2 ? '#2c6b50' : '#3f8a46', th === 2 ? '#3a8060' : '#58a858');
      }
    });
    /* 나무 울타리 */
    for (let x = -2; x < W; x += 6) {
      if (RM.some(m => Math.abs(x + 2 - m.x - 106) < 27)) continue;
      const h = 15 + ((x * 7) % 4);
      px(x, 264 - h, 5, h, '#5c3a22');
      px(x + 1, 264 - h, 3, h, '#9a6a40');
      px(x + 1, 264 - h, 1, h, '#b9854f');
      px(x + 1, 262 - h, 3, 2, '#b9854f');
      px(x + 2, 261 - h, 1, 1, '#b9854f');
      px(x - 1, 254, 7, 2, '#7a4f2e');
    }
    for (let i = 0; i < W / 14; i++) {
      const a = q() * W;
      if (!RM.some(m => Math.abs(a - m.x - 106) < 30)) {
        px(a, 262, 1, 4, '#6fb055');
        px(a + 2, 261, 1, 5, '#84c467');
      }
    }
    /* 야영지의 것들 */
    wall((x, n) => {
      if (n === 1) {
        el(x + 23, 290, 20, 6, '#a98350');
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * 6.28;
          rock(x + 23 + Math.cos(a) * 16, 291 + Math.sin(a) * 5, 4);
        }
        return;
      }
      if (n % 3 === 2) {
        el(x + 26, 292, 34, 4, '#a98350');
        po([[x - 4, 292], [x + 26, 250], [x + 56, 292]], '#e6d3a8');
        po([[x + 26, 250], [x + 56, 292], [x + 36, 292]], '#c9b184');
        po([[x + 16, 292], [x + 26, 262], [x + 36, 292]], '#5c3a22');
        po([[x + 16, 292], [x + 26, 262], [x + 22, 292]], '#a33a3a');
        px(x + 25, 243, 2, 9, '#7a4f2e');
        po([[x + 27, 243], [x + 37, 246], [x + 27, 249]], '#d0473c');
        return;
      }
      el(x + 27, 293, 26, 3, '#a98350');
      px(x + 4, 262, 4, 31, '#6f4729');
      px(x + 46, 262, 4, 31, '#6f4729');
      box(x, 254, 54, 30, '#6f4729');
      px(x + 2, 256, 50, 26, '#c99a62');
      po([[x - 4, 255], [x + 27, 246], [x + 58, 255]], '#8a5730');
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 2; j++) {
          const a = x + 5 + i * 11 + ((i + j) % 2), b = 258 + j * 12;
          px(a, b, 9, 10, '#fff1d0');
          px(a + 1, b + 3, 6, 1, '#a68358');
          px(a + 1, b + 5, 5, 1, '#a68358');
          px(a + 3, b, 2, 2, (i + j) % 2 ? '#d0473c' : '#3f7fd0');
        }
    });
    /* 보급 마차 */
    {
      const x = W - 82;
      el(x + 38, 294, 40, 4, '#a98350');
      box(x + 2, 262, 72, 26, '#8a5730');
      px(x + 4, 275, 68, 2, '#b9854f');
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 9; i++) {
          const c = ['#7ed0a0', '#e0705a', '#8fb8ff', '#ffd257'][(i + j) % 4];
          px(x + 6 + i * 7.4, 268 + j * 11, 4, 6, c);
          px(x + 7 + i * 7.4, 266 + j * 11, 2, 2, c);
        }
      for (let i = 0; i < 8; i++) {
        px(x - 2 + i * 10, 246, 10, 12, i % 2 ? '#fff1d0' : '#d0473c');
        el(x + 3 + i * 10, 258, 5, 3, i % 2 ? '#fff1d0' : '#d0473c');
      }
      px(x - 2, 245, 80, 2, '#7a4f2e');
      for (const a of [x + 16, x + 60]) {
        el(a, 290, 8, 8, K);
        el(a, 290, 6, 6, '#8a5730');
        el(a, 290, 2, 2, '#e6bb52');
        px(a - 6, 289, 12, 1, K);
        px(a, 284, 1, 12, K);
      }
      for (const a of [x + 20, x + 46]) {
        al(0.2, () => el(a, 342, 15, 3, '#000'));
        el(a, 328, 12, 13, K);
        el(a, 328, 11, 12, '#a36a3c');
        el(a, 328, 7, 8, '#bd8450');
        px(a - 11, 327, 22, 2, '#59607a');
        px(a - 1, 332, 3, 5, '#e6bb52');
      }
    }
    /* 길드장 자리와 접수처의 깔개 */
    el(61, 342, 62, 13, '#8f3434');
    el(61, 341, 59, 11, '#a8443f');
    ring(61, 341, 54, 9, '#e6bb52', 150);
    box(124, 320, 108, 28, '#a8443f', '#8f3434');
    px(127, 323, 102, 1, '#e6bb52');
    px(127, 344, 102, 1, '#e6bb52');
    px(6, 262, 3, 66, '#7a4f2e');
    el(7, 261, 3, 3, '#e6bb52');
    po([[9, 266], [30, 266], [30, 292], [20, 286], [9, 292]], '#3f4f8f');
    px(16, 271, 6, 10, '#e6bb52');
  };
  const around = ({ l, r, t, b }) => {
    const q = rnd(23), A = -l, B = W + r,
      side = a => (a < W / 2 ? RM[0].th : RM[RM.length - 1].th), SOIL = ['#73b558', '#86a869', '#4b8f63'],
      DK = ['#67a74d', '#7a9c5e', '#428359'], LT = ['#84c467', '#96b578', '#5a9f70'];
    px(A, -t, B - A, t, '#58aae6');
    for (let i = 1; i < 4; i++) px(A, -t, B - A, t * (1 - i * 0.27), ['#4f9fdd', '#4795d3', '#3f8bc9'][i - 1]);
    ['#58aae6', '#72bbee', '#92cdf3', '#b5def6', '#d3ecf8'].forEach((c, i) => px(A, i * 20, B - A, 20, c));
    for (let k = -60 - 230 * Math.ceil(l / 230 + 1); k < B; k += 230) {
      po([[k, 100], [k + 60, 40], [k + 96, 72], [k + 140, 28], [k + 200, 80], [k + 236, 58], [k + 290, 100]], '#8fb2d2');
      po([[k + 48, 52], [k + 60, 40], [k + 72, 51], [k + 62, 49]], '#fff');
      po([[k + 126, 43], [k + 140, 28], [k + 154, 42], [k + 146, 47], [k + 138, 41]], '#fff');
    }
    for (let k = -30 - 260 * Math.ceil(l / 260 + 1); k < B; k += 130) el(k + 60, 96, 90, 18, k % 260 ? '#8cc476' : '#7dbb68');
    for (const [a, z] of [[A, 0], [W, B]]) {
      if (z <= a) continue;
      const th = side(a), near = a < 0 ? 0 : W;
      px(a, 92, z - a, 180, SOIL[th]);
      for (let i = 0; i < (z - a) / 4; i++) {
        const x = a + q() * (z - a), y = 104 + q() * 146;
        el(x, y, 5 + q() * 8, 1.5, i % 2 ? DK[th] : LT[th]);
        px(x + 6, y - 2, 1, 3, LT[th]);
      }
      const T = [];
      for (let i = 0; i < (z - a) / 7; i++) {
        const x = a + q() * (z - a);
        T.push([x, 106 + q() * 142, q()]);
      }
      for (const [x, y, s] of T.sort((m, n) => m[1] - n[1])) {
        if (Math.abs(x - near) < 12) continue;
        if (s < 0.2) rock(x, y, 5 + s * 20);
        else if (s < 0.5) bush(x, y, 6 + s * 8, th === 2 ? '#2c6b50' : '#3f8a46', th === 2 ? '#3a8060' : '#58a858');
        else pine(x, y, 30 + s * 24, th === 2 ? '#245a48' : '#2f6b3a', th === 2 ? '#3a8060' : '#438a48');
      }
    }
    for (let x = A - (A % 2); x < B; x += 2) {
      const y = 264 + Math.sin(x * 0.05) * 3 + Math.sin(x * 0.17) * 2;
      px(x, y, 2, H + b - y, '#c69f6c');
      px(x, y, 2, 2, '#a98350');
    }
    for (let i = 0; i < ((B - A) * (100 + b)) / 500; i++) {
      const x = A + q() * (B - A), y = 276 + q() * (90 + b);
      el(x, y, 4 + q() * 12, 1.5, i % 2 ? '#b99160' : '#d3ae7c');
    }
    for (let x = -2 - 6 * Math.ceil(l / 6 + 1); x < B; x += 6) {
      if (x > -2 && x < W) continue;
      const h = 15 + ((((x * 7) % 4) + 4) % 4);
      px(x, 264 - h, 5, h, '#5c3a22');
      px(x + 1, 264 - h, 3, h, '#9a6a40');
      px(x + 1, 264 - h, 1, h, '#b9854f');
      px(x + 1, 262 - h, 3, 2, '#b9854f');
      px(x + 2, 261 - h, 1, 1, '#b9854f');
      px(x - 1, 254, 7, 2, '#7a4f2e');
    }
    /* 야영지 바깥의 짐과 천막 */
    const tent = (x, y, c) => {
        el(x, y, 34, 4, '#a98350');
        po([[x - 30, y], [x, y - 42], [x + 30, y]], c[0]);
        po([[x, y - 42], [x + 30, y], [x + 10, y]], c[1]);
        po([[x - 10, y], [x, y - 30], [x + 10, y]], '#5c3a22');
      },
      crate = (x, y) => {
        box(x, y - 14, 16, 14, '#9a6a40', '#7a4f2e');
        ln(x + 2, y - 3, x + 13, y - 12, 1, '#7a4f2e');
      };
    if (l > 70) tent(-42, 318, ['#c9dbe8', '#a3bacb']);
    if (l > 150) {
      crate(-112, 306);
      crate(-98, 312);
    }
    if (r > 70) tent(W + 44, 322, ['#e6c3a8', '#c99f84']);
    if (r > 150) {
      crate(W + 96, 308);
      crate(W + 112, 314);
    }
  };
  /* 야영지 앞: 흙이 풀밭으로 바뀌고 개울이 흐른다 */
  const foreground = ({ l, r, b }) => {
    const q = rnd(41), A = -l, B = W + r, end = H + b,
      edge = x => H - 4 + Math.sin(x * 0.045) * 4 + Math.sin(x * 0.13 + 1) * 2;
    for (let x = A - (A % 2); x < B; x += 2) {
      const y = Math.round(edge(x));
      px(x, y, 2, end - y, '#73b558');
      px(x, y, 2, 2, '#5f9a4c');
    }
    for (let i = 0; i < ((B - A) * b) / 260; i++) {
      const x = A + q() * (B - A), y = H + 8 + q() * b;
      el(x, y, 5 + q() * 9, 1.5, i % 2 ? '#67a74d' : '#84c467');
      px(x + 6, y - 2, 1, 3, '#84c467');
      if (i % 4 === 0) px(x - 4, y - 3, 2, 2, ['#fff', '#ffd257', '#ff8fb0'][(i / 4) % 3]);
    }
    const wide = Math.min(34, b * 0.34), mid = x => H + b * 0.52 + Math.sin(x * 0.016) * b * 0.1 + Math.sin(x * 0.05) * 2;
    if (b > 56) {
      for (let x = A - (A % 2); x < B; x += 2) {
        const y = Math.round(mid(x) - wide / 2);
        px(x, y - 3, 2, wide + 6, '#a98350');
        px(x, y - 1, 2, wide + 2, '#d3ae7c');
        px(x, y + 1, 2, wide - 2, '#4f9fd0');
        px(x, y + 1, 2, 3, '#3a7fb4');
      }
      for (let i = 0; i < (B - A) / 12; i++) {
        const x = A + q() * (B - A);
        px(x, mid(x) + (q() - 0.4) * (wide - 12), 8 + q() * 12, 1, i % 3 ? '#8fd0ee' : '#dff4ff');
      }
      for (let i = 0; i < 5; i++) {
        const x = W / 2 - 30 + i * 2, y = mid(x) - wide / 2 + 3 + (i * (wide - 4)) / 4;
        el(x, y + 1, 8, 3, '#3a7fb4');
        el(x, y, 8, 2.6, '#b4b8ab');
        el(x - 1, y - 1, 5, 1.2, '#d3d6c9');
      }
    }
    const things = [];
    for (let i = 0; i < (B - A) / 26; i++) {
      const x = A + q() * (B - A), y = H + 14 + q() * (b - 12);
      if (b > 56 && Math.abs(y - mid(x)) < wide / 2 + 7) continue;
      things.push([x, y, q()]);
    }
    for (const [x, y, s] of things.sort((m, n) => m[1] - n[1])) {
      if (s < 0.25) rock(x, y, 5 + s * 16);
      else if (s < 0.75 || y < H + b * 0.6) bush(x, y, 6 + s * 5);
      else pine(x, y, 30 + s * 14, '#2f6b3a', '#438a48');
    }
  };
  /* 넓은 하늘에는 떠 있는 섬 */
  const isles = ({ l, r, t }) => {
    const isle = (x, y, s) => {
      po([[x - 30 * s, y], [x + 30 * s, y], [x + 15 * s, y + 14 * s], [x + 3 * s, y + 30 * s], [x - 13 * s, y + 15 * s]], '#8b7f8f');
      po([[x + 4 * s, y], [x + 30 * s, y], [x + 15 * s, y + 14 * s], [x + 3 * s, y + 30 * s]], '#6f6579');
      el(x, y, 31 * s, 4 * s, '#5f9a4c');
      el(x, y - 1, 29 * s, 3 * s, '#84c467');
    };
    const wide = W + l + r, big = Math.min(1.5, t / 130);
    if (t < 80) return;
    const x = -l + wide * 0.73, y = -t * 0.56;
    isle(x, y, big);
    pine(x - 20 * big, y, 24 * big, '#2f6b3a', '#438a48');
    pine(x - 9 * big, y + 1, 18 * big, '#2f6b3a', '#438a48');
    px(x + 4, y - 20 * big, 11, 20 * big, '#ece4d4');
    px(x + 12, y - 20 * big, 3, 20 * big, '#cfc4ae');
    po([[x + 1, y - 20 * big], [x + 18, y - 20 * big], [x + 9.5, y - 32 * big]], '#4f6fbd');
    px(x + 8, y - 14 * big, 3, 5, '#4a4f6b');
    px(x - 2, y + 2, 3, 22 * big, '#bfe8ff');
    px(x - 1, y + 2, 1, 22 * big, '#fff');
    isle(-l + wide * 0.3, -t * 0.34, big * 0.62);
    pine(-l + wide * 0.3 + 4, -t * 0.34, 20 * big, '#2f6b3a', '#438a48');
    isle(-l + wide * 0.52, -t * 0.7, big * 0.4);
    bush(-l + wide * 0.52, -t * 0.7, 6 * big);
  };
  const scenery = () => {
    around(PAD);
    isles(PAD);
    back();
    if (PAD.b > 14) {
      const q = rnd(5);
      if (PAD.b > 30) foreground(PAD);
      for (let i = 0; i < (W + PAD.l + PAD.r) / 9; i++) bush(-PAD.l + i * 9 + q() * 6, H + PAD.b + 4, 7 + q() * 4);
    }
  };
  const gate = (m, t) => {
    const d = m.x + 106, C = TEAM[m.th];
    for (const k of [-1, 1]) {
      px(d + k * 27 - 4, 234, 8, 32, K);
      px(d + k * 27 - 3, 234, 6, 31, '#9a6a40');
      px(d + k * 27 - 3, 234, 2, 31, '#b9854f');
      const f = Math.round(wave(t / 1300 + k) * 1);
      po(
        [
          [d + k * 27 - 4, 246],
          [d + k * 27 + 4, 246],
          [d + k * 27 + 4 + f, 260],
          [d + k * 27 + f, 256],
          [d + k * 27 - 4 + f, 260],
        ],
        C,
      );
    }
    box(d - 36, 226, 72, 13, '#6f4729');
    px(d - 35, 227, 70, 1, '#b9854f');
    px(d - 35, 237, 70, 1, '#4a2f1e');
  };
  const table = (x, t) => {
    al(0.25, () => px(x - 46, 343, 92, 4, '#000'));
    box(x - 48, 320, 96, 10, '#b9793f');
    px(x - 47, 321, 94, 2, '#dba063');
    box(x - 48, 329, 96, 5, '#8a5430');
    px(x - 42, 334, 6, 11, '#6f4226');
    px(x + 36, 334, 6, 11, '#6f4226');
    for (const [k, c] of [[-20, 0], [14, 1]])
      if (c) {
        el(x + k, 320, 7, 2.5, '#fff1d0');
        el(x + k, 318, 4.5, 2.5, '#c9743a');
      } else {
        px(x + k - 3, 312, 2, 7, '#fff1d0');
        px(x + k - 3, 309 - (Math.floor(t / 150) % 2), 2, 3, '#ffb02e');
      }
  };
  const DRAGON = (f, mood) => {
    /* 왼쪽을 본다: 꼬리에서 머리까지 한 줄기로 잇는다 */
    const D = '#4f9a55', d = '#357342', hi = '#74bd6c', L = '#f3dc9c', l = '#d6b66c',
      horn = '#fff1d0', skin = '#c9694a', dk = '#a34d38';
    const tube = (pts, c) => {
      for (let i = 0; i + 1 < pts.length; i++)
        for (let k = 0; k <= 10; k++) {
          const u = k / 10, [a, b] = [pts[i], pts[i + 1]];
          el(
            a[0] + (b[0] - a[0]) * u,
            a[1] + (b[1] - a[1]) * u,
            a[2] + (b[2] - a[2]) * u,
            (a[2] + (b[2] - a[2]) * u) * 0.95,
            c,
          );
        }
    };
    if (mood === 'sleep') {
      const b = f % 4 < 2 ? 0 : 1;
      po([[10, -26], [20, -46], [40, -38], [48, -20], [26, -12]], skin);
      ln(10, -26, 20, -46, 3, d);
      ln(20, -46, 40, -38, 2, d);
      ln(20, -46, 48, -20, 2, d);
      tube([[34, -12, 11], [14, -15 - b, 15], [-8, -12, 12], [-20, -9, 8]], D);
      tube([[36, -8, 7], [22, -4, 4], [0, -3, 3], [-10, -3, 2]], d);
      for (const x of [-4, 6, 16, 26])
        po(
          [[x - 3, -26 - b + Math.abs(x - 12) * 0.2], [x + 4, -26 - b + Math.abs(x - 12) * 0.2], [x + 2, -33 - b]],
          '#e0a53d',
        );
      el(-30, -9, 11, 8, D);
      el(-40, -6, 8, 5, D);
      px(-47, -4, 14, 1, d);
      px(-46, -8, 2, 1, d);
      po([[-27, -15], [-14, -23], [-20, -11]], horn);
      px(-34, -11, 6, 2, K);
      return;
    }
    const bite = mood === 'bite', w = [0, 3, 6, 3][f % 4], b = f % 4 < 2 ? 0 : 1, k = bite ? 1 : 0;
    const wing = (ox, c, e) => {
      const T = [[ox + 6, -94 + w * 2], [ox + 26, -80 + w * 1.6], [ox + 40, -62 + w]];
      po([[ox - 2, -44], T[0], [ox + 14, -72 + w], T[1], [ox + 24, -60 + w], T[2], [ox + 26, -44], [ox + 10, -32]], c);
      for (const q of T) ln(ox, -42, q[0], q[1], 2, e);
      px(T[0][0] - 1, T[0][1] - 3, 3, 4, horn);
    };
    wing(-6, dk, d);
    wing(12, skin, d);
    tube([[20, -14, 13], [34, -8, 7], [45, -8, 5], [51, -15, 3], [50, -22, 2]], D);
    po([[50, -20], [56, -29], [50, -33], [45, -27]], d);
    const neck = [
      [20, -16, 14],
      [10, -24 - b, 17],
      [2, -36 - b, 13],
      [-5 - k * 5, -50 - b + k * 4, 9],
      [-9 - k * 12, -60 - b + k * 8, 8],
      [-14 - k * 16, -67 - b + k * 12, 8],
    ];
    tube(neck, D);
    for (const [x, y] of [[27, -32], [19, -43], [11, -53]])
      po([[x - 4, y + 5 - b], [x + 3, y + 7 - b], [x + 6, y - 4 - b]], '#e0a53d');
    tube(
      [[4, -10, 9], [1, -22 - b, 11], [-4, -34 - b, 8], [-9 - k * 5, -46 - b + k * 4, 5], [-13 - k * 12, -56 - b + k * 8, 4]],
      L,
    );
    for (let i = 0; i < 6; i++) {
      const y = -8 - i * 7 - b, x = -5 - i * 1.3;
      px(x, y, 13 - i * 1.6, 1, l);
    }
    el(25, -13, 12, 12, D);
    el(23, -15, 8, 7, hi);
    el(24, -14, 8, 7, D);
    px(10, -6, 20, 6, d);
    px(-10, -6, 15, 6, D);
    for (const x of [-11, -6, -1, 9, 14, 19]) px(x, -3, 3, 3, horn);
    ln(-3, -32 - b, -14, -27 - b, 5, d);
    for (const y of [-29, -26]) px(-19, y - b, 4, 2, horn);
    const hx = neck[5][0] - 3, hy = neck[5][1] - 3;
    po([[hx + 2, hy - 6], [hx + 19, hy - 17], [hx + 10, hy - 1]], l);
    el(hx, hy, 11, 9, D);
    el(hx - 1, hy - 5, 7, 3, hi);
    po([[hx + 1, hy - 7], [hx + 14, hy - 21], [hx + 9, hy - 4]], horn);
    if (bite) {
      el(hx - 11, hy - 2, 11, 5, D);
      el(hx - 8, hy + 9, 9, 3.5, d);
      po([[hx - 20, hy + 2], [hx - 2, hy + 2], [hx - 2, hy + 8], [hx - 15, hy + 7]], '#8d2231');
      for (let i = 0; i < 4; i++) px(hx - 20 + i * 5, hy + 2, 2, 3, '#fff');
    } else {
      el(hx - 11, hy + 2, 10, 6, D);
      px(hx - 20, hy + 5, 15, 1, d);
      px(hx - 18, hy + 6, 2, 2, '#fff');
      px(hx - 12, hy + 6, 2, 2, '#fff');
    }
    px(hx - 18, hy - 1, 2, 2, d);
    px(hx - 6, hy - 4, 6, 5, '#ffe257');
    px(hx - 5, hy - 3, 2, 4, K);
    ln(hx - 8, hy - 6, hx + 1, hy - 4, 2, d);
  };
  const GOLEM = (f, mood) => {
    const S = '#b8a184', s = '#86725c', h = '#dcc9a6',
      b = mood === 'sleep' ? -12 : f % 4 < 2 ? 0 : 1, smash = mood === 'bite',
      on = mood !== 'sleep', core = on ? '#6fe8ff' : '#48506a';
    px(-20, -24, 17, 24, s);
    px(6, -24, 17, 24, s);
    px(-20, -24, 4, 22, S);
    px(6, -24, 4, 22, S);
    px(-23, -5, 21, 5, S);
    px(4, -5, 21, 5, S);
    po([[-26, -58 - b], [-14, -68 - b], [18, -68 - b], [30, -56 - b], [22, -22], [-20, -22]], S);
    po([[18, -68 - b], [30, -56 - b], [22, -22], [12, -22]], s);
    px(-22, -60 - b, 18, 3, h);
    el(-2, -44 - b, 9, 9, s);
    el(-2, -44 - b, 6, 6, core);
    el(-3, -46 - b, 2, 2, '#fff');
    ln(8, -56 - b, 14, -46 - b, 2, s);
    ln(14, -46 - b, 10, -34 - b, 2, s);
    if (smash) {
      ln(-22, -56, -40, -42, 15, S);
      el(-50, -38, 12, 11, S);
      el(-52, -41, 7, 5, h);
    } else {
      ln(-26, -54 - b, -34, -34 - b, 14, S);
      el(-36, -24 - b, 11, 11, S);
      el(-38, -27 - b, 6, 5, h);
    }
    ln(28, -54 - b, 36, -34 - b, 13, s);
    el(38, -24 - b, 10, 10, s);
    px(-16, -84 - b, 26, 18, S);
    px(-16, -84 - b, 26, 3, h);
    px(4, -82 - b, 6, 16, s);
    px(-13, -76 - b, 7, 4, on ? '#ffd257' : '#3d4459');
    px(-3, -76 - b, 6, 4, on ? '#ffd257' : '#3d4459');
    px(-12, -70 - b, 14, 2, s);
    el(14, -66 - b, 8, 3, '#6f9c56');
    el(-20, -60 - b, 5, 2, '#6f9c56');
  };
  const KING = (f, mood) => {
    const q = mood === 'sleep' ? 5 : [0, 2, 4, 2][f % 4], jump = mood === 'bite' ? 8 : 0, w = 38 + q * 0.8 - jump * 0.5,
      h = 30 - q + jump * 0.8, y = -h * 0.78;
    el(0, y, w, h, '#3ba79c');
    px(-w, -6, w * 2, 6, '#3ba79c');
    el(-3, y - 2, w - 5, h - 5, '#5fd6c4');
    el(-16, y - h * 0.5, 9, 4, '#d5fff5');
    px(-27, y - h * 0.3, 4, 3, '#d5fff5');
    el(12, y + 10, 4, 3, '#3ba79c');
    el(22, y - 4, 3, 2, '#3ba79c');
    if (mood === 'sleep') {
      px(-22, y, 9, 2, K);
      px(-2, y, 9, 2, K);
    } else {
      px(-21, y - 6, 6, 10, K);
      px(-1, y - 6, 6, 10, K);
      px(-20, y - 5, 2, 3, '#fff');
      px(0, y - 5, 2, 3, '#fff');
      ln(-24, y - 10, -15, y - 7, 2, K);
      ln(7, y - 10, -1, y - 7, 2, K);
    }
    if (mood === 'bite') {
      el(-8, y + 11, 10, 6, '#5a1f3c');
      px(-14, y + 6, 3, 3, '#fff');
      px(-5, y + 6, 3, 3, '#fff');
    } else px(-13, y + 8, 10, 2, K);
    const c = y - h;
    po([[-17, c + 3], [-20, c - 12], [-10, c - 4], [-4, c - 16], [3, c - 4], [13, c - 12], [10, c + 3]], '#ffd257');
    px(-17, c, 28, 4, '#e0a53d');
    px(-6, c, 4, 3, '#e0483e');
    px(-14, c + 1, 2, 2, '#4cc3ff');
    px(4, c + 1, 2, 2, '#4cc3ff');
  };
  const BOSS = [DRAGON, GOLEM, KING], AT = [[57, 222], [52, 222], [54, 218]], HIT = [[-10, -36], [-14, -46], [-22, -24]];
  const KIND = a =>
    a.lead
      ? 'knight'
      : [
          'rogue',
          'archer',
          'rogue',
          'mage',
          'healer',
          'archer',
          'mage',
          'healer',
          'archer',
          'rogue',
          'mage',
          'archer',
          'healer',
          'mage',
        ][a.slot % 14];
  const dash = (a, f) => {
    const m = RM[a.ti], lx = a.x - m.x;
    return [0, 0, -2, -3, 14, 20, 20, 12, 6, 2, 0, 0][f] * (a.slot ? (m.w - 122 - lx) / 20 : 0.8);
  };
  const MINION = [
    f => {
      const G = '#8fc455', g2 = '#6a9a3c';
      px(-5, -3, 4, 3, g2);
      px(2, -3, 4, 3, g2);
      px(-6, -11, 12, 8, '#8a5730');
      px(-6, -7, 12, 2, '#5c3a22');
      ln(-6, -10, -11, -13 + f, 3, G);
      ln(-12, -11 + f, -14, -22 + f, 3, '#a8672f');
      el(-14, -23 + f, 4, 4, '#8a5730');
      ln(6, -10, 10, -6, 3, G);
      el(0, -17, 8, 7, G);
      po([[-7, -19], [-16, -22], [-7, -14]], G);
      po([[7, -19], [16, -22], [7, -14]], G);
      px(-6, -19, 4, 3, '#fff6a0');
      px(1, -19, 4, 3, '#fff6a0');
      px(-6, -18, 2, 2, K);
      px(1, -18, 2, 2, K);
      px(-4, -13, 7, 1, '#3c5a22');
      px(-3, -14, 1, 2, '#fff');
      px(1, -14, 1, 2, '#fff');
    },
    f => {
      const B = '#f0ead8', e = '#cfc6ae';
      px(-4, -4, 2, 4, e);
      px(2, -4, 2, 4, e);
      px(-1, -11, 2, 8, e);
      px(-5, -10, 10, 1, B);
      px(-4, -8, 8, 1, B);
      px(-4, -5, 8, 2, B);
      ln(-5, -10, -10, -9 + f, 2, B);
      ln(-10, -8 + f, -15, -19 + f, 2, '#c8d2e6');
      ln(5, -10, 9, -6, 2, B);
      el(0, -18, 7, 6, B);
      px(-4, -14, 8, 3, B);
      px(-5, -20, 4, 4, K);
      px(1, -20, 4, 4, K);
      px(-4, -19, 2, 2, '#ff6f5a');
      px(2, -19, 2, 2, '#ff6f5a');
      for (let i = -3; i < 4; i += 2) px(i, -12, 1, 2, K);
    },
    f => {
      el(0, -7 + f / 2, 11, 8 - f / 2, '#3ba79c');
      el(-1, -8 + f / 2, 9, 6 - f / 2, '#5fd6c4');
      px(-6, -11 + f / 2, 2, 4, K);
      px(0, -11 + f / 2, 2, 4, K);
      px(-4, -5 + f / 2, 4, 1, K);
      px(-6, -14 + f / 2, 4, 2, '#d5fff5');
    },
  ];
  const minionAt = (m, k) => [m.x + m.w - [98, 72, 46, 20][k], 124 + (k % 2) * 5];
  const kit = {
    knight: { cloth: '#aeb8cc', trim: '#e6bb52', pants: '#5b6480', sleeve: '#c6cedd', glove: '#7b859e' },
    archer: { cloth: '#4c8a4a', trim: '#8a5730', pants: '#6b4a33' },
    mage: { cloth: '#5a47a8', trim: '#e6bb52', pants: '#3b2f70', skirt: '#4a3a92' },
    healer: { cloth: '#f6f1e2', trim: '#e6bb52', pants: '#cfc4a8', skirt: '#ebe2c8' },
    rogue: { cloth: '#4a4f66', trim: '#a33a3a', pants: '#34384a' },
  };
  const hats = {
    knight: () => {
      el(0, -28, 9, 7, '#aeb8cc');
      px(-8, -28, 16, 3, '#aeb8cc');
      px(-9, -26, 3, 7, '#8d97ae');
      px(6, -26, 3, 7, '#8d97ae');
      el(-2, -32, 4, 2, '#e9eef7');
      po([[-3, -34], [-10, -40], [-12, -31], [-5, -31]], '#d0473c');
      px(-8, -26, 16, 1, '#e6bb52');
    },
    mage: c => {
      po([[-15, -27], [15, -27], [12, -24], [-12, -24]], '#5a47a8');
      po([[-9, -27], [9, -27], [2, -41], [-5, -45], [-4, -38]], '#5a47a8');
      px(-9, -29, 18, 2, '#e6bb52');
      px(-1, -36, 2, 2, '#ffe98a');
    },
    healer: () => {
      po([[-7, -30], [7, -30], [6, -38], [0, -42], [-6, -38]], '#f6f1e2');
      px(-7, -31, 14, 2, '#e6bb52');
      px(-1, -38, 2, 6, '#e6bb52');
      px(-3, -36, 6, 2, '#e6bb52');
    },
    archer: () => {
      po([[-10, -28], [10, -28], [8, -33], [-2, -37], [-9, -33]], '#3c7340');
      ln(5, -33, 11, -38, 2, '#e0483e');
      px(10, -40, 2, 2, '#ffb0a0');
    },
    rogue: () => {
      px(-8, -30, 16, 3, '#a33a3a');
      po([[-8, -30], [-15, -26], [-13, -33]], '#a33a3a');
    },
  };
  const MAGIC = { knight: '#ffe98a', archer: '#c9ff8a', mage: '#ff8a4c', healer: '#fff0a0', rogue: '#ff7a8a' };
  const sword = (h, a, n = 20) => {
    const c = Math.cos(a), s = Math.sin(a);
    ln(h[0], h[1], h[0] + c * n, h[1] + s * n, 3, '#eef3ff');
    ln(h[0] + c * 4, h[1] + s * 4, h[0] + c * (n - 1), h[1] + s * (n - 1), 1, '#9fb0cc');
    ln(h[0] - s * 4 + c * 3, h[1] + c * 4 + s * 3, h[0] + s * 4 + c * 3, h[1] - c * 4 + s * 3, 2, '#e6bb52');
  };
  const wand = (h, c) => {
    ln(h[0] - 1, h[1] + 9, h[0] + 2, h[1] - 14, 2, '#8a5730');
    el(h[0] + 2, h[1] - 16, 3.5, 3.5, c);
    px(h[0] + 1, h[1] - 18, 2, 2, '#fff');
  };
  function look(a) {
    const k = KIND(a);
    return {
      skin: FACES[[0, 1, 0, 2, 0, 1, 0, 1, 3][a.index % 9]],
      hair: HAIRS[a.index % 9],
      style: [0, 1, 3, 1, 0, 2, 3, 1, 0][a.index % 9],
      ...kit[k],
      cape: TEAM[a.th],
      hat: () => hats[k](),
      boot: '#4a2f1e',
      kind: k,
    };
  }
  function pose(a, t, f) {
    const k = KIND(a), act = a.act,
      hold = (h, ang) =>
        k === 'knight' || k === 'rogue'
          ? sword(h, ang, k === 'rogue' ? 11 : 20)
          : k === 'archer'
            ? 0
            : wand(h, k === 'mage' ? '#ff8a4c' : '#fff0a0'),
      shield = h => {
        box(h[0] - 5, h[1] - 6, 10, 13, TEAM[a.th]);
        px(h[0] - 1, h[1] - 4, 2, 9, '#ffe9b0');
        px(h[0] - 3, h[1] - 1, 6, 2, '#ffe9b0');
      },
      bow = (h, pull) => {
        for (let i = -10; i <= 10; i++) px(h[0] + 4 - (i * i) / 22, h[1] + i, 2, 1, '#a8672f');
        ln(h[0], h[1] - 10, h[0] - pull, h[1], 1, '#fff1d0');
        ln(h[0] - pull, h[1], h[0], h[1] + 10, 1, '#fff1d0');
        if (pull > 3) {
          ln(h[0] - pull, h[1], h[0] + 8, h[1], 1, '#fff');
        }
      };
    if (act.startsWith('reading'))
      return {
        look: 2,
        armsFront: true,
        hands: [[3, -12], [9, -12]],
        legs: [[-4, 0], [4, 0]],
        up: 0,
        front: () => {
          po([[0, -19], [7, -16], [7, -9], [0, -12]], '#fff6de');
          po([[7, -16], [14, -19], [14, -12], [7, -9]], '#fff6de');
          ln(0, -11, 7, -8, 2, '#8d2f3c');
          ln(7, -8, 14, -11, 2, '#8d2f3c');
          for (let i = 0; i < 2; i++) {
            px(2, -15 + i * 2, 4, 1, '#b08b5c');
            px(9, -15 + i * 2, 4, 1, '#b08b5c');
          }
        },
      };
    if (act === 'thinking')
      return {
        look: 1,
        shut: true,
        armsFront: true,
        hands:
          k === 'mage' || k === 'healer'
            ? [[-2, -13], [11, -12]]
            : [[-1, -13], [3, -13]],
        front: () => {
          if (k === 'knight') sword([1, -11], Math.PI / 2, 12);
          else if (k === 'mage' || k === 'healer') wand([12, -12], MAGIC[k]);
        },
      };
    if (act === 'command') {
      const up = f < 5;
      return {
        look: 2,
        mouth: !up,
        up: up ? 0 : 2,
        legs: [[-6, 0], [5, 0]],
        hands: up
          ? [[-8, -24], [12, -24]]
          : [[-8, -10], [12, -17]],
        front: (l, r) => {
          if (k === 'archer') bow(r, up ? 7 : 1);
          else hold(r, up ? -1.9 : -0.1);
        },
      };
    }
    /* 기본 공격 */
    if (k === 'knight' || k === 'rogue') {
      const A = f < 4 ? 0 : f < 7 ? 1 : 2;
      return [
        {
          look: 2,
          legs: [[-6, 0], [4, 0]],
          hands: [[7, -12], [-6, -20]],
          front: (l, r) => {
            hold(r, -2.3);
            if (k === 'knight') shield(l);
            else sword(l, -0.2, 11);
          },
        },
        {
          look: 2,
          mouth: true,
          legs: [[-9, 0], [8, 0]],
          hands: [[-4, -10], [13, -12]],
          front: (l, r) => {
            hold(r, 0.15);
            if (k === 'knight') shield([-2, -11]);
            else sword([11, -17], -0.35, 11);
          },
        },
        {
          look: 2,
          legs: [[-5, 0], [4, 0]],
          hands: [[7, -11], [9, -8]],
          front: (l, r) => {
            hold(r, 0.9);
            if (k === 'knight') shield(l);
          },
        },
      ][A];
    }
    if (k === 'archer')
      return {
        look: 2,
        legs: [[-6, 0], [5, 0]],
        hands:
          f < 5
            ? [[1, -15], [11, -15]]
            : [[-5, -15], [11, -15]],
        armsFront: true,
        front: (l, r) => bow(r, f < 5 ? 9 : 0),
      };
    return {
      look: 2,
      mouth: f > 4 && f < 8,
      legs: [[-5, 0], [5, 0]],
      hands:
        f < 5
          ? [[-7, -9], [12, -12]]
          : [[-8, -12], [13, -17]],
      front: (l, r) => wand(r, MAGIC[k]),
    };
  }
  const fairy = (x, y, t) => {
    const j = Math.round(wave(t / 1400) * 3), w = Math.floor(t / 90) % 2;
    glow(x, y + j, 7, '#9fffe0', 0.3);
    for (const k of [-1, 1]) {
      el(x + k * 4, y - 3 + j, 3, w ? 3 : 2, '#d5fff2');
      px(x + k * 3 - 1, y + 1 + j, 2, 2, '#aef5dc');
    }
    px(x - 2, y - 4 + j, 4, 4, '#ffdcb8');
    px(x - 2, y - 5 + j, 4, 2, '#ffb76b');
    px(x - 1, y - 2 + j, 1, 1, K);
    px(x + 1, y - 2 + j, 1, 1, K);
    px(x - 1, y + j, 3, 4, '#ff8fb8');
  };
  const star = (x, y, r, c) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ln(x, y, x + Math.cos(a) * r * (i % 2 ? 0.55 : 1), y + Math.sin(a) * r * (i % 2 ? 0.55 : 1), 2, c);
    }
    el(x, y, r * 0.35, r * 0.35, '#fff');
  };
  const gone = (x, y, C, lead) => {
    el(x, y, 9, 2.5, '#00000030');
    el(x, y - 1, 6, 2.5, '#8a6a45');
    px(x - 1, y - 17, 3, 16, '#c8d2e6');
    px(x + 1, y - 17, 1, 16, '#8f9ab5');
    px(x - 5, y - 19, 11, 2, '#b98a2e');
    px(x - 1, y - 24, 3, 5, '#6f4729');
    px(x - 1, y - 26, 3, 2, '#e6bb52');
    al(0.85, () => {
      po([[x - 5, y - 18], [x + 1, y - 18], [x - 3, y - 4], [x - 9, y - 6]], C);
    });
    if (lead) {
      el(x + 7, y - 4, 5, 5, '#9aa4bd');
      px(x + 4, y - 4, 7, 2, '#59607a');
    }
  };
  return {
    spot,
    back: scenery,
    gone,
    plate: () => {},
    sign: { dx: 106, y: 233, max: 66, color: '#ffe9b0' },
    temp: '#ffe9b0',
    draw(S, A) {
      const t = S.t, L = [], top = [];
      RM.forEach(({ x: X0, w: RW, th, pods }, ti) => {
        const foes = Math.min(4, pods), team = busyIn(A, ti), on = team.length > 0,
          [bx, by] = [X0 + RW - AT[th][0], AT[th][1]],
          f = Math.floor(t / 180) % 24,
          hit = team.some(a => ['writing', 'command'].includes(a.act) && [6, 7].includes(frameAt(t, a))),
          bite = on && f % 12 > 8 && !A.some(a => a.ti === ti && a.act === 'waiting'),
          mood = on ? (bite ? 'bite' : 'up') : 'sleep', tx = bx + HIT[th][0], ty = by + HIT[th][1];
        if (!ti)
          for (let k = 0; k < 4; k++) {
            const w = 26 - (k % 2) * 8, all = W + PAD.l + PAD.r + 60, x = ((t / 90 + (k * all) / 3.4) % all) - PAD.l - 40,
              y = 14 + ((k * 7) % 18) - PAD.t * (k % 2 ? 0.6 : 0.2);
            px(x, y, w, 4, '#fff');
            px(x + 5, y - 3, w - 11, 3, '#fff');
          }
        L.push({ y: 262, f: () => gate(RM[ti], t) });
        if (th === 2)
          for (let i = 0; i < (10 * RW) / 212; i++) {
            const x = X0 + 14 + ((i * 53) % (RW - 22)) + wave(t / 3000 + i * 0.3) * 7,
              y = 110 + ((i * 37) % 110) + wave(t / 2300 + i * 0.7) * 5;
            if (wave(t / 1700 + i * 0.41) > -0.3) {
              add(0.35, () => el(x, y, 3, 3, '#e6ff8a'));
              px(x, y, 1, 1, '#fff');
            }
          }
        L.push({
          y: by - 1,
          f: () => {
            al(0.28, () => el(bx, by, 44, 6, '#000'));
            put(
              paper(
                ['boss', th, f % 4, mood].join(),
                160,
                120,
                () => {
                  g.translate(84, 108);
                  BOSS[th](f, mood);
                },
                K,
              ),
              bx + (hit ? 3 : 0),
              by,
              84,
              108,
            );
            if (!on) {
              const z = (t / 900) % 3;
              [0, 1, 2].forEach(i => {
                const u = ((z + i) % 3) / 3;
                al(1 - u, () => {
                  const x = bx - 30 + u * 14, y = by - 34 - u * 26, s = 3 + i;
                  const z = s + 2;
                  px(x, y, z, 1, '#fff');
                  for (let k = 1; k < z - 1; k++) px(x + z - 1 - k, y + k, 1, 1, '#fff');
                  px(x, y + z - 1, z, 1, '#fff');
                });
              });
            }
          },
        });
        if (bite)
          top.push(() => {
            const u = ((f % 12) - 9) / 2;
            if (th === 0)
              for (let i = 0; i < 12; i++) {
                const v = i / 12;
                if (v <= u + 0.3)
                  el(
                    bx - 54 - v * 26,
                    by - 42 + v * 22 + wave(t / 200 + i) * 2,
                    3 + v * 7,
                    3 + v * 5,
                    ['#ff6a2e', '#ffb02e', '#ffe98a'][i % 3],
                  );
              }
            if (th === 1)
              for (let i = 0; i < 7; i++) {
                const q = 2 + i * 0.42, d = 12 + u * 9;
                ln(
                  bx - 50 + Math.cos(q) * d,
                  by - 38 + Math.sin(q) * d,
                  bx - 50 + Math.cos(q) * (d + 5),
                  by - 38 + Math.sin(q) * (d + 5),
                  2,
                  i % 2 ? '#fff1d0' : '#ffd257',
                );
              }
            if (th === 2)
              for (let i = 0; i < 6; i++)
                el(
                  bx - 38 - u * 14 - i * 3,
                  by - 8 - Math.abs(Math.sin(u * 3 + i)) * (8 + i * 3),
                  2 + (i % 2),
                  2 + (i % 2),
                  i % 2 ? '#a8f0e4' : '#5fd6c4',
                );
          });
        for (let k = 0; k < foes && on; k++) {
          const [mx, my] = minionAt(RM[ti], k), q = Math.floor(t / 180 + k) % 4 < 2 ? 0 : 2;
          L.push({
            y: my,
            f: () => {
              al(0.28, () => el(mx, my, 10, 2, '#000'));
              put(
                paper(
                  'min' + th + q,
                  40,
                  34,
                  () => {
                    g.translate(20, 30);
                    MINION[th](q);
                  },
                  K,
                ),
                mx,
                my,
                20,
                30,
              );
            },
          });
        }
        for (const a of team) {
          const [tx, ty] =
              a.slot > 5 && foes
                ? minionAt(RM[ti], ((a.slot - 6) >> 1) % foes).map((v, i) => v - i * 9)
                : [bx + HIT[th][0], by + HIT[th][1]],
            fr = frameAt(t, a),
            k = KIND(a), sx = a.x + 12, sy = a.y - 17, c = MAGIC[k], act = a.act;
          if (act === 'writing') {
            if (k === 'archer' || k === 'mage' || k === 'healer') {
              if (fr > 4 && fr < 8) {
                const u = (fr - 4.5) / 2.6, x = sx + (tx - sx) * u, y = sy + (ty - sy) * u - Math.sin(u * 3.1) * 8;
                top.push(() => {
                  if (k === 'archer') {
                    const q = Math.atan2(ty - sy, tx - sx);
                    ln(x - Math.cos(q) * 10, y - Math.sin(q) * 10, x, y, 2, '#fff1d0');
                    px(x - 1, y - 1, 3, 3, '#dfe7f7');
                  } else {
                    glow(x, y, 11, c, 0.5);
                    el(x, y, 4, 4, c);
                    el(x, y, 2.5, 2.5, '#fff');
                    px(x - 9, y, 3, 2, c);
                    px(x - 13, y + 2, 2, 2, c);
                  }
                });
              }
            } else if (fr > 3 && fr < 7)
              top.push(() => {
                for (let i = 0; i < 22; i++) {
                  const q = -1.3 + (i / 22) * 2.5;
                  px(
                    a.x + dash(a, fr) + 10 + Math.cos(q) * 21,
                    a.y - 16 + Math.sin(q) * 21,
                    3,
                    3,
                    i > 14 ? '#fff' : '#dfe9ff',
                  );
                }
              });
            if (fr > 6 && fr < 9) top.push(() => star(tx + ((a.slot * 7) % 15) - 7, ty + ((a.slot * 11) % 17) - 8, 9, c));
          }
          if (act === 'command') {
            const tt = ((t + a.index * 410) % CYCLE) / 120, u = Math.max(0, Math.min(1, (tt - 4) / 3)),
              v = Math.max(0, (tt - 7) / 3);
            L.push({
              y: a.y - 1,
              f: () => {
                add(0.5, () => {
                  ring(a.x, a.y, 16, 5, c, 70, 2);
                  ring(a.x, a.y, 11, 3, '#fff', 12, 1, t / 2600, t / 2600 + 1);
                });
              },
            });
            if (tt > 4 && tt < 10)
              top.push(() => {
                const fade = 1 - Math.min(1, v), lead = k === 'knight';
                if (lead) {
                  const y = ty - 82 * (1 - u) * (1 - u);
                  al(fade, () => {
                    glow(tx, y - 20, 22, c, 0.4);
                    po([[tx - 5, y - 44], [tx + 5, y - 44], [tx + 5, y - 6], [tx, y + 4], [tx - 5, y - 6]], '#b98a2e');
                    po([[tx - 3, y - 43], [tx + 3, y - 43], [tx + 3, y - 7], [tx, y + 1], [tx - 3, y - 7]], '#fff6cf');
                    px(tx - 1, y - 42, 2, 34, '#ffe98a');
                    px(tx - 13, y - 47, 26, 4, '#e6bb52');
                    px(tx - 2, y - 57, 4, 10, '#8a5730');
                    el(tx, y - 59, 3, 3, '#ffd257');
                  });
                }
                if (k === 'rogue')
                  for (const [s, d] of [[1, 0], [-1, 0.35]]) {
                    const q = Math.max(0, Math.min(1, u * 1.5 - d));
                    if (q > 0)
                      al(fade, () => {
                        for (let i = 0; i < 30 * q; i++) {
                          const e = i / 29, h = 1 + Math.sin(e * Math.PI) * 4;
                          px(tx - s * 20 + s * e * 40, ty - 20 + e * 40 - h / 2, 2, h + 1, c);
                          px(tx - s * 20 + s * e * 40, ty - 20 + e * 40 - h / 4, 2, h / 2, '#fff');
                        }
                      });
                  }
                if (k === 'archer')
                  for (let i = 0; i < 6; i++) {
                    const q = Math.min(1, Math.max(0, (tt - 4 - i * 0.3) / 2)), x = tx - 44 * (1 - q) + ((i * 11) % 30) - 15,
                      y = ty - 84 * (1 - q) + ((i * 7) % 22) - 8;
                    if (q > 0)
                      al(q < 1 ? 1 : fade, () => {
                        ln(x - 6, y - 12, x, y, 2, '#fff1d0');
                        px(x - 1, y - 1, 3, 3, '#dfe7f7');
                        px(x - 8, y - 14, 3, 3, '#9ee05a');
                      });
                  }
                if (k === 'mage') {
                  const x = tx - 60 * (1 - u), y = ty - 100 * (1 - u);
                  if (u < 1) {
                    for (let i = 5; i > 0; i--)
                      al(1 - i * 0.16, () => el(x - i * 5, y - i * 8, 8 - i, 8 - i, i > 2 ? '#ff6a2e' : '#ffb02e'));
                    glow(x, y, 18, '#ff8a4c', 0.5);
                    el(x, y, 8, 8, '#a8401e');
                    el(x, y, 6, 6, '#ff8a2e');
                    el(x - 1, y - 1, 3, 3, '#fff0a0');
                  }
                }
                if (k === 'healer')
                  al(fade, () => {
                    const w = 4 + u * 10;
                    for (const [e, o] of [[1, 0.25], [0.6, 0.35], [0.25, 0.8]])
                      add(o, () => px(tx - w * e, -PAD.t, w * 2 * e, ty + 8 + PAD.t, '#fff0a0'));
                    for (let i = 0; i < 4; i++) {
                      const y = ty - 8 - ((t / 14 + i * 22) % 88);
                      px(tx - 9 + i * 6, y, 2, 6, '#fff');
                      px(tx - 11 + i * 6, y + 2, 6, 2, '#fff');
                    }
                  });
                if (u === 1)
                  al(fade, () => {
                    glow(tx, ty, 16 + v * 12, c, 0.5);
                    ring(tx, ty, 6 + v * 16, 5 + v * 13, '#fff', 26, 2);
                    for (let i = 0; i < 8; i++) {
                      const q = i * 0.785;
                      px(tx + Math.cos(q) * (8 + v * 18), ty + Math.sin(q) * (7 + v * 15), 3, 3, c);
                    }
                  });
              });
          }
          if (act.startsWith('reading'))
            top.push(() => {
              for (let i = 0; i < 3; i++) px(a.x + 6 + i * 5, a.y - 26 - ((t / 90 + i * 9) % 14), 2, 2, '#8ff2ff');
              if (
                team.find(
                  o =>
                    o.act.startsWith('reading') &&
                    (a.slot > 5 && foes
                      ? o.slot > 5 && ((o.slot - 6) >> 1) % foes === ((a.slot - 6) >> 1) % foes
                      : o.slot <= 5 || !foes),
                ) !== a
              )
                return;
              al(0.9, () => {
                ring(tx, ty, 24, 24, '#8ff2ff', 44, 1);
                ring(tx, ty, 19, 19, '#8ff2ff', 20, 2, t / 4000, t / 4000 + 1);
              });
              px(tx - 30, ty + wave(t / 1600) * 20, 60, 1, '#8ff2ff');
            });
          if (act === 'thinking')
            L.push({
              y: a.y - 1,
              f: () => {
                add(0.55, () => {
                  ring(a.x, a.y, 17, 6, TEAM[a.th], 70, 2);
                  ring(a.x, a.y, 11, 4, '#fff', 12, 1, t / 2600, t / 2600 + 1);
                });
                for (let i = 0; i < 6; i++) {
                  const u = (t / 900 + i / 6) % 1;
                  al(1 - u, () => px(a.x + wave(i * 0.37) * 13, a.y - u * 34, 2, 4, '#ffe98a'));
                }
              },
            });
        }
      });
      for (const a of A) {
        const base = look(a), fr = frameAt(t, a);
        let dx = 0;
        if (a.walking) {
          const w = walkPose(t);
          L.push({
            y: a.y,
            f: () => person(['w', a.art, w.f, a.face].join(), a.x, a.y, { ...base, ...w, look: a.face ? 2 : 0 }, a.face < 0),
          });
          continue;
        }
        if (a.home) {
          const s = Math.floor(t / 420 + a.index * 1.7) % 8, drink = s === 2 || s === 3, laugh = s === 6;
          L.push({
            y: a.y - (a.stand ? 0 : 8),
            f: () =>
              person(['r', a.stand, a.art, drink, laugh].join(), a.x, a.y + (a.stand ? 3 : 4), {
                ...base,
                hat: KIND(a) === 'knight' ? null : base.hat,
                sit: a.stand ? 'ground' : 'hide',
                shut: laugh,
                mouth: laugh,
                look: a.index % 2 ? 1 : -1,
                armsFront: true,
                hands: drink
                  ? [[-6, -10], [5, -19]]
                  : [[-6, -9], [8, -10]],
                front: (l, r) => {
                  box(r[0] - 3, r[1] - 5, 8, 9, '#d8933a');
                  px(r[0] - 3, r[1] - 6, 8, 3, '#fff8e6');
                },
              }),
          });
          continue;
        }
        if (a.act === 'waiting') {
          L.push({ y: a.y - 1, f: () => alarm(a.x, a.y, t) });
          L.push({
            y: a.y,
            f: () =>
              person('ask' + a.art, a.x, a.y, {
                ...base,
                ...asking(() => {
                  px(-6, -19, 12, 3, '#fff1d0');
                  px(-6, -10, 12, 3, '#fff1d0');
                }),
              }),
          });
          top.push(() => bang(a.x, a.y, t));
          continue;
        }
        if (a.act === 'lost') {
          L.push({
            y: a.y,
            f: () => {
              al(0.28, () => el(a.x, a.y, 10, 3, '#000'));
              person('lost' + a.art, a.x, a.y, base);
            },
          });
          continue;
        }
        if (a.temp) {
          const j = Math.floor(t / 600 + a.index) % 4;
          L.push({
            y: a.y,
            f: () =>
              person(['tmp', a.art, j === 3].join(), a.x, a.y, {
                ...base,
                look: j === 3 ? -1 : 0,
                armsFront: true,
                hands: [[-5, -12], [5, -12]],
                front: () => {
                  box(-7, -18, 14, 11, '#fff1d0');
                  for (let i = 0; i < 3; i++) px(-5, -16 + i * 3, 9 - i * 2, 1, '#a68358');
                },
              }),
          });
          continue;
        }
        const k = base.kind;
        if (a.act === 'writing' && (k === 'knight' || k === 'rogue')) dx = dash(a, fr);
        L.push({
          y: a.y,
          f: () => {
            al(0.28, () => el(a.x + dx, a.y, 10, 3, '#000'));
            person(['f', a.art, a.act, fr].join(), a.x + dx, a.y, { ...base, ...pose(a, t, fr) });
          },
        });
        a.dx = dx;
        if (a.p.interns?.length) top.push(() => fairy(a.x - 15, a.y - 36, t));
      }
      /* 길드 안 */
      const fl = Math.floor(t / 110) % 3;
      wall((wx, n) => {
        if (n !== 1) return;
        const cx = wx + 23;
        L.push({
          y: 291,
          f: () => {
            glow(cx, 284, 36, '#ff9a3c', 0.35);
            ln(cx - 9, 291, cx + 7, 286, 3, '#6b432a');
            ln(cx + 9, 291, cx - 7, 286, 3, '#8a5730');
            el(cx, 284, 8, 6, '#ff6a2e');
            po([[cx - 7, 284], [cx + 7, 284], [cx + fl * 2 - 2, 264 - fl]], '#ff8a2e');
            po([[cx - 4, 286], [cx + 4, 286], [cx - fl + 1, 272]], '#ffe98a');
            for (let i = 0; i < 3; i++) {
              const u = (t / 1100 + i / 3) % 1;
              al(1 - u, () => px(cx + wave(u + i) * 5, 268 - u * 22, 2, 2, '#ffb02e'));
            }
          },
        });
      });
      for (const x of TB) L.push({ y: 325, f: () => table(x, t) });
      L.push({
        y: 334,
        f: () => {
          const on = S.calls;
          al(0.25, () => px(18, 344, 90, 4, '#000'));
          box(46, 282, 30, 34, '#7b2f34');
          px(49, 285, 24, 3, '#e6bb52');
          px(51, 291, 20, 20, '#9c4046');
          box(14, 314, 94, 10, '#8a5430');
          px(15, 315, 92, 2, '#c08850');
          box(14, 323, 94, 20, '#6f4226');
          px(18, 327, 86, 12, '#7f4d2c');
          po([[52, 327], [70, 327], [70, 337], [61, 342], [52, 337]], '#e6bb52');
          px(59, 330, 4, 7, '#6f4226');
          box(20, 307, 18, 7, '#fff1d0');
          box(22, 302, 18, 6, '#fff6de');
          px(28, 302, 3, 6, '#d0473c');
          box(84, 303, 8, 10, '#3a4260');
          ln(88, 303, 95, 293, 1, '#fff');
          if (on) {
            const j = Math.floor(t / 260) % 2;
            add(0.3, () => el(61, 308, 26, 12, '#ffb02e'));
            box(53, 300 - j, 16, 13, '#ffb02e');
            px(60, 302 - j, 2, 5, K);
            px(60, 309 - j, 2, 2, K);
          }
        },
      });
      L.sort((a, b) => a.y - b.y).forEach(i => i.f());
      top.forEach(f => f());
    },
  };
}
const scene = isekai();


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
