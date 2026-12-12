# 教育パズルゲーム／ゲーミフィケーション学習アプリの設計パターン調査（"Hello, Packet!" 向け）

調査日: 2026-12-12。対象: Zachtronics 系、Human Resource Machine、Portal、The Witness、NandGame、Flexbox Froggy / CSS Diner、Learn Git Branching、Duolingo、Brilliant、Nicky Case、学術研究（ゲーム学習メタ分析、Productive Failure、認知負荷／熟達化反転効果、chocolate-covered broccoli）。
注意: 各ゲーム開発者の一次資料（GDC 講演本体など）は検索で直接取得できなかったものが多い。出典の質は各項目に記載。

---

## Q1. 文字に頼らず教える：1 レベル 1 概念、「教えるレベル」と「試すレベル」

### Takeaway
Portal / The Witness / NandGame に共通するのは「新ルールを 1 つだけ隔離して見せる → それしか解き方がない単純な部屋で使わせる → ひねる → 既知ルールと組み合わせる」というカリキュラム構造。パズル自体がチュートリアルになっており、説明文はなくても解ける（＝ Hello, Packet! の「説明を飛ばしても直感で解ける」目標と一致）。

### Cited Findings
- Portal 2 の分析では、繰り返し現れる構造を「Introduce → Confirm → Twist → Combine → Mastery」と整理。新ルール 1 つを視覚的に隔離し、単純なチェンバーでそのルールの使用を強制する — [Game Developer: Analysis of game concepts and player learning in Portal](https://gamedeveloper.com/design/analysis-of-game-concepts-and-player-learning-in-portal)（ファンによる分析記事。Valve 公式ではない）
- Portal 2 は新メカニクスを既存の「ポータルのモデル」に積み重ねる（置き換えない）。また「どこを見るか」は伝えるが「何を考えるか」は直接指示しない — 同上
- Valve の開発者コメンタリー: 各ゲームプレイ概念を非常に意図的に導入・訓練した。初期版ではプレイヤーが何が起きているか理解しないまま序盤を通過できてしまっていた（＝「偶然クリア」を潰す必要） — [Portal developer commentary (Portal Wiki)](https://theportalwiki.com/wiki/Portal_developer_commentary)
- The Witness には独立したチュートリアルがなく、パズル自体が唯一のチュートリアル。ある規則のパズルは、島の別の場所でより単純な例を解いていないと解くのが困難 — [Game Developer: The Witness modeling epiphany](https://gamedeveloper.com/design/-i-the-witness-i-modeling-epiphany) / [Engadget: The Witness and the joy of intuition](https://www.engadget.com/2014-06-12-the-witness-and-the-joy-of-intuition.html)
- Jonathan Blow（IndieCade 講演の報道）: 良いパズルは「状況を作り、その状況の"真実"を見極め、それを使う」 — [Game Developer: IndieCade: Inside Jonathan Blow's puzzle design process](https://gamedeveloper.com/design/indiecade-inside-jonathan-blow-s-puzzle-design-process)（二次報道）
- NandGame: NAND ゲート 1 個から NOT/AND/OR → 加算器 → ラッチ → レジスタ → メモリ → ALU → CPU と積み上げ。各レベルで仕様を満たす部品を作ると、それが次レベルの部品パレットに加わる — [Thinky Games: NandGame](https://thinkygames.com/games/nandgame/) / [Hackster: Learn How to Build a Simple CPU with Nand Game](https://blog.hackster.io/learn-how-to-build-a-simple-cpu-with-nand-game-8a584db1db93)
- 一方 NandGame では最初のレベルで詰まる報告も HN にある（序盤の傾斜が急） — [Kotaku / HN 言及まとめ](https://kotaku.com/games/nand2)、[HN スレッド](https://hn.svelte.dev/item/49108571)
- Nicky Case の手法: 「問いから始める」「抽象のはしごを登る（具体的体験 → 徐々に抽象へ）」「"AND THEN" ではなく "BUT / THEREFORE" で概念をつなぐ」「最後は問い＋サンドボックスで終える」「説明より先に遊ばせる。後のすべてを支える最初の体験を選ぶ」 — [Nicky Case: How I make an explorable explanation](https://blog.ncase.me/how-i-make-an-explorable-explanation/)
- Nicky Case は、前提知識のない内容に迷い込まないよう明示／暗黙の「ゲーティング」を提案 — [Nicky Case: Explorable Explanations](https://blog.ncase.me/explorable-explanations)
- Brilliant: 手順を示す前に問題を出す（最初の試行が説明に目的を与え、既有知識を表面化させる）。「action first, theory later」 — [Brilliant: How Brilliant teaches math](https://brilliant.org/resources/choosing-brilliant/how-brilliant-teaches-math/) / [Brilliant blog: Solving equations](https://blog.brilliant.org/solving-equations/)（自社資料）

### Inferences
- Hello, Packet! では各チャプターを「導入（その概念のカード 1 枚だけで解ける部屋）→ 確認（ダミーカードを 1 枚混ぜる）→ ひねり（同じ概念の別の使い方：例 デフォルトゲートウェイが"別サブネット宛だけ"に効く）→ 組み合わせ（既習の IP/サブネットと）→ 卒業試験」の 5 段に揃えると設計とレビューが楽になる。
- NandGame 式の「作った部品が次の道具になる」は、ネットワークでは「前章で設定したルーター／DHCP サーバーが次章の初期配置として残る」「習得したカードが手札に恒久追加される」で再現できる。
- Portal の「偶然クリア潰し」は重要: 教えるレベルでは、誤った理解（例：ゲートウェイに自分の IP を入れる）でもクリアできてしまう配置を playtest で検出し、解が 1 系統に絞られるよう盤面を制約する。
- Case の BUT/THEREFORE 構造はチャプター順の設計に流用可能: 「同じ LAN なら届く。BUT 隣の LAN には届かない。THEREFORE ゲートウェイ。BUT プライベート IP はインターネットで通らない。THEREFORE NAT …」というストーリーラインでチャプターを並べる。

### Gaps
- Portal / The Witness の公式 GDC 講演本体（Kim Swift/Erik Wolpaw、Blow の GDC Europe 講演）は今回取得できず、二次資料経由。
- Turing Complete・MHRD・Lightbot・Robot Turtles・Cargo-Bot・Baba Is You の進行設計についての信頼できる一次資料は今回見つからなかった。

---

## Q2. フィードバックと失敗の可視化

### Takeaway
「失敗した瞬間の状態」を見せ、時間を巻き戻して確認・修正できることが核。Zachtronics の新作 Kaizen はタイムラインのスクラブ＆任意時点編集で「失敗後に機械の状態を記憶しなくていい」ようにした。Hello, Packet! の「パケットが失敗地点で止まって説明」はこの系譜に沿っており、巻き戻し／ステップ実行を足すとさらに強くなる。

### Cited Findings
- Zach Barth: Kaizen ではタイムラインをスクラブし任意時点で編集でき、失敗後にマシンの状態を覚えておく必要がない — [Software Engineering Daily: Zachtronics (SED1884 transcript)](https://softwareengineeringdaily.com/wp-content/uploads/2025/12/SED1884-Zachtronics.txt)
- Brilliant は「即時でカスタムなフィードバック」を掲げ、動画なしの短いレッスンで構成 — [Brilliant: How Brilliant teaches math](https://brilliant.org/resources/choosing-brilliant/how-brilliant-teaches-math/)（自社資料）
- 熟達化反転効果: シミュレーション環境で、フィードバックがある学習者には役立ち別の学習者には害になる、という報告がある（既有知識による） — [Kalyuga 2007, Educational Psychology Review](https://link.springer.com/article/10.1007%2Fs10648-007-9054-3)
- Learn Git Branching はコマンドの結果をコミットツリーの可視化で即時に見せ、ゴール状態のツリーと比較させる（Level Builder で開始ツリーとゴールを定義） — [Learn Git Branching Level Builder docs (mintlify mirror)](https://www.mintlify.com/pcottle/learnGitBranching/features/level-builder)

### Inferences
- 失敗表示は 3 層に: (1) 視覚（パケットが止まる・弾かれる・赤く点滅する場所）、(2) 1 行の現象説明（「192.168.2.5 は同じネットワークにいないので、ゲートウェイに渡そうとしたが未設定」）、(3) 用語集リンク。上級者は (1) だけで理解できる＝熟達化反転への対応。
- 「パケットの視点で 1 ホップずつステップ実行」「失敗直前に巻き戻す」ボタンを入れると、Kaizen 的な記憶負荷の削減になる。各ホップでパケットのヘッダ（送信元/宛先 IP・ポート）が NAT 等で書き換わる様子を見せると、NAT・プロキシ・TLS の概念が文字なしで伝わる。
- 成功時も「なぜ成功したか」を短く可視化（経路ハイライト）しないと、試行錯誤による偶然クリアが学習につながらない。

### Gaps
- 失敗アニメーションの具体的な効果（学習成果）を比較した研究は今回見つからなかった。

---

## Q3. 最適化・スコア指標（Zachtronics ヒストグラム等）

### Takeaway
Zachtronics は「まず動く解 → 二次指標（コスト・サイクル・面積など）で最適化」の二段構えで、グローバルランキングの代わりに分布ヒストグラムを採用。報酬は与えず内発的動機に任せた。HRM は「命令数（サイズ）」「実行ステップ数（スピード）」の目標値（パー）を設定。Hello, Packet! の「最少手数」星はこれに相当するが、複数指標とヒストグラムで多様な最適化を許すと深みが出る。

### Cited Findings
- Zach Barth: SpaceChem 後、リーダーボードの代わりにヒストグラムに切り替えた。グローバルリーダーボードは「garbage」、フレンドリーダーボードは「great」（不正が開発者ではなく友人間の問題になる） — [SED1884 transcript](https://softwareengineeringdaily.com/wp-content/uploads/2025/12/SED1884-Zachtronics.txt)
- 同: 速度・サイズ・命令数などの指標で異なる最適化ができること自体がゲームプレイの一部。ただし近年は以前ほど効果的でないように感じる、とも — 同上
- 同: Zachlike は「どのパズルにも膨大な数の解がある」。まず動く解を見つけ、その後二次指標を最適化 — 同上
- Opus Magnum の主要指標はコスト・サイクル・面積。ヒストグラムで数値化できない第 3 の最適化として「美しさ」もゲームが奨励している — [PC Gamer: Perfectly solving Opus Magnum's puzzles is impossible](https://www.pcgamer.com/perfectly-solving-opus-magnums-puzzles-is-impossible-but-thats-ok)
- 開発陣は最適化にゲーム内報酬を意図的に与えない。そのため最適化するプレイヤーは内発的に動機づけられている — [Game Developer: Road to the IGF: Zachtronics' Opus Magnum](https://gamedeveloper.com/business/road-to-the-igf-zachtronics-i-opus-magnum-i-)
- Opus Magnum はクリア時に GIF 書き出しボタンを表示し、共有が拡散の主要因になった — [Game Developer: How Zachtronics makes personality-filled puzzlers like Opus Magnum](https://gamedeveloper.com/design/how-zachtronics-makes-personality-filled-puzzlers-like-i-opus-magnum-i-)
- Human Resource Machine: サイズ（命令数）とスピード（ステップ数）がパー以下なら「最適化済み」と判定 — [GitHub: human-resource-machine-solutions](https://github.com/wdhif/human-resource-machine-solutions)（コミュニティリポジトリ）
- HRM の Kyle Gabler: コンピュータ設計の判断はほぼすべて「プレイヤーにとってより単純・直感的になるか」で評価 — [Game Developer: Why a World of Goo dev made a puzzle game about programming humans](https://gamedeveloper.com/design/why-a-i-world-of-goo-i-dev-made-a-puzzle-game-about-programming-humans)

### Inferences
- 星 3（クリア / ヒントなし / 最少手数）のうち「最少手数」は HRM 型のパー方式が適切。加えて、クリア後に「使ったカード数」「エネルギー消費」「経路のホップ数」の 2〜3 指標ヒストグラムを任意表示すると、上級者向けのやり込みになる（初心者には非表示でも可）。
- 「ヒントなし」を星条件にすると、ヒント使用をためらい詰まりやすい副作用がある（Q4 参照）。星は「クリア」「パー達成」の 2 系統＋「ヒントなし」は別バッジにする案も検討。
- Barth の「グローバルは garbage、フレンドは great」は、学校・研修での「クラス内／同期内ランキング」設計に直接応用できる。
- GIF/画像共有ボタン（パケットが通る経路アニメ）は SNS 拡散に効く低コスト施策。

### Gaps
- Zachtronics の PDF マニュアル（TIS-100、Shenzhen I/O、Exapunks のジン）設計意図についての一次資料は今回取得できなかった。
- ヒストグラムが学習成果に与える影響の研究は見当たらない。

---

## Q4. ヒントシステム

### Takeaway
良いヒントは「任意・段階的・状態認識」。レイトン式の 3 段階ヒント（コスト付き）、一定回数の失敗後に控えめに出す方式、そして「同じヒントが半数以上で必要になるパズルは作り直す」という指標が実用的。

### Cited Findings
- 良いパズルヒントは任意で段階的に強くなり、答えを渡さずに導く — [Bugnet: How to design a hint system for puzzles](https://bugnet.io/blog/how-to-design-a-hint-system-for-puzzles)
- レイトン教授: 各パズルに段階的に強くなる 3 つのヒント、各 1 コイン。ヒント使用がプレイヤーの選ぶトレードオフになる — 同上
- 一定回数失敗後にヒントを出し始める作り — [TV Tropes: Hint System](https://tvtropes.org/pmwiki/pmwiki.php/Main/HintSystem)
- パズルの状態を追跡してヒントを正確に保ち、経過時間以外の手がかりで「詰まり」を推定すべき — [Game Developer: How and why to write low-spoiler hints for adventure games](https://gamedeveloper.com/design/how-and-why-to-write-low-spoiler-hints-for-adventure-games-)
- パズルゲーム「Okay?」の事例: 5 回失敗をトリガーにヒント表示、ヒント UI は視覚的に控えめ — [Contra: Designing gentle guidance for frustrated players](https://contra.com/p/LXFPlXsr-okay-designing-gentle-guidance-for-frustrated-players)
- 脱出ゲーム設計の目安: あるパズルで同じヒントが 50% 以上必要なら、そのパズルを改善すべき — [Room Escape Artist: Escape room hint systems](https://roomescapeartist.com/2019/10/24/escape-room-hint-systems/)
- Brilliant: ガイド付き発見は「当て推量に放置すること」ではない。対応コースではプレイヤーの試行を見る AI チューター（Koji）を用意 — [Brilliant: How Brilliant teaches math](https://brilliant.org/resources/choosing-brilliant/how-brilliant-teaches-math/)

### Inferences
- Hello, Packet! 推奨の 3 段ヒント: (1) どこを見るか（失敗地点の機器を光らせる）、(2) どの概念か（「サブネットマスクを比べてみよう」＋用語集リンク）、(3) 具体的な操作（「PC-B のゲートウェイ欄に R1 の LAN 側 IP カードを」）。シミュレーションが失敗地点と原因を持っているので、状態認識ヒントは比較的容易に実装可能。
- 失敗 2〜3 回でヒントボタンをそっと点灯、強制表示はしない。
- テレメトリで「ヒント段階 3 まで使われた率」を各レベルで集計し、50% 超は作り直し候補とする。
- 学習目的では、ヒント 3 段目は答えの提示＋「なぜ」を付ける worked example 化が有効（Q8 の worked example 効果）。

### Gaps
- Baba Is You・Stephen's Sausage Roll・The Witness など「ヒントなし」を貫くゲームの設計意図の一次資料は今回見つからなかった。

---

## Q5. 難易度曲線

### Takeaway
「パズルが難しくても物語は先に進む」アクセシビリティ設計（Zachtronics）、新規層向けの「最も取っつきやすい Zachlike」としての Kaizen、そして既有知識に応じて支援を減らす熟達化反転効果が指針。序盤の急な壁（NandGame の 1 面詰まり）は避ける。

### Cited Findings
- Opus Magnum: パズル間の短い文章が、スキルに関係なくプレイヤーを前に進ませ、機械を作る理由の文脈を与える — [Game Developer: How Zachtronics makes personality-filled puzzlers](https://gamedeveloper.com/design/how-zachtronics-makes-personality-filled-puzzlers-like-i-opus-magnum-i-)
- Kaizen は「最も取っつきやすい Zachtronics 風パズル」を求められて作られ、他の Zachtronics 作品のチュートリアル的存在。一方で古参ファンには短く簡単すぎるとの声 — [SED1884 transcript](https://softwareengineeringdaily.com/wp-content/uploads/2025/12/SED1884-Zachtronics.txt)
- 熟達化反転効果: 学習者の知識が増えると最適な指導法が逆転する。設計上の含意は、熟達に応じて指導法を調整すること — [Kalyuga 2007](https://www.uky.edu/~gmswan3/EDC608/Kalyuga2007_Article_ExpertiseReversalEffectAndItsI.pdf)
- 既有知識の低い学生は worked example から最も学び、高い学生は議論を組み立てることから利益を得る（Leppink ら 2012、統計学） — [Springer: s10734-011-9476-1](https://link.springer.com/article/10.1007/s10734-011-9476-1)
- Kalyuga 2012: 探索的学習環境を熟達化反転効果の一例として論じる（開かれた環境は経験者向き） — [ERIC EJ1258248 等の検索結果より](https://eric.ed.gov/?id=EJ1258248)（全文未確認）

### Inferences
- 対象が「IT 学生・新人・初心者」と幅広いので、章頭に「スキップ判定テスト（その章の卒業試験だけ先に解ける）」を置き、解ければ章を飛ばせるようにすると熟達者の退屈を防げる（Khan のマスタリー的発想）。
- 逐次アンロックは基本としつつ、各章で「次章を開く必要数」を全レベルではなく N-1 などにして、1 問で詰まって全体が止まる事態を防ぐ（"one stuck puzzle blocks everything" 対策）。
- 本編は易しめ・短めに、やり込み（最適化・ボーナス面）で上級者を引き留める Kaizen/Zachtronics 型の二層構造。

### Gaps
- 章アンロック方式（完全逐次 vs 部分逐次）の比較データは見つからなかった。

---

## Q6. サンドボックス／フリーモード、レベルエディタと共有

### Takeaway
Nicky Case は締めくくりにサンドボックスを置く。Learn Git Branching はサンドボックス＋レベルビルダー（JSON 出力、Gist/URL で共有）を持つ。ブラウザゲームでは「URL 1 本で盤面を共有」が最も低コストで効果的。

### Cited Findings
- Nicky Case: 最後は開かれた問いと、たいていサンドボックスモードで終え、学習者が自分の問いを探れるようにする。学習者が作者の見なかった丘を見つけられる — [Nicky Case: How I make an explorable explanation](https://blog.ncase.me/how-i-make-an-explorable-explanation/)
- Learn Git Branching: `build level` で対話的にレベル作成（開始ツリー・ゴール・説明）、最後に JSON を出力。Gist に置いて `?gist_level_id=` URL で共有、`import level` で取り込み。`export tree` でサンドボックス状態を JSON 化、任意コマンド列を読み込み時に実行するパーマリンクも可能 — [mintlify: Learn Git Branching Level Builder](https://www.mintlify.com/pcottle/learnGitBranching/features/level-builder)（コミュニティ文書。公式 README で要確認）
- 本体へのレベル寄稿は、レベル JSON と「何を教えるか」の説明を添えて Issue/PR で受け付け — 同上
- Nicky Case 自身、自作インタラクティブは「良い導入」だが「アイデアを実践する練習」にはならないと認めている — [Nicky Case blog archive / 検索結果より](https://blog.ncase.me/archive)

### Inferences
- Hello, Packet! のフリーモード: 全カード・全機器を解放したトポロジ・サンドボックス（「自宅ネットワークを再現して ping してみる」）。各章クリアで使える部品が増える NandGame 的な解放と連動させる。
- レベルデータを JSON で定義しておけば、エディタは「盤面配置＋ゴール（どこからどこへ何のパケットが届けば OK）＋使用可能カード」を設定する UI だけで済む。URL（圧縮した JSON を hash に）で共有すればサーバー不要。※ 個人情報を URL に入れない設計に。
- 教員・研修担当者向けに「自社ネットワーク風の問題を作って配る」用途が見込める。

### Gaps
- 教育ゲームで UGC（ユーザー作成レベル）が学習効果を上げたという研究は今回見つからなかった。

---

## Q7. 継続・モチベーション（ストリーク、XP、リーグ、ハート）

### Takeaway
Duolingo のストリークは多数の A/B テストで定着率改善を示すが、「目標達成と切り離す」「休める仕組み（フリーズ、週末）」など挫折させない工夫がセット。2025 年のハート → エネルギー移行は、ミス罰則が初心者の進行を止めていたという判断によるが、学習者から強い反発もあった。Zachtronics は逆に外発報酬を排した。教育ゲームでは「ミスを罰しない」ことが特に重要。

### Cited Findings
- ストリークを日次目標から切り離したら Day14 継続率 +3.3%、DAU +1% — [Duolingo blog: Improving the streak](https://blog.duolingo.com/improving-the-streak)
- Streak Wager の A/B で Day7 継続率 +14% など有意改善。週末にストリークを守る Weekend Amulet も導入 — [Duolingo blog: How the Duolingo streak builds habit](https://blog.duolingo.com/how-duolingo-streak-builds-habit) / [Lenny's Newsletter: Duolingo streaks](https://www.lennysnewsletter.com/p/behind-the-product-duolingo-streaks)
- マイルストーン演出の改善で新規学習者の 1 週間後継続 +1.7% — [Duolingo: Duolingo streak research](https://blog.duolingo.com/duolingo-streak-research/)
- Streak Freeze は最大 2 個まで装備可能に。ただしその効果の公開数値は見つからず — [Making Duolingo: How streaks keep learners committed](https://making.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals)
- Duolingo は 4 年で 600 以上のストリーク関連実験を実施（自社発信・ポッドキャスト経由の数字） — [Lenny's Newsletter](https://www.lennysnewsletter.com/p/duolingo-streaks)
- 2025 年 7 月、ハート（ミス 1 回で 1 個減）からエネルギー（全練習で消費）へ移行。旧方式は「学習を支える最も効果的な方法ではなかった」、新規・低関与層がミスで止まっていたと説明 — [Duolingo blog: Duolingo Energy](https://blog.duolingo.com/duolingo-energy/)
- 反発: 熟練者も罰される・学習がエネルギー管理になる、と批判。広告視聴で回復、有料で無制限 — [Android Authority](https://www.androidauthority.com/quitting-duolingo-energy-system-3599842/) / [PCWorld](https://www.pcworld.com/article/2924235/why-i-fell-out-of-love-with-duolingo.html)（意見記事）
- Zachtronics: クリア報酬は主に物語と進行のみ。Barth はエンゲージメント目的の UX トリックに反対し、F2P マイクロトランザクションを「evil」と評した — [Game Developer: How Zachtronics makes personality-filled puzzlers](https://gamedeveloper.com/design/how-zachtronics-makes-personality-filled-puzzlers-like-i-opus-magnum-i-)
- 教育ゲームの多くは内在的インセンティブではなく金星などの外発的報酬構造に頼る（Habgood & Ainsworth の指摘、二次報道） — [KQED MindShift: What's the secret sauce to a great educational game](https://www.kqed.org/mindshift/20765/whats-the-secret-sauce-to-a-great-educational-game)

### Inferences
- Hello, Packet! は「ミスで残機が減る」仕組みを入れない（送信は無制限・無料）。攻撃側のエネルギーはパズル内の制約資源として使い、メタ的な行動制限にはしない。
- ストリークを入れるなら「1 日 1 レベル or 復習 1 問でよい」「週末休み可」「フリーズ」とし、学習目標と切り離す。学生・新人研修では「研修期間中のチーム内ストリーク」が自然。
- XP・リーグは、物語進行と最適化ヒストグラム（内発）に比べ優先度は低い。導入する場合はフレンド／クラス単位に限定（Barth の知見）。

### Gaps
- Duolingo の数値はいずれも自社発信で第三者検証なし。エネルギー移行後の学習効果データは未公開。
- 教育パズルゲームでのストリーク効果の研究は見つからなかった。

---

## Q8. 学術的知見と学習の測定

### Takeaway
シリアスゲームは従来授業より学習効果がやや高い（d≈0.29）が「より動機づける」証拠はない。効果は媒体ではなく設計次第。Productive Failure（先に問題、後で解説）は中程度の効果（g=0.36、補正後 0.87）で、Hello, Packet! の「まず送ってみて失敗 → 説明」と合致する。ただし初心者には worked example が有効という熟達化反転効果との両立が必要。

### Cited Findings
- Wouters ら 2013 メタ分析（学習 k=77, N=5,547）: シリアスゲームは従来指導より学習（d=0.29）・保持（d=0.36）で有効、動機づけ（d=0.26）で優位の証拠なし。無作為割付・出版形態で効果は減衰 — [Utrecht University research portal](https://research-portal.uu.nl/en/publications/a-meta-analysis-of-the-cognitive-and-motivational-effects-of-seri/) / [Springer s10648-019-09498-w（要約引用）](https://link.springer.com/article/10.1007/s10648-019-09498-w)
- Clark, Tanner-Smith, Killingsworth（Review of Educational Research, 2015 online/2016）: ゲームの学習への有用性と「媒体を超えた設計の重要性」を強調 — [PMC4748544](https://pmc.ncbi.nlm.nih.gov/articles/PMC4748544)（効果量の数値は今回未確認）
- Sinha & Kapur 2021 メタ分析（53 研究・166 比較）: 問題解決→指導（PS-I）は指導→問題解決（I-PS）より有効、g=0.36（95%CI 0.20–0.51）、出版バイアス補正後 g=0.87。PF 原則に忠実な実装では g=0.37–0.58 — [Frontiers in Education 2022 (引用)](https://www.frontiersin.org/journals/education/articles/10.3389/feduc.2022.956416/pdf) / [X-MOL: Review of Educational Research](https://www.x-mol.com/paper/1406031499744456704)
- 熟達化反転効果（Kalyuga, Ayres, Chandler, Sweller 2003; Kalyuga 2007）: 初心者には worked example が過負荷を防ぐ足場。知識が増えると worked example は冗長になり問題解決が優位に — [Kalyuga 2007 PDF](https://www.uky.edu/~gmswan3/EDC608/Kalyuga2007_Article_ExpertiseReversalEffectAndItsI.pdf)
- Brilliant は検索練習（再読より想起）を根拠に、過去内容を混ぜた復習セットを用意 — [Brilliant: How Brilliant teaches math](https://brilliant.org/resources/choosing-brilliant/how-brilliant-teaches-math/)
- CSS 系ゲームへの批判: ゲームは「どの単語を打つか」しか教えられない — [検索結果中のレビュー（ITNEXT 等）](https://itnext.io/train-your-css-skills-with-online-games-11067129338a)

### Inferences
- 学習測定の設計案:
  1. 章の前後に「ゲーム外形式」の短い確認問題（例: 「192.168.1.10/24 と 192.168.2.10/24 は直接通信できる？」）を置き、事前・事後の差を見る（ゲーム内成績だけだと"操作の暗記"を測ってしまう恐れ）。
  2. 転移テスト: 学んだ概念を別の見た目の盤面（家庭 → 会社 → クラウド）で解けるか。
  3. テレメトリ: レベル別の送信回数・失敗原因の分布・ヒント段階使用率・離脱地点。失敗原因が特定の誤概念（例: マスク未理解）に集中する面は教え方を改善。
  4. 遅延テスト／間隔反復: 数日後に「復習パズル」（過去概念を混ぜた短い面）を出す。Brilliant の混合復習・検索練習と同じ発想。
- PF と worked example の折衷: 初回は「とりあえず送らせて失敗させる」（PF）→ 失敗地点で短い説明 → 2 回失敗したら worked example（ヒント 3 段目で正解手順＋理由）。熟練者は説明を飛ばせる。
- メタ分析の「動機づけ優位の証拠なし」は、「ゲームにすれば勝手にやる」という前提を置かないための注意点。

### Gaps
- Khan Academy マスタリー学習の一次資料、ネットワーク教育ゲーム（Cisco Packet Tracer のゲーム化等）の効果研究は今回調査範囲外／未取得。
- Clark ら 2016 の具体的な効果量は未確認。

---

## Q9. 「クイズではなくゲームに感じさせる」方法と落とし穴

### Takeaway
最大の落とし穴は「chocolate-covered broccoli」（退屈な学習にゲームの皮を被せる）。対策は「内在的統合（intrinsic integration）」= 学ぶ内容そのものがゲームのメカニクスになっていること。Hello, Packet! では「設定カードを挿すとパケットの挙動が変わる」こと自体がネットワークの因果なので、統合度は高い。ただし選択肢カードが「正解を選ぶ多肢選択」に見えるとクイズ化する。

### Cited Findings
- chocolate-covered broccoli: 退屈な学術的指導を表面的なゲームの装いで覆った製品。学習部分とゲーム部分が分離している — [KQED MindShift](https://www.kqed.org/mindshift/20765/whats-the-secret-sauce-to-a-great-educational-game) / [Edutopia: Serious games, not chocolate-covered broccoli](https://www.edutopia.org/blog/serious-games-not-chocolate-broccoli-matthew-farber/)
- Habgood & Ainsworth の処方「intrinsic integration」: メカニクスを教えたい内容と緊密に噛み合わせる。開発者は教える知識を深く理解し、メカニクスに写像する必要がある — [KQED MindShift](https://www.kqed.org/mindshift/20765/whats-the-secret-sauce-to-a-great-educational-game)（二次報道）
- 数パズルゲームの開発者: 教育ゲームも他のビデオゲームと同様に開発に臨むべき — [Game Developer: Your brain on Numbo Jumbo](https://gamedeveloper.com/design/your-brain-on-numbo-jumbo)
- 意思決定・問題解決・ロールプレイなど娯楽ゲームと共通のメカニクスを持つものを選ぶ／生徒にプレイテストさせる — [Edutopia](https://www.edutopia.org/blog/serious-games-not-chocolate-broccoli-matthew-farber/)
- Codepip（Flexbox Froggy 作者）: 楽しさと効果的な学習は排他ではなく、うまく設計すれば相乗効果がある。既存の良質なチュートリアルはあっても対話的学習体験が少なかった — [thomaspark.co](https://thomaspark.co/?p=11108) / [codepip.com](https://codepip.com/?p=146)
- Flexbox Froggy は CSS を書いてカエルをスイレンの葉に乗せる 24 レベル構成。CSS Diner はセレクタの説明も併記 — [Smashing Newsletter #314](https://smashingmagazine.com/the-smashing-newsletter/smashing-newsletter-issue-314) / [Make Tech Easier: games to learn CSS](https://maketecheasier.com/games-learn-css/)
- Zachtronics: 自社作品の「教育ゲーム」ラベルは読者の過剰解釈、と Barth。教育性はあくまで副産物で、まずパズルとして面白いことを優先 — [SED1884 transcript](https://softwareengineeringdaily.com/wp-content/uploads/2025/12/SED1884-Zachtronics.txt)
- Nicky Case の作品は「明確な行動喚起・オンボーディング・意味のある操作とアニメーション・良いコピー」で評価される — [検索結果中のレビュー（pxlnv）](https://pxlnv.com/linklog/evolution-of-trust)
- Nicky Case: 「簡単にする（dumb down）」のではなく「人を賢くする（smart the people up）」 — [How I make an explorable explanation](https://blog.ncase.me/how-i-make-an-explorable-explanation/)

### Inferences
- クイズ化を避けるチェックリスト:
  - 解が複数ありうる盤面にする（例: ルーター経由でも、同じサブネットに付け替えても届く）。Zachlike の「膨大な解」の縮小版。
  - 手札に「正解カード 1 枚＋ハズレ 3 枚」の形を避け、カードの組み合わせで結果が変わる構造に（Opus Magnum 的な"組み立て"感）。
  - 結果は「正誤判定」ではなくシミュレーションの挙動として見せる（パケットが途中で迷う・戻る・弾かれる）。
  - 攻撃モード（ツールカード＋エネルギー）は、学習内容（ファイアウォール穴・証明書検証不備・プロキシ回避）を逆側から理解させる良い内在的統合。ただし実在サービスへの攻撃手順に見えない抽象度に保つ。
  - 物語・キャラクター（パケット君）・GIF 共有で「遊んだ感」を補強。物語はスキップ可能で、パズル間に短く挟む（Zachtronics 型）。
- 落とし穴一覧:
  1. chocolate-covered broccoli（クリア報酬が星・XP だけで、メカニクスが学習と無関係）。
  2. 偶然クリア（試行錯誤の総当たりで解けてしまい概念が残らない）→ カード枚数・エネルギーで総当たりコストを上げる、クリア後に経路説明。
  3. 「どの単語を打つか」しか教えない（CSS ゲーム批判）→ 設定値の"意味"を可視化（マスクを当てた時にネットワーク範囲が色で塗られる等）。
  4. 序盤の急な壁（NandGame）と後半の退屈（Kaizen 古参の不満）。
  5. ミス罰則によるゲーム停止（Duolingo ハート問題）。
  6. 外発報酬に頼った動機設計（メタ分析で動機づけ優位の証拠なし）。
  7. 導入だけで実践練習がない（Nicky Case の自己批判）→ 章末の総合問題・サンドボックス・実機コマンド（ipconfig 等）との対応表を用意。

### Gaps
- Lightbot・Robot Turtles・Cargo-Bot・SQL Murder Mystery・Oh My Git!・while True: learn()・7 Billion Humans の設計についての一次資料は時間制約で未調査。
- 日本市場（IT 学生・新人研修）向け教育ゲームの受容に関するデータは見つからなかった。
