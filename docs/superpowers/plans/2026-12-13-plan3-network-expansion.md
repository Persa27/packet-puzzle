# Network Expansion MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the level-by-level puzzle into one growing map: packets from a home PC reach further areas, earn points, and points buy "weapons" (setting fields) that open the next areas.

**Architecture:**
- **World:** a single world definition (`src/world/map.ts`) holds the whole network, its areas, the typed inputs, gimmicks and a replayable solution.
- **Progress engine:** pure functions in `src/world/` turn `(world, progress)` into:
  - the network to simulate
  - the part of the map that is visible
  - which devices are reached
  - points, reveals and gimmicks
- **UI:** `MapScreen` replaces the level select and level screens. It drives the engine, saves progress to localStorage, and draws the visible part with the existing `Board`. The `Board` gains pan and zoom.

**Tech Stack:** TypeScript strict, React 19, Vite, Vitest + Testing Library (jsdom), zod 4. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-13-network-expansion-design.md`

This plan supersedes Tasks 5–8 of `2026-12-13-plan2b-direct-input.md`:
- The uncommitted `src/game/gateway.ts` and its test are adopted in Task 2.
- The network/host bands and the per-level intro are dropped. The new spec does not keep them; weapon intros replace the latter.

## Global Constraints

- **Language:** UI text is Japanese and lives in `src/i18n/ja.ts`. Code, identifiers and commits are English.
- **Octet input:** typing stays as built.
  - Boxes hold integers 0–255; anything else is red and makes the field unset.
  - Inputs use `inputMode="numeric"`.
- **Areas, reveal, points:**
  - An area is an authored group of devices, normally one network. Visible at start: the origin's area and the areas linked to it. Reaching any device of an area for the first time reveals the areas linked to that area.
  - Points count only devices with IP settings (switches never appear in the simulator trace).
  - Route points: the k-th device after the origin on the request trace is worth k. Equivalently, "networks crossed before it + 1". A device in the same network = 1. One router away: the router 1 + the target 2 = 3. Two routers away: 1 + 2 + 3 = 6.
- **Income:**
  - Opening bonus: a route's points, once, the first time a device is reached.
  - Ongoing income: route points ÷ `INCOME_DIVISOR` (= 10) per second, for every currently reached device, only while the page is open. There is no catch-up after a reload.
  - A broken route stops its income. Points never go down except by buying.
- **Weapons:**
  - `ip` and `mask` are always owned. Order: `gateway`, then `dns`.
  - An input field whose weapon is not owned is hidden and treated as unset in the simulation.
  - Router settings are always fixed. Prices live in `src/world/balance.ts`.
- **Ending:** reaching `world.goal` shows the ending once.
- **Save:** localStorage key `'hello-packet.save'`, with `version: 1`. Unreadable or other-version data → start fresh.
- **Out of scope (MVP):** the attack world, proxy, certificate, port forwarding, two NICs, offline income.
- **Tests and commits:** TDD for every task. Commit after each task with the trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Changing a setting breaks a route that was already open.**
   - Expected: the device stays opened, with no second bonus when it is fixed again. Income from it stops while it is broken. Points do not drop.
   - Owner: Task 5.
2. **A corrupt, old or hand-edited save in localStorage.**
   - Examples: invalid JSON, `version: 0`, a weapon id that does not exist.
   - Expected: the game starts fresh without crashing.
   - Owner: Task 6.
3. **Two origins can reach the same device.**
   - Expected: one bonus, and income counted once (from the best route).
   - Owner: Task 4/5.
4. **A gimmick chain:** powering a router lets more devices be reached in the same update.
   - Expected: one `settle` call opens them all and gives each bonus once.
   - Owner: Task 5.
5. **Buying edge cases:**
   - Points exactly equal to the price → allowed, points 0.
   - Buying twice, or out of order → refused, state unchanged.
   - Owner: Task 5.

---

### Task 1: DNS name resolution in the simulator

**Files:**
- Create: `src/sim/dns.ts`
- Modify: `src/sim/types.ts`, `src/sim/index.ts`, `src/levels/goals.ts`, `src/levels/schema.ts` (`NetworkSchema`), `src/i18n/ja.ts`
- Test: `tests/sim/dns.test.ts`, `tests/levels/goals.test.ts`

**Interfaces:**
- **Types:**
  - `Device` gains `hostname?: string` (a name such as `'shop.example'`) and `dnsRecords?: Record<string, string>` (name → IPv4, on DNS servers).
  - `FAILURE_CODES` gains `'NO_DNS'`, `'DNS_UNREACHABLE'` and `'NAME_NOT_FOUND'`.
- `resolveName(net: Network, from: string, name: string): { ip: string } | { failure: SimFailure }` in `src/sim/dns.ts`. Rules, checked in order:
  1. The first interface of `from` with a `dns` value is used. If none → `NO_DNS`, with `slot` = that device's first interface `dns` field, `at: from`.
  2. `simulate(net, { from, to: dnsIp, protocol: 'dns' })` must succeed. If not → `DNS_UNREACHABLE`, same slot, `at: from`.
  3. The device holding `dnsIp` must have `dnsRecords[name]`. If not → `NAME_NOT_FOUND`, `at` = that DNS device, no slot.
- `resolveFlow` (goals.ts) order: IPv4 `to` → unchanged; else a device id → as today; else → `resolveName`.
- **`ja.ts`:**
  - `failure.NO_DNS`: '名前から住所を調べる「DNS サーバー」が設定されていないよ'
  - `failure.DNS_UNREACHABLE`: 'DNS サーバーまで届かなくて、名前から住所を調べられないよ'
  - `failure.NAME_NOT_FOUND`: 'DNS サーバーがその名前を知らないみたい'

- [ ] **Step 1: Write failing tests** in `tests/sim/dns.test.ts`, on a network built with `tests/helpers/net.ts`:
  - pc1 `192.168.1.10/24`, gateway `.1`, dns `198.51.100.53`
  - router r1 with NAT
  - the internet
  - dns server `198.51.100.53` with `services: [{protocol:'dns', port:53}]` and `dnsRecords: {'shop.example':'198.51.100.80'}`
  - shop `198.51.100.80` with `hostname: 'shop.example'`

  Assertions:
  - `resolveName(net,'pc1','shop.example')` → `{ ip: '198.51.100.80' }`.
  - With no dns on pc1 → `NO_DNS` and `slot.field === 'dns'`.
  - With dns `198.51.100.99` (nobody) → `DNS_UNREACHABLE`.
  - With name `'none.example'` → `NAME_NOT_FOUND` with `at` = the dns server id.
  - In `goals.test.ts`: `evaluateGoals` with a goal `{from:'pc1', to:'shop.example', protocol:'icmp'}` is met.
- [ ] **Step 2: Run** `npx vitest run tests/sim/dns.test.ts tests/levels/goals.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** the code above. `NetworkSchema` accepts `hostname` and `dnsRecords`.
- [ ] **Step 4: Run** `npm run check`. Expected: PASS. The i18n coverage test checks the new failure codes.
- [ ] **Step 5: Commit** "Resolve host names through DNS in the simulator"

