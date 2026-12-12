# 計画 1: シミュレータのコアとレベル基盤 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** UI に依存しないネットワークシミュレータと、レベルのデータ基盤（スキーマ、カードの適用、ゴール判定、全レベルの自動検証）を作る。MVP（1〜3 章）に必要な範囲を対象とする。

**Architecture:** `src/sim` は純粋な TypeScript の関数群で、`Network` と `Flow` を受け取り、ホップごとのトレースと失敗理由を返す。`src/levels` はレベル定義を zod で検証し、プレイヤーの配置（カード）とツール使用を `Network` に適用し、ゴールを判定する。UI（計画 2 以降）はこの 2 つの公開関数だけを使う。

**Tech Stack:** Node 24 / npm 11、Vite、React 19、TypeScript（strict）、Vitest、ESLint（flat config）、zod、GitHub Actions

**Spec:** `docs/design.md`（主に 2、8、9 章）。ロードマップは `docs/superpowers/plans/2026-12-12-mvp-roadmap.md`

## Global Constraints

- 作業ブランチは `develop`。タスクごとにコミットする。コミットメッセージの末尾に `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` を付ける。
- TypeScript は `strict: true`。`any` は使わない。
- `src/sim` と `src/levels` は React、DOM、ブラウザ API に依存しない（Node の Vitest で動く純粋関数）。
- 入力は不変として扱う。`Network` を変更する関数は新しいオブジェクトを返す。
- プレイヤーに見える文言をコードに直接書かない。レベルのタイトルやヒントは i18n キー（文字列）として持ち、文言そのものは計画 4 の `src/i18n/ja.ts` に置く。
- 判定は設定値の文字列一致ではなく、シミュレーションの結果で行う（design.md 8.3）。
- Vite の `base` は `/packet-puzzle/`（GitHub Pages のリポジトリ名）。
- 対象は IPv4 のみ。MAC と ARP は「同じ L2 セグメントにいるか」に抽象化する（design.md 8.1）。

## Review Focus

1. **数値として不正な IP**（`""`、`"192.168.1.256"`、`"1.2.3"`、`" 10.0.0.1"`）→ 例外を投げず、`INVALID_IP`（または未設定なら `NO_IP`）として原因のスロット付きで失敗する。→ Task 2、Task 6 のテスト
2. **不連続なサブネットマスク**（`"255.0.255.0"`）→ `INVALID_MASK`。→ Task 2、Task 6
3. **ゲートウェイに自分の IP を入れる**（最頻出の誤解）→ 無限ループにならず `GATEWAY_IS_SELF`。→ Task 5
4. **ルーター同士がお互いをデフォルトゲートウェイにしている**（ルーティングループ）→ 16 ホップで打ち切って `TTL_EXCEEDED`。→ Task 6
5. **同じセグメントに同じ IP が 2 台**（IP の重複）、**DHCP のプールが尽きる** → それぞれ `IP_CONFLICT`、IP 未割り当ての `NO_IP`。→ Task 4、Task 6

---

## File Structure

```
package.json, vite.config.ts, tsconfig.json, tsconfig.node.json, eslint.config.js, index.html, .gitignore
.github/workflows/ci.yml
src/main.tsx, src/App.tsx            # 雛形のみ（計画 2 で置き換える）
src/sim/
  ip.ts          # IPv4 の解析・整形・マスク・サブネット判定
  types.ts       # シミュレータの型（Network, Device, Flow, Hop, SimResult …）
  segments.ts    # L2 セグメント（スイッチとリンクの連結成分）
  dhcp.ts        # DHCP によるアドレス割り当て
  route.ts       # 経路の選択（最長一致＋メトリック）
  simulate.ts    # 1 つの通信の判定（往路・NAT・インターネット・復路）
  tools.ts       # 侵入ツール（pingScan、fakeDhcp）のネットワークへの作用
  index.ts       # 公開 API の再エクスポート
src/levels/
  schema.ts      # Level の zod スキーマと型
  apply.ts       # 配置とツール使用を Network に適用
  goals.ts       # ゴール判定とクリア判定
  samples/ch1-01.ts, samples/ch2-01.ts   # 基盤の検証用サンプル
  index.ts       # レベルの一覧（levels: Level[]）
tests/
  sim/ip.test.ts, sim/segments.test.ts, sim/dhcp.test.ts, sim/route.test.ts,
  sim/simulate.test.ts, sim/nat.test.ts, sim/tools.test.ts
  levels/apply.test.ts, levels/goals.test.ts, levels/all-levels.test.ts
  helpers/net.ts   # テスト用の小さなネットワークを組み立てるヘルパー
```

