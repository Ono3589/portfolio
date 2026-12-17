/**
 * Weitere Kupferstich-Elemente in derselben Technik wie der Oktopus (engraving.ts):
 * parallele Linien, deren Breite dem Licht folgt (Lambert, Exponent 1.4), Licht von links oben.
 * Alle Funktionen zeichnen in Gerätepixeln auf einen 2D-Kontext. Farbe kommt von außen (Token über CSS).
 * Kugel, Würfel, Pyramide für die drei Säulen auf der Startseite (EtchSolid.astro), Wasseroberfläche (EtchWaves.astro).
 * Die Körper sind echt räumlich: Stichlinien hängen am Körper, das Licht bleibt fest (links oben).
 * yaw dreht um die senkrechte Achse, pitch neigt den Blick von oben. Parameter t (0..1) flacht ab:
 * die Linien schwellen an, bis sie zur Fläche verschmelzen (Kreis, Quadrat, Dreieck).
 */

export type Ctx = CanvasRenderingContext2D;
const L = (() => {
  const v = [-0.55, -0.6, 0.6];
  const n = Math.hypot(v[0], v[1], v[2]);
  return v.map((x) => x / n) as [number, number, number];
})();

/** Strichbreite aus Helligkeit I (0..1) und Linienabstand sp, wie im Oktopus */
const ink = (I: number, sp: number, k = 0.62) => (sp * k * (0.12 + 0.88 * Math.pow(1 - Math.max(0, Math.min(1, I)), 1.4))) / 2;
const lam = (nx: number, ny: number, nz: number) => Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const sstep = (a: number, b: number, x: number) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

type V3 = [number, number, number];
/** Drehung um y (Gieren), dann um x (Blick von oben). Koordinaten: x rechts, y oben, z zum Betrachter. */
const rotator = (yaw: number, pitch: number) => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return (v: V3): V3 => {
    const x1 = v[0] * cy + v[2] * sy;
    const z1 = -v[0] * sy + v[2] * cy;
    return [x1, v[1] * cp - z1 * sp, v[1] * sp + z1 * cp];
  };
};
/** Licht im Bildschirmraum (y nach unten) für eine gedrehte Normale (y nach oben) */
const shade = (n: V3) => lam(n[0], -n[1], n[2]);
/** Strichstück von a nach b mit Halbbreiten wa, wb als Viereck in den aktuellen Pfad */
const seg = (c: Ctx, a: [number, number], b: [number, number], wa: number, wb: number) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  c.moveTo(a[0] + nx * wa, a[1] + ny * wa);
  c.lineTo(b[0] + nx * wb, b[1] + ny * wb);
  c.lineTo(b[0] - nx * wb, b[1] - ny * wb);
  c.lineTo(a[0] - nx * wa, a[1] - ny * wa);
  c.closePath();
};

/**
 * Kugel aus Breitenkreisen um eine Achse, die in Ruhe zum Betrachter zeigt (von vorn: konzentrische Ringe,
 * wie die Nabe des Oktopus). Dreht sie sich, werden die Ringe zu Ellipsen und wandern über die Kugel.
 */
