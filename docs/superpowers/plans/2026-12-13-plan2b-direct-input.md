# 直接入力と役割の見える化 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace setting cards with per-octet direct input, and show what the gateway and the subnet mask do on the board.

**Architecture:** Levels describe editable inputs as 4 octets, each either fixed (with its value), blank, or editable with a starting value. The play state keeps the text typed in each editable box. An attempt is the octets per input, applied over the level's network. The simulation runs on every change, as it does today. Two pure helpers feed the board drawing:
- `gatewayLinks`: the gateway arrows
- `octetRoles`: the network/host bands under IP boxes

The cards, the hand and drag and drop are removed.

**Tech Stack:** TypeScript strict, React 19, Vite, Vitest + Testing Library (jsdom), zod 4. `@dnd-kit/core` is uninstalled.

**Spec:** `docs/superpowers/specs/2026-12-13-direct-input-design.md`

## Global Constraints

- **UI language:** all UI text is in Japanese and lives in `src/i18n/ja.ts`. Code, identifiers and commit messages stay in English.
- **Octet boxes:** IP address, mask, gateway and DNS are shown as 4 octet boxes. Box states:
  - fixed: grey, not editable
  - blank: white, empty
  - editable: white, with a starting value
- **Valid values:** a box accepts integers 0–255. Anything else marks that box red and makes the whole field unset.
- **Mobile keyboard:** inputs use `inputMode="numeric"`, so phones show the number keyboard.
- **Masks:** only octets 255 and 0 are used in MVP levels.
- **Moves (★3):** count the octets that differ from their starting value. A filled blank counts as 1.
- **Input limit:** at most 4 editable octets per level.
- **Card colours stay as input frame colours:**
  - ip `--card-ip` #3b82f6
  - mask `--card-mask` #6366f1
  - gateway `--card-gateway` #22c55e
  - dns `--card-dns` #eab308
- **Attack-stage tool cards:** `level.tools` and `ToolUse` stay as they are. Do not remove them.
- **CI checks (each level):**
  - the solution clears
  - the starting state does not clear
  - no misconception clears
  - the solution's move count equals `par`
- **Tests:** TDD for every task. Commit after each task with the trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Network or broadcast address typed as a host address:**
   - Examples: `192.168.1.0` or `192.168.1.255` with a /24 mask.
   - Expected: the packet stops with a reserved-address message. It must not succeed silently.
   - Owner: Task 1.
2. **Odd text in a box:**
   - `abc`, `256`, `-1` and `1.5` are invalid: the box turns red and the field is unset.
   - A leading zero (`010`) reads as 10.
   - Owner: Task 3, `parseOctet`.
3. **Pasting a whole address into one box:**
   - Example: pasting `192.168.1.20` into the third box.
   - Expected: the matching octets fill the editable boxes, and fixed octets are left untouched.
   - Owner: Task 4.
4. **Destination device has no valid address yet:**
   - Example: the goal is PC1 → PC2 and PC2's IP is half typed.
   - Expected: the packet stops at PC1, with a message saying PC2 has no address. PC2's IP line blinks.
   - Owner: Task 1 (result) and Task 4 (display).
5. **Gateway pointing at the router's outside address:**
   - Example: in a level whose gateway is fully editable, the player types the router's outside address.
   - Expected: the arrow reaches the router but shows ✕, because that address is not in the PC's network.
   - Owner: Task 5.

---

### Task 1: Goals can name a device; reserved host addresses fail

**Files:**
- Modify: `src/sim/types.ts`, `src/sim/simulate.ts`, `src/levels/goals.ts`, `src/i18n/ja.ts`
- Test: `tests/sim/simulate.test.ts`, `tests/levels/goals.test.ts`

**Interfaces:**
- Produces:
  - `FAILURE_CODES` gains `'RESERVED_IP'` and `'DEST_NO_IP'`.
  - `Flow.to` is an IPv4 address **or a device id**.
  - `resolveFlow(net: Network, flow: Flow): { flow: Flow } | { failure: SimFailure }`, exported from `src/levels/goals.ts`.
  - `evaluateGoals` uses `resolveFlow`. A `{ failure }` becomes `GoalResult.result = { ok: false, trace: [], failure }`.

