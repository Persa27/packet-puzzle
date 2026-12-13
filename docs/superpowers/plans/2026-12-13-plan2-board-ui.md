# 計画 2: 盤面と操作 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** サンプルレベル（ch1-01、ch2-01）を、ブラウザ上でカードをスロットにはめて送信し、クリアまで遊べるようにする。

**Architecture:** 状態の操作は純粋な関数（`src/game`）にまとめて Vitest で検証し、React コンポーネント（`src/ui`）はそれを表示して操作を渡すだけにする。カードの配置は「タップで選んでタップで置く」と「ドラッグ＆ドロップ」の両方に対応し、どちらも同じ `place` 操作を呼ぶ。判定は計画 1 の `applyAttempt` と `evaluateGoals` を使う。

**Tech Stack:** React 19、TypeScript、SVG、CSS（カスタムプロパティ）、@dnd-kit/core、Vitest＋@testing-library/react＋jsdom

**Spec:** `docs/design.md`（5.1、5.4、6.2）。前提: `docs/superpowers/plans/2026-12-12-plan1-sim-core.md`（`src/sim`、`src/levels` の型）

## Global Constraints

- 作業ブランチは `develop`。コミットの末尾に `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- プレイヤーに見える文言はすべて `src/i18n/ja.ts` に置き、コンポーネントは `t(key)` で参照する。
- カードとスロットの色は種類で決める（design.md 5.1）: ip＝青 `#3b82f6`、mask＝藍 `#6366f1`、gateway＝緑 `#22c55e`、dns＝黄 `#eab308`、dhcp＝桃 `#ec4899`。CSS カスタムプロパティ `--card-<kind>` で定義する。
- 送信は何回でも無料（design.md 5.5）。
- 見た目の作り込み（パケットのアニメーション、表と裏のテーマ、失敗の 4 点セット）は計画 3 の範囲。この計画では、表の世界のやわらかい配色の土台と、結果の文字表示までにとどめる。
- 幅 768px 未満はスマホ用の縦レイアウト（盤面が上、手札が下、設定パネルは下から出る引き出し）。

## Review Focus

1. **固定スロットへの配置** → 置けない。カードは手札に残り、スロットに「固定」と表示される。→ Task 2、Task 5
2. **種類の違うカードを置こうとする**（マスクのカードを IP のスロットへ）→ 置けない。例外で画面が落ちない。→ Task 2、Task 5
3. **置いたカードを別のスロットへ置き直す／同じスロットに別のカードを置く** → 前の場所は空き、追い出されたカードは手札に戻る。カードが二重に使われない。→ Task 2
4. **スロットが空のまま送信する** → 例外にならず、ゴールが未達成として表示される。→ Task 6
5. **`layout` に座標がない機器** → 盤面の描画が落ちない（左上に置く）。→ Task 4

---

## File Structure

```
src/i18n/ja.ts          # 文言（キー → 日本語）
src/i18n/index.ts       # t(key, params?)
src/game/state.ts       # 配置の状態と操作（純粋関数）
src/game/slots.ts       # 機器ごとのスロット一覧
src/game/subnets.ts     # サブネットの範囲（色塗り用）
src/theme/tokens.css    # 色とサイズの変数（表の世界）
src/ui/App.tsx          # レベル選択とレベル画面の切り替え
src/ui/LevelSelect.tsx
src/ui/LevelScreen.tsx  # 盤面・設定パネル・手札・ゴールの配置と状態の保持
src/ui/Board.tsx        # SVG の盤面
src/ui/SettingsPanel.tsx
src/ui/Hand.tsx
src/ui/Goals.tsx
src/ui/dnd.tsx          # @dnd-kit の薄いラッパー
src/ui/styles.css
tests/i18n.test.ts
tests/game/state.test.ts, tests/game/slots.test.ts, tests/game/subnets.test.ts
tests/ui/*.test.tsx     # jsdom で動かす
```

`src/App.tsx` は削除し、`src/main.tsx` から `src/ui/App.tsx` を使う。

---

