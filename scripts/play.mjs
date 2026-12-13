// Starts the game. Usage: play.cmd [preview]   (NO_OPEN=1 skips opening the browser)
import { ensureDeps, report, run } from './lib.mjs';

const mode = process.argv[2] ?? 'dev';
const open = process.env.NO_OPEN ? [] : ['--open'];

function main() {
  if (!ensureDeps()) return 1;
  if (mode === 'dev') {
    console.log('[起動] 開発サーバー  http://localhost:5173/packet-puzzle/');
    console.log('       ファイルを保存すると画面が自動で更新されます。終了は Ctrl+C');
    return run('npx', ['vite', '--port', '5173', ...open]);
  }
  if (mode === 'preview') {
    console.log('[ビルド] 公開用のファイルを作成しています...');
    if (run('npm', ['run', 'build']) !== 0) return report(1);
    console.log('[起動] 公開版プレビュー  http://localhost:4173/packet-puzzle/');
    console.log('       終了は Ctrl+C');
    return run('npx', ['vite', 'preview', '--port', '4173', ...open]);
  }
  console.error(`[エラー] 不明なモードです: ${mode}（使えるのは preview だけです）`);
  return 1;
}

process.exit(main());