### Task 2: Game helpers work on a Scene, not a Level

**Files:**
- Create: `src/game/scene.ts`
- Modify: `src/game/state.ts`, `src/game/slots.ts`, `src/game/subnets.ts`, `src/ui/Board.tsx`, `src/ui/LevelScreen.tsx`, and their tests
- Add (currently uncommitted): `src/game/gateway.ts`, `tests/game/gateway.test.ts`

**Interfaces:**
- `scene.ts`: `interface Scene { network: Network; layout: Record<string, { x: number; y: number }>; inputs: Input[] }`. A `Level` satisfies it structurally.
- **New signatures.** Entries are `Record<string, string[]>`, keyed by `inputKey`.
  - `initialEntries(inputs: Input[]): Record<string, string[]>`
  - `setOctet<S extends { entries: Entries }>(inputs: Input[], s: S, slot, index, text): S`; `pasteOctets` follows the same pattern.
  - `toInputValues(inputs: Input[], entries: Entries): InputValue[]`
  - `deviceSlots(scene: Scene, entries: Entries, device: string)`
  - `bubbleInfo(scene, entries, device)`
  - `deviceNetworks(scene, entries)`
  - `gatewayLinks(scene, entries)`
  - `export type Entries = Record<string, string[]>` lives in state.ts.