---

### Task 1: プロジェクトの雛形と CI

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`, `eslint.config.js`, `index.html`, `.gitignore`, `src/main.tsx`, `src/App.tsx`, `.github/workflows/ci.yml`
- Test: `tests/smoke.test.ts`

**Interfaces:**
- Produces: npm スクリプト `dev`、`build`、`test`（`vitest run`）、`lint`（`eslint .`）、`typecheck`（`tsc -b --noEmit` 相当）

- [ ] **Step 1: 依存を入れる**

リポジトリ直下に README と docs があるため `npm create vite` は使わず、手で作る。

```bash
npm init -y
npm i react react-dom zod
npm i -D vite @vitejs/plugin-react typescript @types/react @types/react-dom vitest eslint @eslint/js typescript-eslint eslint-plugin-react-hooks globals
```

`package.json` の `name` は `packet-puzzle`、`"type": "module"`、`"private": true`。

- [ ] **Step 2: 設定ファイルを書く**

- `vite.config.ts`: `plugins: [react()]`、`base: '/packet-puzzle/'`、`test: { include: ['tests/**/*.test.ts'] }`
- `tsconfig.json`: `strict`、`noUncheckedIndexedAccess`、`jsx: react-jsx`、`moduleResolution: bundler`、`include: ['src', 'tests']`
- `eslint.config.js`: `@eslint/js` recommended＋`typescript-eslint` recommended＋`react-hooks`。`dist` を除外
- `.gitignore`: `node_modules`、`dist`、`coverage`
- `index.html` と `src/main.tsx`、`src/App.tsx`: タイトル `Hello, Packet!` を表示するだけの雛形

- [ ] **Step 3: スモークテストを書く**

```ts
// tests/smoke.test.ts
import { describe, it, expect } from 'vitest';
describe('smoke', () => { it('runs', () => { expect(1 + 1).toBe(2); }); });
```

- [ ] **Step 4: 確認**

Run: `npm test && npm run lint && npm run typecheck && npm run build`
Expected: すべて成功（終了コード 0）。`dist/index.html` ができる。

- [ ] **Step 5: CI を追加**

`.github/workflows/ci.yml`: `push`（`main`、`develop`）と `pull_request` で、`actions/setup-node`（`node-version: 24`、`cache: npm`）→ `npm ci` → `npm run lint` → `npm run typecheck` → `npm test`。

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "Scaffold Vite + React + TS project with Vitest, ESLint and CI"
```

---

### Task 2: IPv4 ユーティリティ

**Files:**
- Create: `src/sim/ip.ts`
- Test: `tests/sim/ip.test.ts`

**Interfaces:**
- Produces:
  - `parseIPv4(s: string): number | null` — 32 ビット符号なし整数（`>>> 0`）。厳密に `d.d.d.d`、各 0〜255、前後の空白や先頭ゼロ（`"01"`）は不正
  - `formatIPv4(n: number): string`
  - `maskToPrefix(mask: string): number | null` — 連続したマスクのみ（`"255.255.255.0"`→24、`"0.0.0.0"`→0）。不連続や不正は `null`
  - `prefixToMask(prefix: number): string`
  - `inSubnet(ip: string, network: string, mask: string): boolean` — どれかが不正なら `false`
  - `isPrivate(ip: string): boolean` — 10/8、172.16/12、192.168/16

- [ ] **Step 1: 失敗するテストを書く**

```ts
expect(parseIPv4('192.168.1.10')).toBe(0xc0a8010a);
for (const bad of ['', '192.168.1.256', '1.2.3', ' 10.0.0.1', '10.0.0.01', 'a.b.c.d']) expect(parseIPv4(bad)).toBeNull();
expect(formatIPv4(0xc0a8010a)).toBe('192.168.1.10');
expect(maskToPrefix('255.255.255.0')).toBe(24);
expect(maskToPrefix('255.255.255.128')).toBe(25);
expect(maskToPrefix('0.0.0.0')).toBe(0);
expect(maskToPrefix('255.0.255.0')).toBeNull();
expect(prefixToMask(16)).toBe('255.255.0.0');
expect(inSubnet('192.168.1.20', '192.168.1.10', '255.255.255.0')).toBe(true);
expect(inSubnet('192.168.2.20', '192.168.1.10', '255.255.255.0')).toBe(false);
expect(inSubnet('192.168.1.20', '192.168.1.10', '255.0.255.0')).toBe(false);
expect(isPrivate('172.20.0.1')).toBe(true);
expect(isPrivate('172.32.0.1')).toBe(false);
expect(isPrivate('203.0.113.5')).toBe(false);
```

- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run tests/sim/ip.test.ts` / Expected: FAIL（モジュールなし）
- [ ] **Step 3: `src/sim/ip.ts` を実装する**
- [ ] **Step 4: 成功を確認** — Run: `npx vitest run tests/sim/ip.test.ts` / Expected: PASS
- [ ] **Step 5: Commit** — `git commit -m "Add IPv4 parsing and subnet utilities"`

---

### Task 3: シミュレータの型と L2 セグメント

**Files:**
- Create: `src/sim/types.ts`, `src/sim/segments.ts`, `tests/helpers/net.ts`
- Test: `tests/sim/segments.test.ts`

**Interfaces:**
- Produces（`src/sim/types.ts`、以後すべてのタスクがこの名前を使う）:

```ts
export type DeviceKind = 'pc' | 'server' | 'router' | 'switch' | 'internet' | 'camera';
export type Protocol = 'icmp' | 'http' | 'https' | 'ftp' | 'ssh' | 'dns';
export interface Interface { id: string; ip?: string; mask?: string; gateway?: string; dns?: string; metric?: number; dhcp?: boolean }
export interface StaticRoute { dest: string; mask: string; via: string; metric?: number }
export interface DhcpServerConfig { iface: string; poolStart: string; poolEnd: string; mask: string; gateway: string; dns?: string; fast?: boolean }
export interface NatConfig { inside: string[]; outside: string }   // インターフェース ID
export interface Service { protocol: Protocol; port: number }
export interface Device {
  id: string; kind: DeviceKind; interfaces: Interface[];
  routes?: StaticRoute[]; forwarding?: boolean;   // router と internet は省略時 true、それ以外は省略時 false
  dhcpServer?: DhcpServerConfig; nat?: NatConfig; services?: Service[];
}
export interface LinkEnd { device: string; iface: string }
export interface Link { a: LinkEnd; b: LinkEnd }
export interface Network { devices: Device[]; links: Link[] }
export interface Flow { from: string; to: string; protocol: Protocol; port?: number }  // to は IP（DNS は 4 章）
export type Layer = 'L2' | 'L3' | 'L4' | 'L7';
export type FailureCode =
  | 'NO_IP' | 'INVALID_IP' | 'INVALID_MASK' | 'NO_GATEWAY' | 'GATEWAY_NOT_IN_SUBNET' | 'GATEWAY_IS_SELF'
  | 'HOST_UNREACHABLE' | 'IP_CONFLICT' | 'PRIVATE_IP_ON_INTERNET' | 'NAT_NO_MAPPING'
  | 'TTL_EXCEEDED' | 'PORT_CLOSED' | 'UNKNOWN_DESTINATION';
