/**
 * Weitere Kupferstich-Elemente in derselben Technik wie der Oktopus (engraving.ts):
 * parallele Linien, deren Breite dem Licht folgt (Lambert, Exponent 1.4), Licht von links oben.
 * Alle Funktionen zeichnen in Gerätepixeln auf einen 2D-Kontext. Farbe kommt von außen (Token über CSS).
 * ENTWURF: nur auf /entwurf/kupferstich/ genutzt.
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
export function sphere(c: Ctx, x: number, y: number, R: number, rings = 11, color = '#000') {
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

/** Zylinder, stehend: Mantel aus senkrechten Linien im gleichen Winkelabstand, Deckel als Ellipsenringe */
export function cylinder(c: Ctx, x: number, y: number, r: number, h: number, color = '#000') {
  const e = 0.32; // Neigung der Deckel-Ellipse
  const n = 22;
  c.fillStyle = color;
  c.strokeStyle = color;
  c.lineWidth = Math.max(1, r * 0.015);
  const top = y - h / 2;
  const bot = y + h / 2;
  // Mantel
  c.beginPath();
  for (let k = 0; k < n; k++) {
    const t = -Math.PI / 2 + ((k + 0.5) / n) * Math.PI;
    const sx = Math.sin(t);
    const cx = x + r * sx;
    const sp = (r * Math.PI) / n * Math.cos(t);
    const w = Math.max(0.35, ink(lam(sx, 0, Math.cos(t)), sp + 2));
    const yt = top + r * e * Math.cos(t);
    const yb = bot + r * e * Math.cos(t);
    c.rect(cx - w, yt, 2 * w, yb - yt);
  }
  c.fill();
  // Kontur und Deckel
  c.beginPath();
  c.ellipse(x, top, r, r * e, 0, 0, Math.PI * 2);
  c.moveTo(x - r, top);
  c.lineTo(x - r, bot);
  c.moveTo(x + r, top);
  c.lineTo(x + r, bot);
  c.moveTo(x + r, bot);
  c.ellipse(x, bot, r, r * e, 0, 0, Math.PI);
  c.stroke();
  // Deckel: wenige feine Ringe, er liegt im Licht
  c.lineWidth = Math.max(0.6, r * 0.008);
  c.beginPath();
  for (let k = 1; k <= 4; k++) {
    const rr = (r * k) / 5;
    c.moveTo(x + rr, top);
    c.ellipse(x, top, rr, rr * e, 0, 0, Math.PI * 2);
  }
  c.stroke();
}

