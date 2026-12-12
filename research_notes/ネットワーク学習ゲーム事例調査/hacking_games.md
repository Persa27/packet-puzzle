# ハッキング題材ゲーム事例調査（「Hello, Packet!」向けメカニクス抽出）

調査日: 2026-12-12 ／ 方針: 特定作品の名称・キャラ・アート・レベルは流用せず、一般化したメカニクス／パターンのみ抽出する。
注: 出典はWeb検索・取得結果に基づく。検索で裏付けできなかった項目は各節の「Gaps」に回した。

---

## Q1. 主要ハッキングゲームの個別分析（コアループ／ハッキング表現／緊張演出／物語／オンボーディング／評価）

### Takeaway
商業的に評価の高いハッキングゲームは「リアルさ」より「ハッカーになった気分（スタイル）」を優先し、(a) 偵察→防御に合う道具を当てる→侵入、というパズル化されたループ、(b) トレース（逆探知）カウントダウンによる時間的緊張、(c) GUIとターミナルの併用による敷居低下、の3点を共通して持つ。プログラミング必須系（Bitburner, hackmud, Exapunks, Else Heart.Break()）は熱狂的に支持される一方、初心者には「大きな障壁」と評される。

### Cited Findings

**Hacknet（2015, Team Fractal Alligator）**
- Unix風の架空OSを模し、各UI要素がタイル状ウィンドウを持つ。GUI表示とターミナルの両方を使う — [Wikipedia: Hacknet](https://en.wikipedia.org/wiki/Hacknet)
- コアループ: ターゲットをスキャン→その防御に合ったプログラムを実行→管理者権限を取得。各プログラムはメモリを消費し、メモリ管理が必要（＝リソース予算） — [Wikipedia](https://en.wikipedia.org/wiki/Hacknet)
- プロキシ多段経由の代わりに「可変速度のカウントダウン」（トレースタイマー）という簡略化システムを採用。ゼロになるとISPをハックしてIPを変える最後のチャンスが与えられる（＝即ゲームオーバーにしない救済） — [Wikipedia](https://en.wikipedia.org/wiki/Hacknet)
- Metacritic 82/100、GameSpot 8/10（演出とパズル設計を評価） — [Wikipedia](https://en.wikipedia.org/wiki/Hacknet)
- 「実在のUNIXコマンド」と視覚的GUIで多様なシステムへのハッキングを模倣、Tab補完が効く — [Capsule Computers](https://www.capsulecomputers.com.au/?p=268401)
- 批判: 「ターミナルとしては基本的すぎる（echoすらない）」— [Metacritic ユーザーレビュー](https://www.metacritic.com/game/hacknet/)。bashとの重なりは最小限でbashのつもりで扱うと混乱する、という指摘も — [Capsule Computers](https://www.capsulecomputers.com.au/?p=268401)
- ゲーム設計と学習曲線により、ターミナル未経験者でも楽しめ、経験者も喜ばせる — [MobyGames](https://www.mobygames.com/game/86292)
- 日本語レビュー: 起動直後に自動でチュートリアルが始まりコマンドを少しずつ覚えられる。`help` でいつでもヘルプ。マウスでサーバーを選んで接続も可能。トレースをかけられると制限時間内に痕跡を消して逃げる「タイピングゲームに近い緊張感」。要所でエレクトロ調BGM、ゲームオーバーはブルースクリーン風。批判は楽曲数の少なさ — [AUTOMATON『Hacknet』レビュー](https://automaton-media.com/articles/impressionjp/hacknet-review/)
- 日本語版あり。「実在するUnixコマンドを利用」 — [ScanNetSecurity](https://scan.netsecurity.ne.jp/article/2016/10/14/39048.html)。ファミ通はクリアまで4〜6時間と推定 — [ファミ通](https://www.famitsu.com/news/201510/21091192.html)
- 「ネットワークの基礎が学べる」というユーザー評 — [GOG](https://gog.com/game/hacknet)
- 物語: 死んだハッカーからの依頼で調査開始→ハクティビスト集団に加入→最終的にセキュリティ企業の陰謀（自社製品の需要を作るためにハッキングOSを流布）を暴く。DLC「Labyrinths」は選択で複数エンディングに分岐。公式Mod（Extensions）でユーザー製キャンペーン共有 — [Wikipedia](https://en.wikipedia.org/wiki/Hacknet)

**Uplink（2001, Introversion）**
- フリーランスハッカーとして依頼を受け、報酬でハード・ソフトを買い、より難しいシステムへ — [Wikipedia: Uplink](https://en.wikipedia.org/wiki/Uplink_(video_game))
- ハッキングは大部分が自動化。各セキュリティには「種類とレベル」があり、同等以上レベルの対抗プログラムを当てる。重要なのは素早いプログラム選択で、買えれば実行は難しくない（＝「型合わせ＋レベル比較」の抽象化） — [Wikipedia](https://en.wikipedia.org/wiki/Uplink_(video_game))
- 物語分岐: ウイルスを広める側／ワクチン側につく、または無視するの3択。ワクチン側で破壊勢力は摘発、ウイルス側は15分の時間制限付き感染ミッション（失敗で逮捕）、無視しても世界は進む — [Wikipedia](https://en.wikipedia.org/wiki/Uplink_(video_game))
- Metacritic PC 75 / iOS 83。CGW誌2003年「Adventure Game of the Year」 — [Wikipedia](https://en.wikipedia.org/wiki/Uplink_(video_game))

**Midnight Protocol（2021, LuGus Studios）— カード／ターン制で最も関連性が高い**
- ネットワークは相互接続されたノードの集まりで、ターゲットノードへ進む。依頼例: 金融ノードから資金を盗む、DBからファイル取得、特定データ削除 — [TheGamer](https://www.thegamer.com/midnight-protocol-hacking-networks-mainframes-cyberpunk/)
- 実質「ターン制戦闘」。各ラウンドで移動の試行が2回。セキュリティは毎ラウンド侵入者検知を試み最終的に追い出す。一部ツールで検知を遅らせ長く居られる。防御の固いネットワークは独自の侵入対策プログラムを走らせ、「それを除去するのにターンを使う／押し進む／別ルート／様子見」の判断を迫る — [TheGamer](https://www.thegamer.com/midnight-protocol-hacking-networks-mainframes-cyberpunk/)
- ツール・プログラム・マルウェアキットをダークウェブで購入。キーボード入力だがヘルプはいつでも呼べ、コマンドは覚えにくくない — [TheGamer](https://www.thegamer.com/midnight-protocol-hacking-networks-mainframes-cyberpunk/)
- ブラックハット／ホワイトハットどちらでも生計を立てられる — [TheGamer](https://www.thegamer.com/midnight-protocol-hacking-networks-mainframes-cyberpunk/)。選択が評判と出現ミッションを左右 — [GOG](https://www.gog.com/en/game/midnight_protocol)
- 「デッキ」＝ミッションに持ち込むプログラムの組。バランス型と特化型の構築がある。一部プログラムはホワイトハット評判で解禁される — [Screen Rant デッキ構築ガイド](https://screenrant.com/midnight-protocol-best-deck-builds-guide/)
- 評価: Softpedia 8/10、ミニマルなUIを評価、音楽は「ありがちなサイバー系」と批判。「簡単なゲームではない」 — [Softpedia](https://www.softpedia.com/reviews/games/pc/midnight-protocol-review-534571.shtml)。Steam日本語ページで「非常に好評」（89%、201件、取得時点） — [Steam](https://store.steampowered.com/app/1162700?l=japanese)

**Exapunks（2018, Zachtronics）**
- 小さなプログラム（アセンブリ風）を書いて模擬ネットワークを操作するプログラミングパズル。総当たり解法でも次に進めるがリーダーボードには乗らない。ネットワーク自作とWorkshop共有 — [Wikipedia](https://www.wikipedia.org/wiki/Exapunks), [PC Gamer](https://www.pcgamer.com/uk/exapunks-review/)
- 設計者は「ハッキングとは結局“かっこよさ”なのでは」と語り、リアルさよりスタイル優先。侵入口探しは省略し、最初からアクセス済みでペイロード作成に集中させる。「メカニクスで世界のあり方を伝える」が設計方針 — [Game Developer](https://gamedeveloper.com/design/how-i-exapunks-i-dev-zachtronics-finds-the-fun-in-hacking)
- 印刷可能な「ハッカー同人誌（zine）」が擬似マニュアル。チュートリアルと広告・論説・陰謀論記事が混在し、学習と世界観づくりを同時に行う — [Game Developer](https://gamedeveloper.com/design/how-i-exapunks-i-dev-zachtronics-finds-the-fun-in-hacking)
- PC Gamer 79点「天才にも馬鹿にも感じさせる」 — [PC Gamer](https://www.pcgamer.com/uk/exapunks-review/)

**Else Heart.Break()（2015）**
- 物語が先、コードは後。最初はハッキングを「魔法」として見せ、仲間やパーティを通じて自然にアンダーグラウンドへ — [Game Developer](https://gamedeveloper.com/design/how-i-else-heart-break-i-turns-players-into-coders)
- 知識はフロッピーのマニュアルやキャラによるオンデマンド提供。独自言語はBASIC風で寛容（セミコロン任意等）、エラーメッセージは修正へ誘導。「使える関数一覧パネル」で入力候補を常時提示。失敗しても別ルートへ進める — [Game Developer](https://gamedeveloper.com/design/how-i-else-heart-break-i-turns-players-into-coders)
- ハッキング中は頭上に光輪が出るなど「儀式」的演出 — [Game Developer](https://gamedeveloper.com/design/how-i-else-heart-break-i-turns-players-into-coders)
- 評価分裂: 「コード知識なしでも楽しめる満足なハッキングパズル」 — [PC Gamer](https://www.pcgamer.com/else-heartbreak-review/) vs 「経験の浅いプレイヤーには巨大な障壁」 — [Impulse Gamer](https://www.impulsegamer.com/?p=36531)

**Duskers（2016）**
- ほぼ全操作をコマンドラインで行い、最大4機のドローンを個別操作またはコマンドで指示。セミコロンで連結可。「コマンド入力が意外なほど楽しい」 — [God is a Geek](https://godisageek.com/reviews/duskers-review/), [Wikipedia](https://en.wikipedia.org/wiki/Duskers)

**Orwell（2016, Osmotic Studios）**
- 国家の工作員として監視ソースから脅威を探す — [Wikipedia](https://Www.wikipedia.org/wiki/Orwell_(video_game))
- GameSpot 8/10: 監視の論点を「一連の道徳的問題」として提示 — [GameSpot](https://gamespot.com/reviews/orwell-review/1900-6416580/)。PC Gamer 78 — [PC Gamer](https://pcgamer.com/orwell-review)
- 批判: 「点と点を辿るだけで調査している感がない」「見た目より直線的」 — [Well Played](https://www.well-played.com.au/orwell-review/)。監視国家の実務的問題が抜けている — [Vice](https://waypoint.vice.com/en_us/article/aevywb/orwell-delivers-a-great-story-but-says-nothing-about-surveillance)

**Hypnospace Outlaw（2019）**
- 90年代風の架空ネットの「取り締まり役」として著作権侵害やいじめを削除。最大の魅力は自分の“ネット警察”行為を問い直させる道徳的ジレンマ — [TechRaptor](https://techraptor.net/content/hypnospace-outlaw-review/), [Game Informer](https://www.gameinformer.com/review/hypnospace-outlaw/keeping-the-information-superhighway-safe-one-weird-case-at-a-time)
- OpenCritic Top Critic Average 83、93%推奨 — [OpenCritic](https://opencritic.com/game/7455/hypnospace-outlaw)

**Cyberpunk 2077 Breach Protocol（ミニゲーム）**
- コード行列から記号を選び、目標シーケンスをバッファに入れる。行→列→行と交互に選択が制限される。バッファ長＝試行回数／余裕。最初のクリックでタイマー開始。複数シーケンスの同時達成で追加報酬 — [PC Gamer](https://www.pcgamer.com/how-to-cyberpunk-2077-hacking-breach-protocol), [Cyberpunk Wiki](https://cyberpunk.fandom.com/wiki/Breach_Protocol)
- 2.0アップデート以降は敵には使えなくなった — [Cyberpunk Wiki](https://cyberpunk.fandom.com/wiki/Breach_Protocol)

**Bitburner / hackmud / Grey Hack / NITE Team 4**
- Bitburner: 無料・OSSの放置系。JavaScriptでゲームAPIに対しスクリプトを書いて進行（＝ハッキングよりプログラミング学習） — [HackerDNA](https://hackerdna.com/blog/hacking-games)
- hackmud: 永続マルチプレイのテキストMUD。「プログラミング技能が必要」 — [Steam Community](https://steamcommunity.com/app/469920/discussions/), [HackerDNA](https://hackerdna.com/blog/hacking-games)
- Grey Hack: 常時オンライン、手続き生成ネットワーク、実UNIXコマンド準拠。「しばらくすると退屈」との声 — [HackerDNA](https://hackerdna.com/blog/hacking-games)
- NITE Team 4: 最もリアル志向。ミッションが Recon → Exploitation → Raid のフェーズに分かれる — [HackerDNA](https://hackerdna.com/blog/hacking-games), [Malwarebytes](https://www.malwarebytes.com/ja/blog/news/2019/06/video-game-portrayals-of-hacking-nite-team-4)

### Inferences
- 「偵察（スキャン）→防御の型を判定→対応ツールを当てる→権限取得」というHacknet/Uplink型ループは、本作の攻撃ステージ（ping scan → port scan → 適合カード投入）とほぼ同型で、最も参考にしやすい。
- 「トレース切れ＝即失敗」ではなく「最後のチャンスを与える」Hacknetの救済設計は、カジュアル向けにそのまま応用できる（例: タイマー切れ時にPikoが「1手だけ巻き戻す」）。
- NITE Team 4のRecon/Exploit/Raidのフェーズ分けは、ステージ内UIを3段階（調べる→仕掛ける→目的達成）に区切る構成として借用できる。
- Exapunksの「侵入口探しを省略し“面白い部分”に集中」は、初心者向けに退屈な手順（実際のスキャン待ち等）をカット・自動化する根拠になる。
- プログラミング必須系（Bitburner/hackmud/Exapunks/Grey Hack）は本作のターゲット層には過剰。参考にすべきは演出と世界観づくり（zine的資料、儀式的演出）のみ。

### Gaps
- Hacker Evolution、Quadrilateral Cowboy、Hack 'n' Slash（Double Fine）、Watch Dogs、攻殻機動隊系ゲーム、Neon Noodles、日本の「ハッカーズ」系タイトル、Summer Wars的仮想世界ゲームは、今回の検索で信頼できる出典を取得できず未検証（Quadrilateral Cowboyは検索結果が無関係なMTG記事に埋もれた）。
- 参考（未検証・記憶ベース、要裏取り）: Hack 'n' Slashはゲーム内オブジェクトの変数（プロパティ）を書き換えて謎を解く設計、Watch Dogsは配管をつなぐ回転パズル型ミニゲーム、Quadrilateral Cowboyは簡易コマンドで扉やカメラを秒数指定で操作する設計、とされる。報告書で使う場合は一次資料確認が必要。
- 4Gamerによる日本語レビューは検索で見つからなかった（AUTOMATON・ファミ通で代替）。
- Midnight Protocolのトレース量の具体的数値、カードスロット数、カルマ値の詳細仕様は信頼できる出典を取得できず（公式Wiki等の確認が必要）。

---

## Q2. カード／ターン制ハッキングの仕組みと「ツールカード＋エネルギー」への対応付け

### Takeaway
Netrunner型（ICE＝防御層／ブレイカー＝対抗プログラム／ラン＝侵入行動／クレジット＝コスト）とMidnight Protocol型（ノード移動・ターン毎の検知・デッキ持ち込み）は、本作の「ツールカード＋エネルギー予算＋トレース」に直接マッピングできる。鍵は「防御の型と道具の型の対応」「エネルギーの経済的ジレンマ」「撤退（jack out）の選択肢」。

### Cited Findings
- Netrunner: ランナーはブレイカー（プログラムカード）でICEのサブルーチンを破る。破られなかったサブルーチンは発動し、ランが終了しなければICEを通過して先へ進む — [Netrunner Codex: The Runner's Turn](https://netrunnercodex.github.io/docs/introduction/runners_turn)
- 各ICEに接近するたびに「続行するか撤退（jack out）するか」を選ぶ（最初のICEでは不可） — [Netrunner Codex](https://netrunnercodex.github.io/docs/introduction/runners_turn)
- 「迂回（bypass）」は破らずに通過する別手段 — [Netrunner Codex](https://netrunnercodex.github.io/docs/introduction/runners_turn)
- 「企業がICEを起動するコスト vs ランナーのブレイカーが破るコスト」の綱引きがゲームの核 — [FFG Forum archive](https://ffg-forum-archive.entropicdreams.com/topic/217030-newbie)
- Midnight Protocol: 1ラウンド2回の行動、毎ラウンドの検知判定、検知を遅らせるツール、防御プログラムの除去／前進／迂回／待機の選択 — [TheGamer](https://www.thegamer.com/midnight-protocol-hacking-networks-mainframes-cyberpunk/)。ミッション前にデッキを構築（バランス型/特化型） — [Screen Rant](https://screenrant.com/midnight-protocol-best-deck-builds-guide/)
- Uplink: セキュリティ「種類×レベル」に同等以上の対抗プログラムを当てる — [Wikipedia](https://en.wikipedia.org/wiki/Uplink_(video_game))
- Hacknet: プログラムごとにメモリ消費＝同時実行数の予算制約 — [Wikipedia](https://en.wikipedia.org/wiki/Hacknet)
- Cyberpunk Breach Protocol: バッファ長が「使える手数」、複数目標の同時達成が上級報酬 — [PC Gamer](https://www.pcgamer.com/how-to-cyberpunk-2077-hacking-breach-protocol)

### Inferences（本作への対応表案）
| 参照メカニクス | 本作での置き換え案 |
|---|---|
| ICE（防御層、型あり） | 防御ノード: ファイアウォール／認証／証明書検証／DHCPスヌーピング等を「色・アイコンの型」で表示 |
| ブレイカー（型一致で破る） | ツールカード: 偽DHCPは「DHCP型」防御にのみ有効、偽証明書は「TLS型」に有効、など型一致ルール（防御ステージの色分けカードと色体系を共有すると学習が転移） |
| クレジット／メモリ | エネルギー予算（ステージ毎固定。余剰エネルギーでスコア／星） |
| 毎ラウンド検知・トレース | 「アラートゲージ」: 大きな操作（ポートスキャン全域など）ほど上昇。ping scanは低コスト低アラート、と現実の「目立つ／目立たない」を体感させる |
| bypass（迂回） | 別経路（別NIC・別ゲートウェイ）を使う＝ルーティング学習と結びつく |
| jack out（撤退） | 途中撤退で部分報酬。失敗の重さを軽減 |
| デッキ持ち込み | ステージ前に手札を3〜5枚選ぶ（序盤は固定手札で選択なし→中盤から選択） |
| バッファ長・複数目標 | 「サブ目標（ログを残さない等）」で星3評価。初心者は主目標のみでクリア可 |
- 攻撃ステージで「その攻撃がなぜ効いたか」を逆転して防御ステージで「どの設定カードで塞げるか」を問うと、ICE/ブレイカーの対称性が教育的な往復学習になる。

### Gaps
- Netrunnerのブレイカー強度（strength）とサブルーチン破りのコスト計算の正確な規則は、総合ルール本文を取得できず詳細未確認（[NISEI Comprehensive Rules](https://nullsignal.games/wp-content/uploads/2021/10/NISEI-Comprehensive-Rules-v1.5-clean.pdf) 6.4〜6.9節参照）。
- Hacknet Labyrinths固有の新ツール／セキュリティの具体的仕組みは出典で確認できず。

---

## Q3. 贖罪・道徳的転換（ブラックハット→ホワイトハット）の物語構造

### Takeaway
調査範囲のハッキングゲームでは「明確な贖罪アーク」より「陣営選択による分岐（Uplink）」「評判（ブラック/ホワイト）で解禁要素が変わる（Midnight Protocol）」「自分の行為を問い直させるジレンマ（Hypnospace Outlaw, Orwell）」「陰謀を暴く側へ回る（Hacknet）」が主流。本作の一本道の成長物語には、これらを「小さな選択の積み重ね＋最終的な気付き」として組み合わせるのが適する。

### Cited Findings
- Midnight Protocol: 主人公は情報流出で逮捕され証拠不十分で釈放されたハクティビスト。選択が評判と出現ミッションを形作る — [GOG](https://www.gog.com/en/game/midnight_protocol)。ブラック／ホワイトどちらでも生計可 — [TheGamer](https://www.thegamer.com/midnight-protocol-hacking-networks-mainframes-cyberpunk/)。ホワイトハット評判で解禁されるプログラムがある — [Screen Rant](https://screenrant.com/midnight-protocol-best-deck-builds-guide/)
- Uplink: 破壊側／防御側／不参加の3分岐、不参加でも世界が自走 — [Wikipedia](https://en.wikipedia.org/wiki/Uplink_(video_game))
- Hacknet: ハクティビスト集団に入り依頼をこなすうち、セキュリティ企業の陰謀を暴く役回りへ。仕事の中には心臓ペースメーカー停止のような倫理的に重い依頼も登場 — [Wikipedia](https://en.wikipedia.org/wiki/Hacknet)
- Hypnospace Outlaw: 取り締まり行為自体の正しさを問う複雑な道徳的難問が最大の魅力 — [TechRaptor](https://techraptor.net/content/hypnospace-outlaw-review/)
- Orwell: 監視の論点を「一連の道徳的問題」として提示 — [GameSpot](https://gamespot.com/reviews/orwell-review/1900-6416580/)。一方「直線的」「点を辿るだけ」と批判 — [Well Played](https://www.well-played.com.au/orwell-review/)
- Else Heart.Break(): 仲間やパーティを通じて徐々にアンダーグラウンドへ引き込む導入 — [Game Developer](https://gamedeveloper.com/design/how-i-else-heart-break-i-turns-players-into-coders)

### Inferences
- 本作の「NULL ROUTE」加入→白帽化は、Hacknet型「組織の依頼をこなすうちに依頼の裏（被害者側の視点）が見える」構造が自然。攻撃ステージの直後に、同じネットワークの“被害者側”を防御ステージで体験させると、転換が説教でなくメカニクスで伝わる（Exapunks設計者の「メカニクスで伝える」方針と整合）。
- Midnight Protocol型の評判ゲージは導入しても良いが、カジュアル層向けには「失敗ルートで詰む」分岐は避け、評判は解禁カードや会話差分程度に留めるのが安全（Uplinkの“不参加でも世界は進む”のような救済）。
- Hacknetの「ペースメーカー停止」級の重い依頼は対象層には重すぎる。代わりに「学校の掲示板」「近所のカフェWi-Fi」など身近で被害が想像できる規模感で「これはやりすぎでは？」とPikoが疑問を呈する程度の“ちょうどいい違和感”を置く。
- Orwellへの批判（直線的で“調べている感”が薄い）は、本作でも物語選択が見せかけだけにならないよう、選択が次ステージの手札やログ内容に少しでも反映される設計が望ましいことを示唆。

### Gaps
- 「完全なブラックハット→ホワイトハット転向」を主軸に据えたハッキングゲームの事例は、今回の検索で確証のある出典を見つけられなかった。
- Midnight Protocolのカルマ（評判）システムの具体的な数値・エンディング差分は未確認。

---

## Q4. 「偽ターミナル」を満足感ありつつ非プログラマーにも親しみやすくする要素

### Takeaway
成功例に共通するのは (1) 常時呼べる `help` と自動開始チュートリアル、(2) GUI（マウス）とターミナルの二重入力、(3) 入力候補の常時提示／補完、(4) 寛容な文法と修正へ導くエラーメッセージ、(5) 音楽・カウントダウン・クラッシュ画面などの演出。リアルさの浅さは一部の上級者から批判されるが、初心者評価はむしろ高い。

### Cited Findings
- 自動チュートリアル、`help`常時、マウスでも接続可能、素人でも「本物のハッカーになったような高揚感」 — [AUTOMATON](https://automaton-media.com/articles/impressionjp/hacknet-review/)
- トレースの制限時間による「タイピングゲームに近い緊張感」、要所のエレクトロBGM、ブルースクリーン風ゲームオーバー — [AUTOMATON](https://automaton-media.com/articles/impressionjp/hacknet-review/)
- Tab補完、遅いタイピストでも心配不要、GUIでファイル・ネットワーク移動が楽 — [Capsule Computers](https://www.capsulecomputers.com.au/?p=268401)
- ターミナルの浅さ（echoなし）への批判 — [Metacritic](https://www.metacritic.com/game/hacknet/)
- 関数一覧パネル、寛容な文法、修正に導くエラーメッセージ、失敗しても別ルート — [Game Developer: Else Heart.Break()](https://gamedeveloper.com/design/how-i-else-heart-break-i-turns-players-into-coders)
- zine型マニュアルで学習と世界観を両立 — [Game Developer: Exapunks](https://gamedeveloper.com/design/how-i-exapunks-i-dev-zachtronics-finds-the-fun-in-hacking)
- Midnight Protocol: ヘルプ常時、コマンドは覚えやすい、ミニマルUIが雰囲気に合う — [TheGamer](https://www.thegamer.com/midnight-protocol-hacking-networks-mainframes-cyberpunk/), [Softpedia](https://www.softpedia.com/reviews/games/pc/midnight-protocol-review-534571.shtml)
- Duskers: コマンド入力自体が楽しい、セミコロンで連結 — [God is a Geek](https://godisageek.com/reviews/duskers-review/)
- 設計者の言「ハッキングとは結局かっこよさ」— スタイル優先 — [Game Developer](https://gamedeveloper.com/design/how-i-exapunks-i-dev-zachtronics-finds-the-fun-in-hacking)
- 音楽の少なさ・ありがちさは複数作で主要な不満点 — [AUTOMATON](https://automaton-media.com/articles/impressionjp/hacknet-review/), [Softpedia](https://www.softpedia.com/reviews/games/pc/midnight-protocol-review-534571.shtml)

### Inferences（本作への具体案）
- **カード→ログ方式**: カードをドラッグすると、ターミナル風ログに「それっぽいが実在に近い」コマンド行（例: `ping 192.168.1.0/24`）が自動で流れる。プレイヤーは打たなくてよいが“本物の気配”を得る。ログ行をタップすると平易な日本語解説（Pikoの吹き出し）を表示。
- **段階的キーボード化（任意）**: 上級者向けに、同じ操作を短いコマンド入力でも実行可能にし、Tab補完と候補リストを表示（Hacknetの二重入力方式）。初心者は一切タイプ不要。
- **寛容エラー**: 型違いのカードを置いたら「エラー」ではなく「このポートは閉じてるみたい…別の入口は？」とヒント化（Else Heart.Break()型）。
- **緊張演出**: アラートゲージ上昇でBGMテンポアップ、画面端のグリッチ、残り数手で警告色。ゲージ満了時は即失敗ではなく「緊急回避カード1枚」または「Pikoの巻き戻し」で救済（Hacknetの最後のチャンス）。
- **失敗画面**: ブルースクリーン風の“お約束”をパステル世界観に合わせたかわいいパロディに（例: Pikoが目を回すエラー画面）— 具体デザインは独自に。
- **zine的資料**: 用語集やNULL ROUTE内部の「会報」を読み物として配置し、学習内容（DHCP、DNS、証明書）を世界観内記事として提供（Exapunksのzine方式の一般化）。
- **音楽**: 複数作で曲数不足が批判点 → 少なくとも「表（パステル）／裏（ネオン）／アラート時」の3系統とステージ毎の変化を用意。
- **借用可能 vs ハードコア過ぎ**:
  - 借用可: 偵察→型合わせ→権限取得ループ、トレースカウントダウン（救済付き）、ノードマップ、デッキ持ち込み、評判による解禁、`help`常時、GUI/ターミナル二重化、zine型資料、セミコロン連結のような“コンボ”（カード連鎖ボーナスとして）。
  - ハードコア過ぎ: 実プログラミング（Bitburner/hackmud/Exapunks/Grey Hack）、自由入力の実UNIXシェル再現、永続オンラインPvP（hackmud/Grey Hack）、プロキシ多段の手動管理、リアルな攻撃手順（NITE Team 4レベル）、重い倫理題材（医療機器停止など）。

### Gaps
- フェイクターミナルのUXに関するGDC講演等の一次資料（Hacknet開発者の講演など）は今回取得できず。
- 日本の初心者層（ライトゲーマー）に限定したハッキングゲームの受容調査（4Gamer等）は見つからなかった。
