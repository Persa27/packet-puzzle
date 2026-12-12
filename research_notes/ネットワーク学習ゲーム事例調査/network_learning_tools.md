# ネットワーク学習シミュレーター・アプリ・学習サイト事例調査（「Hello, Packet!」向けアイデア抽出）

調査日: 2026-12-12。Web 検索と公開ページの取得（約 18 回）をもとにした。Reddit 等の学習者の生の声は検索で直接取れなかったため、不満点は主に Cisco Community、App Store レビュー、解説記事からの間接情報になる。

---

## Q1. 本格シミュレーター（Cisco Packet Tracer / Filius / GNS3・EVE-NG / 教育用 Web シミュレーター）は、どう教え、どう可視化し、どう採点しているか

### Takeaway
Packet Tracer の「シミュレーションモード（PDU を 1 ステップずつ進める＋イベントリスト＋OSI 層ごとの詳細）」と「Activity Wizard（正解ネットワークとの差分で採点し、％と不正解項目を表示）」は、「Hello, Packet!」の「パケットが止まった場所で理由を出す」と「★評価」にそのまま対応する。ただし、イベントが多すぎる、採点で何がダメなのかわからないといった、初心者の詰まりどころも多い。

### Cited Findings
**Packet Tracer：シミュレーションモード**
- シミュレーションモードでは、PDU がネットワークを移動する様子とその状態を観察できる — [NetAcad PDF "Explore Network Functionality Using PDUs"](https://contenthub.netacad.com/legacy/I2PT/1.1/en/course/files/3.1.1.3%20Packet%20Tracer%20-%20Explore%20Network%20Functionality%20Using%20PDUs.pdf)
- Event List は PDU ごとに Visible（目アイコン）、Time、Last Device、At Device、Type、Info を記録する。操作は Play/Pause、速度スライダー、Capture/Forward（1 ステップ送り）、Back（巻き戻し）、Reset。Info をクリックすると OSI 層ごとの解析が見られ、Outbound PDU Details でヘッダーを確認できる。Edit Filters で表示するプロトコルを絞れる（非表示のパケットも実際には流れている） — [Packet Tracer Help: Simulation Mode](https://tutorials.ptnetacad.net/help/default/mode_simulation.htm)
- Event List の Info 列にある色付きの四角をクリックすると、PDU の詳細が開く — [NetAcad PDF](https://contenthub.netacad.com/legacy/I2PT/1.1/en/course/files/3.1.1.3%20Packet%20Tracer%20-%20Explore%20Network%20Functionality%20Using%20PDUs.pdf)
- 初心者の詰まりどころ：シミュレーションモードから戻し忘れてラボが壊れたように見える。フィルタを絞らないと Event List があふれる（STP や CDP などで）。STP の収束待ちでリンクがアンバーのままになり、Realtime に戻して待つ必要がある — [Cisco Community（検索要約）](https://community.cisco.com/t5/switching/cisco-packet-tracer-simulation-error/td-p/4903226)、[ITU Online](https://www.ituonline.com/tech-definitions/what-is-cisco-packet-tracer)
- よく勧められる使い方は「Realtime で構築し、Simulation で通信を検証する」 — [ITU Online](https://www.ituonline.com/?p=1230728)

**Packet Tracer：Activity Wizard と自動採点**
- Activity Wizard は、作者が「Answer Network（正解ネットワーク）」を定義し、学習者の .pka と照合して採点する。採点ツールの Activity Grader は別の拡張機能 — [Cisco Community](https://community.cisco.com/t5/cisco-software-discussions/where-is-the-activity-grader/m-p/4003519/highlight/true)、[O'Reilly: Creating Packet Tracer Assessments](https://oreilly.com/library/view/packet-tracer-network/9781782170426/ch11.html)
- 実行中は Completion が％で動的に表示される。「*」は接続テストが未採点で、Check Results ウィンドウで初めて採点されることを示す。Check Results の Assessment Items タブで項目ごとの正誤を確認でき、「Show Only Incorrect Items」で不正解だけに絞れる。100％ なら Completed Feedback、未完了なら Incomplete Feedback が出て、項目ごとのフィードバックも設定できる — [Packet Tracer Help: Running Activity Files](https://tutorials.ptnetacad.net/help/default/activityWizard_run.htm)
- 作者側は Answer Network、評価項目、タイマー、接続テスト、フィードバックを設定できる — [PT Training Materials（旧 5.x 資料）](https://www.sut.ru/doci/umu/disc/9847/pt_training_materials-advanced_09.04.04.pdf)
- 学習者の典型的な不満：「75％ から進まない」。原因は PC のサブネットマスクや IP がチェッカーに無効と判定されたことだったが、それが本人にはわからなかった — [Cisco Community "2.1.2 ... Says Incomplete"](https://community.cisco.com/t5/switching/2-1-2-packet-tracer-create-a-simple-network-says-incomplete/td-p/4578821)、[同スレッド "subnet mask status incorrect"](https://community.cisco.com/t5/cisco-software-discussions/subnet-mask-status-incorrect-2-1-2-packet-tracer-simple-network/td-p/4586837)。静的ルートを正しく認識しないという報告もある — [Cisco Community（PT 7.2 Activity Wizard not recognizing static）](https://community.cisco.com/t5/cisco-bug-discussions/cisco-packet-tracer-7-2-activity-wizard-not-recognizing-static/td-p/3712416)

**Filius / 教育用 Web シミュレーター**
- Filius はドイツ発の教育用 OSS シミュレーター（GPL v3）。仮想のデスクトップ、サーバー、スイッチ、ルーター、Ethernet と TCP/IP の詳細を扱う — [signpath.org](https://signpath.org/Filius)
- 高校教員向けの比較記事では Filius が推奨されている。理由は、操作が比較的簡単なわりに機能が多く、電子書籍や教材があること。一方でインストールが必要で、教材の一部はドイツ語。記事執筆時点の最新版は 1.41（2022-05）で、v2 が開発中 — [Brian Linkletter "Network simulators for high-school teachers"](https://brianlinkletter.com/2023/03/network-simulators-for-high-school-teachers/)
- 同じ記事によると、CS4G Netsim（Web）は学習者がパケットを自分で組み立てて送り、なりすまし、DoS、MITM を体験するシナリオ型の教材だが、シナリオは固定でメンテナンスも止まっている。Educational Network Simulator（ENS、15〜16 歳向け）はパケットの移動をアニメーションで見せ、静的ルート設定まで扱う。Code.org Internet Simulator は生徒 1 人が 1 台を担当するグループラボ形式 — [Brian Linkletter](https://brianlinkletter.com/2023/03/network-simulators-for-high-school-teachers/)
- Packet Tracer は初心者向け、GNS3 は上級者向けと位置づけられている — [arXiv Text2Net (2025)](https://arxiv.org/pdf/2502.15754)

### Inferences
- **借りたい要素①「イベントリスト＋1 ステップ送り＋巻き戻し」**：パケット君の旅を「ログ（どこから → どこへ、何層で何を判定したか）」として横に出し、各行をクリックするとその地点の判定理由（例：「宛先 192.168.2.5 は自分のサブネット 192.168.1.0/24 外 → デフォルトゲートウェイへ」）を開けるようにする。巻き戻しがあると原因と結果をつなげやすい。
- **借りたい要素②「OSI 層ごとの判定表示」**：止まった地点で「L2 OK / L3 NG（ゲートウェイ未設定）/ L4 未到達」のように層ごとの信号機を出すと、どの層の問題かを自然に学べる。
- **借りたい要素③「不正解項目のみ表示」**：★評価の画面で、どの評価項目を満たしていないかを一覧にする。
- **避けたい落とし穴**：Packet Tracer の「75％ で止まる。理由不明」問題。採点項目は必ず学習者が読める言葉で表示し、どのデバイスのどの設定かをハイライトする。また、STP や CDP などの背景トラフィックは見せない（Packet Tracer の Event List 氾濫の反省）。ゲーム内では「学習対象のプロトコルだけ」を流す。
- CS4G Netsim の「攻撃シナリオでパケットを組み立てる」は、本作の攻撃ステージ（偽 DHCP、偽 DNS、偽証明書）に近い先行例。シナリオ固定で拡張性がなかった点が失敗要因なので、本作はステージ定義をデータ駆動（JSON）にすべき。

### Gaps
- Packet Tracer で破棄されたパケットの見え方（赤い×アイコンなど）は、公式ヘルプのページに記述が見つからなかった（一般には PDU に×が付くことが知られているが、出典未確認）。
- GNS3 / EVE-NG / Kathará の詳細は今回は深掘りしていない。いずれも実機 OS イメージや Docker を動かすエミュレーターで、カジュアルゲームの参考になる点は少ないと判断した（Kathará に関する出典は未取得）。
- Filius v2 の 2026 年時点のリリース状況は未確認。

---

## Q2. サブネット練習サイト・ゲーム、ネットワーク系パズルゲーム（Steam / itch.io / モバイル）、ping・traceroute 可視化

### Takeaway
サブネット練習は「ランダム出題＋即時正誤＋難易度選択」のドリル型が主流。「ネットワーク設定の空欄を埋めて全機器をつなげ」という形式の 42 NetPractice が、本作の「カードをスロットに入れる」設計に最も近い。娯楽寄りのパズル（Tunnet、Subnet、Routing It）はトポロジー構築＋予算が主軸。トラブルシューティング系の Packet Hunter は IP 競合、DHCP、DNS など本作と同じ題材を扱う。

### Cited Findings
**サブネット練習**
- Cisco Subnet Game（2007 年、CCNA Prep Center）：小さなネットワークの簡単な問題から始まり、段階的に難しくなるレベル制 — [Cisco Newsroom](https://newsroom.cisco.com/c/r/newsroom/en/us/a/y2007/m03/cisco-launches-subnetting-game.html)、[Petri](https://petri.com/cisco-subnet-game/)
- Subnetting Challenge（itch.io）：IPv4、IPv6、2 進数、VLSM を扱うクイズ。即時フィードバックがあり、Easy/Medium/Hard から選べる — [itch.io](https://learnnetworking.itch.io/subnetting-challenge)
- Binary Blitz：2 進数とサブネットのミニゲーム集（CCNA/Network+ 向け） — [itch.io](https://geekshangout.itch.io/binary-blitz)
- Subnet Island：ランダムなホストとマスクの組を生成して質問する簡易ツール — [itch.io](https://chipper-deer-studio.itch.io/subnet-island)
- ZAP-Hosting の練習ページ：手順つきの解説で、解き方を段階的に見せる — [zap-hosting](https://zap-hosting.com/en/tools/network/subnetting-practice)。FlashGenius：無制限ドリル（3 段階）、計算機、チートシートの組み合わせ — [flashgenius](https://flashgenius.net/subnetting-practice)

**42 NetPractice（42 School の課題）**
- ブラウザ上の全 10 レベル。空欄になっている設定フィールドを埋め、「Check again」で検証し、合格すると「Next level」に進む — [GitHub ricardoreves/42-net-practice](https://github.com/ricardoreves/42-net-practice)
- 目的は「各レベルですべてのマシンをつなぐこと」。TCP/IP のアドレッシングの理解が必要 — [42 cursus guide](https://42-cursus.gitbook.io/guide/4-rank-04/netpractice)
- ルーティングテーブルは「宛先（CIDR）＋ネクストホップ」の 2 要素。default は 0.0.0.0/0。ルーターの各インターフェースの範囲は重なってはいけない。題材は IPv4、マスク、デフォルトゲートウェイ、ルーティングで、レベルごとに積み上がる — [GitHub 各種 NetPractice 解説（検索要約）](https://github.com/tblaase/Net_Practice)、[amaitou/netpractice](https://github.com/amaitou/netpractice)

**パズル・シミュレーションゲーム**
- Tunnet（Steam、2023-12-01）：地下施設でロボット技術者としてネットワークを敷設する。接続先が増えるとトポロジーを工夫してパケットを効率よく流す必要があり、障害のデバッグもある。Steam レビューは Very Positive（712 件中 94％ 好評） — [Steam](https://store.steampowered.com/app/2286390/Tunnet/)
- Subnet（itch.io）：各パケットが宛先アドレスを持ち、誤った宛先に届いたらレベル失敗。Tunnet に影響を受けている — [itch.io p5ina/subnet](https://p5ina.itch.io/subnet)
- Routing It：ルーター、スイッチ、AP、ケーブルを予算内で配置して動くネットワークを作るブラウザゲーム — [itch.io](https://singular-programmer.itch.io/routing-it)
- PacketStorm（Steam）：AI として ISP を作る — [Steam](https://store.steampowered.com/app/1011470)
- Packet Hunter（iOS、無料、4.5/5・20 件）：IP 競合、DHCP サーバーの誤設定、DNS 障害、不正デバイスなどを、ターミナル風 UI で診断するパズル。ワールド制（Security World、Help Desk World を追加）と実績がある。不満点は「正しい解答が再起動するまで受理されない」と端末の発熱 — [App Store](https://apps.apple.com/app/id6739217678)
- Hacking Puzzle（日本の Gikenkobo、iOS 有料）：プレイヤーがハッカーになってネットワークパズルを解く — [App Store](https://apps.apple.com/us/app/hacking-puzzle/id6451482794)

**ping / traceroute 可視化**
- 3D Public Internet Explorer：デバイスがクリックでき、Ping、DNS Lookup、HTTP/HTTPS、Traceroute をホップごとにアニメーションで見せる学習用シミュレーター — [engineersuniverse.com](https://engineersuniverse.com/webapps/internet-3d-explorer)

### Inferences
- **NetPractice 型の「空欄スロット＋Check」**は本作のカード差し込みとほぼ同じ構造で、10 レベルで IP → マスク → GW → ルーティングと積み上げる構成は、本作序盤の難易度曲線の参考になる。ただし NetPractice は採点が合否だけで、どこが悪いかの説明が薄い（42 生が多数の解説リポジトリを書いている事実がそれを示唆する）。本作では「パケットが止まった地点の説明」でこの穴を埋めることが差別化になる。
- **Subnet（itch.io）の「誤配送＝即失敗」**ルールは、攻撃ステージの逆ルール（偽 DNS で誤配送させたら攻撃成功）に転用できる。
- **Routing It / Tunnet の「予算」**は、本作の攻撃ステージのエネルギー予算と同じ設計。★評価を「使ったコスト」に連動させる（★3 = 最小エネルギー）と、総当たりを防いで理解を促せる。
- **サブネットのドリル**は本編とは別に「デイリー練習」「ミニゲーム（2 進数早押し）」として用意すると、本編の計算負荷を下げられる。手順つき解説（ZAP-Hosting 型）を用語集からリンクする。
- Packet Hunter の「正解なのに受理されない」は、教育ゲームでは致命的に信頼を失う。判定ロジックは「状態（到達性）ベース」にし、文字列の完全一致に頼らない（例：同じサブネットの別 IP も正解として扱う）。

### Gaps
- subnettingpractice.com、subnetting.net の現行内容は取得していない。
- ネットワーク系モバイルアプリの学習効果や離脱率に関する定量データは見つからなかった。

---

## Q3. 日本の学習リソース（Ping-t、3 分間ネットワーク基礎講座、ネスペ・基本情報系、日本のゲーム・アプリ）

### Takeaway
日本の定番は「会話形式の入門読み物（3 分間ネットワーキング）」と「資格対策の大量問題演習＋コミュニティ（Ping-t）」の 2 系統。ネットワークを遊んで学ぶ日本語のカジュアルゲームはほぼ見当たらず、空白地帯になっている。

### Cited Findings
- 「3 分間ネットワーキング」は Web 連載が書籍化されたもので、初心者には難しいネットワークの仕組みを会話形式の講座で解説する — [gihyo.jp（2008）](https://gihyo.jp/book/pickup/2008/0003)
- Ping-t：CCNA/CCNP などの学習サイト。登録すると無料で CCNA 問題集（600 問以上）が使え、掲示板での助け合い機能があり、途中で挫折しにくい — [Scrapbox LICT: Ping-t](https://scrapbox.io/LICT/Ping-t)
- CCNA 合格体験記（2025-12）：初回はコマンド問題を対策せずに不合格になった。出題 6 分野の中には自動化とプログラマビリティも含まれる — [SoftBank ビジネスブログ](https://www.softbank.jp/biz/blog/cloud-technology/articles/202512/ccna-exam/)
- @IT「リトライ! 触って学ぶ TCP/IP」：ツールで実際に手を動かし、目で見ながら TCP/IP を理解する連載 — [@IT](https://atmarkit.itmedia.co.jp/ait/articles/1507/31/news004.html)
- Zenn：「概念はわかるが実態がぼんやりする」という動機から、Scapy で ping、キャプチャ、traceroute、ARP スキャンを試す記事 — [Zenn](https://zenn.dev/yo__shi/articles/5f64caadce7a0d)
- 日本語の「ネットワーク × ゲーム × パケット」の初心者向け教材は、検索では見つからなかった（検索ツールの要約による） — [検索結果: Zenn / inflearn / @IT](https://zenn.dev/yo__shi/articles/5f64caadce7a0d)
- Gikenkobo の「Hacking Puzzle」は数少ない日本の開発元によるハッカー題材のパズル — [App Store](https://apps.apple.com/us/app/hacking-puzzle/id6451482794)

### Inferences
- **会話形式（3 分間ネットワーキング）**は日本の初学者になじみがある。本作のストーリー（先輩ハッカーと新人の対話、のちのホワイトハッカーの師匠）でステージ前後に短い掛け合いを入れ、そのまま用語集に飛べるようにするとよい。
- **Ping-t 型の「問題演習＋掲示板」**から借りるなら、ステージごとの「みんなの解法（★3 の解法を共有）」や「ヒント掲示板」が考えられる（ただし MVP 外）。
- 「概念はわかるが実態がぼんやりする」という声（Zenn）は、本作の存在意義そのもの。パケットが動くことで実態を見せる、という訴求文句に使える。
- 対象読者の日本の IT 学生や新人は、基本情報、CCNA、ネスペを受験することが多い。用語集やステージに「基本情報で出る」「CCNA 範囲」のタグを付けると、学習動機につながる。

### Gaps
- 「ネットワークエンジニアとして」（network.yamahas.com 系の解説サイト）、ネスペ対策サイト（ネスペ過去問道場など）の具体的な構成は今回取得していない。
- Ping-t の 2026 年時点の料金や機能は未確認。
- 日本の教育用ネットワークゲーム（大学や高専の研究事例）は検索でヒットしなかった。CiNii や J-STAGE で追加調査の余地がある。

---

## Q4. カジュアル・ゲーミフィケーション、インタラクティブ解説（TLS、DNS 漫画、Interland など）

### Takeaway
解説系の名作は「実物（実際のバイト列や実際のサーバーの役割）を、キャラクターや段階分けで噛み砕く」点が共通している。TLS は The Illustrated TLS Connection の「実データを 1 フィールドずつ注釈」、DNS は DNSimple の漫画の「リゾルバが旅をする擬人化」が、本作のパケット君や証明書ステージに直接使える型になる。

### Cited Findings
- The Illustrated TLS 1.3 Connection：1 回の TLS 1.3 セッションを通信順（ClientHello → ServerHello → 鍵導出 → Certificate → CertificateVerify → Finished → ping/pong）に区切り、各セクションで実際の 16 進バイト列をフィールドごとにラベル付けして解説する。「Open All」、コード表示、openssl などのコマンドで値を再計算でき、「なぜ version が TLS 1.0 に見えるのか（ミドルボックス対策）」のように設計理由も添える — [tls13.xargs.org](https://tls13.xargs.org/)（リポジトリは [github.com/syncsynchalt/illustrated-tls13](https://github.com/syncsynchalt/illustrated-tls13)）
- How DNS Works（DNSimple）：2015 年 7 月に週刊連載として開始。目的は「人々が知らずに毎日 DNS を使っていることを示す」「専門用語なしで説明する」。リゾルバがルートに尋ね、権威サーバーを探す旅をキャラクターで描く。コミュニティ翻訳があり、HTTPS の漫画やアニメ動画もある — [DNSimple blog](https://blog.dnsimple.com/2016/09/how-dns-works/)、[howdns.works translate](https://howdns.works/translate)、[dnsimple.com/comics](https://dnsimple.com/comics)
- Wizard Zines（Julia Evans）の DNS 漫画：「cast of characters」（登場人物紹介）、「life of a dns query」「resolvers can lie」「dns packet」など、1 概念を 1 ページで扱う — [wizardzines: cast of characters](https://wizardzines.com/comics/cast-of-characters)、[life of a dns query](https://wizardzines.com/comics/life-of-a-dns-query/)、[resolvers can lie](https://wizardzines.com/comics/resolvers-can-lie)
- Google Interland（Be Internet Awesome）：4 つのテーマのランドがカリキュラムの 5 つの柱に対応し、スコアと進捗バー、時間制限つきの設問がある。完全無料で課金や解放要素はなく、ブラウザやモバイルで動く。North Kingdom が制作し、ISTE の Seal of Alignment を取得 — [Be Internet Awesome educators](https://beinternetawesome.withgoogle.com/en_us/educators)、[EdTech Magazine](https://edtechmagazine.com/k12/article/2017/07/google-partners-iste-and-others-create-digital-citizenship-game)、[North Alliance](https://thenorthalliance.com/our-work/interland)
- Interland の学習効果に関する独立した評価は検索では見つからず、情報の多くは Google と制作会社による — [Medium game critique](https://medium.com/@yiweiwan/game-critique-interland-be-internet-awesome-f9d851e584a0)（参考）
- Cloudflare Learning Center の「How does the Internet work?」は日本語版もある静的解説で、ルーターがパケットを独立に処理するといった基礎を扱う — [Cloudflare（日本語）](https://www.cloudflare.com/ja-jp/learning/network-layer/how-does-the-internet-work/)

### Inferences
- **TLS・証明書ステージ**：Illustrated TLS の「実データを分解する」手法を簡略化し、証明書カードを「発行者 / 主体（CN/SAN）/ 有効期限 / 署名」の 4 フィールドに分けて見せる。偽証明書攻撃では「どのフィールドで検証が落ちたか」をパケット君が指さす。企業プロキシ（TLS インスペクション）ステージでは「社内ルート CA が信頼ストアに入っているから通る」ことを、信頼チェーンのはしごで見せる。
- **DNS ステージ**：DNSimple の漫画のように、リゾルバをキャラクター化し、ルート → TLD → 権威と「尋ね歩く」アニメーションにする。Wizard Zines の「resolvers can lie」は、偽 DNS 攻撃ステージの導入ネタとしてそのまま使える。
- **キャスト紹介**：Wizard Zines の「cast of characters」に倣い、ルーター、DHCP サーバー、DNS、FW、プロキシを擬人化した「登場人物図鑑」を用語集と兼ねると、カジュアル層が入りやすい。
- **Interland から**：テーマごとのワールドと 5 つの柱のような明確な学習目標の対応表、完全無料でロックなし。教員向けの指導案を同梱すると、学校の授業に採用されやすい。

### Gaps
- ciechanow.ski にはネットワーク（TCP/IP）の記事は確認できなかった（未検証）。
- 「How HTTPS works」漫画（DNSimple）の内容は取得していない。
- NetLogo のネットワーク系モデルは今回未調査。

---

## Q5. 「なぜパケットが失敗したか」の見せ方と採点方法の比較まとめ（設計提言を含む）

### Takeaway
既存ツールは「詳細すぎる生ログ（Packet Tracer）」か「合否だけ（NetPractice、ドリル系）」に二極化している。その中間、つまり「止まった地点＋層＋設定項目＋平易な理由」を 1 画面で示す設計が、本作の最大の差別化点になる。

### Cited Findings
- Packet Tracer：Event List と PDU 詳細（OSI 層別）で、どこで何が起きたかを追える。ただしフィルタを絞らないと氾濫する — [PT Help Simulation Mode](https://tutorials.ptnetacad.net/help/default/mode_simulation.htm)、[Cisco Community](https://community.cisco.com/t5/switching/cisco-packet-tracer-simulation-error/td-p/4903226)
- Packet Tracer の採点：完了率％、不正解項目の一覧、完了時と未完了時のフィードバック文、項目ごとのフィードバック — [PT Help Running Activity Files](https://tutorials.ptnetacad.net/help/default/activityWizard_run.htm)。ただし判定理由がわからず詰まる事例がある — [Cisco Community](https://community.cisco.com/t5/switching/2-1-2-packet-tracer-create-a-simple-network-says-incomplete/td-p/4578821)
- NetPractice：「Check again」による合否判定のみで、次レベルへ進む — [GitHub](https://github.com/ricardoreves/42-net-practice)
- サブネット系ドリル：即時正誤と難易度選択 — [Subnetting Challenge](https://learnnetworking.itch.io/subnetting-challenge)。手順つき解説 — [zap-hosting](https://zap-hosting.com/en/tools/network/subnetting-practice)
- Subnet（itch.io）：誤配送で即失敗 — [itch.io](https://p5ina.itch.io/subnet)
- Packet Hunter：正解が受理されない不具合がレビューで不満点になっている — [App Store](https://apps.apple.com/app/id6739217678)

### Inferences（「Hello, Packet!」への具体提案）
1. **失敗表示の 4 点セット**：パケット君が止まった地点で、①デバイス名、②層（L2/L3/L4/L7）、③原因となったスロット（赤く点滅）、④平易な一文（「宛先は別のネットワーク。でもゲートウェイのカードが空っぽ！」）を出す。詳細を見たい人向けに、Packet Tracer 風のイベントログを折りたたみで用意する。
2. **段階ヒント**：1 回目の失敗では層だけ、2 回目でデバイス、3 回目でスロットを示す。ヒントを使うと★が減る（★3 の条件は「ヒントなし・最小エネルギー・最小試行」など、評価項目を Packet Tracer の Assessment Items のように明示する）。
3. **判定は到達性ベース**：正解の設定値との文字列一致ではなく、シミュレーションして通れば正解とする。別解も許容し、Packet Hunter や Packet Tracer の「正しいのに通らない」問題を避ける。
4. **ステップ実行と巻き戻し**：Packet Tracer の Capture/Forward/Back を、「1 ホップ進む / 戻る / 倍速」として子ども向けにも使える UI にする。
5. **背景ノイズを出さない**：学習対象のプロトコル（ARP、DHCP、DNS、TCP など）だけを可視化し、STP や CDP のような雑音は出さない。
6. **ステージ構成**：NetPractice の 10 レベル（IP → マスク → GW → ルーティング）を参考に、本作では各章を「防御ステージ 3 つ → 攻撃ステージ 1 つ → 振り返り」の型にする。攻撃ステージは CS4G Netsim（なりすまし、MITM）の発想を、Routing It や Tunnet 型の予算制約と組み合わせる。
7. **解説の擬人化**：DNS リゾルバの旅（DNSimple）、登場人物図鑑（Wizard Zines）、証明書のフィールド分解（Illustrated TLS）を、用語集とステージ説明に流用する。
8. **データ駆動のシナリオ**：CS4G Netsim がシナリオ固定で発展しなかった反省から、ステージを JSON で定義し、教員やコミュニティが追加できる余地を残す（Packet Tracer の Activity Wizard の「Answer Network＋評価項目＋フィードバック文」の構造をスキーマの参考にする）。

### Gaps
- 各ツールで「失敗理由の表示」が学習効果にどう影響するかの実証研究は見つからなかった。
- Reddit（r/ccna、r/networking）の学習者の生の声は、今回の検索では直接取得できなかった。
