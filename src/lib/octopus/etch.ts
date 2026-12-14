/**
 * Weitere Kupferstich-Elemente in derselben Technik wie der Oktopus (engraving.ts):
 * parallele Linien, deren Breite dem Licht folgt (Lambert, Exponent 1.4), Licht von links oben.
 * Alle Funktionen zeichnen in Gerätepixeln auf einen 2D-Kontext. Farbe kommt von außen (Token über CSS).
 * Kugel, Würfel, Kegel für die drei Säulen auf der Startseite (EtchSolid.astro).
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
 * Kegel mit Mantellinien, die am Körper hängen: dreht er sich um seine Achse, wandern sie seitlich und
 * ändern mit dem festen Licht ihre Stärke. pitch = Blick von oben (Grundfläche als Ellipse), 0 = Seitenansicht, Dreieck.
 */
export function cone(c: Ctx, x: number, y: number, r: number, h: number, color: string, t = 0, yaw = 0, pitch = Math.asin(0.32)) {
  const rot = rotator(yaw, pitch);
  const n = 52;
  const P = (v: V3): [number, number] => {
    const q = rot(v);
    return [x + q[0], y - q[1]];
  };
  const apex = P([0, h / 2, 0]);
  c.fillStyle = color;
  c.strokeStyle = color;
  c.beginPath();
  const len = Math.hypot(r, h);
  for (let k = 0; k < n; k++) {
    const f = (k / n) * Math.PI * 2;
    const nn = rot([(h * Math.cos(f)) / len, r / len, (h * Math.sin(f)) / len]);
    if (nn[2] <= 0.01) continue;
    const base = P([r * Math.cos(f), -h / 2, r * Math.sin(f)]);
    const sp = ((2 * Math.PI * r) / n) * Math.sqrt(nn[2]) + 1;
    const w = mix(Math.max(0.35, ink(shade(nn), sp)), sp * 0.6, t);
    seg(c, apex, base, 0, w);
  }
  c.fill();
  // Umriss: Mantelkanten zu den äußersten Punkten der Grundfläche, vordere Hälfte des Randes
  const rim: [number, number][] = [];
  for (let s = 0; s <= 96; s++) {
    const f = (s / 96) * Math.PI * 2;
    rim.push(P([r * Math.cos(f), -h / 2, r * Math.sin(f)]));
  }
  let li = 0, ri = 0;
  rim.forEach((p, i) => {
    if (p[0] < rim[li][0]) li = i;
    if (p[0] > rim[ri][0]) ri = i;
  });
  // vorderer (unterer) Bogen von links nach rechts
  const front: [number, number][] = [];
  const by = rim.reduce((m, p) => m + p[1], 0) / rim.length;
  for (const p of rim) if (p[1] >= by - 1e-6) front.push(p);
  front.sort((a, b) => a[0] - b[0]);
  c.lineWidth = Math.max(1, r * 0.015);
  c.beginPath();
  c.moveTo(rim[li][0], rim[li][1]);
  c.lineTo(apex[0], apex[1]);
  c.lineTo(rim[ri][0], rim[ri][1]);
  for (let i = front.length - 1; i >= 0; i--) c.lineTo(front[i][0], front[i][1]);
  c.closePath();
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