- `initialState`, `toAttempt` and `PlayState` stay, for `LevelScreen`, until Task 9 removes them; they call the new functions.
- **Board:** props `scene: Scene` and `entries: Entries` replace `level` and `state`. The selected device moves to a prop `selected: string | null`.
- **Named devices:** for a device with `hostname`, `bubbleInfo` returns a single line `{ field: 'name', value: hostname }`.
  - `BubbleLine.slot.field` widens to `SlotField | 'name'`.
  - `ja.ts`: `bubble.name` '名前'.

- [ ] **Step 1: Update tests to the new signatures and add one new test:** `bubbleInfo` for a device with `hostname: 'shop.example'` gives one line `['name', 'shop.example']`.
- [ ] **Step 2: Run** `npx vitest run tests/game tests/ui`. Expected: FAIL.
- [ ] **Step 3: Implement** the new signatures, then rewire `LevelScreen` and `Board`.
- [ ] **Step 4: Run** `npm run check`. Expected: PASS (all existing UI tests unchanged in behaviour).
- [ ] **Step 5: Commit** "Let the game helpers work on a scene; add gateway links"

### Task 3: World definition, effective network and visible scene

**Files:**
- Create: `src/world/schema.ts`, `src/world/weapons.ts`, `src/world/scene.ts`
- Test: `tests/world/fixture.ts`, `tests/world/scene.test.ts`

**Interfaces:**
- **`weapons.ts`:**
  - `WEAPONS = ['gateway', 'dns'] as const`; `type WeaponId`
  - `weaponFor(field: SlotField): WeaponId | null` (`gateway` → 'gateway', `dns` → 'dns', others → null)
- **`schema.ts`** (zod). `WorldSchema`:

  ```ts
  {
    network: NetworkSchema,
    layout: Record<string, {x, y}>,
    areas: { id: string; name: string /* i18n key */; devices: string[]; target: string; requires?: WeaponId; hint: Hint }[],
    origin: string,
    offline: string[],
    inputs: Input[],
    gimmicks: { when: string; effect: { kind: 'powerOn'; devices: string[] } | { kind: 'origin' } }[],
    goal: string,
    solution: ({ buy: WeaponId } | { input: InputValue })[],
    misconceptions: { area: string; inputs: InputValue[] }[],
  }
  ```

  - Refinements: every device belongs to exactly one area, and `target`, `origin` and `goal` exist.
  - `type World`.
- **`Progress`** (`src/world/progress.ts` type only; logic in Task 5), exported from schema.ts as `ProgressSchema`:

  ```ts
  { version: 1, points: number, weapons: WeaponId[], entries: Entries, opened: string[], revealed: string[],
    triggered: string[], powered: string[], origins: string[], introsSeen: string[], endingSeen: boolean }
  ```

- **`scene.ts`:**
  - `isOnline(world, p, id): boolean`: not in `offline`, or in `p.powered`.
  - `simNetwork(world, p): Network`:
    - Starts from a clone of `world.network`.
    - Drops offline devices and their links.
    - Writes each input: when its weapon is owned (or null), use `octetsToValue(parseOctet…)` of `p.entries`; otherwise delete the field.
  - `areaOf(world, device): string`
  - `areaNeighbours(world, area): string[]`: areas joined to it by a link.
  - `visibleDevices(world, p): Set<string>`: devices of `p.revealed` areas.
  - `visibleScene(world, p): Scene`:
    - `network` = `world.network` restricted to visible devices and the links between them, with fixed values.
    - `inputs` = inputs on visible devices whose weapon is owned.
    - `layout` = `world.layout`.