### Task 1: 文言ファイル

**Files:** Create `src/i18n/ja.ts`, `src/i18n/index.ts` / Test `tests/i18n.test.ts`

**Interfaces:**
- Produces: `t(key: string, params?: Record<string, string | number>): string` — 未登録のキーはキー自体を返し、`{name}` を `params` で置き換える。`ja: Record<string, string>`。
- キーの規則: `ui.*`（画面の文言）、`level.<id>.title`、`hint.<id>.where|concept|action`、`failure.<FailureCode>`（1 行の理由、ヒント口調）、`field.<SlotField>`（スロット名）、`device.<kind>`、`goal.reach` / `goal.block`。

- [ ] **Step 1: テスト** — `t('ui.send')` が `'送信'`、未登録キーはそのまま、`t('ui.goalFlow', { from: 'pc1', to: '1.2.3.4' })` の置き換え。全レベルの `title` と `hints` のキー、全 `FailureCode`、全 `SlotField` が `ja` に存在する（`FailureCode` の一覧は `src/sim/types.ts` の型から配列 `FAILURE_CODES` を `src/sim/types.ts` に追加してエクスポートし、それを使う）。
- [ ] **Step 2: 失敗を確認** — `npx vitest run tests/i18n.test.ts` → FAIL
- [ ] **Step 3: 実装**（`FAILURE_CODES` は `as const` 配列から `FailureCode` 型を導く形に書き換える）
- [ ] **Step 4: 成功を確認** → PASS
- [ ] **Step 5: Commit** — `Add Japanese message catalog and t()`

---

### Task 2: 配置の状態と操作

**Files:** Create `src/game/state.ts` / Test `tests/game/state.test.ts`

**Interfaces:**
- Consumes: `Level`、`Placement`、`Attempt`（`src/levels`）、`SlotRef`
- Produces:

```ts
export interface PlayState { placements: Placement[]; selectedCard: string | null; selectedDevice: string | null; sends: number }
export type PlaceResult = { ok: true; state: PlayState } | { ok: false; reason: 'LOCKED' | 'KIND_MISMATCH' | 'UNKNOWN_CARD' };
export function initialState(level: Level): PlayState;            // selectedDevice は最初の「空きスロットを持つ機器」
export function place(level: Level, s: PlayState, card: string, slot: SlotRef): PlaceResult;
export function removeFrom(s: PlayState, slot: SlotRef): PlayState;
export function selectCard(s: PlayState, card: string | null): PlayState;  // 同じカードなら選択解除
export function selectDevice(s: PlayState, device: string): PlayState;
export function handCards(level: Level, s: PlayState): Card[];      // 未配置のカード（hand の順）
export function cardAt(s: PlayState, slot: SlotRef): string | null;
export function toAttempt(s: PlayState): Attempt;                    // tools は []（ツールは計画 3）
export function sameSlot(a: SlotRef, b: SlotRef): boolean;
```

`place` の規則: 固定スロット → `LOCKED`、`card.kind !== slot.field` → `KIND_MISMATCH`。成功時は、そのカードが置かれていた場所を空け、スロットにあったカードは手札へ戻し、`selectedCard` を `null` にする。

- [ ] **Step 1: テスト** — `places a card and removes it from the hand`、`moving a card frees its old slot`、`placing on an occupied slot returns the previous card to the hand`、`refuses LOCKED and KIND_MISMATCH without changing state`、`removeFrom returns the card to the hand`、`toAttempt has no duplicate cards`、`initialState selects pc2 for ch1-01`
- [ ] **Step 2〜4: RED → 実装 → GREEN** — `npx vitest run tests/game/state.test.ts`
- [ ] **Step 5: Commit** — `Add play state operations`

---

### Task 3: スロット一覧とサブネットの範囲

**Files:** Create `src/game/slots.ts`, `src/game/subnets.ts` / Test `tests/game/slots.test.ts`, `tests/game/subnets.test.ts`

**Interfaces:**

