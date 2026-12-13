# packet-puzzle
ネットワークの基礎をパズル形式で学ぶことのできるゲーム

## ゲームの起動

`play.cmd` をダブルクリックするか、ターミナルから実行します。ブラウザでゲームが開きます（初回は依存パッケージを自動でインストールします）。終了はターミナルで Ctrl+C。

| コマンド | 内容 |
|---|---|
| `.\\play.cmd` | 開発サーバーを起動（http://localhost:5173/packet-puzzle/ 、保存すると自動で更新） |
| `.\\play.cmd preview` | 公開用にビルドしてプレビュー（http://localhost:4173/packet-puzzle/ 、GitHub Pages と同じ内容） |

環境変数 `NO_OPEN=1` でブラウザを自動で開かないようにできます。

## テストの実行

`test.cmd` をダブルクリックするか、ターミナルから実行します（初回は依存パッケージを自動でインストールします）。

| コマンド | 内容 |
|---|---|
| `.\test.cmd` | lint、型チェック、全テスト（`npm run check` と同じ） |
| `.\test.cmd watch` | 保存するたびにテストを再実行 |
| `.\test.cmd tests\sim\nat.test.ts` | 指定したテストファイルだけ実行 |