- **`tests/world/fixture.ts`:** a small world, used by Tasks 3–6.
  - Area `home` holds `home`, `sw1`, `pc2` and `r1`:
    - `home`: `192.168.1.10/24` fixed; gateway input `[192,168,null,null]` editable [2,3]
    - `pc2`: ip input `[192,168,null,null]` editable [2,3]
    - `r1`: lan `192.168.1.1`, `lan2` `192.168.2.1`, `mgmt` `10.0.0.1`
  - Area `next` (requires gateway) holds `pc3` `192.168.2.20/24`, gateway `192.168.2.1` fixed.
  - Area `admin` holds `admin` `10.0.0.10/24`, gateway `10.0.0.1` fixed, plus `far`, offline: `172.16.0.10/24` on an `r1` interface `172.16.0.1`, gateway `172.16.0.1`.
  - Gimmick: `{ when: 'admin', effect: { kind: 'powerOn', devices: ['far'] } }`.

- [ ] **Step 1: Write failing tests** (`scene.test.ts`) on the fixture:
  - `WorldSchema` accepts the fixture and rejects a device in no area.
  - `simNetwork` with no weapons has no gateway on `home` even when entries hold `192.168.1.1`; with `weapons: ['gateway']` it has `192.168.1.1`.
  - `simNetwork` has no `far` until `powered: ['far']`.
  - `visibleScene` with `revealed: ['home']` has no `pc3`, and its inputs have no gateway input until the gateway is owned.
  - `areaNeighbours(world, 'home')` sorted is `['admin', 'next']`.
- [ ] **Step 2: Run** `npx vitest run tests/world`. Expected: FAIL.
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run** `npx vitest run tests/world`. Expected: PASS.
- [ ] **Step 5: Commit** "Describe the world and derive the network to simulate"

### Task 4: Reachability, route points and income

**Files:**
- Create: `src/world/reach.ts`, `src/world/balance.ts`
- Test: `tests/world/reach.test.ts`

**Interfaces:**
- **`balance.ts`:**
  - `INCOME_DIVISOR = 10`
  - `PRICES: Record<WeaponId, number>` (values set in Task 7)
- **`reach.ts`:**
  - `routePoints(result: SimResult): number`: with n = the number of request-direction hops after the first, up to and including the `deliver` hop, the result is `n * (n + 1) / 2`. It is 0 when not ok.
  - `interface Reach { device: string; origin: string; ok: boolean; result: SimResult; points: number }`
  - `reachability(world, p): Map<string, Reach>`:
    - Targets: every visible, online, non-switch device that is not an origin.
    - For each target, try each origin in `p.origins` order with the flow `{ from: origin, to: device.hostname ?? device.id, protocol: 'icmp' }` through `evaluateGoals(simNetwork(...), [goal])`.
    - Keep the first ok one with the most points. If none is ok, keep the first origin's failure.
  - `incomePerSecond(reach: Map<string, Reach>): number`: sum of `points` over ok entries ÷ `INCOME_DIVISOR`.

- [ ] **Step 1: Write failing tests** on the fixture with `revealed: ['home','next','admin']`:
  - **`pc2`:**
    - Reached with points 1 after typing `1`/`20`.
    - Before that: not ok, with `DEST_NO_IP`.
  - **`pc3`:**
    - Needs gateway entries `1`/`1` and `weapons: ['gateway']`; then points 3.
    - With entries typed but the weapon not owned: not ok, `NO_GATEWAY`.
  - **`r1`** is reached at start with points 1.
  - **Income:** `incomePerSecond` with pc2 (1) + r1 (1) + pc3 (3) open = 0.5.
  - **Two origins (Review Focus 3):** with `origins: ['home','admin']`, `far` powered and the gateway owned, `far` is reached once. `incomePerSecond` counts it once.
