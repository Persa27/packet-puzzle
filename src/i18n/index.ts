import { ja } from './ja';

export { ja };

/** Looks up a message. Missing keys return the key itself; `{name}` is replaced from params. */
export function t(key: string, params?: Record<string, string | number>): string {
  const text = ja[key] ?? key;
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m));
}

const NAME_PREFIX: Record<string, string> = {
  pc: 'PC',
  server: 'サーバー',
  router: 'ルーター',
  r: 'ルーター',
  switch: 'スイッチ',
  sw: 'スイッチ',
  internet: 'インターネット',
  camera: 'カメラ',
  cam: 'カメラ',
};

/**
 * The name shown for a device: 'pc1' → 'PC1', 'r1' → 'ルーター1', 'sw' → 'スイッチ'.
 * A level can override one with the key 'name.<id>'.
 */
export function deviceName(id: string, kind: string): string {
  const custom = ja[`name.${id}`];
  if (custom) return custom;
  const m = /^([a-z]+?)(\d*)$/.exec(id);
  const prefix = m && NAME_PREFIX[m[1]!];
  if (m && prefix) return prefix + m[2]!;
  return ja[`device.${kind}`] ?? id;
}
