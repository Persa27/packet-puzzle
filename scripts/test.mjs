// Runs checks. Usage: test.cmd [watch | <test file>]
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ensureDeps, report, root, run } from './lib.mjs';

const arg = process.argv[2];

function main() {
  if (!ensureDeps()) return report(1);
  if (arg === undefined) {
    console.log('[実行] lint、型チェック、全テスト');
    return report(run('npm', ['run', 'check']));
  }
  if (arg === 'watch') {
    console.log('[実行] 監視モード（保存するたびに再実行。終了は q または Ctrl+C）');
    return run('npx', ['vitest']);
  }
  if (!existsSync(join(root, arg))) {
    console.error(`[エラー] テストファイルが見つかりません: ${arg}`);
    return report(1);
  }
  console.log(`[実行] ${arg}`);
  return report(run('npx', ['vitest', 'run', `"${arg}"`]));
}

process.exit(main());