- [ ] **Step 2: Run** `npx vitest run tests/world/reach.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run** `npx vitest run tests/world`. Expected: PASS.
- [ ] **Step 5: Commit** "Compute reached devices, route points and income"

### Task 5: Progress engine — settle, buy, type

**Files:**
- Create: `src/world/progress.ts`
- Test: `tests/world/progress.test.ts`

**Interfaces:**
- **`initialProgress(world): Progress`:**
  - entries from `initialEntries(world.inputs)`
  - `revealed` = origin area + its neighbours
  - `origins` = `[world.origin]`
  - everything else empty or 0, `endingSeen: false`
- **`type GameEvent`** = `{ kind: 'opened'; device: string; points: number } | { kind: 'revealed'; area: string } | { kind: 'gimmick'; device: string }`
- **`settle(world, p): { progress: Progress; events: GameEvent[]; reach: Map<string, Reach> }`:** repeat until nothing changes (at most 10 rounds):
  1. Compute `reachability`.
  2. Each ok device not in `opened`: add it, add `points` to `p.points`, reveal the neighbours of its area that are not yet revealed.
  3. Each gimmick whose `when` is opened and not in `triggered`:
     - `powerOn` adds devices to `powered`
     - `origin` adds `when` to `origins`
     - mark it triggered
- **`buy(world, p, weapon): { ok: true; progress: Progress } | { ok: false; reason: 'OWNED' | 'ORDER' | 'POINTS' }`:**
  - `ORDER`: the previous weapon in `WEAPONS` is not owned.
  - Price from `PRICES`.
- **`typeOctet(world, p, slot, index, text): Progress`** and **`pasteInto(world, p, slot, index, text)`**:
  - wrap `setOctet` and `pasteOctets` over `world.inputs`
  - ignore inputs whose weapon is not owned
- **`addIncome(p, reach, seconds): Progress`**

- [ ] **Step 1: Write failing tests** on the fixture:
  - **Start:** `settle(initialProgress)` opens `r1` (+1 point, event `opened`). It reveals nothing new: `next` and `admin` are already neighbours.
  - **Typing:** typing pc2 `1`/`20` then settling gives `points 2` and opens `pc2`.
  - **Review Focus 1:**
    - Re-typing pc2's 4th box as `''` and settling keeps `pc2` in `opened` and points unchanged.
    - `reach.get('pc2').ok` is false.
    - Fixing it again does not add points.
  - **Review Focus 5:**
    - `buy` with points exactly equal to `PRICES.gateway` → ok, points 0.
    - Buying `gateway` again → `OWNED`.
    - `buy('dns')` without the gateway → `ORDER`.
    - Too few points → `POINTS`, and the state is unchanged (same object).
  - **Review Focus 4:**
    - With the gateway owned and typed, the admin gateway fixed, and `admin` reached: one `settle` returns events in this order: `opened admin`, `gimmick admin`, `opened far`.
    - `far` points are added once.
  - **Weapon gate:** `typeOctet` on the gateway input without the weapon returns the same object.
  - **Income:** `addIncome(p, reach, 2)` adds `2 * incomePerSecond(reach)`.
- [ ] **Step 2: Run** `npx vitest run tests/world/progress.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run** `npx vitest run tests/world`. Expected: PASS.
- [ ] **Step 5: Commit** "Add the progress engine: settle, buy and typing"

### Task 6: Save and load

**Files:**
- Create: `src/world/save.ts`
- Test: `tests/world/save.test.ts`

**Interfaces:**
- `SAVE_KEY = 'hello-packet.save'`
- `saveProgress(p: Progress): void`: JSON in localStorage. Failures (quota, privacy mode) are ignored.
- `loadProgress(world: World): Progress`:
  - Parses with `ProgressSchema` (version must be 1; weapons must be known ids).
  - Then drops entries whose key is not an input of the world, and fills missing ones from `initialEntries`.
  - On any failure → `initialProgress(world)`.
- `clearProgress(): void`

- [ ] **Step 1: Write failing tests** (jsdom env; clear localStorage in `beforeEach`):
  - A round-trip keeps points, weapons and entries.
  - Each of these loads as `initialProgress(fixture)`:
    - `'{not json'`
    - `{...valid, version: 0}`
    - `{...valid, weapons: ['laser']}`
  - Missing localStorage (`vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error() })`) → initial progress, no throw.
