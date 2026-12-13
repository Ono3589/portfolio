/**
 * Weitere Kupferstich-Elemente in derselben Technik wie der Oktopus (engraving.ts):
 * parallele Linien, deren Breite dem Licht folgt (Lambert, Exponent 1.4), Licht von links oben.
 * Alle Funktionen zeichnen in Gerätepixeln auf einen 2D-Kontext. Farbe kommt von außen (Token über CSS).
 * Kugel, Würfel, Kegel für die drei Säulen auf der Startseite (EtchSolid.astro).
 * Parameter t (0..1) flacht den Körper ab: 0 = räumlicher Stich, 1 = flache Fläche (Kreis, Quadrat, Dreieck).
 * Die Linien schwellen dabei an, bis sie zur Fläche verschmelzen.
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

/** Kugel aus konzentrischen Ringen (wie die Nabe des Oktopus); t: Ringe verschmelzen zur Scheibe */
export function sphere(c: Ctx, x: number, y: number, R: number, rings = 11, color: string, t = 0) {
  c.fillStyle = color;
  c.strokeStyle = color;
  c.lineWidth = Math.max(1, R * 0.012);
  c.beginPath();
  c.arc(x, y, R, 0, Math.PI * 2);
  c.stroke();
  const sp = R / (rings + 0.5);
  const seg = 96;
  c.beginPath();
  c.arc(x, y, sp * 0.55 * t, 0, Math.PI * 2);
  for (let r = 1; r <= rings; r++) {
    const rho = (R * r) / (rings + 0.5);
    const q = rho / R;
    const qz = Math.sqrt(Math.max(0, 1 - q * q));
    const o: number[] = [];
    const i: number[] = [];
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const w = Math.min(mix(ink(lam(q * dx, q * dy, qz), sp, 0.42), sp * 0.56, t), R - rho);
      o.push(x + dx * (rho + w), y + dy * (rho + w));
      i.push(x + dx * (rho - w), y + dy * (rho - w));
    }
    c.moveTo(o[0], o[1]);
    for (let k = 2; k < o.length; k += 2) c.lineTo(o[k], o[k + 1]);
    c.closePath();
    c.moveTo(i[i.length - 2], i[i.length - 1]);
    for (let k = i.length - 4; k >= 0; k -= 2) c.lineTo(i[k], i[k + 1]);
    c.closePath();
  }
  c.fill('nonzero');
  if (t > 0.6) {
    c.globalAlpha = sstep(0.6, 1, t);
    c.beginPath();
    c.arc(x, y, R, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
  }
}

/** Kegel: Linien von der Spitze zur Grundfläche, Breite nach Licht; t: Grundfläche wird zur Linie, Kegel zum Dreieck */
export function cone(c: Ctx, x: number, y: number, r: number, h: number, color: string, t = 0) {
  const e = 0.32 * (1 - t);
  const n = 26;
  const ax = x;
  const ay = y - h / 2;
  const by = y + h / 2;
  c.fillStyle = color;
  c.strokeStyle = color;
  c.lineWidth = Math.max(1, r * 0.015);
  c.beginPath();
  for (let k = 0; k < n; k++) {
    const th = -Math.PI / 2 + ((k + 0.5) / n) * Math.PI;
    const bx = x + r * Math.sin(th);
    const byy = by + r * e * Math.cos(th);
    const k2 = r / Math.hypot(r, h);
    const sp = ((r * Math.PI) / n) * Math.cos(th) + 2;
    const w = mix(Math.max(0.35, ink(lam(Math.sin(th) * (1 - k2), -k2, Math.cos(th) * (1 - k2)), sp)), sp * 0.6, t);
    const dx = bx - ax;
    const dy = byy - ay;
    const l = Math.hypot(dx, dy);
    const nx = -dy / l;
    const ny = dx / l;
    c.moveTo(ax, ay);
    c.lineTo(bx + nx * w, byy + ny * w);
    c.lineTo(bx - nx * w, byy - ny * w);
    c.closePath();
  }
  c.fill();
  c.beginPath();
  c.moveTo(x - r, by);
  c.lineTo(ax, ay);
  c.lineTo(x + r, by);
  c.ellipse(x, by, r, Math.max(0.001, r * e), 0, 0, Math.PI);
  c.stroke();
  if (t > 0.6) {
    c.globalAlpha = sstep(0.6, 1, t);
    c.fill();
    c.globalAlpha = 1;
  }
}

/**
 * Würfel, echt räumlich gedreht und parallel projiziert. t = 0: isometrisch (Oberseite, Vorder- und rechte Seite),
 * t = 1: frontal, nur die Vorderseite bleibt als Quadrat. Jede Fläche eine Schraffurrichtung, Strichbreite nach Licht.
 * s ist die Kantenlänge in der isometrischen Ansicht; das Quadrat am Ende wird größer, damit es neben Kreis und Dreieck besteht.
 */
export function cube(c: Ctx, x: number, y: number, s: number, color: string, t = 0) {
  const yaw = (-Math.PI / 4) * (1 - t);
  const pitch = Math.atan(1 / Math.SQRT2) * (1 - t);
  const a = (s / 2) * mix(1, 1.6, t);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp0 = Math.sin(pitch);
  // Drehung: erst um y (Gieren), dann um x (Nicken, Blick von oben). Koordinaten: x rechts, y oben, z zum Betrachter.
  const rot = (v: [number, number, number]): [number, number, number] => {
    const x1 = v[0] * cy + v[2] * sy;
    const z1 = -v[0] * sy + v[2] * cy;
    const y2 = v[1] * cp - z1 * sp0;
    const z2 = v[1] * sp0 + z1 * cp;
    return [x1, y2, z2];
  };
  const pr = (v: [number, number, number]): [number, number] => {
    const r = rot(v);
    return [x + r[0] * a, y - r[1] * a];
  };
  // Flächen: Normale, vier Ecken (Reihenfolge: Linien parallel zu 0→1, verschoben entlang 0→3), Linienzahl
  const F: { n: [number, number, number]; p: [number, number, number][]; k: number }[] = [
    { n: [0, 0, 1], p: [[-1, 1, 1], [-1, -1, 1], [1, -1, 1], [1, 1, 1]], k: 16 },
    { n: [1, 0, 0], p: [[1, 1, 1], [1, 1, -1], [1, -1, -1], [1, -1, 1]], k: 18 },
    { n: [0, 1, 0], p: [[-1, 1, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1]], k: 14 },
  ];
  c.fillStyle = color;
  c.strokeStyle = color;
  const vis: [number, number][][] = [];
  for (const f of F) {
    const nr = rot(f.n);
    if (nr[2] < 0.02) continue;
    const q = f.p.map(pr);
    vis.push(q);
    // Licht im Bildschirmraum (y nach unten), wie die übrigen Elemente
    const I = lam(nr[0], -nr[1], nr[2]);
    const sp = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) / f.k;
    const w = mix(Math.max(0.3, ink(I, sp, 0.7)), sp * 0.56, t);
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
  if (t > 0.6) {
    c.globalAlpha = sstep(0.6, 1, t);
    c.fill();
    c.globalAlpha = 1;
  }
}