export type SlotField = 'ip' | 'mask' | 'gateway' | 'dns' | 'dhcp';
export interface SlotRef { device: string; iface: string; field: SlotField }
export type Direction = 'request' | 'reply';
export interface Hop { device: string; inIface?: string; outIface?: string; src: string; dst: string; direction: Direction; event?: 'nat' | 'deliver' }
export interface SimFailure { at: string; layer: Layer; reason: FailureCode; direction: Direction; slot?: SlotRef }
export interface SimResult { ok: boolean; trace: Hop[]; failure?: SimFailure }
```

- `src/sim/segments.ts`:
  - `ifaceKey(device: string, iface: string): string` — `"device:iface"`
  - `computeSegments(net: Network): Map<string, string>` — インターフェースのキー → セグメント ID。リンクの両端を結合し、`kind: 'switch'` の機器は全インターフェースを結合する（union-find）。リンクのないインターフェースは単独のセグメント
  - `findHostsByIp(net: Network, segments: Map<string, string>, segmentId: string, ip: string): LinkEnd[]` — そのセグメントで `ip` を持つインターフェース（スイッチは除く）
- `tests/helpers/net.ts`: `pc(id, iface: Partial<Interface>)`、`sw(id, ports: number)`、`router(id, ifaces: Interface[], extra?)`、`link(a: string, b: string)`（`"dev:iface"` 形式）を提供する。テストの読みやすさのためだけに使う

- [ ] **Step 1: 失敗するテストを書く** — `segments.test.ts`

```ts
// PC1 -- SW -- PC2,  PC3（どこにもつながっていない）
const s = computeSegments(net);
expect(s.get('pc1:eth0')).toBe(s.get('pc2:eth0'));
expect(s.get('pc3:eth0')).not.toBe(s.get('pc1:eth0'));
// ルーターの 2 つのインターフェースは別セグメント
expect(s.get('r1:lan')).not.toBe(s.get('r1:wan'));
expect(findHostsByIp(net, s, s.get('pc1:eth0')!, '192.168.1.20')).toEqual([{ device: 'pc2', iface: 'eth0' }]);
```

- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run tests/sim/segments.test.ts` / Expected: FAIL
- [ ] **Step 3: `types.ts`、`segments.ts`、テストヘルパーを実装する**
- [ ] **Step 4: 成功を確認** — Expected: PASS
- [ ] **Step 5: Commit** — `git commit -m "Add simulator types and L2 segment computation"`

---

### Task 4: DHCP による割り当て

**Files:**
- Create: `src/sim/dhcp.ts`
- Test: `tests/sim/dhcp.test.ts`

**Interfaces:**
- Consumes: `computeSegments`、`parseIPv4`、`formatIPv4`
- Produces: `resolveDhcp(net: Network): { network: Network; leases: Lease[] }`、`interface Lease { iface: string /* ifaceKey */; server: string /* device id */; ip: string }`

規則:
- `dhcp: true` のインターフェースは、同じセグメントにある DHCP サーバー（`dhcpServer.iface` のセグメント）から `ip`、`mask`、`gateway`、`dns` を受け取る。手で設定した値は上書きする。
- サーバーが複数あるときは `fast: true` のものが勝つ。同条件なら `devices` 配列の順で先のもの（偽 DHCP の攻撃を表現するため）。
- プールは `poolStart` から順に、そのセグメントで既に使われている IP を飛ばして割り当てる。割り当ての順は `devices` の順。
- プールが尽きたら、そのインターフェースの `ip` と `mask` を `undefined` にする（判定で `NO_IP` になる）。

- [ ] **Step 1: 失敗するテストを書く**

```ts
it('assigns from pool skipping used addresses', ...)        // .100 が使用中なら最初の DHCP 端末は .101
it('rogue fast server wins over legitimate one', ...)        // leases[0].server === 'attacker'、gateway === 攻撃者の IP
it('leaves ip undefined when pool is exhausted', ...)        // プール 1 個、DHCP 端末 2 台 → 2 台目の ip が undefined
it('ignores servers in other segments', ...)
it('does not mutate input network', ...)                     // structuredClone と toEqual で比較
```

- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run tests/sim/dhcp.test.ts` / Expected: FAIL
- [ ] **Step 3: `resolveDhcp` を実装する**
- [ ] **Step 4: 成功を確認** — Expected: PASS
- [ ] **Step 5: Commit** — `git commit -m "Add DHCP lease resolution with rogue-server precedence"`

---

### Task 5: 経路の選択

**Files:**
- Create: `src/sim/route.ts`
- Test: `tests/sim/route.test.ts`

**Interfaces:**
- Consumes: `maskToPrefix`、`inSubnet`、`parseIPv4`
- Produces:

```ts
export type RouteChoice = { ok: true; iface: string; nextHop: string | null };   // null = 宛先へ直接
export type RouteError = { ok: false; reason: 'NO_GATEWAY' | 'GATEWAY_NOT_IN_SUBNET' | 'GATEWAY_IS_SELF'; slot?: SlotRef };
export function selectRoute(device: Device, dstIp: string): RouteChoice | RouteError;
```

規則（design.md 8.3 の 3）:
- 候補は 3 種類。直結（有効な `ip`/`mask` を持つインターフェースのサブネット）、静的ルート（`via` を含むサブネットのインターフェースから出る）、デフォルトルート（`gateway` を持つインターフェース、プレフィックス 0）。
- プレフィックスが最長の候補を選び、同じなら `metric` が小さいもの（未指定は 0）、それも同じならインターフェースの並び順で先のもの。
- デフォルトルートの検査: `gateway` がそのインターフェース自身の `ip` と同じなら `GATEWAY_IS_SELF`、サブネット外なら `GATEWAY_NOT_IN_SUBNET`（どちらも `slot` はそのインターフェースの `gateway`）。不正なゲートウェイは候補から外すが、ほかに候補がない場合はこのエラーを返す。
- 候補が何もなければ `NO_GATEWAY`。`slot` は、有効な IP を持つ最初のインターフェースの `gateway`。

- [ ] **Step 1: 失敗するテストを書く**

```ts
it('prefers connected subnet over default route', ...)       // nextHop === null
it('uses default gateway for other subnets', ...)            // nextHop === '192.168.1.1'
it('longest prefix wins over default', ...)                  // 静的ルート 10.0.0.0/8
it('lower metric wins on equal prefix', ...)                 // 同じサブネットの NIC 2 枚（8 章の伏線）
it('returns GATEWAY_IS_SELF when gateway equals own ip', ...)
it('returns GATEWAY_NOT_IN_SUBNET', ...)
it('returns NO_GATEWAY with gateway slot', ...)              // slot: { device:'pc1', iface:'eth0', field:'gateway' }
```

- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run tests/sim/route.test.ts` / Expected: FAIL
- [ ] **Step 3: `selectRoute` を実装する**
- [ ] **Step 4: 成功を確認** — Expected: PASS
- [ ] **Step 5: Commit** — `git commit -m "Add route selection with longest-prefix and metric"`

---

### Task 6: 1 つの通信の判定（往路）

**Files:**
- Create: `src/sim/simulate.ts`, `src/sim/index.ts`
- Test: `tests/sim/simulate.test.ts`

**Interfaces:**
- Consumes: `resolveDhcp`、`computeSegments`、`findHostsByIp`、`selectRoute`
- Produces: `simulate(net: Network, flow: Flow): SimResult`、`DEFAULT_PORTS: Record<Protocol, number>`（icmp 0、http 80、https 443、ftp 21、ssh 22、dns 53）。`src/sim/index.ts` から型と `simulate`、`resolveDhcp`、`computeSegments` を再エクスポートする

手順（このタスクでは NAT と復路は扱わない。Task 7 で足す）:
1. `resolveDhcp` を最初に適用する。
2. 送信元の機器のインターフェースを並び順に検査し、`ip` か `mask` のどちらかが入っているものについて、`parseIPv4` 不正 → `INVALID_IP`（slot: ip、L3）、`ip` が空 → `NO_IP`（slot: ip）、マスク不正または空 → `INVALID_MASK`（slot: mask）を返す。どのインターフェースも空なら最初のインターフェースで `NO_IP`。送信元 IP は、`selectRoute` が選んだ出口インターフェースの IP にする（8 章の NIC 2 枚に備える）。
3. `flow.to` が IP として不正なら `UNKNOWN_DESTINATION`（L7）。
4. 現在の機器のインターフェースに宛先 IP があれば到着（`event: 'deliver'`）。
5. 送信元以外で `forwarding` が偽の機器にパケットが来たら `HOST_UNREACHABLE`（L3）。
6. `selectRoute` のエラーはそのまま失敗にする（L3）。
7. 次の中継先（`nextHop ?? 宛先`）を、出口インターフェースのセグメントで `findHostsByIp` で探す。0 件 → `HOST_UNREACHABLE`（L2。中継先がゲートウェイなら slot はそのゲートウェイ）、2 件以上 → `IP_CONFLICT`（L3）。
8. ホップを記録して次の機器へ進む。16 ホップを超えたら `TTL_EXCEEDED`（L3）。
9. 到着したら、`icmp` は常に応答する。それ以外は宛先の `services` に `protocol` と `port ?? DEFAULT_PORTS[protocol]` が両方一致するものがなければ `PORT_CLOSED`（L4）。

`failure.at` は失敗した機器の ID。`trace` には失敗地点までのホップを含める。

- [ ] **Step 1: 失敗するテストを書く**