/** Kegel: Linien von der Spitze zur Grundfläche, Breite nach Licht, zur Spitze hin dünner */
export function cone(c: Ctx, x: number, y: number, r: number, h: number, color = '#000') {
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
export function cube(c: Ctx, x: number, y: number, s: number, color = '#000') {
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

/** Wasser: waagrechte Linien über einer Wellenfläche, Breite nach Neigung zum Licht. t = Zeit für leichtes Wogen. */
export function waves(c: Ctx, w: number, h: number, opts: { lines?: number; amp?: number; t?: number; fade?: 'down' | 'up' | 'none'; color?: string } = {}) {
  const { lines = 26, amp = 0.35, t = 0, fade = 'none', color = '#000' } = opts;
  const sp = h / lines;
  const A = sp * amp * 3;
  const H = (x: number, y: number) =>
    A * (Math.sin(x * 0.012 + y * 0.004 + t * 0.6) * 0.6 + Math.sin(x * 0.027 - y * 0.011 - t * 0.9) * 0.3 + Math.sin(x * 0.055 + y * 0.02 + t * 1.3) * 0.12);
  c.fillStyle = color;
  c.beginPath();
  const step = 4;
  for (let i = 0; i < lines; i++) {
    const y0 = (i + 0.5) * sp;
    const f = fade === 'down' ? 1 - i / lines : fade === 'up' ? (i + 1) / lines : 1;
    const top: number[] = [];
    const bot: number[] = [];
    for (let x = -step; x <= w + step; x += step) {
      const hy = H(x, y0);
      const dx = (H(x + 1, y0) - H(x - 1, y0)) / 2;
      const dy = (H(x, y0 + 1) - H(x, y0 - 1)) / 2;
      const n = Math.hypot(dx, dy, 1);
      const I = lam(-dx / n, -dy / n, 1 / n) * 0.9 + 0.1;
      const ww = Math.max(0.3, ink(1 - (1 - I) * 1.6, sp, 0.55) * (0.35 + 0.65 * f));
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

/** Guilloche-Rosette wie auf Banknoten und Siegeln: verschlungene Epitrochoiden, feine konstante Linie */
export function guilloche(c: Ctx, x: number, y: number, R: number, color = '#000', lw = 0.8) {
  c.strokeStyle = color;
  c.lineWidth = lw;
  const bands: [number, number, number, number][] = [
    // [Grundradius, Amplitude, Wellen, Anzahl Kurven]
    [0.84, 0.07, 20, 7],
    [0.66, 0.05, 14, 6],
  ];
  for (const [r0, a, waves, n] of bands) {
    for (let j = 0; j < n; j++) {
      const ph = (j / n) * ((Math.PI * 2) / waves);
      c.beginPath();
      for (let s = 0; s <= 720; s++) {
        const th = (s / 720) * Math.PI * 2;
        const rr = R * (r0 + a * Math.sin(waves * th + ph * waves));
        const px = x + rr * Math.cos(th);
        const py = y + rr * Math.sin(th);
        if (s === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.stroke();
    }
  }
  c.lineWidth = lw * 1.6;
  c.beginPath();
  c.arc(x, y, R, 0, Math.PI * 2);
  c.moveTo(x + R * 0.97, y);
  c.arc(x, y, R * 0.97, 0, Math.PI * 2);
  c.stroke();
}

/** Saugnapf von oben: Ring, Schattenmond, Mitte (wie am Oktopusarm) */
export function sucker(c: Ctx, x: number, y: number, r: number, color = '#000', paper?: string) {
  if (paper) {
    c.fillStyle = paper;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = color;
  c.strokeStyle = color;
  c.lineWidth = Math.max(0.8, r * 0.1);
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.stroke();
  const d = r * 0.08;
  const lx = -0.68;
  const ly = -0.73;
  c.beginPath();
  c.arc(x, y, r * 0.86, 0, Math.PI * 2);
  c.arc(x + lx * d, y + ly * d, r * 0.76, 0, Math.PI * 2);
  c.fill('evenodd');
  c.beginPath();
  c.arc(x, y, r * 0.56, 0, Math.PI * 2);
  c.arc(x - lx * d, y - ly * d, r * 0.48, 0, Math.PI * 2);
  c.fill('evenodd');
  c.beginPath();
  c.arc(x, y, r * 0.18, 0, Math.PI * 2);
  c.fill();
}

/** Luftblase: dünner Ring, Spiegellicht ausgespart, Schattenmond unten rechts */
export function bubble(c: Ctx, x: number, y: number, r: number, color = '#000') {
  c.fillStyle = color;
  c.strokeStyle = color;
  c.lineWidth = Math.max(1, r * 0.11);
  c.beginPath();
  c.arc(x, y, r, -Math.PI * 0.95, Math.PI * 0.55);
  c.stroke();
  c.beginPath();
  c.arc(x, y, r * 0.98, -0.1, Math.PI * 0.7);
  c.arc(x + r * 0.12, y + r * 0.1, r * 0.8, Math.PI * 0.7, -0.1, true);
  c.fill();
  c.lineWidth = Math.max(0.6, r * 0.07);
  c.beginPath();
  c.arc(x, y, r * 0.62, -Math.PI * 0.85, -Math.PI * 0.6);
  c.stroke();
}