- [ ] **Step 1: Write failing tests**
  - `simulate`: a sender with `192.168.1.0/24`, or a receiver with `192.168.1.255/24`, fails with `reason: 'RESERVED_IP'`.
    - Use `tests/helpers/net.ts`.
    - The sender case has `slot: { device, iface, field: 'ip' }` and `at` is the sender.
    - The receiver case has `at` = receiver and the receiver's ip slot.
    - `/16` with `192.168.1.0` is valid, because the host part is not all zeros.
  - `resolveFlow`:
    - `{to: 'pc2'}`, where pc2 has `192.168.1.20` → `{ flow: {..., to: '192.168.1.20'} }`.
    - pc2 with no ip, or an invalid one → `{ failure: { at: 'pc1', reason: 'DEST_NO_IP', layer: 'L3', direction: 'request', slot: { device: 'pc2', iface: 'eth0', field: 'ip' } } }`.
    - An IPv4 `to` is returned unchanged.
  - `evaluateGoals`: a goal `pc1 → pc2` is met once pc2 has `192.168.1.20/24`.
- [ ] **Step 2: Run** `npx vitest run tests/sim/simulate.test.ts tests/levels/goals.test.ts`. Expected: FAIL (unknown reason / `resolveFlow` not exported).
- [ ] **Step 3: Implement**
  - In `checkAddress`: if the prefix is < 31 and the host bits of the address are all 0 or all 1 → `RESERVED_IP` with the ip slot.
  - `resolveFlow`: when `parseIPv4(to)` fails and a device with that id exists, use its first interface ip that parses.
  - Add `ja.ts` messages:
    - `failure.RESERVED_IP`: 'その番号は「ネットワークそのもの」か「全員あて」用で、機器には使えないよ。いちばん後ろの数字を変えてみよう'
    - `failure.DEST_NO_IP`: '宛先の機器にまだ正しい住所（IP アドレス）がないみたい'
- [ ] **Step 4: Run** `npm test`. Expected: all pass. The i18n coverage test checks the new codes.
- [ ] **Step 5: Commit** "Let goals name a device and reject reserved host addresses"

### Task 2: Levels describe octet inputs instead of cards

**Files:**
- Modify: `src/levels/schema.ts`, `src/levels/apply.ts`, `src/levels/goals.ts` (`isCleared`), `src/levels/index.ts`, `src/levels/samples/ch1-01.ts`, `src/levels/samples/ch2-01.ts`, `src/i18n/ja.ts`
- Create: `src/levels/samples/ch1-02.ts`
- Test: `tests/levels/apply.test.ts`, `tests/levels/fixture.ts`, `tests/levels/all-levels.test.ts`, `tests/levels/samples.test.ts`

**Interfaces:**
- Produces (schema.ts):
  - `type Octet = number | null` (0–255 integer, or `null` = blank)
  - `InputSchema = { slot: SlotRef; initial: [Octet, Octet, Octet, Octet]; editable: number[] }`
    - `slot.field` must not be `'dhcp'`.
    - `editable` holds the indices 0–3 that the player may change; all other octets are fixed and must be non-null.
  - `AttemptSchema = { inputs: { slot: SlotRef; octets: Octet[] }[]; tools: ToolUse[] }`
  - `Level` loses `hand`, `lockedSlots` and `CardSchema`/`PlacementSchema`/`Card`/`Placement`, and gains `inputs: Input[]`.
  - Every slot that is not in `inputs` is fixed.
- Produces (apply.ts):
  - `applyAttempt(level, attempt): Network`:
    - Starts from `level.network`.
    - For each input, uses the attempt's octets when given, otherwise `initial`.
    - A complete set of octets is written as a dotted string; any `null` deletes the field.
  - `AttemptErrorCode` becomes `'UNKNOWN_INPUT' | 'FIXED_OCTET_CHANGED' | 'UNKNOWN_TOOL'`.
  - `moveCount(level: Level, attempt: Attempt): number`: editable octets that differ from `initial`, plus `attempt.tools.length`.
  - `octetsToValue(octets: Octet[]): string | undefined`.
- Produces (samples), all with `introducesTerms` as before:

| id | inputs | goal | par | solution | misconceptions |
|---|---|---|---|---|---|
| ch1-01 | pc2 ip `[192,168,null,null]` editable [2,3]; pc2 mask fixed `255.255.255.0` in network | `pc1 → pc2` icmp reach | 2 | `[192,168,1,20]` | `[192,168,2,20]`, `[192,168,1,10]`, `[192,168,1,255]` |
| ch1-02 (title 「1 文字ちがい」, chapter 1) | pc2 ip `[192,168,2,20]` editable [2,3]; mask fixed | `pc1 → pc2` icmp reach | 1 | `[192,168,1,20]` | `[192,168,2,10]`, `[192,168,1,10]` |
| ch2-01 | pc1 gateway `[192,168,null,null]` editable [2,3] | `pc1 → server` http reach | 2 | `[192,168,1,1]` | `[192,168,1,10]`, `[192,168,2,1]` |

- Order in `levels`: ch1-01, ch1-02, ch2-01.
- Server settings in ch2-01 stay fixed because they are not inputs.
- `ja.ts`: titles, the 3 hint keys and `why.<id>` for all three levels, rewritten for typing.
  - Example for ch2-01 action: 'ゲートウェイの空欄に 1 と 1 を入れて 192.168.1.1 にしよう。ルーター1 の内側の窓口で、PC1 と同じ 192.168.1.〇〇 のネットワークにあるからだよ'.

- [ ] **Step 1: Write failing tests**
  - `apply.test.ts`:
    - A filled input writes `'192.168.1.20'`.
    - A `null` octet leaves the field undefined.
    - Changing a fixed octet throws `FIXED_OCTET_CHANGED`.
    - An unknown slot throws `UNKNOWN_INPUT`.
    - `moveCount` is 2 for ch1-01's solution, 1 for ch1-02's, and 0 for `{inputs: [], tools: []}`.
  - `all-levels.test.ts`: starting state is `{ inputs: [], tools: [] }`, and the par check uses `moveCount(level, level.solution)`.
  - Schema: an input with a `null` in a non-editable position fails `LevelSchema`.
- [ ] **Step 2: Run** `npx vitest run tests/levels`. Expected: FAIL.
- [ ] **Step 3: Implement** the schema, `applyAttempt`, `moveCount`, `octetsToValue`, the three samples and their texts. Update `tests/levels/fixture.ts` to the new shape.
- [ ] **Step 4: Run** `npx vitest run tests/levels tests/i18n.test.ts tests/sim`. Expected: PASS.
  - UI and game tests still fail at this point; Tasks 3–4 fix them.
  - Do not commit until `npm run typecheck` passes for `src/levels`. If shared types break `src/game`/`src/ui`, combine this commit with Task 3.
- [ ] **Step 5: Commit** "Describe level inputs as octets instead of cards"

### Task 3: Play state holds typed octets

**Files:**
- Modify: `src/game/state.ts`, `src/game/slots.ts`, `src/game/subnets.ts`
- Test: `tests/game/state.test.ts`, `tests/game/slots.test.ts`, `tests/game/subnets.test.ts`

**Interfaces:**
- Consumes: `Input`, `Octet`, `Attempt`, `moveCount`, `octetsToValue` (Task 2).
- Produces (state.ts):
  - `PlayState = { entries: Record<string, string[]>; selectedDevice: string | null }`
    - Keyed by `inputKey(slot)` = `` `${device}:${iface}:${field}` ``.
    - Each entry holds 4 texts. Fixed octets hold their value as text.
  - `initialState(level): PlayState` (entries from `initial`; `null` → `''`; selects the first device that has an input).
  - `parseOctet(text: string): Octet`: `/^\d{1,3}$/` and ≤ 255, otherwise `null`.
  - `setOctet(level, s, slot, index, text): PlayState`: ignores non-editable indices and unknown slots.
  - `pasteOctets(level, s, slot, index, text): PlayState`:
    - Splits `text` on `.` and fills from box `index`.
    - Takes the last `4 - index` parts when there are 4 parts.
    - Skips fixed boxes.
  - `selectDevice(s, id)`.
  - `toAttempt(level, s): Attempt`.
  - `isInvalid(text: string): boolean` (non-empty and `parseOctet` is `null`).
  - Removed: `place`, `removeFrom`, `selectCard`, `handCards`, `cardAt`, `dropTarget`, `PlaceResult`.
- Produces (slots.ts):
  - `SlotView = { ref: SlotRef; value: string | undefined; input: { texts: string[]; editable: boolean[] } | null }`
    - `input` is `null` for fixed fields.
  - `deviceSlots(level, s, device): SlotView[]`
    - Shows a field when the network has a value or an input exists.
    - Hosts always show ip, mask and gateway (empty fixed fields show as unset).
  - `BubbleLine = { slot: SlotRef; value: string | null; input: SlotView['input'] }`
  - `bubbleInfo(level, s, device): BubbleBlock[]`: same blocks as today; lines carry `input` instead of `locked`/`placed`.
  - `hasOpenSlots` is removed.