```ts
it('delivers between two PCs on one switch', ...)            // ok, trace.at(-1).event === 'deliver'
it('fails NO_IP with ip slot', ...)                          // failure: { reason:'NO_IP', at:'pc1', layer:'L3', slot:{device:'pc1',iface:'eth0',field:'ip'} }
it('fails INVALID_IP for 192.168.1.256', ...)
it('fails INVALID_MASK for 255.0.255.0', ...)
it('fails NO_GATEWAY when destination is in another subnet', ...)
it('fails HOST_UNREACHABLE at L2 when gateway is absent from segment', ...)
it('fails IP_CONFLICT when two hosts share the next-hop IP', ...)
it('forwards through a router between two LANs', ...)        // trace の機器: pc1 → r1 → pc2
it('fails TTL_EXCEEDED on a routing loop', ...)              // r1 と r2 が互いをゲートウェイに → 例外なく終了
it('fails PORT_CLOSED when http is not served', ...)         // layer 'L4'
it('uses DHCP-assigned address', ...)
```

- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run tests/sim/simulate.test.ts` / Expected: FAIL
- [ ] **Step 3: `simulate` を実装する**
- [ ] **Step 4: 成功を確認** — Run: `npx vitest run tests/sim` / Expected: PASS（Task 2〜5 のテストも含む）
- [ ] **Step 5: Commit** — `git commit -m "Add forward-path simulation with failure codes and trace"`

---

### Task 7: NAT、インターネット、復路

**Files:**
- Modify: `src/sim/simulate.ts`
- Test: `tests/sim/nat.test.ts`

**Interfaces:**
- Consumes/Produces: `simulate` のシグネチャは変えない。`Hop` の `direction` と `event: 'nat'` を使い始める

規則:
- ルーターに `nat` があり、パケットが `inside` のインターフェースから入って `outside` から出るとき、送信元 IP を `outside` の IP に書き換え（`event: 'nat'`）、対応を記録する。
- `kind: 'internet'` の機器は、送信元か宛先がプライベート IP のパケットを捨てる → `PRIVATE_IP_ON_INTERNET`（L3、at: internet）。
- 往路が到着したら、宛先から「書き換え後の送信元 IP」へ向けて復路を同じ手順で判定する（`direction: 'reply'`、ポート検査はしない）。NAT ルーターの `outside` に届いた復路は、記録した対応で宛先を元の IP に戻す（`event: 'nat'`）。
- 対応の記録がないのに NAT ルーターの `outside` の IP 宛てに来たパケット（外から内への新規の通信）は、`NAT_NO_MAPPING`（L3、at: そのルーター）。
- 復路の失敗は `direction: 'reply'` で返す。`ok` は往路と復路の両方が成功したときだけ `true`。

- [ ] **Step 1: 失敗するテストを書く**

```ts
// 家庭 LAN: pc1(192.168.1.10/24, gw .1) — r1(lan 192.168.1.1, wan 203.0.113.2, nat) — internet(203.0.113.1, 198.51.100.1) — server(198.51.100.10, gw 198.51.100.1, http)
it('reaches internet server through NAT and returns', ...)   // ok; request 側に event 'nat' のホップ; reply 側にも 'nat'
it('rewrites source to WAN address on the request', ...)     // nat ホップ以降の src === '203.0.113.2'
it('drops private source on internet without NAT', ...)      // r1 の nat を外す → PRIVATE_IP_ON_INTERNET, at 'internet'
it('blocks inbound new connection with NAT_NO_MAPPING', ...) // server → 203.0.113.2
it('reports reply-direction failure', ...)                   // server のゲートウェイを外す → failure.direction === 'reply', reason 'NO_GATEWAY'
```

- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run tests/sim/nat.test.ts` / Expected: FAIL
- [ ] **Step 3: NAT、インターネットの検査、復路を実装する**
- [ ] **Step 4: 成功を確認** — Run: `npx vitest run tests/sim` / Expected: PASS
- [ ] **Step 5: Commit** — `git commit -m "Add NAT, internet private-address drop and reply path"`

---

### Task 8: 侵入ツールの作用

**Files:**
- Create: `src/sim/tools.ts`
- Modify: `src/sim/index.ts`（再エクスポート）
- Test: `tests/sim/tools.test.ts`

