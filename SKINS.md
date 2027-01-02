# 스킨 만들기

K-Mux의 **AI 에이전트 대시보드**는 지금 돌고 있는 AI 세션을 한 화면에 그려 보여 줍니다. 스킨은 그 그림을 통째로 바꿉니다.
세션 상태, 승인, 클릭, 이름표는 앱이 맡으므로, 스킨은 **누가 어디에서 무엇을 하는 모습인지**만 그리면 됩니다.

이 문서만으로 스킨을 만들고, 브라우저에서 확인하고, PR로 보낼 수 있습니다.

> 스킨 내려받기는 0.4.4 다음 버전부터 쓸 수 있습니다. 스킨은 지금 만들어 보내셔도 됩니다.

## 보내는 순서

1. 이 저장소를 포크하고 `community-skins/<스킨 id>/` 폴더를 만듭니다.
2. 아래 세 파일을 넣습니다.

   | 파일 | 내용 |
   |---|---|
   | `skin.js` | 그림을 그리는 코드 |
   | `skin.json` | 이름과 설명 |
   | `preview.png` | 고르는 화면에 나올 320×200 그림 |

3. [미리보기 페이지](#미리보기-페이지)로 확인하고, [보내기 전 확인](#보내기-전-확인) 항목을 살핍니다.
4. PR을 올립니다. 평소, 모두 쉴 때, 승인 대기 화면을 캡처해 함께 붙여 주세요.

관리자가 코드를 읽고 실제 앱에서 확인한 뒤, 서명해서 `skins/` 폴더에 올립니다. 그러면 앱을 업데이트하지 않아도 모두의 "스킨 바꾸기" 창에 새 칸이 생깁니다.

**`skins/` 폴더는 고치지 마세요.** 앱은 서명된 파일만 받으므로, 그 폴더를 직접 고친 내용은 앱에 나오지 않습니다.

## 컨셉부터 정하기

좋은 스킨은 가구 그림만 바꾸지 않고, **그 세계에서 일하는 것, 쉬는 것, 기다리는 것이 무엇인지**를 정합니다. 코드를 쓰기 전에 아래 표를 먼저 채워 보세요.

| 앱에서 일어나는 일 | 이세계 스킨 | 내 스킨 |
|---|---|---|
| 팀 하나 | 사냥터와 파티 | |
| 팀장(메인 세션) | 맨 앞의 기사 | |
| 팀원(서브 세션) | 함께 싸우는 모험가 | |
| 코드 작성 | 무기로 공격 | |
| 명령 실행 | 필살기 | |
| 쉬는 중 | 야영지에서 한잔 | |
| 승인 대기 | 멈춰 서서 `!` 표시 | |
| 내 자리(결재함) | 길드장 책상 | |

## skin.js

파일 하나가 `OfficeScenes.add`를 한 번 부르면 됩니다. 아래는 그대로 도는 가장 작은 예제입니다. 세션 하나가 등불 하나이고, 팀장은 큰 등불입니다.

<!-- example: skin.js -->
```js
OfficeScenes.add('lantern', ({ doc, layout, cache }) => {
  const HEIGHT = 366, DESK = { x: 14, y: 290, w: 84, h: 56 };
  const COLORS = { writing: '#ffd27a', command: '#ff8a5c', 'reading-code': '#8fd8ff', 'reading-doc': '#8fd8ff', thinking: '#d3a6ff', compacting: '#fff0a8', waiting: '#ffb02e', idle: '#5a5f86', lost: '#e0483e', exited: '#2c2f45' };
  let back = null;

  // 움직이지 않는 배경은 한 번만 그려 두고 다시 쓴다
  function background(floor, pad) {
    const width = floor.width + pad.l + pad.r, height = HEIGHT + pad.t + pad.b, key = [width, height, pad.l, pad.t].join();
    if (back && back.key === key) return back.canvas;
    if (back) cache.release(back.canvas);
    const canvas = doc.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const g = canvas.getContext('2d');
    g.fillStyle = '#12142a';
    g.fillRect(0, 0, width, height);
    g.fillStyle = '#1d2140';
    g.fillRect(0, pad.t + 270, width, height - pad.t - 270);
    back = { key, canvas };
    return canvas;
  }

  // 자리 번호 → 몇 번째 칸. 사람이 드나들어도 남은 사람은 제 칸에 있다.
  function slotOf(room, seatId) {
    const ids = [];
    room.items.forEach((item, i) => {
      if (item.kind === 'desk-side') for (const n of item.seats || [0, 1, 2, 3]) ids.push(`${i}:${n}`);
      else if (item.kind.startsWith('desk-')) ids.push(`${i}:0`);
    });
    room.items.forEach((item, i) => { if (item.kind === 'lead-desk') ids.push(`${i}:0`); });
    return Math.max(0, ids.indexOf(seatId));
  }

  // 누가 어디에 있나. y는 발이 닿는 곳이다.
  function place(state) {
    return state.floor.seats.map((seat) => {
      const person = state.people.get(seat.paneKey), room = state.floor.rooms.find((item) => item.id === seat.roomId);
      const lead = !seat.temp && room.lead === seat.paneKey;
      let x, y;
      if (seat.temp) { x = 150 + Number(seat.seatId.split(':')[1]) * 40; y = 336; }
      else if (lead) { x = room.x + room.width / 2; y = 90; }
      else {
        const columns = Math.floor((room.width - 20) / 48), slot = slotOf(room, seat.seatId);
        x = room.x + 34 + (slot % columns) * 48;
        y = 150 + Math.floor(slot / columns) * 62;
      }
      return { key: seat.paneKey, x, y, h: lead ? 34 : 22, lead, activity: person.activity, interns: person.interns.length };
    });
  }

  const bodies = (found) => found.map(({ key, x, y, h, activity }) => ({ key, x, y, h, gone: activity === 'exited', dir: 'f' }));

  return {
    wide: 0.5,
    desk: DESK,
    bodies: (state) => bodies(place(state)),
    draw(g, state) {
      const pad = state.pad || { l: 0, r: 0, t: 0, b: 0 }, found = place(state);
      g.drawImage(background(state.floor, pad), -pad.l, -pad.t);

      g.fillStyle = state.calls ? '#ffb02e' : '#6b5a48'; // 내 자리. 결재할 것이 있으면 불이 켜진다
      g.fillRect(DESK.x, DESK.y + 20, DESK.w, DESK.h - 20);

      for (const { key, x, y, h, activity, interns } of found) {
        const working = !['idle', 'waiting', 'lost', 'exited'].includes(activity);
        const sway = state.still || !working ? 0 : Math.round(Math.sin(state.t / 400 + layout.hashOf(key) % 7) * 2);
        g.fillStyle = '#0c0d1c';
        g.fillRect(Math.round(x) - 1, Math.round(y) - h - 8, 2, 8);
        g.fillStyle = COLORS[activity] || COLORS.idle;
        g.fillRect(Math.round(x - h / 3) + sway, Math.round(y) - h, Math.round(h * 2 / 3), h);
        if (activity === 'waiting') { g.fillRect(Math.round(x) - 2, Math.round(y) - h - 26, 4, 10); g.fillRect(Math.round(x) - 2, Math.round(y) - h - 13, 4, 3); }
        g.fillStyle = '#9cf1d5';
        for (let i = 0; i < Math.min(interns, 4); i++) g.fillRect(Math.round(x + h / 3) + 4, Math.round(y) - 4 - i * 6, 3, 3);
      }

      const signs = [...state.floor.rooms, ...(state.floor.vacant || [])].map((room) => ({
        ...(room.vacant ? { kind: 'vacant' } : { roomId: room.id }), x: room.x + room.width / 2, y: 20, max: 120, color: '#c9cdf0', size: 7.5,
      }));
      if (state.floor.seats.some((seat) => seat.temp)) signs.push({ kind: 'temp', x: 190, y: 356, max: 100, color: '#8b90b8', size: 6.4 });
      return { bodies: bodies(found), signs };
    },
    dispose() {
      if (back) cache.release(back.canvas);
      back = null;
    },
  };
});
```

### 받는 것: 만들 때 한 번

`OfficeScenes.add(id, create)`의 `create`는 아래 도구를 받습니다. `id`는 영어 소문자로 시작하고 소문자, 숫자, `-`만 쓰며 31자까지입니다. 폴더 이름과 같아야 합니다.

| 이름 | 쓰임 |
|---|---|
| `doc.createElement('canvas')` | 그림을 미리 그려 둘 캔버스를 만듭니다. `doc`으로 할 수 있는 일은 이것뿐입니다. |
| `layout.hashOf(key)` | 세션마다 늘 같은 숫자를 줍니다. 얼굴이나 색을 고를 때 쓰면 다른 세션이 드나들어도 모습이 바뀌지 않습니다. |
| `cache.create(바이트)` | 그림 보관함입니다. `get(이름, 만드는 함수)`로 꺼내고 `clear()`로 비웁니다. 한도를 넘으면 오래 안 쓴 그림부터 버립니다. |
| `cache.release(canvas)` | 다 쓴 캔버스의 메모리를 돌려줍니다. |

### 받는 것: 그릴 때마다

`draw(g, state)`와 `bodies(state)`가 받는 `state`입니다. 값을 고치지 말고 읽기만 하세요.

| 이름 | 내용 |
|---|---|
| `t` | 시간(밀리초). 움직임은 모두 이 값으로 계산합니다. |
| `still` | `true`이면 사용자가 동작 줄이기를 켠 것입니다. 움직이지 않는 그림을 그립니다. |
| `calls` | 결재할 것이나 보고가 있으면 1, 없으면 0입니다. |
| `pad` | 층 바깥에 남는 폭과 높이 `{ l, r, t, b }`. 없을 수도 있습니다. |
| `floor.width` | 층의 폭. 인원과 팀 수에 따라 달라집니다. 높이는 늘 366입니다. |
| `floor.rooms` | 팀 목록: `{ id, x, width, lead, shared, theme, capacity, items }` |
| `floor.vacant` | 비어 있는 방: `{ vacant: true, x, width, theme }` |
| `floor.seats` | 이 층에 있는 세션: `{ paneKey, roomId, seatId, temp }` |
| `people` | `Map`. `people.get(paneKey)`는 `{ activity, interns, provider }` |

- **팀장:** `room.lead`가 그 방 팀장의 `paneKey`입니다. 팀장이 없는 팀도 있습니다.
- **방 너비:** 6명까지 212이고, 8명 263, 10명 325, 12명 387, 14명 449로 넓어집니다.
- **`shared`:** 팀에 속하지 않은 세션이 모인 방입니다. 팀장이 없습니다.
- **`theme`:** `wood`, `carpet`, `tile`, `slate`, `plum`, `mint` 중 하나입니다. 팀 색을 고를 때 씁니다.
- **`temp`:** 방이 꽉 차서 임시석에 앉은 세션입니다. 한 층에 여러 명일 수 있고 `seatId`는 `temp:0`, `temp:1`처럼 이어집니다.
- **`interns`:** 그 세션이 부린 하위 에이전트입니다. 길이만 쓰세요.

### activity

| 값 | 뜻 | 그릴 때 |
|---|---|---|
| `writing` | 코드 작성 | 일하는 모습 |
| `command` | 명령 실행 | 일하는 모습. 가장 힘찬 동작이 어울립니다. |
| `reading-code`, `reading-doc` | 읽기 | 일하는 모습 |
| `thinking` | 생각 중 | 일하는 모습 |
| `compacting` | 컨텍스트 압축 중 | 일하는 모습 |
| `idle` | 쉬는 중 | 일할 때와 한눈에 구분되게 |
| `waiting` | **승인 대기** | **동작을 멈추고** 노란 `!`로 가장 눈에 띄게 |
| `lost` | 신호 끊김 | 멈추거나 흐릿하게 |
| `exited` | 종료됨 | 사람은 없고 빈자리만 |

### 돌려줄 것

| 이름 | 내용 |
|---|---|
| `wide` | 바깥까지 그리면 0과 1 사이 숫자. 남는 높이 가운데 위쪽에 줄 몫입니다(0.5면 위아래 똑같이). 안 그리면 `false`. |
| `desk` | 내 자리 `{ x, y, w, h }`. 누르면 결재함이 열립니다. |
| `bodies(state)` | 지금 위치만 계산해 돌려줍니다. 그리지 않습니다. |
| `draw(g, state)` | 그리고 나서 `{ bodies, signs }`를 돌려줍니다. |
| `dispose()` | 보관한 그림을 비웁니다. 대시보드를 닫을 때 불립니다. |

- **`bodies`:** `{ key, x, y, h, gone, dir }`의 목록입니다. 클릭과 이름표가 이 위치를 씁니다.
  - `floor.seats`의 **모두**가 한 번씩 들어가야 합니다. 종료된 세션도 `gone: true`로 넣습니다.
  - `x`는 가운데, `y`는 발이 닿는 곳, `h`는 키입니다. 누를 수 있는 폭은 24입니다.
  - `dir`은 걷는 중이면 `'walk'`, 아니면 `'f'`입니다. `'walk'`가 하나라도 있으면 더 자주 그립니다.
- **`signs`:** 팀 이름 같은 글자를 놓을 자리입니다. 글자는 앱이 번역해서 씁니다.
  - 팀 이름은 `{ roomId, x, y, max, color, size }`, 빈 방은 `kind: 'vacant'`, 임시석은 `kind: 'temp'`를 `roomId` 대신 넣습니다.
  - `max`는 글자가 차지할 수 있는 폭입니다.

### 바깥까지 채우기

`wide`에 숫자를 주면 `pad`에 바깥 여백이 들어옵니다. 층의 왼쪽 위가 (0, 0)이므로 바깥은 음수 좌표까지 이어집니다.
가로는 `-pad.l`부터 `floor.width + pad.r`까지, 세로는 `-pad.t`부터 `366 + pad.b`까지 그리면 화면이 꽉 찹니다.
사용자가 꽉 채우기를 끄면 모두 0이 들어옵니다.

## 지킬 것

스킨 코드는 화면과 떨어진 별도 스레드(Web Worker)에서 돕니다. 그래서 `window`와 `document`가 없습니다.

**쓸 수 있는 것**

앱은 스킨을 불러오기 전에, 그리는 데 쓰지 않는 전역 기능을 모두 지웁니다. 남는 것은 아래뿐입니다.

- `Math`, `Map`, `JSON`, `Intl` 같은 자바스크립트 기본 기능
- `OffscreenCanvas`, `Path2D`, `DOMMatrix`, `ImageData`, `ImageBitmap`, `createImageBitmap`, `Blob`, `atob`, `btoa`
- `performance`, `console`

미리보기 페이지는 보통 웹 페이지라서 다른 기능도 돌아가지만, 앱에서는 오류가 납니다. 캔버스는 받은 `doc.createElement('canvas')`로 만들면 양쪽에서 모두 됩니다.

**쓸 수 없는 것**

- 네트워크(`fetch`, `WebSocket` 등), `importScripts`, `eval`, `postMessage`, 타이머
- 외부 파일과 라이브러리. 그림은 코드로 그리거나, 코드 안에 직접 적은 데이터로 만듭니다.
- 압축하거나 알아보기 어렵게 만든 코드. 읽을 수 없으면 받을 수 없습니다.
- 다른 작품이나 회사의 캐릭터, 로고, 그림. 직접 만든 것이나 써도 되는 것만 넣어 주세요.

**성능**

- 초당 12번 안팎으로 그립니다. 한 장을 **3밀리초 안에** 그리는 것을 목표로 하세요.
- 배경처럼 안 움직이는 그림은 한 번만 그려 두고 다시 씁니다.
- 캔버스를 `draw` 안에서 매번 새로 만들지 마세요.
- 묶은 파일은 2MB를 넘을 수 없습니다.

**그림**

- 앱이 정수 배로 키워서 보여 줍니다. 좌표와 크기를 정수로 맞추면 픽셀이 또렷합니다.
- 세션 이름은 그리지 마세요. 앱이 이름표로 그립니다.
- 사람끼리 가로 12, 세로 14보다 가까이 겹치지 않게 놓아 주세요.

## skin.json

<!-- example: skin.json -->
```json
{
  "id": "lantern",
  "version": 1,
  "icon": "M9 3h6M12 3v3M7 6h10l-1 12H8L7 6M10 21h4",
  "name": { "ko": "등불", "en": "Lanterns" },
  "about": { "ko": "세션마다 등불 하나가 켜집니다.", "en": "Every session lights a lantern." },
  "vacant": { "ko": "빈 처마", "en": "Empty eaves" },
  "temp": { "ko": "길가 등불", "en": "Roadside" },
  "terms": {
    "lead": { "ko": "큰 등불", "en": "Great lantern" },
    "member": { "ko": "작은 등불", "en": "Small lantern" },
    "page": { "ko": "{0}번 골목", "en": "Alley {0}" }
  }
}
```

- **`icon`:** 24×24 크기의 SVG 선 그림 경로입니다. 메뉴와 탭에 나옵니다.
- **`vacant`, `temp`:** 빈 방과 임시석에 붙는 이름입니다.
- **`terms`:** 스킨 세계에서 부르는 말입니다. 없어도 되고, 어울리는 것만 골라 넣어도 됩니다.

  | 이름 | 가리키는 것 | 이세계 스킨 | 안 넣으면 |
  |---|---|---|---|
  | `lead` | 팀의 메인 세션 | 파티장 | 메인 세션 |
  | `member` | 팀의 서브 세션 | 파티원 | 서브 세션 |
  | `free` | 팀에 속하지 않은 세션 | 모험가 | 개별 세션 |
  | `page` | 화면이 여러 장일 때 한 장 | {0}지역 | 번호만 표시 |
  | `helpers` | 세션이 부린 서브에이전트 | 요정 {0}명 | 서브에이전트 {0}개 |

  `page`와 `helpers`의 `{0}`에는 숫자가 들어가니 꼭 넣어 주세요. 처음 보는 사람도 알 수 있게, 앱이 본래 뜻을 옆에 작게 붙여 줍니다. 예: 파티장 (메인 세션)
- **언어:** 한국어와 영어는 꼭 넣어 주세요. 나머지 언어(`ja`, `zh-CN`, `zh-TW`, `de`, `fr`, `ru`, `es`, `th`, `ar`)는 비워 두면 관리자가 채웁니다.
- **`version`:** 1로 시작하고, 이미 올라간 스킨을 고칠 때마다 1씩 올립니다.

## 미리보기 페이지

아래를 `preview.html`로 저장해 `skin.js`와 같은 폴더에 두고 브라우저로 엽니다. 서버는 필요 없습니다.
인원과 상황을 바꿔 볼 수 있고, 빠진 세션이나 겹친 자리, 그리는 시간을 화면 위에 알려 줍니다. "그림 저장"을 누르면 `preview.png`가 만들어집니다.

앱을 흉내 낸 페이지라서 글꼴과 이름표 위치는 실제와 조금 다릅니다. 이 파일은 PR에 넣지 않아도 됩니다.

<!-- example: preview.html -->
```html
<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><title>스킨 미리보기</title>
<style>
body { margin: 0; height: 100vh; display: flex; flex-direction: column; background: #17161b; color: #eee; font: 14px sans-serif; }
header { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; padding: 10px; }
canvas { flex: 1; min-height: 0; width: 100%; }
#report { white-space: pre-wrap; color: #ffcf8a; }
</style></head><body>
<header>
  <label>팀 인원 <select id="size"><option>3</option><option selected>9</option><option>14</option><option>17</option></select></label>
  <label>상황 <select id="mood"><option value="mix">평소</option><option>idle</option><option>waiting</option><option>writing</option><option>command</option><option>reading-code</option><option>thinking</option><option>compacting</option><option>lost</option><option>exited</option></select></label>
  <label><input type="checkbox" id="fill" checked> 화면 꽉 채우기</label>
  <label><input type="checkbox" id="still"> 동작 줄이기</label>
  <button id="save">그림 저장</button>
  <span id="report"></span>
</header>
<canvas></canvas>
<script>
const made = new Map();
window.OfficeScenes = { add: (id, create) => made.set(id, create) };
</script>
<script src="skin.js"></script>
<script>
const $ = (id) => document.getElementById(id), canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d'), buffer = document.createElement('canvas');
const layout = { hashOf: (key) => { let h = 2166136261; for (const c of String(key)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; } };
const cache = {
  release(item) { item.width = item.height = 0; },
  create() { const kept = new Map(); return { get(name, make) { if (!kept.has(name)) kept.set(name, make()); return kept.get(name); }, clear() { kept.clear(); } }; },
};
const WIDTHS = [[6, 212], [8, 263], [10, 325], [12, 387], [14, 449]], MIX = ['writing', 'command', 'idle', 'reading-code', 'thinking', 'writing', 'idle', 'waiting', 'command'];
function room(id, theme, x, count, more) {
  const [capacity, width] = WIDTHS.find(([seats]) => seats >= count) || WIDTHS.at(-1);
  const items = ['rug', 'desk-front', 'desk-back', 'lead-desk', 'desk-side', 'board', 'shelf', 'plant'].map((kind) => (kind === 'desk-side' ? { kind, seats: [0, 1, 2] } : { kind }));
  for (let extra = 6; extra < capacity; extra += 2) items.push({ kind: 'rug' }, { kind: 'desk-front' }, { kind: 'desk-back' });
  return { id, theme, x, width, capacity, items, shared: false, lead: id + '-0', ...more };
}
function floorOf(size) {
  const rooms = [room('a', 'wood', 8, size)];
  rooms.push(room('b', 'carpet', rooms[0].x + rooms[0].width + 8, 4, { shared: true, lead: null }));
  const seats = [], counts = { a: size, b: 4 };
  for (const item of rooms) {
    const ids = item.items.flatMap((thing, i) => (thing.kind === 'desk-side' ? thing.seats.map((n) => `${i}:${n}`) : thing.kind.startsWith('desk-') ? [`${i}:0`] : []));
    if (!item.lead) ids.push('3:0');
    for (let i = 0, next = 0, temp = 0; i < counts[item.id]; i++) {
      const paneKey = `${item.id}-${i}`, seatId = paneKey === item.lead ? '3:0' : ids[next++];
      seats.push(seatId ? { paneKey, roomId: item.id, seatId } : { paneKey, roomId: item.id, seatId: `temp:${temp++}`, temp: true });
    }
  }
  return { rooms, vacant: [], seats, width: rooms[1].x + rooms[1].width + 8, height: 366 };
}
const [[id, create] = []] = made, tools = { doc: { createElement: (tag) => document.createElement(tag) }, layout, cache };
const scene = create && create(tools);
const slowest = [];
function frame(time) {
  const floor = floorOf(Number($('size').value)), mood = $('mood').value, still = $('still').checked;
  const people = new Map(floor.seats.map(({ paneKey }, i) => [paneKey, { activity: mood === 'mix' ? MIX[(i + Math.floor(time / 6000)) % MIX.length] : mood, interns: i % 4 === 1 ? [0, 0] : [], provider: 'claude' }]));
  const ratio = devicePixelRatio || 1, width = canvas.width = canvas.clientWidth * ratio, height = canvas.height = canvas.clientHeight * ratio;
  const scale = Math.max(1, Math.floor(Math.min(width / floor.width, height / 366))), wide = $('fill').checked && scene.wide !== false;
  const left = Math.round((width - floor.width * scale) / 2), top = Math.round((height - 366 * scale) * (wide ? Number(scene.wide) : 0.5)), edge = (space) => Math.max(0, Math.ceil(space / scale));
  const pad = wide ? { l: edge(left), t: edge(top), r: edge(width - left - floor.width * scale), b: edge(height - top - 366 * scale) } : { l: 0, r: 0, t: 0, b: 0 };
  buffer.width = floor.width + pad.l + pad.r;
  buffer.height = 366 + pad.t + pad.b;
  const g = buffer.getContext('2d'), started = performance.now();
  g.translate(pad.l, pad.t);
  const { bodies, signs } = scene.draw(g, { t: still ? 800 : time, still, floor, people, pad, calls: [...people.values()].some((person) => person.activity === 'waiting') ? 1 : 0 });
  slowest.push(performance.now() - started);
  if (slowest.length > 40) slowest.shift();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buffer, left - pad.l * scale, top - pad.t * scale, buffer.width * scale, buffer.height * scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const sign of signs) { ctx.font = `600 ${sign.size * scale}px sans-serif`; ctx.fillStyle = sign.color; ctx.fillText(sign.roomId ? `팀 ${sign.roomId}` : sign.kind, left + sign.x * scale, top + sign.y * scale); }
  ctx.font = `600 ${5.5 * scale}px sans-serif`;
  for (const body of bodies) {
    const x = left + body.x * scale, y = top + (body.y + 5) * scale;
    ctx.fillStyle = people.get(body.key).activity === 'waiting' ? '#ffb02e' : '#231f33';
    ctx.fillRect(x - 11 * scale, y - 4 * scale, 22 * scale, 8 * scale);
    ctx.fillStyle = people.get(body.key).activity === 'waiting' ? '#231f33' : '#fff';
    ctx.fillText(body.key, x, y);
  }
  const keys = bodies.map((body) => body.key), missing = floor.seats.filter((seat) => !keys.includes(seat.paneKey)).map((seat) => seat.paneKey);
  const close = bodies.filter((a, i) => bodies.slice(i + 1).some((b) => Math.abs(a.x - b.x) < 12 && Math.abs(a.y - b.y) < 14)).map((body) => body.key);
  const middle = [...slowest].sort((a, b) => a - b)[Math.floor(slowest.length / 2)];
  $('report').textContent = [missing.length ? `빠진 세션: ${missing.join(', ')}` : '빠진 세션 없음', close.length ? `겹친 세션: ${close.join(', ')}` : '겹침 없음', `한 장 ${middle.toFixed(1)}ms`].join(' · ');
}
$('save').onclick = () => {
  const floor = floorOf(3), shot = document.createElement('canvas'), out = document.createElement('canvas'), other = create(tools);
  const people = new Map(floor.seats.map(({ paneKey }, i) => [paneKey, { activity: ['command', 'writing', 'writing'][i % 3], interns: [], provider: 'claude' }]));
  shot.width = floor.width; shot.height = 366; out.width = 320; out.height = 200;
  other.draw(shot.getContext('2d'), { t: 800, still: true, floor, people, calls: 0 });
  const g = out.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(shot, 8, 6, 304, 190, 0, 0, 320, 200);
  other.dispose();
  const link = document.createElement('a');
  link.download = 'preview.png'; link.href = out.toDataURL('image/png'); link.click();
};
if (!scene) $('report').textContent = 'skin.js가 OfficeScenes.add를 부르지 않았습니다.';
else setInterval(() => { try { frame(performance.now()); } catch (error) { $('report').textContent = `오류: ${error.message}`; } }, 80);
</script>
</body></html>
```

## 보내기 전 확인

- [ ] 팀 인원 3, 9, 14, 17명에서 빠지거나 겹친 세션이 없다
- [ ] 모든 상황을 골라 봐도 오류가 나지 않는다
- [ ] 승인 대기가 다른 상태보다 먼저 눈에 들어온다
- [ ] 일하는 모습과 쉬는 모습이 한눈에 구분된다
- [ ] 화면 꽉 채우기를 켜고 꺼도 어색하지 않다
- [ ] 동작 줄이기를 켜면 그림이 멈춘다
- [ ] 한 장을 그리는 시간이 3ms 안팎이다
- [ ] 그림과 아이디어가 직접 만든 것이거나 써도 되는 것이다

PR을 올리면 스킨을 K-Mux 사용자에게 배포하는 데 동의하는 것으로 봅니다. 앱에 맞추려고 관리자가 코드를 조금 고칠 수 있습니다.