- Produces (subnets.ts): `deviceNetworks` reads values through `deviceSlots`; its signature is unchanged.

- [ ] **Step 1: Write failing tests**
  - `parseOctet`: `'0'`→0, `'255'`→255, `'010'`→10, `''`/`'256'`/`'-1'`/`'1.5'`/`'abc'`→null.
  - `setOctet`: on ch1-01 pc2 ip index 2 with `'1'` → entry `['192','168','1','']`; index 0 is ignored.
  - `pasteOctets` with `'192.168.1.20'` at index 2 → `['192','168','1','20']`.
  - `toAttempt` then `moveCount` = 2 after filling both blanks.
  - `deviceSlots` for ch1-01 pc2: the ip view has `editable [false,false,true,true]`; mask `input` is `null` with value `255.255.255.0`.
  - `bubbleInfo` for ch2-01 r1: all lines have `input: null`.
  - `deviceNetworks`: pc1 and pc2 match after typing `1` and `20`.
- [ ] **Step 2: Run** `npx vitest run tests/game`. Expected: FAIL.
- [ ] **Step 3: Implement** the functions above. `packet.ts` is unchanged.
- [ ] **Step 4: Run** `npx vitest run tests/game tests/levels`. Expected: PASS.
- [ ] **Step 5: Commit** "Keep typed octets in the play state"

### Task 4: Octet boxes replace the hand and drag and drop

**Files:**
- Create: `src/ui/OctetInput.tsx`
- Modify: `src/ui/SettingsPanel.tsx`, `src/ui/Board.tsx`, `src/ui/LevelScreen.tsx`, `src/ui/Goals.tsx`, `src/ui/styles.css`, `src/i18n/ja.ts`, `package.json`
- Delete: `src/ui/Hand.tsx`, `src/ui/dnd.tsx`, `tests/ui/dnd.test.ts`
- Test: `tests/ui/input.test.tsx` (new); rewrite `tests/ui/placing.test.tsx` into it; update `tests/ui/play.test.tsx`, `tests/ui/hints.test.tsx`, `tests/ui/Board.test.tsx`

**Interfaces:**
- Consumes: Task 3's state functions and `SlotView['input']`.
- Produces: `OctetInput` with props
  `{ label: string; texts: string[]; editable: boolean[]; onChange: (index: number, text: string) => void; onPaste: (index: number, text: string) => void; roles?: OctetRole[] }`.
  - Fixed boxes render as `<span>`.
  - Editable boxes render as `<input inputMode="numeric" maxLength={3} aria-label={`${label} 第${index + 1}オクテット`} aria-invalid={isInvalid(text)}>`.
  - Typing `.` or a 3rd digit moves focus to the next editable box.
  - `roles` comes from Task 6; ignore it here.
- `Goals` shows a device id destination as its Japanese name (`PC1 → PC2`).

- [ ] **Step 1: Write failing tests** (`input.test.tsx`, with fake timers as in `play.test.tsx`):
  - **Typing:** in ch1-01 the panel shows `PC2 の IP アドレス 第3オクテット` and `第4オクテット` inputs, and no inputs for the first two octets. Typing `1` and `20` clears the level after `LEG_MS * 2 + 50`. The banner shows `手数 2（目標 2）`.
  - **Invalid input:** typing `300` sets `aria-invalid="true"` and the goal stays 未達成.
  - **Focus:** typing `1.` in box 3 moves focus to box 4.
  - **Paste:** pasting `192.168.1.20` into box 3 fills both boxes.
  - **Bubble and panel share the value:** typing in PC2's bubble box 3 updates the panel box 3 value.
  - **No more cards:** there is no `手札` region and no `.card` element.
  - **Destination without an address:** in ch1-01 at start, Goals shows the `DEST_NO_IP` message, and `[data-bubble="pc2"] .is-fault[data-field="ip"]` exists.