**Interfaces:**
- Produces:
  - `pingScan(net: Network, from: string): string[]` — `from` の機器の各インターフェースのセグメントにいる、IP を持つ機器（自分とスイッチを除く）の IP を、数値の昇順で返す。DHCP 適用後の値を使う。`from` に IP がなくても結果を返す（L2 で届く範囲を調べる、という抽象化）
  - `applyFakeDhcp(net: Network, attacker: string, pool: { poolStart: string; poolEnd: string; mask: string }): Network` — 攻撃者の最初のインターフェースに `dhcpServer`（`fast: true`、`gateway` と `dns` は攻撃者自身の IP）を設定し、`forwarding: true` にする。攻撃者の転送先は、攻撃者自身のデフォルトゲートウェイ設定に従う

- [ ] **Step 1: 失敗するテストを書く**

```ts
it('pingScan lists hosts in the same segment sorted', ...)   // ['192.168.1.1','192.168.1.20']（自分は含まない）
it('pingScan ignores other segments', ...)
it('fake DHCP makes victim traffic pass through attacker', ...)
// 被害者 dhcp:true、正規 DHCP あり → applyFakeDhcp 後、被害者 → インターネットのサーバーの simulate の trace に 'attacker' が含まれ、ok === true
```

- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run tests/sim/tools.test.ts` / Expected: FAIL
- [ ] **Step 3: 実装する**
- [ ] **Step 4: 成功を確認** — Expected: PASS
- [ ] **Step 5: Commit** — `git commit -m "Add ping scan and fake DHCP tool effects"`

---

### Task 9: レベルのスキーマ、配置の適用、ゴール判定

**Files:**
- Create: `src/levels/schema.ts`, `src/levels/apply.ts`, `src/levels/goals.ts`
- Test: `tests/levels/apply.test.ts`, `tests/levels/goals.test.ts`

**Interfaces:**
- Consumes: `src/sim` の型、`simulate`、`applyFakeDhcp`
- Produces（`schema.ts` は zod スキーマ `LevelSchema` と `z.infer` による型をエクスポートする）:

```ts
export interface Card { id: string; kind: SlotField; value: string }                 // dhcp カードの value は 'on'
export type ToolKind = 'pingScan' | 'fakeDhcp';
export interface ToolCard { id: string; tool: ToolKind; cost: number; pool?: { poolStart: string; poolEnd: string; mask: string } }  // fakeDhcp は pool 必須（refine で検証）
export interface Placement { card: string; slot: SlotRef }
export interface ToolUse { tool: string /* ToolCard id */; by: string /* device id */ }
export interface Attempt { placements: Placement[]; tools: ToolUse[] }
export interface Goal { flow: Flow; expect: 'reach' | 'block'; via?: string }
export interface Hint { where: string; concept: string; action: string }            // i18n キー
export interface Level {
  id: string; chapter: number; mode: 'attack' | 'defense'; title: string;           // title は i18n キー
  network: Network; layout: Record<string, { x: number; y: number }>;
  lockedSlots: SlotRef[]; hand: Card[]; tools: ToolCard[]; energy?: number;
  goals: Goal[]; hints: Hint[]; par: number;
  solution: Attempt; misconceptions: Attempt[]; introducesTerms: string[];
}
```

- `apply.ts`:
  - `applyAttempt(level: Level, attempt: Attempt): Network` — 配置を順に適用し（同じスロットへの再配置は後勝ち）、そのあとツールを適用する。次の場合は `AttemptError`（`Error` の派生、`code` プロパティ付き）を投げる: `UNKNOWN_CARD`、`CARD_USED_TWICE`、`LOCKED_SLOT`、`KIND_MISMATCH`（カードの `kind` ≠ スロットの `field`）、`UNKNOWN_SLOT`（機器やインターフェースがない）、`UNKNOWN_TOOL`
  - `energyUsed(level: Level, attempt: Attempt): number`
  - `moveCount(attempt: Attempt): number` — `placements.length + tools.length`
- `goals.ts`:
  - `interface GoalResult { goal: Goal; result: SimResult; met: boolean }`
  - `evaluateGoals(net: Network, goals: Goal[]): GoalResult[]` — `reach` は `ok` かつ（`via` があれば往路のトレースに `via` が含まれる）、`block` は `!ok`
  - `isCleared(level: Level, attempt: Attempt): boolean` — すべてのゴールを満たし、`energy` があれば `energyUsed <= energy`。`AttemptError` のときは `false`

- [ ] **Step 1: 失敗するテストを書く**

```ts
it('applies ip and gateway cards to slots', ...)
it('throws LOCKED_SLOT / KIND_MISMATCH / CARD_USED_TWICE', ...) // expect(() => applyAttempt(...)).toThrow(expect.objectContaining({ code: 'LOCKED_SLOT' }))
it('dhcp card sets dhcp: true', ...)
it('LevelSchema rejects fakeDhcp tool without pool', ...)
it('reach goal with via requires attacker in trace', ...)
it('block goal is met when flow fails', ...)
it('isCleared is false when energy is exceeded', ...)
it('does not mutate the level network', ...)
```

- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run tests/levels` / Expected: FAIL
- [ ] **Step 3: 実装する**
- [ ] **Step 4: 成功を確認** — Expected: PASS
- [ ] **Step 5: Commit** — `git commit -m "Add level schema, attempt application and goal evaluation"`

