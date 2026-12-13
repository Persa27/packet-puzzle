import { ja } from './ja';

export { ja };

/** Looks up a message. Missing keys return the key itself; `{name}` is replaced from params. */
export function t(key: string, params?: Record<string, string | number>): string {
  const text = ja[key] ?? key;
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m));
}