export function sphere(c: Ctx, x: number, y: number, R: number, rings = 11, color: string, t = 0, yaw = 0, pitch = 0) {
  const rot = rotator(yaw, pitch);
  c.fillStyle = color;
  c.strokeStyle = color;
  c.lineWidth = Math.max(1, R * 0.012);
  c.beginPath();
  c.arc(x, y, R, 0, Math.PI * 2);
  c.stroke();
  const sp = R / (rings + 0.5);
  const N = 120;
  c.beginPath();
  for (const side of [1, -1]) {
    for (let r = 1; r <= rings; r++) {
      const q = r / (rings + 0.5);
      const qz = Math.sqrt(Math.max(0, 1 - q * q)) * side;
      let prev: { p: [number, number]; w: number } | null = null;
      for (let s = 0; s <= N; s++) {
        const a = (s / N) * Math.PI * 2;
        const n = rot([q * Math.cos(a), q * Math.sin(a), qz]);
        if (n[2] < 0) {
          prev = null;
          continue;
        }
        // zum Rand hin (n.z klein) rücken die Linien optisch zusammen, also dünner
        const w = mix(ink(shade(n), sp, 0.42) * (0.35 + 0.65 * Math.sqrt(n[2])), sp * 0.56, t);
        const p: [number, number] = [x + n[0] * R, y - n[1] * R];
        if (prev) seg(c, prev.p, p, prev.w, w);
        prev = { p, w };
      }
    }
  }
  c.fill('nonzero');
  c.beginPath();
  c.arc(x, y, sp * 0.6 * t, 0, Math.PI * 2);
  c.fill();
  if (t > 0.5) {
    c.globalAlpha = sstep(0.5, 1, t);
    c.beginPath();
    c.arc(x, y, R, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
  }
}

/**
 * Pyramide mit quadratischer Grundfläche. Jede Seitenfläche aus Linien, die von der Spitze zur Grundkante laufen,
 * Breite nach Licht. Ruhe: über Eck und leicht von oben gesehen; frontal und waagrecht gesehen bleibt ein Dreieck.
 * b = halbe Kantenlänge der Grundfläche, h = Höhe.
 */
export function pyramid(c: Ctx, x: number, y: number, b: number, h: number, color: string, t = 0, yaw = -Math.PI / 4, pitch = 0.33) {
  const rot = rotator(yaw, pitch);
  const P = (v: V3): [number, number] => {
    const q = rot(v);
    return [x + q[0], y - q[1]];
  };
  const A: V3 = [0, h / 2, 0];
  const B: V3[] = [[-b, -h / 2, b], [b, -h / 2, b], [b, -h / 2, -b], [-b, -h / 2, -b]];
  const n = 18;
  c.fillStyle = color;
  c.strokeStyle = color;
  const vis: [number, number][][] = [];
  c.beginPath();
  for (let f = 0; f < 4; f++) {
    const p0 = B[f];
    const p1 = B[(f + 1) % 4];
    // Normale aus dem Kreuzprodukt (p1 - p0) x (A - p0), nach außen
    const u: V3 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const v: V3 = [A[0] - p0[0], A[1] - p0[1], A[2] - p0[2]];
    let nn: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...nn);
    nn = rot([nn[0] / l, nn[1] / l, nn[2] / l]);
    if (nn[2] < 0.02) continue;
    const a = P(A);
    const q0 = P(p0);
    const q1 = P(p1);
    vis.push([a, q0, q1]);
    const sp = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) / n;
    const w = mix(Math.max(0.3, ink(shade(nn), sp, 0.7)), sp * 0.6, t);
    for (let k = 0; k < n; k++) {
      const m = (k + 0.5) / n;
      seg(c, a, [q0[0] + (q1[0] - q0[0]) * m, q0[1] + (q1[1] - q0[1]) * m], 0, w);
    }
  }
  c.fill();
  c.lineWidth = Math.max(1, b * 0.02);
  c.beginPath();
  for (const q of vis) {
    c.moveTo(q[0][0], q[0][1]);
    c.lineTo(q[1][0], q[1][1]);
    c.lineTo(q[2][0], q[2][1]);
    c.closePath();
  }
  c.stroke();
  if (t > 0.5) {
    c.globalAlpha = sstep(0.5, 1, t);
    c.fill();
    c.globalAlpha = 1;
  }
}

/**
 * Würfel, echt räumlich gedreht und parallel projiziert. Ruhe (yaw −45°, Blick von oben): isometrisch.
 * Jede Fläche eine Schraffurrichtung, Strichbreite nach Licht. Mit t wächst er, damit das Quadrat am Ende neben Kreis und Dreieck besteht.
 */
