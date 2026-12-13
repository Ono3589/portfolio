import type { ImageMetadata } from 'astro';
import { profile } from '../data/profile';

/**
 * Empfehlungen aus dem Profil. Keystatic speichert Bildpfade wie "/src/assets/testimonials/x.jpg",
 * hier werden sie zu Astro-Bildern aufgelöst. Zitate bleiben in der Originalsprache (Feld lang).
 */
const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/testimonials/**/*.{jpg,jpeg,png,webp,avif}', { eager: true });

export function getTestimonials() {
  return (profile.testimonials ?? []).map((t) => {
    const key = t.image ? (t.image.startsWith('/') ? t.image : `/${t.image}`) : '';
    const mod = key ? files[key] : undefined;
    if (key && !mod) throw new Error(`Bild für Empfehlung von ${t.name} nicht gefunden: ${t.image}`);
    return { ...t, src: mod?.default };
  });
}

/** Für maschinenlesbare Ausgaben: ohne Repo-Pfade. */
export const publicTestimonials = () => (profile.testimonials ?? []).map(({ image: _image, ...t }) => t);
