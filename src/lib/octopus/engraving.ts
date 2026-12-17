/**
 * Oktopus als Kupferstich (K2), live auf Canvas 2D gezeichnet.
 * Gleiche Geometrie wie studio/generator/kupfer2.py: acht Arme im 45°-Raster, jeder entlang einer
 * logarithmischen Spirale, Dicke aus Onofrios 3D-Modell, zwei Reihen Saugnäpfe an der Innenseite.
 * Feld 0..100, Mittelpunkt (50,50). Jede Bewegung ändert nur die Parameter in OctoParams.
 */

export interface OctoParams {
  /** Wachstum der Arme 0..1 (Erwachen) */
  grow: number;
  /** Einrollung in Grad (220 beim Start, 400 in Ruhe) */
  tot: number;
  /** Amplitude des Atmens in Grad */
  amp: number;
  /** Phase der Atemwelle in Radiant */
  wave: number;
  /** Drehung des ganzen Körpers in Radiant */
  rot: number;
  /** Skalierung von Nabe und Mantel 0..1 */
  hub: number;
  /** Lichtrichtung in der Bildebene */
  lx: number;
  ly: number;
  /** Skalierung des Lime-Kreises (1 = Studie, 1.798 = ganzes Feld) */
  disk: number;
  /**
   * Länge der Arme 0..1 (Einziehen). Anders als grow schneidet das nichts ab: der ganze Arm wird
   * entlang seiner Spirale kürzer, die Spitze bleibt spitz, die Basis behält fast ihre Dicke.
   */
  len?: number;
  /** Nur diese Arme zeichnen (0..7, im Uhrzeigersinn ab 22,5°). Ohne Angabe alle acht. */
  arms?: number[];
  /**
   * Haltung einzelner Arme (Index 0..7), z. B. ein Arm, der nach dem Zeiger greift. Ersetzt für diesen
   * Arm die Einrollung (inklusive Atmen) und dreht ihn zusätzlich um die Nabe. Ohne Angabe: wie alle.
   */
  pose?: (ArmPose | undefined)[];
}

export interface ArmPose {
  /** Einrollung dieses Arms in Grad, ersetzt tot + Atmen */
  tot: number;
  /** Zusätzliche Drehung dieses Arms um die Nabe in Radiant */
  rot: number;
}

const S = 0.10685092371431336;
const R0 = 120;
const LEN = 640;
const N = 150;
const G = 10;
const LG = Math.log(G);
const PROF = [4.51, 4.106, 3.77, 3.276, 2.895, 2.872, 2.85, 2.76, 2.693, 2.67, 2.221, 2.221, 2.177, 1.795, 1.571, 1.346, 1.167, 1.032, 0.83, 0.673, 0.247];
const HUBR = 14.425;
const MANR = 8.334;
/** Radius des Lime-Kreises im Feld: 45/φ */
export const DISK_R = 27.81;
const DS = (LEN / N) * S * 0.9992;
const LINES = 8;
const CS = Array.from({ length: LINES }, (_, j) => -0.9 + (1.8 * j) / (LINES - 1));

const prof = (u: number) => {
  const x = Math.min(u, 1) * 20;
  const i = Math.min(19, Math.floor(x));
  const f = x - i;
  return PROF[i] * (1 - f) + PROF[i + 1] * f;
};
export const sstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

/** Saugnapf-Stationen [Index, Lage quer zum Arm, Radius]: nur von Bogenlänge und Dicke abhängig. */
const STATIONS: [number, number, number][] = [];
{
  let a = 0.04 * N * DS;
  let j = 0;
  const end = N * DS;
  while (a < end) {
    const i = Math.min(N, Math.ceil(a / DS));
    const u = i / N;
    const h = prof(u) * 0.8;
    let o: number, r: number;
    if (u > 0.72) { o = 0.8; r = 0.5; } else if (j % 2 === 0) { o = 0.9; r = 0.42; } else { o = 0.32; r = 0.38; }
    STATIONS.push([i, o, r]);
    a += Math.max(0.25, h * 0.5);
    j++;
  }
}