export function cube(c: Ctx, x: number, y: number, s: number, color: string, t = 0, yaw = -Math.PI / 4, pitch = Math.atan(1 / Math.SQRT2)) {
  const rot = rotator(yaw, pitch);
  const a = (s / 2) * mix(1, 1.6, t);
  const pr = (v: V3): [number, number] => {
    const r = rot(v);
    return [x + r[0] * a, y - r[1] * a];
  };
  const F: { n: V3; p: V3[]; k: number }[] = [
    { n: [0, 0, 1], p: [[-1, 1, 1], [-1, -1, 1], [1, -1, 1], [1, 1, 1]], k: 16 },
    { n: [0, 0, -1], p: [[1, 1, -1], [1, -1, -1], [-1, -1, -1], [-1, 1, -1]], k: 16 },
    { n: [1, 0, 0], p: [[1, 1, 1], [1, 1, -1], [1, -1, -1], [1, -1, 1]], k: 18 },
    { n: [-1, 0, 0], p: [[-1, 1, -1], [-1, 1, 1], [-1, -1, 1], [-1, -1, -1]], k: 18 },
    { n: [0, 1, 0], p: [[-1, 1, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1]], k: 14 },
    { n: [0, -1, 0], p: [[-1, -1, -1], [-1, -1, 1], [1, -1, 1], [1, -1, -1]], k: 14 },
  ];
  c.fillStyle = color;
  c.strokeStyle = color;
  const vis: [number, number][][] = [];
  for (const f of F) {
    const nr = rot(f.n);
    if (nr[2] < 0.02) continue;
    const q = f.p.map(pr);
    vis.push(q);
    const sp = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) / f.k;
    const w = mix(Math.max(0.3, ink(shade(nr), sp, 0.7)), sp * 0.56, t);
    c.beginPath();
    for (let k = 0; k < f.k; k++) {
      const u = (k + 0.5) / f.k;
      const ox = (q[3][0] - q[0][0]) * u;
      const oy = (q[3][1] - q[0][1]) * u;
      c.moveTo(q[0][0] + ox, q[0][1] + oy);
      c.lineTo(q[1][0] + ox, q[1][1] + oy);
    }
    c.lineWidth = 2 * w;
    c.stroke();
  }
  c.lineWidth = Math.max(1, s * 0.012);
  c.beginPath();
  for (const q of vis) {
    c.moveTo(q[0][0], q[0][1]);
    for (let k = 1; k < 4; k++) c.lineTo(q[k][0], q[k][1]);
    c.closePath();
  }
  c.stroke();
  if (t > 0.5) {
    c.globalAlpha = sstep(0.5, 1, t);
    c.fill();
    c.globalAlpha = 1;
  }
}

/**
 * Wasseroberfläche: waagrechte Linien über einer Wellenfläche, Breite nach Neigung zum Licht.
 * t = Zeit in Sekunden für das Wogen. fade 'down': kräftig oben, zur Tiefe hin feiner; 'up' umgekehrt.
 */
export function waves(
  c: Ctx,
  w: number,
  h: number,
  color: string,
  opts: { lines?: number; amp?: number; t?: number; fade?: 'down' | 'up' | 'none' } = {},
) {
  const { lines = 26, amp = 0.25, t = 0, fade = 'none' } = opts;
  // oben und unten um die Wellenhöhe einrücken, damit keine Kämme am Bandrand abgeschnitten werden
  const A0 = (h / lines) * amp * 3;
  const pad = A0 * 1.15 + 1;
  const sp = (h - 2 * pad) / lines;
  const A = sp * amp * 3;
  const H = (x: number, y: number) =>
    A *
    (Math.sin(x * 0.012 + y * 0.004 + t * 0.6) * 0.6 +
      Math.sin(x * 0.027 - y * 0.011 - t * 0.9) * 0.3 +
      Math.sin(x * 0.055 + y * 0.02 + t * 1.3) * 0.12);
  c.fillStyle = color;
  c.beginPath();
  const step = 4;
  for (let i = 0; i < lines; i++) {
    const y0 = pad + (i + 0.5) * sp;
    const f = fade === 'down' ? 1 - i / lines : fade === 'up' ? (i + 1) / lines : 1;
    // Jede Linie läuft frei aus: eigener Anfang und eigenes Ende, spitz zulaufend wie ein Stichel-Strich,
    // nie vom Bandrand abgeschnitten
    const hsh = (k: number) => {
      const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    const x0 = w * (0.01 + 0.14 * hsh(1));
    const x1 = w * (0.99 - 0.14 * hsh(2));
    const L = (x1 - x0) * 0.18;
    const top: number[] = [];
    const bot: number[] = [];
    for (let x = x0; x <= x1 + 0.01; x = Math.min(x + step, x1 + (x < x1 ? 0 : 1))) {
      const hy = H(x, y0);
      const dx = (H(x + 1, y0) - H(x - 1, y0)) / 2;
      const dy = (H(x, y0 + 1) - H(x, y0 - 1)) / 2;
      const n = Math.hypot(dx, dy, 1);
      const I = lam(-dx / n, -dy / n, 1 / n) * 0.9 + 0.1;
      const taper = Math.min(sstep(x0, x0 + L, x), sstep(x1, x1 - L, x));
      const ww = Math.max(0.3, ink(1 - (1 - I) * 1.6, sp, 0.45) * (0.25 + 0.75 * f)) * taper;
      top.push(x, y0 + hy - ww);
      bot.push(x, y0 + hy + ww);
    }
    c.moveTo(top[0], top[1]);
    for (let k = 2; k < top.length; k += 2) c.lineTo(top[k], top[k + 1]);
    for (let k = bot.length - 2; k >= 0; k -= 2) c.lineTo(bot[k], bot[k + 1]);
    c.closePath();
  }
  c.fill();
}
