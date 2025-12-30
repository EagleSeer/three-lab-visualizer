const Xn = 0.95047;
const Yn = 1.00000;
const Zn = 1.08883;

function srgbToLinear(c8) {
  const c = c8 / 255;
  return (c <= 0.04045) ? (c / 12.92) : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function srgbToXyz(r8, g8, b8) {
  const r = srgbToLinear(r8);
  const g = srgbToLinear(g8);
  const b = srgbToLinear(b8);
  const x = r * 0.4124564 + g * 0.3575761 + b * 0.1804375;
  const y = r * 0.2126729 + g * 0.7151522 + b * 0.0721750;
  const z = r * 0.0193339 + g * 0.1191920 + b * 0.9503041;
  return { x, y, z };
}

function f(t) {
  const d = 6 / 29;
  const d3 = d * d * d;
  return (t > d3) ? Math.cbrt(t) : (t / (3 * d * d) + 4 / 29);
}

export function xyzToLab({ x, y, z }) {
  const fx = f(x / Xn);
  const fy = f(y / Yn);
  const fz = f(z / Zn);
  const L = 116 * fy - 16;
  const a = 500 * (fx - fy);
  const b = 200 * (fy - fz);
  return { L, a, b };
}

export function srgbToLab(r, g, b) {
  return xyzToLab(srgbToXyz(r, g, b));
}

export function deltaE76(lab1, lab2) {
  const dL = lab1.L - lab2.L;
  const da = lab1.a - lab2.a;
  const db = lab1.b - lab2.b;
  return Math.sqrt(dL*dL + da*da + db*db);
}

export function labToVector3(THREE, lab) {
  return new THREE.Vector3(lab.a, lab.L, lab.b);
}