export class Engraving {
  private ctx: CanvasRenderingContext2D;
  private K = 1;
  private W = 0;
  private Hh = 0;
  /** Ausschnitt des Felds [x, y, Größe], der den Canvas füllt. Standard: ganzes Feld. */
  private V: [number, number, number] = [0, 0, 100];
  private X = new Float32Array(N + 1);
  private Y = new Float32Array(N + 1);
  private NX = new Float32Array(N + 1);
  private NY = new Float32Array(N + 1);
  private H = new Float32Array(N + 1);
  private cx = new Float32Array(N + 1);
  private cy = new Float32Array(N + 1);
  private hw = new Float32Array(N + 1);
  line = '#111113';
  onLime = '#0a0a0d';

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D nicht verfügbar');
    this.ctx = ctx;
  }

  /** Größe in Gerätepixeln setzen (ohne Höhe quadratisch). */
  resize(px: number, py = px) {
    this.W = Math.max(1, Math.round(px));
    this.Hh = Math.max(1, Math.round(py));
    this.canvas.width = this.W;
    this.canvas.height = this.Hh;
    this.K = this.W / this.V[2];
  }

  /** Nur einen Ausschnitt des Felds zeigen, z. B. einen einzelnen Arm als Signet. width = Breite im Feld. */
  view(x: number, y: number, width: number) {
    this.V = [x, y, width];
    this.K = this.W / width;
  }

  private arm(phi: number, tot: number, len: number) {
    const { X, Y } = this;
    let x = 50 + S * R0 * Math.cos(phi);
    let y = 50 + S * R0 * Math.sin(phi);
    const T = (tot * Math.PI) / 180;
    for (let i = 0; i <= N; i++) {
      X[i] = x;
      Y[i] = y;
      const p = phi + (T * (Math.exp((LG * i) / N) - 1)) / (G - 1);
      x += Math.cos(p) * DS * len;
      y += Math.sin(p) * DS * len;
    }
    const { NX, NY } = this;
    for (let i = 0; i <= N; i++) {
      const a = Math.max(0, i - 1);
      const b = Math.min(N, i + 1);
      let dx = X[b] - X[a];
      let dy = Y[b] - Y[a];
      const l = Math.hypot(dx, dy) || 1;
      dx /= l;
      dy /= l;
      NX[i] = -dy;
      NY[i] = dx;
    }
  }

  /** Winkel, unter dem Arm a an der Nabe ansetzt (ohne eigene Haltung). */
  static base(P: OctoParams, a: number) {
    return ((22.5 + 45 * a) * Math.PI) / 180 + P.rot;
  }

  /** Einrollung von Arm a in Ruhe, inklusive Atmen. */
  static restTot(P: OctoParams, a: number) {
    return P.tot + P.amp * Math.sin(P.wave + (a * Math.PI) / 4);
  }

  /**
   * Arm, der den Punkt (x, y) im Feld am natürlichsten erreicht: der sich dafür am wenigsten um die Nabe
   * drehen muss. Liefert Index und Haltung. maxY: Arme, deren Mitte tiefer liegt, zählen nicht (verdeckt).
   * keep: dieser Arm gewinnt auch noch knapp dahinter, damit die Wahl nicht flackert.
   */
  pick(P: OctoParams, x: number, y: number, maxY = Infinity, keep = -1): [number, ArmPose | null] {
    const len = Math.max(0, Math.min(1, P.len ?? 1));
    let best = -1;
    let bs = Infinity;
    let bp: ArmPose | null = null;
    for (let a = 0; a < 8; a++) {
      if (P.arms && !P.arms.includes(a)) continue;
      this.arm(Engraving.base(P, a), Engraving.restTot(P, a), len);
      let my = 0;
      for (let i = 0; i <= N; i++) my += this.Y[i];
      if (my / (N + 1) > maxY) continue;
      const pose = this.aim(P, a, x, y, Math.PI);
      const sc = Math.abs(pose.rot) - (a === keep ? 0.12 : 0);
      if (sc < bs) { bs = sc; best = a; bp = pose; }
    }
    return [best, bp];
  }

  /**
   * Haltung, mit der Arm a mit seiner Spitze den Punkt (x, y) im Feld erreicht: weiter weg = gestreckter,
   * näher = stärker eingerollt, als würde er zugreifen. Die Drehung bleibt innerhalb von ±maxRot.
   */
  aim(P: OctoParams, a: number, x: number, y: number, maxRot = 0.7): ArmPose {
    const len = Math.max(0, Math.min(1, P.len ?? 1));
    const phi = Engraving.base(P, a);
    const want = Math.hypot(x - 50, y - 50);
    const angC = Math.atan2(y - 50, x - 50);
    let rot = 0;
    let tot = 120;
    for (let it = 0; it < 4; it++) {
      // Einrollung so wählen, dass die Spitze im gewünschten Abstand zur Mitte liegt (Spitze rückt mit mehr Einrollung nach innen)
      let lo = 20;
      let hi = 400;
      for (let k = 0; k < 14; k++) {
        tot = (lo + hi) / 2;
        this.arm(phi + rot, tot, len);
        const r = Math.hypot(this.X[N] - 50, this.Y[N] - 50);
        if (r > want) lo = tot; else hi = tot;
      }
      this.arm(phi + rot, tot, len);
      let d = angC - Math.atan2(this.Y[N] - 50, this.X[N] - 50);
      d = Math.atan2(Math.sin(d), Math.cos(d));
      rot = Math.max(-maxRot, Math.min(maxRot, rot + d));
    }
    return { tot, rot };
  }

  /** Umriss eines Arms im Feld [minX, minY, maxX, maxY], inklusive Dicke. Für Ausschnitte wie das Case-Signet. */
  bounds(P: OctoParams, a: number): [number, number, number, number] {
    const len = Math.max(0, Math.min(1, P.len ?? 1));
    const pose = P.pose?.[a];
    this.arm(Engraving.base(P, a) + (pose ? pose.rot : 0), pose ? pose.tot : P.tot, len);
    const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i <= N; i++) {
      const h = prof(i / N) * 0.8 * (0.4 + 0.6 * len);
      b[0] = Math.min(b[0], this.X[i] - h);
      b[1] = Math.min(b[1], this.Y[i] - h);
      b[2] = Math.max(b[2], this.X[i] + h);
      b[3] = Math.max(b[3], this.Y[i] + h);
    }
    return b;
  }

  private ribbon(n: number) {
    const { ctx, cx, cy, NX, NY, hw } = this;
    ctx.moveTo(cx[0] + NX[0] * hw[0], cy[0] + NY[0] * hw[0]);
    for (let i = 1; i < n; i++) ctx.lineTo(cx[i] + NX[i] * hw[i], cy[i] + NY[i] * hw[i]);
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(cx[i] - NX[i] * hw[i], cy[i] - NY[i] * hw[i]);
    ctx.closePath();
  }

  private ell(x: number, y: number, rx: number, ry: number, a: number) {
    this.ctx.moveTo(x + rx * Math.cos(a), y + rx * Math.sin(a));
    this.ctx.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
  }

  draw(P: OctoParams) {
    const { ctx, X, Y, NX, NY, H, cx, cy, hw } = this;
    const L = [P.lx, P.ly, 0.6];
    const ln = Math.hypot(L[0], L[1], L[2]);
    L[0] /= ln; L[1] /= ln; L[2] /= ln;
    const l2 = Math.hypot(L[0], L[1]) || 1;
    const LX = L[0] / l2;
    const LY = L[1] / l2;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.W, this.Hh);
    ctx.setTransform(this.K, 0, 0, this.K, -this.V[0] * this.K, -this.V[1] * this.K);
    ctx.fillStyle = this.line;
    ctx.strokeStyle = this.line;

    for (let a = 0; a < 8; a++) {
      if (P.arms && !P.arms.includes(a)) continue;
      const pose = P.pose?.[a];
      const phi = Engraving.base(P, a) + (pose ? pose.rot : 0);
      const g = Math.min(1, Math.max(0, P.grow - a * 0.03));
      if (g <= 0.002) continue;
      const len = Math.max(0, Math.min(1, P.len ?? 1));
      // Eingezogene Arme bleiben an der Basis kräftig, Saugnäpfe schrumpfen mit dem Abstand zwischen ihnen
      const thick = 0.4 + 0.6 * len;
      const cup = Math.min(1, len / thick);
      this.arm(phi, pose ? pose.tot : Engraving.restTot(P, a), len);
      const n = Math.max(2, Math.min(N + 1, Math.ceil(g * N) + 1));
      for (let i = 0; i < n; i++) {
        const u = i / N;
        H[i] = prof(u) * 0.8 * thick * (g < 1 ? sstep(0, 0.1, g - u) : 1);
      }

      // Gravur: acht Linien entlang des Arms, Breite nach Lambert-Licht eines Zylinders
      ctx.globalCompositeOperation = 'source-over';
      ctx.beginPath();
      for (const c of CS) {
        const sz = Math.sqrt(1 - c * c);
        for (let i = 0; i < n; i++) {
          const I = Math.max(0, c * NX[i] * L[0] + c * NY[i] * L[1] + sz * L[2]);
          const sp = (1.8 * H[i]) / (LINES - 1);
          cx[i] = X[i] + NX[i] * H[i] * c;
          cy[i] = Y[i] + NY[i] * H[i] * c;
          hw[i] = (sp * 0.62 * (0.12 + 0.88 * Math.pow(1 - I, 1.4))) / 2;
        }
        this.ribbon(n);
      }
      ctx.fill();
      ctx.lineWidth = 0.14;
      ctx.beginPath();
      for (const s of [1, -1]) {
        ctx.moveTo(X[0] + s * NX[0] * H[0], Y[0] + s * NY[0] * H[0]);
        for (let i = 1; i < n; i++) ctx.lineTo(X[i] + s * NX[i] * H[i], Y[i] + s * NY[i] * H[i]);
      }
      ctx.stroke();

      // Saugnäpfe: Papier ausstanzen, dann Ring, Schattenmond und Mitte gravieren
      for (const [i, o, rr] of STATIONS) {
        if (i >= n) break;
        const u = i / N;
        const sc = g < 1 ? sstep(u + 0.02, u + 0.1, g) : 1;
        const h = prof(u) * 0.8 * thick;
        const rs = h * rr * sc * cup;
        if (rs < 0.1) continue;
        const x = X[i] + NX[i] * h * o;
        const y = Y[i] + NY[i] * h * o;
        const an = Math.atan2(-NX[i], NY[i]);
        const ry = 0.62;
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        this.ell(x, y, rs, rs * ry, an);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        ctx.lineWidth = Math.max(0.07, rs * 0.1);
        ctx.beginPath();
        this.ell(x, y, rs, rs * ry, an);
        ctx.stroke();
        if (rs < 0.35) {
          ctx.beginPath();
          this.ell(x, y, rs * 0.35, rs * ry * 0.35, an);
          ctx.fill();
          continue;
        }
        const d = rs * 0.07;
        ctx.beginPath();
        this.ell(x, y, rs * 0.88, rs * ry * 0.88, an);
        this.ell(x + LX * d, y + LY * d, rs * 0.78, rs * ry * 0.78, an);
        ctx.fill('evenodd');
        ctx.beginPath();
        this.ell(x, y, rs * 0.6, rs * ry * 0.6, an);
        this.ell(x - LX * d * 0.8, y - LY * d * 0.8, rs * 0.52, rs * ry * 0.52, an);
        ctx.fill('evenodd');
        ctx.beginPath();
        this.ell(x, y, rs * 0.2, rs * ry * 0.2, an);
        ctx.fill();
      }
    }

    // Nabe und Mantel: graviert wie eine Kuppel
    if (P.hub > 0) {
      for (const [R, k] of [[HUBR * P.hub, 11], [MANR * P.hub, 6]] as const) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(50, 50, R, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        ctx.lineWidth = 0.18;
        ctx.beginPath();
        ctx.arc(50, 50, R, 0, Math.PI * 2);
        ctx.stroke();
        const sp = R / (k + 0.5);
        const seg = 72;
        ctx.beginPath();
        for (let r = 1; r <= k; r++) {
          const rho = (R * r) / (k + 0.5);
          const q = rho / R;
          const qz = Math.sqrt(Math.max(0, 1 - q * q));
          const outer: [number, number][] = [];
          const inner: [number, number][] = [];
          for (let s = 0; s <= seg; s++) {
            const a = (s / seg) * Math.PI * 2;
            const dx = Math.cos(a);
            const dy = Math.sin(a);
            const I = Math.max(0, q * (dx * L[0] + dy * L[1]) + qz * L[2]);
            const w = (sp * 0.38 * (0.12 + 0.88 * Math.pow(1 - I, 1.4))) / 2;
            outer.push([50 + dx * (rho + w), 50 + dy * (rho + w)]);
            inner.push([50 + dx * (rho - w), 50 + dy * (rho - w)]);
          }
          ctx.moveTo(outer[0][0], outer[0][1]);
          for (const p of outer) ctx.lineTo(p[0], p[1]);
          ctx.closePath();
          ctx.moveTo(inner[0][0], inner[0][1]);
          for (let s = inner.length - 1; s >= 0; s--) ctx.lineTo(inner[s][0], inner[s][1]);
          ctx.closePath();
        }
        ctx.fill('nonzero');
      }
    }

    // Im Lime-Kreis dunkle Linien, damit sie auf Lime in jedem Theme lesbar sind
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = this.onLime;
    ctx.beginPath();
    ctx.arc(50, 50, DISK_R * P.disk, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
}
