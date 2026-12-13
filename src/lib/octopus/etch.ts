/**
 * Weitere Kupferstich-Elemente in derselben Technik wie der Oktopus (engraving.ts):
 * parallele Linien, deren Breite dem Licht folgt (Lambert, Exponent 1.4), Licht von links oben.
 * Alle Funktionen zeichnen in Gerätepixeln auf einen 2D-Kontext. Farbe kommt von außen (Token über CSS).
 * Kugel, Würfel, Kegel für die drei Säulen auf der Startseite (EtchSolid.astro).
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

/** Kugel aus konzentrischen Ringen (wie die Nabe des Oktopus) */
export function sphere(c: Ctx, x: number, y: number, R: number, rings = 11, color: string) {
  c.fillStyle = color;
  c.strokeStyle = color;
  c.lineWidth = Math.max(1, R * 0.012);
  c.beginPath();
  c.arc(x, y, R, 0, Math.PI * 2);
  c.stroke();
  const sp = R / (rings + 0.5);
  const seg = 96;
  c.beginPath();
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
      const w = ink(lam(q * dx, q * dy, qz), sp, 0.42);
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
}

/** Kegel: Linien von der Spitze zur Grundfläche, Breite nach Licht, zur Spitze hin dünner */
export function cone(c: Ctx, x: number, y: number, r: number, h: number, color: string) {
  const e = 0.32;
  const n = 26;
  const ax = x;
  const ay = y - h / 2;
  const by = y + h / 2;
  c.fillStyle = color;
  c.strokeStyle = color;
  c.lineWidth = Math.max(1, r * 0.015);
  c.beginPath();
  for (let k = 0; k < n; k++) {
    const t = -Math.PI / 2 + ((k + 0.5) / n) * Math.PI;
    const bx = x + r * Math.sin(t);
    const byy = by + r * e * Math.cos(t);
    // Normale des Kegelmantels, leicht nach oben gekippt
    const k2 = r / Math.hypot(r, h);
    const sp = ((r * Math.PI) / n) * Math.cos(t) + 2;
    const w = Math.max(0.35, ink(lam(Math.sin(t) * (1 - k2), -k2, Math.cos(t) * (1 - k2)), sp));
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
  c.ellipse(x, by, r, r * e, 0, 0, Math.PI);
  c.stroke();
}

/** Würfel isometrisch: jede Fläche eine Schraffurrichtung, Dichte nach Licht (oben hell, rechts dunkel) */
export function cube(c: Ctx, x: number, y: number, s: number, color: string) {
  const ix = Math.cos(Math.PI / 6) * s;
  const iy = Math.sin(Math.PI / 6) * s;
  const P = {
    top: [x, y - s],
    l: [x - ix, y - iy],
    r: [x + ix, y - iy],
    c: [x, y],
    bl: [x - ix, y - iy + s],
    br: [x + ix, y - iy + s],
    b: [x, y + s],
  } as Record<string, [number, number]>;
  c.fillStyle = color;
  c.strokeStyle = color;
  const hatch = (a: [number, number], b: [number, number], d: [number, number], n: number, I: number) => {
    // Linien parallel zu a→b, verschoben entlang a→d
    const sp = Math.hypot(d[0] - a[0], d[1] - a[1]) / n;
    const w = Math.max(0.3, ink(I, sp, 0.7));
    c.beginPath();
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const ox = (d[0] - a[0]) * t;
      const oy = (d[1] - a[1]) * t;
      c.moveTo(a[0] + ox, a[1] + oy);
      c.lineTo(b[0] + ox, b[1] + oy);
    }
    c.lineWidth = 2 * w;
    c.stroke();
  };
  // Oberseite: Linien parallel zur linken Kante
  hatch(P.l, P.top, P.c, 14, 0.9);
  // linke Fläche: senkrechte Linien
  hatch(P.l, P.bl, P.c, 16, 0.55);
  // rechte Fläche: waagrecht-isometrische Linien, dicht und kräftig
  hatch(P.c, P.r, P.b, 18, 0.18);
  c.lineWidth = Math.max(1, s * 0.012);
  c.beginPath();
  c.moveTo(...P.top);
  c.lineTo(...P.r);
  c.lineTo(...P.br);
  c.lineTo(...P.b);
  c.lineTo(...P.bl);
  c.lineTo(...P.l);
  c.closePath();
  c.moveTo(...P.l);
  c.lineTo(...P.c);
  c.lineTo(...P.r);
  c.moveTo(...P.c);
  c.lineTo(...P.b);
  c.stroke();
}
