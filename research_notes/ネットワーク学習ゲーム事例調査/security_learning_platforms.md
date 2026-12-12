# サイバーセキュリティ学習プラットフォーム／CTF教育の事例調査（「Hello, Packet!」向け）

調査日: 2026-12-12。調査は WebSearch 14回（全文 fetch なし）。出典はすべて検索結果の抜粋・要約にもとづくため、数値や細部は原文で再確認が必要。出典が見つからなかった事項は各節の「Gaps」に記載した。

---

## Q1. 海外主要プラットフォームの教え方（構造・ガイド有無・ヒント・進捗/連続記録・ストーリー・初心者導入）と評判

### Takeaway
成功しているプラットフォームは、(1) 短い単元を一本道のパスにまとめる、(2) 質問形式のガイドで「意図された解き方」へ誘導する、(3) 環境構築なしでブラウザだけで完結させる、(4) 連続記録・リーグ・バッジで「毎日少し」を習慣化する、の4点を組み合わせている。不満点は主に難易度の急な上昇（HTB Tier 2 など）とブラウザ環境の遅さ。

### Cited Findings

**TryHackMe（Pre Security パス / ネットワーク系ルーム / AttackBox）**
- Pre Security パスはネットワーク・暗号・Windows/AD/Linux の基礎を扱う — [GitHub spamegg1/tryhackme](https://github.com/spamegg1/tryhackme)
- 公式ブログによると、ネットワーク部分は IP アドレス、ポート、トラフィックの流れを、初心者が圧倒されないよう構造化して教える — [TryHackMe blog](https://tryhackme.com/resources/blog/best-platforms-for-network-security-fundamentals-beginner-guide)
- Network Fundamentals は「What is Networking?」「Intro to LAN」など5ルーム構成（2021年時点の情報） — [Medium (studiosec)](https://medium.com/studiosec/you-must-take-this-course-before-diving-into-cybersecurity-ca5fa9c3009d)
- ルームはどの順でも解けるがパス完了には全ルームが必要。ただし前のルームが前提になるため掲載順が推奨される — [bluewalle walkthrough](https://bluewalle.github.io/posts/walkthroughs/thm/pre-security-path/pre-security-path_intro)
- 旧 Pre Security パスは拡張版の新「Pre Security」パスに置き換えられた — [TryHackMe beginnerpathintro](https://tryhackme.com/room/beginnerpathintro)
- **連続記録（streak）とストリークフリーズ**: 問題に答えない日があってもフリーズがあれば連続記録が0に戻らない。フリーズは「登録後3ルーム完了」「7/30/180/365日のマイルストーン」などで獲得でき、同時に持てるのは1個まで（貯められない）。なお公式ヘルプ記事同士で条件やアイコン色の記述が食い違っている — [TryHackMe Help: Streak freeze](https://help.tryhackme.com/en/articles/7843540-streaks-streak-freezes-and-dodging-the-reset-button)
- **リーグ**: 月曜〜月曜（UTC）の週単位で、週末に順位が確定し昇格・降格が行われる。1位はその階層のリーグバッジを獲得 — [TryHackMe Help: Leagues](https://help.tryhackme.com/en/articles/10517530-tryhackme-leagues)
- **AttackBox（ブラウザ内の攻撃用マシン）**: G2 の平均評価は 4.5/5。レビューでは「ゲームチェンジャー」と評価される一方、最大の不満は低速回線でのラグ。無料ユーザーは1日1時間（第三者ブログの情報） — [G2 review](https://www.g2.com/products/tryhackme/reviews/tryhackme-review-12980066); [hackerdna TryHackMe review 2026](https://hackerdna.com/blog/tryhackme-resena)

**Hack The Box（Starting Point / Academy / Guided Mode）**
- Starting Point は3段階の Tier（直線的で、前の Tier の上に積み上がる）。各マシンに、解き方だけでなく各ステップの概念まで説明する詳しい writeup が付く — [HTB Help: Introduction to Starting Point](https://help.hackthebox.com/en/articles/6007919-introduction-to-starting-point)
- 第三者ガイドによると、序盤はゆるやかだが Tier 2 で難易度が急に上がる — [hackerdna HTB Starting Point guide](https://hackerdna.com/blog/hack-the-box-starting-point-guia)
- 各 Tier に推奨 Academy モジュールが紐づけられ、Academy は「より直接的にガイドされた体験」を提供する。Tier 0 モジュールは無料で、それ以外は「Cube」という学習内通貨で解放する — [HTB Help: Starting Point](https://help.hackthebox.com/en/articles/6007919-introduction-to-starting-point); [HTB Help: Introduction to Academy](https://help.hackthebox.com/en/articles/5272936-introduction-to-htb-academy)
- **Guided Mode**: 引退済みの Easy/Medium マシンのほぼすべてに付く「一連の質問」で、意図された攻略ルートへ導く。VIP 向け機能だが、無料ユーザーも引退後2週間は使える — [HTB blog: Guided Mode](https://www.hackthebox.com/blog/guided-mode)
- Academy と Labs はアカウントも進捗も別 — [HTB Help: Introduction to Academy](https://help.hackthebox.com/en/articles/5272936-introduction-to-htb-academy)

**picoCTF（中高生向け・webshell）**
- 公式の問題作成ガイドでは、学校から参加する多くのユーザーは webshell しか使えないため、教育用の問題は webshell 内でオープンソースの CLI ツールだけで解けるようにすること、と求めている。webshell は CPU や実行時間が制限されているため、重いクライアント側計算も避けるよう警告している — [picoCTF dev-advice (GitHub mirror)](https://tgfed.nhyvvfeijnh.workers.dev/picoCTF/start-problem-dev/blob/master/dev-advice.md)
- 初心者向けの問題は、よく知られ文書化された CTF/ハッキングの定番テクニックを軸にすることが多い — [picoCTF blog 2025-04-12](https://picoctf.com/posts/2025-04-12-how-you-can-write-ctf-challenges.html)
- 初心者向け入門書「picoCTF Primer」がある — [primer.picoctf.org](https://primer.picoctf.org/)
- 「Insp3ct0r」「dont-use-client-side」などの初心者向け Web 問題は、クライアント側とサーバー側の違いを示す良い例として紹介されている — [WolvSec Knowledge Base](https://github.com/WolvSec/Knowledge-Base/wiki/Web)

**OverTheWire Bandit（レベル制ウォーゲーム）**
- 完全初心者向けの最初のウォーゲームで、上位のウォーゲームに必要な基礎を教える。上位ほど難易度が上がる — [freeCodeCamp](https://www.freecodecamp.org/news/improve-hacking-skills-by-playing-wargames/)
- 各レベルは「前のレベルで得たパスワードで次のユーザーに SSH 接続する」構造。レベル移行そのものがゲームの進行になる — [DEV Community](https://dev.to/minipliy/level-up-your-linux-game-my-journey-through-overthewires-bandit-natas-47ho)
- 「手取り足取り教えてくれて、役立つコマンドのヒントもくれる」と評価される — [hackerdna OTW guide](https://hackerdna.com/blog/overthewire-wargames-guide)
- 「分からないことを受け入れ、検索・man ページ・実験で解決する」力が育つ。一方で、セキュリティというより Linux 基礎寄りという指摘や、ウォークスルーを見ながら進めるなという講師の助言もある — [Carleton College 課題ページ](https://cs.carleton.edu/faculty/jondich/courses/cs338_f24/assignments/03-bandit.html); [jpcornwell review](https://jpcornwell.github.io/overthewire-bandit-leviathan-review)

**CyberStart（SANS、10代向け）— 2024年に終了**
- 2014〜2024年に運営された。プレイヤーは架空の「Cyber Protection Agency」のエージェントとして、4つの拠点（base）で200以上の CTF 課題を解いた — [cyberstart.com/game](https://cyberstart.com/game)
- 各課題にヒントがあり、動画デモ・コツ・背景知識をまとめた「Field Manual」がそれを補った。遊びながら学べる設計 — [Syracuse Univ. ITS](https://its.syr.edu/cyberstartgame)
- 女子向けプログラムから、全米の高校生向けへ拡大された — [Dark Reading](https://www.darkreading.com/cybersecurity-operations/sans-launches-new-cyberstart-program-for-all-high-school-students)
- 2024年初頭にゲーム・Field Manual・奨学金ルートが終了したという第三者の記事がある。代替としてストーリー型の SANS Holiday Hack Challenge が挙げられている — [hackerdna CyberStart closed](https://hackerdna.com/blog/cyberstart)

**Google Interland / Be Internet Awesome（子ども向けデジタル・シティズンシップ）**
- 4つの浮島（Kind Kingdom, Reality River, Mindful Mountain, Tower of Treasure）にそれぞれ別のミニゲームとネット上の教訓を割り当てた構造 — [Fortune](https://fortune.com/2017/06/06/google-game-internet-safety/)
- カリキュラムと組み合わせた形で ISTE の「Seal of Alignment」を取得 — [THE Journal](https://thejournal.com/articles/2017/06/06/googles-new-curriculum-and-game-teach-kids-to-be-internet-awesome.aspx)
- 個人情報もログインも不要で、どの端末でも無料で使える — [Be Internet Awesome teachers](https://beinternetawesome.withgoogle.com/teachers)
- 制作は North Kingdom が Google と共同で担当（ストーリーと遊び心のあるゲーミフィケーションを重視。ただし制作会社側の宣伝情報） — [LBB Online](https://lbbonline.com/news/play-your-way-to-internet-awesome-with-googles-interland-2)

**PortSwigger（Burp の CA 証明書）**
- Burp で HTTPS を中継すると、ブラウザは本物のサーバーと直接通信していないことを検知して警告を出す。Burp の CA を信頼済みルートとして入れると、Burp が訪問先ホストごとに TLS 証明書を生成・署名し、通常どおり閲覧できるようになる — [PortSwigger: Installing Burp's CA certificate](https://portswigger.net/burp/documentation/desktop/external-browser-config/certificate)
- 公式ドキュメントは、信頼済みルート証明書の秘密鍵を持つ攻撃者が TLS 通信を中間者攻撃できる可能性があること、また信頼できない人がローカルデータを読める PC では入れないほうがよいことを警告している — [PortSwigger: Installing Burp's CA certificate](https://portswigger.net/burp/documentation/desktop/tools/proxy/options/installing-ca-certificate)
- 事前設定済みの Burp 内蔵ブラウザを使えば CA を入れる必要はない。手動の場合は http://burpsuite から証明書を取得し、別の Burp CA を入れていたら先に削除する — [PortSwigger docs](https://portswigger.net/burp/documentation/desktop/external-browser-config/certificate)

### Inferences
- TryHackMe の「ルーム → モジュール → パス」の入れ子構造と HTB の「Tier」は、本作の「ステージ → チャプター → ストーリー」に直接対応させられる。「Tier 2 で急に難しくなる」という不満から、難易度は章の頭でいったん下げる「のこぎり型」にするのがよさそうだ。
- HTB の Guided Mode（質問で意図されたルートへ導く）は、本作でいう「段階ヒント」の手本になる。たとえば ①何が問題か問う →②見るべき機器を示す →③正解カードを示す（星が減る）の3段階。
- Bandit の「前のレベルのパスワードが次のレベルの鍵」は、物語上の「前ステージで得た情報（例: DNS サーバーの IP）が次ステージの設定カードになる」仕組みに転用できる。ステージ間のつながりと達成感が同時に出せる。
- picoCTF の「webshell だけで解ける」制約は本作の「ブラウザ完結・インストール不要」と同じ方針。学校・研修所の PC でも動くことは導入の障壁を大きく下げる（Interland の「ログイン不要」も同様）。
- TryHackMe のストリークフリーズ（1個まで）は、毎日続けてもらう仕組みとしてそのまま使える（例: 「デイリーパケット」1問と、休んでも連続記録が切れない「キャッシュ」アイテム1個）。週替わりリーグは初心者に圧力がかかるため、任意参加にとどめるのが安全。
- Burp の CA 証明書インストールは「信頼済みルート CA を1枚追加すると、その所有者は全 HTTPS を復号できる」ことを実体験させる好例。社内プロキシ（TLS インスペクション）章のクライマックスとして、「会社が配ったルート CA（正当）」と「怪しい Wi-Fi が配るルート CA（悪意）」を見比べるパズルに使える。

### Gaps
- TryHackMe ルーム内のヒント（Hint ボタン）の仕様や、現行 Pre Security パスの正確なルーム一覧は、今回の検索では確認できなかった。
- PortSwigger Web Security Academy のラボ構成（Apprentice/Practitioner/Expert のレベル分けなど）は、今回の検索結果では出典を得られなかった。
- OWASP Security Shepherd、Immersive Labs、SANS Cyber Aces／NetWars の具体的な設計については、信頼できる出典が見つからなかった（NetWars はパンフレット PDF の存在のみ確認: [SANS NetWars brochure](https://www.sans.org/media/netwars/brochure-netwars.pdf)）。
- Interland の学習効果に関する査読付き研究は見つからなかった。

---

## Q2. 日本の事例（SECCON Beginners、KENRO、CpawCTF、ksnctf、IPA 教材など）

### Takeaway
日本の入門 CTF（CpawCTF・ksnctf・SECCON Beginners）は Jeopardy 形式の「問題集」型で、ストーリーや段階ヒントは薄い。「初心者向けでも難しい」という指摘がある。ゲームとしての学習体験（物語・カードUI・ネットワーク設定パズル）を日本語で提供するものは見当たらず、本作が入る余地は大きい。

### Cited Findings
- **SECCON Beginners**: 国内の CTF プレイヤーを増やし、人材育成とセキュリティ技術の向上を目指す、CTF 初心者向けの勉強会 — [Zenn (pepabo)](https://zenn.dev/pepabo/articles/ad23ac627b7890)
- SECCON Beginners CTF 2022 は24時間の Jeopardy 形式で、ごく易しい問題も含まれた — [クラスメソッド 参加レポ](https://dev.classmethod.jp/articles/report-ctf4b-2022/)
- 研究論文では「CTF 未経験者向けの SECCON Beginners でさえ難易度は高い」と指摘され、2021年大会（943チーム超が参加）が例に挙げられている — [IEICE FIT2023 CK-001](https://www.ieice.org/publications/conference-FIT-DVDs/FIT2023/data/html/program/pdf/CK-001.pdf)
- 2025年大会は web / crypto / misc / reversing / pwnable の5分野で、LLM を使った検索機能の Web 問題があった（新卒の参加記） — [Zenn (pepabo)](https://zenn.dev/pepabo/articles/04a77d9cea3724)
- 地方の学生向けに、講義とオフライン CTF を組み合わせたイベント（CTF4B Fukuoka 2022）も開催された — [クラスメソッド](https://dev.classmethod.jp/articles/report-ctf4b-fukuoka-2022/)
- **CpawCTF** は「CTF の登竜門」と呼ばれる常設 CTF。Level 1 にはシーザー暗号、HTML ソース内のフラグ探し、Exif 情報からの位置特定などがある — [Qiita](https://qiita.com/s7fy/items/8961e7ad9c95c927a6fe)
- **ksnctf** はいつでも挑戦できる常設 CTF。学習ガイドでは CpawCTF・picoCTF・ksnctf が推奨され、「最初は攻撃の流れを把握する方が大事」と助言されている — [satoooon CTF wiki](https://scrapbox.io/satoooon-ctf-wiki/CTF%E3%81%AE%E5%A7%8B%E3%82%81%E6%96%B9)
- **KENRO**（Flatt Security、現「KENRO byGMO」）: 環境構築不要のクラウド型ハンズオン学習基盤。攻撃者の手法を体験する「ハッキング演習」と、脆弱なコードを直す「堅牢化演習」が対になっている — [ScanNetSecurity 2021/04](https://scan.netsecurity.ne.jp/article/2021/04/14/45522.html); [ScanNetSecurity 2021/10](https://scan.netsecurity.ne.jp/article/2021/10/15/46455.html)
- **IPA の教材**: 脆弱性の概要と対策を実習形式で体系的に学べるツール（Web 開発者向け）や、啓発用ツールを公開している — [IPA 情報セキュリティ教材・ツール](https://www.ipa.go.jp/security/sec-tools/index.html)
- IPA の中核人材育成プログラム成果物として、セキュリティ戦略を体験する約40分のボードゲーム「Security Job Game」があり、学生インターンや新人研修での利用が案内されている — [IPA Security Job Game](https://www.ipa.go.jp/jinzai/ics/core_human_resource/final_project/2025/Security-Job-Game.html)
- 情報処理学会の論文は、既存のセキュリティ学習ゲームについて「開発者が学習者の視点を取り込みにくい」「実際の事象に対応しきれていない」という課題を指摘している — [IPSJ SE18199021](https://ipsj.ixsq.nii.ac.jp/record/190434/files/IPSJ-SE18199021.pdf)

### Inferences
- KENRO の「ハッキング演習」と「堅牢化演習」の組み合わせは、本作の「攻撃ステージ → 同じ脆弱性を防御ステージで塞ぐ」構成とほぼ同じ。章ごとに「攻撃（偽 DHCP）→ 防御（DHCP スヌーピング／固定設定）」をセットにすると、物語の「黒→白」と学習の流れが重なる。
- CpawCTF の Level 1 は「手がかりを探して見つける」小さな成功体験の積み重ねで、本作の序盤（ipconfig の出力から IP を読み取る等）の難易度の参考になる。
- 日本語の入門 CTF は「難しい」「何から始めるか分からない」という壁があるため、本作は「CTF の手前」の位置づけ（ネットワークの基本の言葉と体験）で、修了後に CpawCTF・picoCTF・TryHackMe へ誘導するのが自然。

### Gaps
- セキュリティ・キャンプの選考・講義設計や倫理教育の扱いについては、今回の検索で出典を得られなかった。
- KENRO 受講者の評判（口コミ）は見つからなかった。
- 日本語でゲーム化されたネットワーク学習（ストーリー型）の事例は検索では見当たらなかった。ただし網羅的に調べたわけではない。

---

## Q3. 「ハッキングを学ぶ」魅力と倫理・法律のバランス（楽しさを損なわない警告の出し方）

### Takeaway
各プラットフォームは「許可（authorization）こそが合法性を決める」「練習は用意された環境でのみ」という一点に絞って明快に示している。説教を繰り返すのではなく、利用規約と「なぜ合法に練習できるのか」を説明するコンテンツに集約しているのが特徴。日本では不正アクセス禁止法とアクセス管理者の許諾が軸になる。

### Cited Findings
- TryHackMe の利用規約（AUP）は、プラットフォーム上のツールや手法の使用を、自分に割り当てられたラボ環境に限定している。米国 CFAA などの法律に触れうること、他国にも同等以上の法律があることも警告している（版の日付がページ間で食い違う点に注意） — [TryHackMe Acceptable Use Policy](https://tryhackme.com/legal/acceptable-use-policy)
- TryHackMe の公式ブログは「ハッキングを合法にするのは許可であり、意図や相手に気づかれるかどうかではない」と説明し、ラボのマシンは意図的に脆弱に作られ、TryHackMe のネットワーク経由でしか届かないと述べている — [TryHackMe blog: How to practise real-world hacking legally](https://tryhackme.com/resources/blog/how-to-practise-real-world-hacking-legally)
- 日本では、不正アクセス禁止法がアクセス管理者の許諾の有無を基準にしている。他人の ID でのログインや認証の突破が典型例であり、練習対象は大会の環境か自前の検証環境に限るべき — [issoh 解説](https://www.issoh.co.jp/md/tech/15251); [不正アクセス禁止法（法令翻訳）](https://www.japaneselawtranslation.go.jp/en/laws/download/3933/05/h11Aa001280401ja14.0_h25A28.docx)
- 公開ラボの解説記事は「学習目的であり、他者／他社のサーバを攻撃することを目的としていない」「ラボで得た内容を不正に使うと不正アクセス禁止法違反等に抵触する可能性がある」と明記している — [クラスメソッド Pentestit](https://dev.classmethod.jp/articles/pentestit/)
- 大会ルールを読まずに進めるとペナルティの対象になりうること、クラウド環境ではネットワークスキャンの手法に注意が必要なことも指摘されている — [Salesforce Trailhead CTF](https://trailhead.salesforce.com/ja/content/learn/modules/capture-the-flag-activities/create-a-ctf-success-strategy)
- Burp の公式ドキュメントは、ツール導入（ルート CA の追加）自体に伴うリスクを正面から説明している（Q1 参照） — [PortSwigger](https://portswigger.net/burp/documentation/desktop/tools/proxy/options/installing-ca-certificate)
- CyberStart は「架空の機関のエージェントとして犯罪と戦う」という枠組みで、攻撃技術を最初から防衛側・正義側の行為として位置づけた — [cyberstart.com/game](https://cyberstart.com/game)

### Inferences
- 本作の倫理メッセージは「許可があるか？」という1問に絞るとよい。攻撃ステージの開始時に「作戦許可証（Scope / 許諾書）」カードが配られ、範囲外の機器にツールを使うとエネルギーを失う（または警告が出る）ルールにすれば、法律の要点をゲームのルールとして体験させられる。説教口調も避けられる。
- 物語の転機（黒→白）を「許可のないハッキング」から「依頼を受けた診断（ペネトレーションテスト）」への移行として描けば、TryHackMe の「許可が合法性を決める」をストーリーで表現できる。
- 法的な注意は毎回出すのではなく、①初回の攻撃ステージ前に一度、②用語集の「不正アクセス禁止法」項目、③章末の「現実ではこうなる」コラムの3か所に置くのがよい。CyberStart のように「守る側のエージェント」の役割を早めに示すと、楽しさを保ちやすい。
- Burp の CA 警告文は、そのまま「社内プロキシ章」の学習ポイントになる。「ルート CA を入れる＝中間者を自分で許可すること」。

### Gaps
- 「法的警告が楽しさを損なうか」を測った実証研究は見つからなかった。
- SECCON Beginners やセキュリティ・キャンプが参加者に示す倫理規定の具体的な文面は、今回確認できなかった。

---

## Q4. 本作の章に合う、初心者レベルで教えられているネットワーク攻撃/防御の概念

### Takeaway
入門層が扱う概念は、IP・ポート・通信の流れ（TryHackMe Pre Security）、スキャン、クライアント/サーバーの区別（picoCTF）、TLS の中間者と信頼済みルート CA（Burp）が中心。本作のチャプター構成とほぼ一致する。

### Cited Findings
- TryHackMe Pre Security は IP アドレス・ポート・トラフィックの流れ、LAN を扱う — [TryHackMe blog](https://tryhackme.com/resources/blog/best-platforms-for-network-security-fundamentals-beginner-guide); [TryHackMe Networking Concepts room](https://tryhackme.com/room/networkingconcepts)
- Bandit はポート接続（変わったポートへの接続）、エンコード、ファイルシステムなど、Linux とネットワークの基礎を含む — [DEV Community](https://dev.to/kindadailybren/overthewire-wargames-bandit-lots-of-unix-and-networking-goodness-504b)
- picoCTF の初心者 Web 問題は、クライアント側とサーバー側の違いを教える — [WolvSec](https://github.com/WolvSec/Knowledge-Base/wiki/Web)
- Burp の CA 導入は、TLS の中間者（MITM）とルート CA の信頼モデルを実務で体験させる — [PortSwigger](https://portswigger.net/burp/documentation/desktop/external-browser-config/certificate)

### Inferences（章マッピング案）
| 本作の章 | 既存プラットフォームの対応概念 | 借りるアイデア |
|---|---|---|
| IP／サブネット／ゲートウェイ | THM「What is Networking?」「Intro to LAN」 | 短い読み物 → 質問1つ → 実践、の3段構成 |
| DHCP／偽 DHCP | （出典未確認）LAN 攻撃の定番 | 攻撃（偽 DHCP カード）→ 防御（正規 DHCP の識別）の KENRO 型の対 |
| DNS／DNS 偽装 | （出典未確認）MITM 系の定番 | nslookup の結果比較で「答えが2つある」違和感に気づかせる |
| ポート／プロトコル／ポートスキャン | Bandit のポート接続、Nmap 系の入門 | 「ドアの番号」メタファー＋スキャンはエネルギーを消費 |
| ファイアウォール | （出典未確認） | ルールカードの並び順パズル |
| ルーティング／マルチ NIC のメトリック | （該当する入門教材は確認できず） | tracert の経路を見せる演出 |
| TLS 証明書／ルート CA／偽証明書 | Burp CA 導入、ブラウザ警告 | 「警告を無視させる」誘惑と、その結果 |
| 社内プロキシ（TLS インスペクション） | Burp の CA を信頼させて HTTPS を見る仕組み＝本質的に同じ | 「会社の CA」と「攻撃者の CA」の見分けパズル |

### Gaps
- Nmap、ARP スプーフィング、不正 DHCP、DNS スプーフィング、証明書ピンニングを扱う具体的な入門ルーム名（TryHackMe の「Nmap」「Wireshark」等）は、今回の検索では出典を確保できなかった。現行のルーム名は TryHackMe 公式で確認が必要。
- 証明書ピンニングを初心者向けに教えている教材の出典は見つからなかった。

---

## Q5. CTF／セキュリティ教育におけるゲーミフィケーションの効果（研究）

### Takeaway
動機づけ・関心・自己効力感の向上は複数の研究で報告されている。一方、客観的なスキル向上は結果がばらつき、効果なしの研究もある。効果は「問題設計」に大きく左右される（クイズ的になると逆効果）。

### Cited Findings
- Cardiff 大学: CTF 着想の2つのゲームで好意的なフィードバックが得られ、特に非セキュリティ専攻の学生で大学院進学への関心が大きく上がった — [Cardiff ORCA](https://orca.cardiff.ac.uk/id/eprint/166211/)
- インドネシアの研究（2025）: ネットワークセキュリティ教育で、CTF が自己効力感と学習成果の両方を高めた（検索抜粋のみ確認） — [Nusa Mandiri repository](https://repository.nusamandiri.ac.id/repo/files/262149/download/811–824-The-Effectiveness-of-Capture.pdf)
- マレーシアの準実験研究（SKRCTF）: CTF 参加による学部生のスキル向上は有意でなかった。先行研究が欧米に偏っているとも指摘 — [UTM HUMENTECH](https://humentech.utm.my/index.php/humentech/issue/download/10/66)
- フィンランド・チェコの大学生を対象にした事前/事後調査（2025、Computer Applications in Engineering Education）: 満足度が高く、学習を意味あるものと感じたと報告 — [Tampere Univ. trepo](https://trepo.tuni.fi/handle/10024/230955)
- ウィスコンシン大学マディソン校（arXiv 2026）: Attack／Defense／Jeopardy／ゲーム化・ウォーゲーム型の4形式を比較し、組み合わせると知識の構築に役立つと結論 — [arXiv 2601.17543](https://arxiv.org/html/2601.17543v1)
- SANS ISC の実務者コラム: CTF の効果はパズル設計に大きく左右される。よくある落とし穴は「楽しいものではなく、トリビアクイズのように感じる」問題を作ること — [SANS ISC Diary 2024-03-17](https://isc.sans.edu/diary.html?date=2024-03-17)
- 関連する NSF 公開論文（CTF 教育） — [par.nsf.gov](https://par.nsf.gov/servlets/purl/10413469)

### Inferences
- 本作が狙うべき効果は「関心・自己効力感・用語への慣れ」であり、研究上もそこが最も裏付けがある。スキル向上の主張は控えめにし、実機の ipconfig/ping/nslookup/tracert に橋渡しする「現実で試そう」タスクで補うのがよい。
- arXiv の「攻撃・防御・Jeopardy・ゲーム化を組み合わせる」結論は、本作の攻撃/防御ステージの混合と一致する。
- 「トリビア化」を避けるには、知識を問う選択肢問題ではなく、パケットが止まる「場所」と「理由」をプレイヤーに推理させる、因果を観察させる設計が有効と考えられる。

### Gaps
- バッジ・連続記録・リーダーボードが学習成果に与える影響を、セキュリティ教育の文脈に限って示した研究は今回見つからなかった（一般的なゲーミフィケーション研究は範囲外として未調査）。
- インドネシア・ウィスコンシンの論文は検索抜粋のみで、本文は未確認。