- [ ] **Step 2: Run** `npx vitest run tests/ui`. Expected: FAIL.
- [ ] **Step 3: Implement**
  - `OctetInput`; use it in `SettingsPanel` rows and in Board `BubbleRow` for lines whose `input` is not `null`.
  - **LevelScreen:** remove `DndContext`, `DragOverlay`, the hand and the footer. Keep:
    - the phone drawer, which opens on device tap and on the hint button
    - `--foot-h`, removed along with the footer
  - **Board:** remove `useDroppable` and the drop hit rect. Keep the device click.
  - **CSS:**
    - Box font size is at least 16px, so iOS does not zoom on focus.
    - Fixed boxes: `background: #f1f2f8; color: var(--ink-soft)`.
    - Invalid boxes: `border-color: var(--ng)`.
    - The frame colour comes from `[data-field]`.
  - **Uninstall** `@dnd-kit/core`: `npm uninstall @dnd-kit/core`.
- [ ] **Step 4: Run** `npm run check` and `npm run build`. Expected: PASS.
- [ ] **Step 5: Commit** "Type octets directly; remove the hand and drag and drop"

### Task 5: Gateway arrows show where "the exit" goes

**Files:**
- Create: `src/game/gateway.ts`
- Modify: `src/ui/Board.tsx`, `src/ui/styles.css`, `src/i18n/ja.ts`
- Test: `tests/game/gateway.test.ts`, `tests/ui/Board.test.tsx`

**Interfaces:**
- Produces:
  - `type GatewayState = 'ok' | 'self' | 'outside' | 'notRouter' | 'nobody'`
  - `gatewayLinks(level, s): { from: string; to: string | null; state: GatewayState }[]`, one entry per non-router device whose gateway value is set.
  - **Rules** (checked in this order; the owner is the device with an interface ip equal to the gateway, or `null`):
    1. `self`: the owner is the device itself.
    2. `outside`: the gateway is not in the device's network (by ip and mask). `to` is the owner or `null`.
    3. `nobody`: in the network, but there is no owner.
    4. `notRouter`: the owner is in the device's network but is not a router.
    5. `ok`: otherwise.
  - **Labels (`ja.ts`):**
    - `gw.ok` '出口'
    - `gw.self` '出口が自分自身'
    - `gw.outside` '出口がネットワークの外'
    - `gw.notRouter` '出口がルーターじゃない'
    - `gw.nobody` 'その住所の機器がいない'
  - **Board drawing:**
    - Each link is a dashed curved arrow (`data-gateway-from`, `data-gateway-state`) from the device to the owner, bowed away from the straight link line.
    - `self` draws a small loop on the device.
    - `nobody` draws a short arrow ending in `？`.
    - `outside` draws the arrow with a red `✕` at its midpoint.
    - The label sits at the midpoint.
    - Colours: green for `ok`, `var(--ng)` for the rest.