- [ ] **Step 2: Run** `npx vitest run tests/world/save.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run** `npx vitest run tests/world`. Expected: PASS.
- [ ] **Step 5: Commit** "Save progress in the browser"

### Task 7: The MVP map and its CI checks

**Files:**
- Create: `src/world/map.ts`, `tests/world/map.test.ts`
- Modify: `src/world/balance.ts` (prices), `src/i18n/ja.ts`

**Interfaces:**
- `export const world: World` with 7 areas, in this order (ids fixed; addresses are the implementer's, unless given):

| id | name (`area.<id>`) | contents | puzzle (target) | requires |
|---|---|---|---|---|
| `home` | 家の LAN | the origin `home` (fixed ip/mask; gateway and dns inputs blank), switch, `pc2` | `pc2` ip `192.168.□.□` | — |
| `back` | 家の奥 | a second switch on the same network, `printer` | `printer` ip filled with a wrong 3rd octet, editable [2,3] | — |
| `town` | となり町 | `r1`'s second LAN, `pc3` | `pc3` gateway `192.168.2.□`, editable [3] (reply needs it) | gateway |
| `admin` | 管理室 | `admin` PC behind `r1` | `admin` ip, editable [3]; reaching it powers on `r2` | gateway |
| `net` | インターネット | `r2` (offline at start, NAT, leads out), `internet` | `internet` | gateway |
| `names` | 名前の街 | `dns` server (records), `shop` (hostname `shop.example`) | `shop` | dns |
| `oz` | 目的地 | `oz` server (hostname `center.oz`), behind the internet | `oz` = `world.goal` | dns |

- The origin's dns input holds the DNS server address with its 3rd and 4th octets blank.
- **Prices:** each price is the smallest value that the solution's opening bonuses alone can afford at its buy step. Tune further only so that a buy is not affordable before the previous area's target is opened.
- **`ja.ts`:**
  - `area.<id>` names
  - `hint.<area>.where/concept/action` for every area
  - `weapon.gateway` 'デフォルトゲートウェイ', `weapon.dns` 'DNS'
  - `intro.gateway`: 'ゲートウェイは「外へ出るときの出口」。自分と同じネットワークにいるルーターの住所を書くよ。盤面の矢印が、出口がどこを指しているかを見せてくれるよ'
  - `intro.dns`: 'DNS は「名前から住所を調べる電話帳」。DNS サーバーの住所を書いておくと、名前しか分からない相手にも届けられるよ'
  - `ending.title` 'とどいた！', `ending.body` (2–3 sentences in Piko's voice, ending with the next chapter tease)

- [ ] **Step 1: Write failing tests** (`map.test.ts`):
  - **Schema:** `WorldSchema.parse(world)` succeeds.
  - **Solution:** replaying `world.solution` from `settle(initialProgress)`, settling after every step and never calling `addIncome`:
    - every `buy` returns ok (affordable from bonuses alone)
    - the end state has `world.goal` in `opened`
  - **Initial state:** in `settle(initialProgress(world))`, no area's `target` is opened.
  - **Weapon gates:** for each weapon W, replay the solution while skipping the `buy W` step and every later `buy`. No device of an area with `requires: W` is ever opened.
  - **Misconceptions:** for each misconception, start from the full solution state, apply its inputs via `typeOctet`, then settle. `reach.get(area.target)?.ok` is false.
  - **Copy:** every area has `area.<id>` and its hint keys in `ja`.
- [ ] **Step 2: Run** `npx vitest run tests/world/map.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** the map, prices and texts. Include at least these misconceptions:
  - `home` pc2 = `192.168.2.20`
  - `town` pc3 gateway = `192.168.2.20` (itself)
  - `names` home dns pointing at a non-DNS host
