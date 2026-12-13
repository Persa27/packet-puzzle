// Shared helpers for the launcher scripts (play.cmd / test.cmd).
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Runs a command in the project root with inherited output. Returns its exit code. */
export function run(command, args = []) {
  const r = spawnSync(command, args, { cwd: root, stdio: 'inherit', shell: true });
  return r.status ?? 1;
}

/** Installs dependencies on first use. Returns false when installation failed. */
export function ensureDeps() {
  if (existsSync(join(root, 'node_modules'))) return true;
  console.log('[準備] 依存パッケージをインストールしています...');
  if (run('npm', ['install']) !== 0) {
    console.error('[エラー] npm install に失敗しました。');
    return false;
  }
  return true;
}

export function report(code) {
  console.log('');
  console.log(code === 0 ? '[結果] 成功しました' : `[結果] 失敗しました（終了コード ${code}）`);
  return code;
}