---

### Task 10: 全レベルの自動検証とサンプルレベル

**Files:**
- Create: `src/levels/samples/ch1-01.ts`, `src/levels/samples/ch2-01.ts`, `src/levels/index.ts`
- Test: `tests/levels/all-levels.test.ts`

**Interfaces:**
- Consumes: `LevelSchema`、`applyAttempt`、`isCleared`、`moveCount`
- Produces: `levels: Level[]`（`src/levels/index.ts`）。計画 5 で本番のレベルに入れ替える

サンプルの内容:
- **ch1-01（防衛）**: `pc1`（192.168.1.10/24、固定）と `pc2`（IP とマスクが空）がスイッチにつながっている。手札は IP カード `192.168.1.20`、`192.168.2.20`、マスクカード `255.255.255.0`、`255.255.0.0`。ゴールは `pc1 → 192.168.1.20` の icmp が `reach`。正解は `192.168.1.20`＋`255.255.255.0`（par 2）。誤解パターン: `192.168.2.20`＋`255.255.255.0`。
  - 注: `255.255.0.0` との組み合わせは pc1 から見ると届く（pc1 のマスクは /24 で、宛先 .1.20 は同じサブネット）。これは別解として認める（design.md 8.3）。par は 2 のまま
- **ch2-01（防衛）**: Task 7 の家庭 LAN の構成で、`pc1` のゲートウェイが空。手札はゲートウェイカード `192.168.1.1`、`192.168.1.10`、`203.0.113.2`。ゴールは `pc1 → 198.51.100.10` の http が `reach`。正解 `192.168.1.1`（par 1）。誤解パターン: `192.168.1.10`（自分の IP）、`203.0.113.2`（サブネット外）。

- [ ] **Step 1: 失敗するテストを書く**

```ts
describe.each(levels.map(l => [l.id, l] as const))('level %s', (_id, level) => {
  it('matches LevelSchema', () => expect(LevelSchema.safeParse(level).success).toBe(true));
  it('has a unique id', ...);
  it('is not cleared initially', () => expect(isCleared(level, { placements: [], tools: [] })).toBe(false));
  it('is cleared by its solution', () => expect(isCleared(level, level.solution)).toBe(true));
  it('solution uses par moves', () => expect(moveCount(level.solution)).toBe(level.par));
  it('is not cleared by any misconception', () => level.misconceptions.forEach(m => expect(isCleared(level, m)).toBe(false)));
  it('layout covers every device', ...);
});
```

- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run tests/levels/all-levels.test.ts` / Expected: FAIL（`levels` がない）
- [ ] **Step 3: サンプルレベルと `src/levels/index.ts` を作る**
- [ ] **Step 4: 全体の確認** — Run: `npm test && npm run lint && npm run typecheck` / Expected: すべて成功
- [ ] **Step 5: Commit** — `git commit -m "Add level validation suite and two sample levels"`

---

## 完了条件

- `npm test`、`npm run lint`、`npm run typecheck`、`npm run build` がすべて成功し、GitHub Actions の CI も通る。
- `src/sim` と `src/levels` が React に依存していない（`grep -r "react" src/sim src/levels` が 0 件）。
- 次の計画（計画 2: 盤面と操作）を書く前に、この計画で決まった型（`Network`、`SlotRef`、`SimResult`、`Level`、`Attempt`）を確認する。