- [ ] **Step 4: Run** `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit** "Add the MVP map with automatic progression checks"

### Task 8: Board for a growing map

**Files:**
- Create: `src/ui/useViewport.ts`
- Modify: `src/ui/Board.tsx`, `src/ui/styles.css`, `src/i18n/ja.ts`
- Test: `tests/ui/Board.test.tsx`, `tests/ui/viewport.test.tsx`

**Interfaces:**
- **New Board props, all optional:**
  - `offline?: ReadonlySet<string>`: drawn grey and dashed, with the label `電源オフ` (`ui.offline`)
  - `opened?: ReadonlySet<string>`: the device gets class `is-opened` (a small check badge)
  - `liveLinks?: ReadonlySet<string>`: link keys `` `${a}|${b}` `` with device ids sorted. These links get class `is-live`, an animated dash flowing along them.
  - `areaLabels?: { name: string; x: number; y: number }[]`
  - `fogLinks?: { from: string; dx: number; dy: number }[]`: a short faded stub from a visible device toward a hidden one, ending in `？`
  - `gateways?: GatewayLink[]`: dashed arrows for the gateway states, with labels `gw.ok` '出口', `gw.self` '出口が自分自身', `gw.outside` '出口がネットワークの外', `gw.notRouter` '出口がルーターじゃない', `gw.nobody` 'その住所の機器がいない'
  - `focus?: { x: number; y: number; key: string }`: when `key` changes, the view eases to centre on that point
- **Gateway arrow drawing:**
  - A curve from the device to `to`, bowed to the side away from the device's bubble.
  - `self`: a loop.
  - `nobody` or `to: null`: a 70px arrow ending in `？`.
  - `outside`: a red `✕` at the midpoint.
  - Attributes `data-gateway-from` and `data-gateway-state`.
- **`useViewport(base: Box)`:**
  - Returns `{ viewBox: string; handlers; focus(x, y) }`.
  - Wheel zooms between ×0.5 and ×2.5.
  - Pointer drag pans, but not when the drag starts on an `input` or `button`.
  - Two pointers pinch.

- [ ] **Step 1: Write failing tests**
  - **Board:**
    - `offline` → `[data-device="far"].is-offline` with text `電源オフ`
    - `liveLinks` → the matching `[data-link]` has `is-live`
    - `gateways` `[{from:'pc1', to:'r1', state:'ok'}]` → `[data-gateway-from="pc1"][data-gateway-state="ok"]` containing `出口`
    - `areaLabels` → their names are rendered
  - **Viewport:**
    - A wheel-up event on the svg makes the viewBox width smaller.
    - A pointer drag from (100,100) to (150,100) moves the viewBox x down.
    - Dragging that starts on an `input` does not pan.
- [ ] **Step 2: Run** `npx vitest run tests/ui/Board.test.tsx tests/ui/viewport.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run** `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit** "Draw a growing map: pan and zoom, fog, power, live links and gateway arrows"

### Task 9: Map screen replaces the level screens

**Files:**
- Create: `src/ui/MapScreen.tsx`, `src/ui/Shop.tsx`, `src/ui/RouteInfo.tsx`, `src/ui/Dialog.tsx`
- Modify: `src/ui/App.tsx`, `src/ui/Hints.tsx` (unchanged API), `src/ui/styles.css`, `src/i18n/ja.ts`
- Delete:
  - `src/ui/LevelScreen.tsx`, `src/ui/LevelSelect.tsx`, `src/ui/Goals.tsx`
  - `src/levels/samples/*`, `src/levels/index.ts`
  - `tests/levels/all-levels.test.ts`, `tests/levels/samples.test.ts`
  - `tests/ui/play.test.tsx`, `tests/ui/hints.test.tsx`, `tests/ui/input.test.tsx` (replaced by `map.test.tsx`)
  - From `src/levels/schema.ts`, remove `LevelSchema`, `Level`, `AttemptSchema`, `GoalSchema`, `ToolCardSchema`, `ToolUseSchema`.
  - `PlayState`/`initialState`/`toAttempt` from state.ts, along with `applyAttempt`/`moveCount`/`isCleared`/`energyUsed` and their tests.
  - Keep `InputSchema`, `Octet`, `InputValue`, `HintSchema`, `NetworkSchema`, `SlotRefSchema`, `FlowSchema`, `octetsToValue`, `sameSlot`, `resolveFlow` and `evaluateGoals`. Make `GoalSchema` local to goals.ts if still needed.
- Test: `tests/ui/map.test.tsx`; update `tests/levels/*` that remain

**Interfaces:**
- **`App`:**
  - Title screen (the current heading and subtitle) with a 「あそぶ」 button. It opens `MapScreen world={world}`.
  - `MapScreen` has a 「最初からやり直す」 button. It asks with `window.confirm('最初からやり直しますか？')`, then calls `clearProgress` and resets.
- **`MapScreen` state:**
  - `progress` (from `loadProgress`, then `settle`; saved on every change)
  - `selected` device
  - hint steps per area
  - the last events
- **Tick:** `setInterval(1000)` calls `addIncome(p, reach, 1)`, only while mounted.
- **Header:**
  - points as `ui.points` '{n} パケット' (floor)
  - income as `ui.income` '+{n}/秒' (one decimal)
  - 「ショップ」 button opens the shop in the side panel
  - 「ヒント」 button
- **Side panel (the phone drawer as today):**
  - `SettingsPanel` for `selected`, over `visibleScene`, with the owned inputs only
  - `RouteInfo`: region `経路`. For the selected device it shows `ui.routeOpen` '開通中 +{points}' or the failure text `failure.*`.
  - `Shop`: region `ショップ`. One row per weapon in order: the name, the price, and a 「買う」 button. The button is disabled when not affordable or out of order; it reads 「持っている」 when owned.
  - `Hints`: the hint of the selected device's area (default: the area of the first revealed, unopened target).
- **Board inputs:**
  - `visibleScene`
  - `opened` and `offline`
  - `liveLinks`, from `packetRun` of each ok reach (request steps)
  - `runs` = `[packetRun]` of the selected device's reach
  - `faults` = its failure slot
  - `gateways` = `gatewayLinks(visibleScene, entries)`
  - `areaLabels`: the centre of each revealed area's devices, translated name
  - `fogLinks`: links from visible to hidden devices
  - `focus`: the centre of the latest revealed area, with key = area id
- **Events:** shown as a `role="status"` toast list.
  - `ui.toastOpened`: '{name} に開通！ +{points}'
  - `ui.toastRevealed`: '{area} が見えた'
  - `ui.toastPowered`: '{name} が起動した'
- **`Dialog`:** `role="dialog"`, aria-label `ピコ`, a 「わかった」 button.
  - After a successful buy, it shows `intro.<weapon>` unless that weapon is in `introsSeen` (then mark it seen).
  - When `world.goal` is opened and `!endingSeen`, it shows the ending (then sets `endingSeen`).

- [ ] **Step 1: Write failing tests** (`map.test.tsx`; fake timers as before; `localStorage.clear()` in `beforeEach`):
  - **Home is reached:** rendering the App and pressing 「あそぶ」 shows the map with 家の LAN and a points display. Typing pc2 `1`/`20` in its bubble or the panel shows the toast `PC2 に開通！ +1`, and the points go up by 1.
  - **Income ticks:** after one opening, advancing 1000ms raises the shown income total.
  - **Shop gate:** 「買う」 for DNS is disabled before the gateway is bought. Buying the gateway with enough points opens the Piko dialog containing `外へ出るときの出口`.
  - **Weapon reveals the field:** after buying the gateway, `PC1 の デフォルトゲートウェイ 第3オクテット`, or the origin's name, is present; before buying, it is absent.
  - **Save survives a reload:** unmount and re-render; the points and the bought weapon are still there.
  - **Route info:** selecting an unreached device shows its failure text in `経路`.
  - **Ending:** a progress at the solution's end state, saved into localStorage before render, shows the ending dialog once. After 「わかった」 and a re-render, it does not show again.
- [ ] **Step 2: Run** `npx vitest run tests/ui`. Expected: FAIL.
- [ ] **Step 3: Implement**, deleting the level screens and samples as listed.
- [ ] **Step 4: Run** `npm run check` and `npm run build`. Expected: PASS.
- [ ] **Step 5: Commit** "Play on one growing map with points, a shop and saving"

### Task 10: Design doc and browser check

**Files:**
- Modify: `docs/design.md`

- [ ] **Step 1: Rewrite `docs/design.md`** for the new game. Keep the world, story and characters. Replace:
  - the level and chapter structure
  - ★ scoring
  - the attack world in the MVP
  - the roadmap

  The new content matches the spec. Mark plan 2b Tasks 5–8 and the old plans 3–5 as superseded.
- [ ] **Step 2: Browser check.** Use the dev server at `http://localhost:5173/packet-puzzle/` at 1280×800 and 375×812:
  - Play from a fresh save to the ending, buying both weapons.
  - Check pan, zoom and pinch, the fog stubs, the powered-on router, the live links, the gateway arrow, the DNS name bubble, the toasts and the drawer on the phone.
  - Fix what breaks, test-first where it is behaviour.
- [ ] **Step 3: Run** `npm run check && npm run build`. Expected: PASS.
- [ ] **Step 4: Commit** "Rewrite the design for the network-expansion game"
