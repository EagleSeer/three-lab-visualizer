export function $(sel) {
  const el = document.querySelector(sel);
  if (!el) throw new Error(`Missing element: ${sel}`);
  return el;
}
export function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