```ts
// slots.ts
export interface SlotView { ref: SlotRef; base: string | undefined; placed: string | null; value: string | undefined; locked: boolean }
export function deviceSlots(level: Level, s: PlayState, device: string): SlotView[];
export function hasOpenSlots(level: Level, device: string): boolean;
// subnets.ts
export function networkKey(ip: string | undefined, mask: string | undefined): string | null; // '192.168.1.0/24'
export function deviceNetworks(level: Level, s: PlayState): Map<string, string[]>;          // device id → networkKey[]（配置を反映、DHCP は未反映）
export function networkColor(key: string): string;                                          // 決定的に 6 色のパレットから選ぶ
```

スロットを出す規則: スイッチと `internet` はスロットなし。ルーターは各インターフェースの ip と mask（ほかに値やカードがあればその欄も）。それ以外の機器は各インターフェースについて ip、mask、gateway を出し、`dns` と `dhcp` は「値がある」「固定されている」「その種類のカードが手札にある」のどれかのときだけ出す。`value` は配置したカードの値、なければ元の値。`locked` は `lockedSlots` に含まれるか、ルーターのスロット（ルーターは MVP では編集不可）。

- [ ] **Step 1: テスト** — ch1-01: pc2 は ip/mask/gateway の 3 つで空、pc1 の ip は `locked`。ch2-01: r1 は lan と wan の ip/mask が `locked`。`networkKey('192.168.1.20','255.255.255.0') === '192.168.1.0/24'`、不正な値は `null`。ch1-01 で ip-1-20 と mask-24 を置くと pc1 と pc2 の networkKey が一致する。`networkColor` は同じキーに同じ色。
- [ ] **Step 2〜4: RED → 実装 → GREEN**
- [ ] **Step 5: Commit** — `Add slot views and subnet keys`

---

### Task 4: UI のテスト基盤と盤面

**Files:** Create `src/theme/tokens.css`, `src/ui/styles.css`, `src/ui/Board.tsx` / Modify `vite.config.ts`（`include` に `tests/**/*.test.tsx`）、`package.json`（devDeps: `@testing-library/react`、`@testing-library/user-event`、`jsdom`）/ Test `tests/ui/Board.test.tsx`（先頭に `// @vitest-environment jsdom`）

**Interfaces:**
- Produces: `<Board level={Level} state={PlayState} onSelectDevice={(id: string) => void} />`。各機器は `<g role="button" aria-label={機器名} data-device={id}>` で、選択中は `aria-pressed="true"`。リンクは `<line>`。機器の周りに、その機器のネットワーク色の輪を描く（同じネットワークの機器は同じ色。サブネットの色塗り＝design.md 5.1）。`viewBox` は `layout` の範囲＋余白。`layout` にない機器は (0, 0)。

- [ ] **Step 1: テスト** — ch1-01 を描くと機器 3 つとリンク 2 本、pc1 をクリックすると `onSelectDevice('pc1')`、配置後は pc1 と pc2 の輪の色が同じ（`data-net-color` 属性で比較）、`layout` から pc2 を消しても描画できる。
- [ ] **Step 2〜4: RED → 実装 → GREEN** — `npx vitest run tests/ui/Board.test.tsx`
- [ ] **Step 5: Commit** — `Add SVG board with subnet coloring`

---

### Task 5: 設定パネルと手札（タップで配置）

**Files:** Create `src/ui/SettingsPanel.tsx`, `src/ui/Hand.tsx` / Test `tests/ui/placing.test.tsx`

**Interfaces:**
- `<Hand cards={Card[]} selected={string|null} onSelect={(id) => void} />` — カードは `<button data-kind={kind} aria-pressed>`、表示は値と種類名
- `<SettingsPanel level device slots={SlotView[]} selectedCard={Card|null} onSlot={(ref) => void} onClear={(ref) => void} />` — スロットは `<button data-field>`。固定は `disabled` で「固定」表示。選択中のカードと種類が合うスロットは強調（`data-accepts="true"`）、合わないスロットは薄く表示
- この Task で `LevelScreen` の最小版を作り、`PlayState` を `useState` で持つ（Task 6 で完成させる）

