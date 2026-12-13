import type { ImageMetadata } from 'astro';
import { profile } from '../data/profile';

/**
 * Porträts aus dem Profil (Keystatic speichert Pfade wie "/src/assets/portraits/x.jpg").
 * Hier werden sie zu Astro-Bildern aufgelöst, damit der Build AVIF/WebP in passenden Größen erzeugt.
 * Die Fotos selbst werden nie verändert: nur Zuschnitt, Format und Farbstimmung per CSS-Filter (global.css, .portrait).
 */
const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/portraits/**/*.{jpg,jpeg,png,webp,avif}', { eager: true });

export type PortraitSlot = keyof typeof profile.portraits;
export type Portrait = { src: ImageMetadata; alt: string; position: string };

export function getPortrait(slot: PortraitSlot): Portrait | undefined {
  const p = profile.portraits?.[slot];
  if (!p?.image) return undefined;
  const key = p.image.startsWith('/') ? p.image : `/${p.image}`;
  const mod = files[key];
  if (!mod) throw new Error(`Porträt "${slot}" nicht gefunden: ${p.image}`);
  return { src: mod.default, alt: p.alt, position: p.position || '50% 50%' };
}

/** Öffentliche URL eines Porträts (für JSON-LD und /profile.json), als JPEG, damit jeder Agent es lesen kann. */
export async function portraitUrl(slot: PortraitSlot, site: URL): Promise<string | undefined> {
  const p = getPortrait(slot);
  if (!p) return undefined;
  const { getImage } = await import('astro:assets');
  const img = await getImage({ src: p.src, width: Math.min(800, p.src.width), format: 'jpeg' });
  return new URL(img.src, site).href;
}

/** Porträts für maschinenlesbare Ausgaben: öffentliche URL statt Repo-Pfad. */
export async function publicPortraits(site: URL) {
  const slots = Object.keys(profile.portraits ?? {}) as PortraitSlot[];
  const entries = await Promise.all(
    slots.map(async (slot) => [slot, { url: await portraitUrl(slot, site), alt: profile.portraits[slot].alt }] as const),
  );
  return Object.fromEntries(entries.filter(([, v]) => v.url));
}