- [ ] **Step 1: Write failing tests**
  - `gatewayLinks` on ch2-01 with gateway `192.168.1.1` → `[{from:'pc1', to:'r1', state:'ok'}]`.
  - `192.168.1.10` → `self`; `192.168.2.1` → `outside` with `to: null`; `192.168.1.50` → `nobody`.
  - A level built in the test (copy ch2-01; make pc1's gateway input fully editable) with `203.0.113.2` → `{to:'r1', state:'outside'}`.
  - Board: `[data-gateway-from="pc1"][data-gateway-state="ok"]` exists and contains the text `出口`.
- [ ] **Step 2: Run** `npx vitest run tests/game/gateway.test.ts tests/ui/Board.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** `gatewayLinks` and the drawing.
- [ ] **Step 4: Run** `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit** "Draw the gateway as an arrow to the exit"

### Task 6: Network and host bands under IP boxes

**Files:**
- Modify: `src/game/subnets.ts`, `src/ui/OctetInput.tsx`, `src/ui/SettingsPanel.tsx`, `src/ui/Board.tsx`, `src/ui/styles.css`, `src/i18n/ja.ts`
- Test: `tests/game/subnets.test.ts`, `tests/ui/input.test.tsx`

**Interfaces:**
- Produces:
  - `type OctetRole = 'network' | 'host' | 'mixed'`
  - `octetRoles(mask: string | undefined): OctetRole[] | null`: 255 → `network`, 0 → `host`, otherwise `mixed`; `null` when the mask is missing or invalid.
- **OctetInput** with `roles`:
  - Draws a band under each box (`data-role`).
  - Shows the texts `ネットワーク部` / `ホスト部` once under each run of the same role, in the panel only (prop `labels?: boolean`).
  - Network-part digits use the device's network colour through CSS var `--net-color`. Pass the colour from `networkColors`; the panel and bubble already know each device's network keys.
- `ja.ts`: `role.network` 'ネットワーク部', `role.host` 'ホスト部'.

- [ ] **Step 1: Write failing tests**
  - `octetRoles('255.255.255.0')` → `['network','network','network','host']`.
  - `octetRoles('255.255.0.0')` → two network, two host.
  - `octetRoles(undefined)` → `null`.
  - In the ch1-01 panel, PC2's IP row shows `ネットワーク部` and `ホスト部`, and box 4 has `data-role="host"`.
- [ ] **Step 2: Run** `npx vitest run tests/game/subnets.test.ts tests/ui/input.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run** `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit** "Show network and host parts under IP addresses"

### Task 7: Piko introduces new elements once

**Files:**
- Create: `src/ui/Intro.tsx`, `src/game/seen.ts`
- Modify: `src/levels/schema.ts`, the three samples, `src/ui/LevelScreen.tsx`, `src/ui/Board.tsx` (spotlight), `src/ui/styles.css`, `src/i18n/ja.ts`
- Test: `tests/ui/intro.test.tsx`, `tests/i18n.test.ts`

**Interfaces:**
- **Schema:** `Level.intros?: { term: string; focus: string }[]`. `focus` is a device id; the text key is `intro.<term>`.
- **Samples:**
  - ch1-01 `[{term:'subnet-mask', focus:'pc2'}]`
  - ch2-01 `[{term:'gateway', focus:'pc1'}]`
  - ch1-02 none
- **Texts (`ja.ts`):**
  - `intro.subnet-mask`: 'サブネットマスクは「IP アドレスのどこまでがネットワークの名前か」を決めるよ。255 の所がネットワーク部。ネットワーク部が同じ機器どうしは、直接話せるんだ'
  - `intro.gateway`: 'ゲートウェイは「外へ出るときの出口」。自分と同じネットワークにいるルーターの住所を書くよ。盤面の矢印が、出口がどこを指しているかを見せてくれるよ'
  - `ui.introOk`: 'わかった'
- **`seen.ts`:**
  - `hasSeenIntro(term): boolean` and `markIntroSeen(term): void`.
  - localStorage key `'hello-packet.introsSeen'` (JSON string array).
  - Falls back to an in-memory set when localStorage throws.
- **Intro:**
  - A card with role `dialog`, aria-label `ピコ`, showing the first unseen intro of the level.
  - The focused device gets class `is-spotlit` (pulsing ring).
  - `わかった` marks the term seen and shows the next unseen intro, or closes.

- [ ] **Step 1: Write failing tests**
  - Opening ch2-01 with empty storage shows the dialog with `外へ出るときの出口`, and `[data-device="pc1"].is-spotlit` exists.
  - Pressing `わかった` closes it.
  - Re-rendering ch2-01 shows no dialog.
  - i18n coverage: every `intros[].term` has `intro.<term>`.
  - Clear `localStorage` in `beforeEach` for this test file. Other UI tests must not show the dialog: mark all terms seen in their setup with a helper `markAllIntrosSeen()` exported from `seen.ts`.
- [ ] **Step 2: Run** `npx vitest run tests/ui/intro.test.tsx tests/i18n.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run** `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit** "Let Piko introduce new elements once"

### Task 8: Design doc and browser check

**Files:**
- Modify: `docs/design.md`

- [ ] **Step 1: Update `docs/design.md`**
  - 4.3: drop "正解 1 枚＋ハズレ 3 枚".
  - 5.1: octet boxes, fixed / blank / editable, the two level types, the gateway arrow, the mask bands, Piko intros. Cards remain only for 5.2 tools.
  - 5.5: ★3 counts changed octets.
  - 9: the `inputs`/`intros` fields, the attempt shape, and `Flow.to` as an IP or a device id.
  - 10: MVP list.
- [ ] **Step 2: Browser check**
  - Run the dev server and check at 1280×800 and 375×812:
    - typing in the bubble and in the panel
    - the phone number keyboard (`inputmode`)
    - red invalid boxes
    - gateway arrows for `ok`/`self`/`outside`
    - the bands
    - the intro dialog
    - clearing all three levels
  - Fix what breaks, test-first where it is behaviour.
- [ ] **Step 3: Run** `npm run check && npm run build`. Expected: PASS.
- [ ] **Step 4: Commit** "Update design for direct input"