- [ ] **Step 1: テスト**（user-event）— ch1-01 で「192.168.1.20」カード → pc2 の「IP アドレス」スロットの順にクリックすると、スロットに値が出て手札から消える。マスクのカードを選ぶと IP スロットは `data-accepts="false"`。固定スロットはクリックしても変わらない。置いたスロットの「外す」でカードが手札に戻る。
- [ ] **Step 2〜4: RED → 実装 → GREEN**
- [ ] **Step 5: Commit** — `Add settings panel and hand with tap-to-place`

---

### Task 6: ドラッグ＆ドロップ、送信、ゴール、画面の組み立て

**Files:** Create `src/ui/dnd.tsx`, `src/ui/Goals.tsx`, `src/ui/LevelSelect.tsx`, `src/ui/App.tsx` / Modify `src/ui/LevelScreen.tsx`, `src/main.tsx` / Delete `src/App.tsx` / Test `tests/ui/play.test.tsx`

**Interfaces:**
- `dnd.tsx`: `@dnd-kit/core` の `DndContext`（PointerSensor の `activationConstraint: { distance: 6 }` でタップと区別、TouchSensor も有効）。カードは `useDraggable({ id: cardId })`、スロットは `useDroppable({ id: slotKey(ref) })`。`onDragEnd` で `place` を呼ぶ。ドロップ先は盤面の機器にもでき、機器に落とすとその機器を選択し、種類が合う最初の空きスロットに置く
- `<Goals results={GoalResult[] | null} goals={Goal[]} />` — 各ゴールを「pc1 → 192.168.1.20 に届く」の形で表示し、送信後は達成／未達成と `t('failure.<code>')` の理由を出す
- 送信ボタン: `evaluateGoals(applyAttempt(level, toAttempt(state)), level.goals)`。すべて達成なら「クリア！」と手数（`moveCount`）・par を表示し、「レベル選択へ」ボタンを出す
- `<LevelSelect levels onPick />`、`<App />`（選択中のレベル id を `useState` で持つ。保存は計画 4）

- [ ] **Step 1: テスト** — 何も置かずに送信 → ゴールが未達成で理由が表示され、例外が出ない。ch1-01 を正解の 2 枚で送信 → 「クリア！」が出る。ch2-01 で自分の IP のゲートウェイを置いて送信 → 未達成。レベル選択から ch2-01 を開ける。
- [ ] **Step 2〜4: RED → 実装 → GREEN**
- [ ] **Step 5: ドラッグ＆ドロップを手で確認** — `npm run dev` をブラウザで開き、カードをスロットへ、カードを機器へドラッグして置けることを確かめる（jsdom ではポインタ操作を再現しにくいため）
- [ ] **Step 6: Commit** — `Add drag and drop, send, goals and level select`

---

### Task 7: レイアウト（PC とスマホ）

**Files:** Modify `src/ui/styles.css`, `src/theme/tokens.css`, `src/ui/LevelScreen.tsx`

design.md 6.2 の配置: PC は中央に盤面、右に設定パネルとゴール、下に手札と送信ボタン（ログ欄は計画 3 のため場所だけ確保）。768px 未満は盤面が上、手札が下、設定パネルは機器を選ぶと下からせり上がる引き出し（閉じるボタン付き）。表の世界の配色は、白地にパステル、角丸、やわらかい影。

- [ ] **Step 1: ブラウザで確認** — 開発サーバーで ch1-01 と ch2-01 を、PC 幅とスマホ幅（375×812）で表示し、スクリーンショットで盤面・パネル・手札が重ならず操作できることを確かめる
- [ ] **Step 2: 全体の確認** — `npm run check && npm run build` → 成功
- [ ] **Step 3: Commit** — `Add responsive layout and soft theme`

## 完了条件

- ch1-01 と ch2-01 を、PC とスマホの幅で、タップとドラッグの両方で配置してクリアできる。
- `npm run check` と `npm run build` が成功する。
