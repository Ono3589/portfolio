import de from './profile.json';
import en from './profile.en.json';
import type { Lang } from '../i18n/ui';

/**
 * Single Source of Truth für Person, Positionierung und Kontakt.
 * Deutsch: profile.json (CMS-Singleton "Profil"). Englisch: profile.en.json (CMS-Singleton "Profil (Englisch)"),
 * enthält nur die Texte. Alles andere (Name, Links, Werdegang, Porträts, Empfehlungen) kommt aus dem deutschen Profil.
 * Seiten, JSON-LD, llms.txt und /profile.json lesen alle von hier.
 * internalNote ist nur für die Pflege gedacht und wird hier entfernt, damit sie nie veröffentlicht wird.
 */
const { internalNote: _internal, ...publicData } = de;

export const profile = publicData;
export type Profile = typeof profile;

// Sprachnamen aus dem deutschen Profil für die englische Fassung
const LANGUAGE_NAMES: Record<string, string> = {
  Deutsch: 'German',
  Englisch: 'English',
  Italienisch: 'Italian',
  Spanisch: 'Spanish',
  Französisch: 'French',
  Portugiesisch: 'Portuguese',
  Niederländisch: 'Dutch',
};

/** Zeitraum im Werdegang übersetzen: "seit Sept. 2025" → "since Sept. 2025". */
const periodEn = (p: string) =>
  p
    .replace(/^seit\b/i, 'since')
    .replace(/\bbis\b/g, 'to')
    .replace(/\bheute\b/g, 'today')
    .replace(/\bMärz\b/g, 'March')
    .replace(/\bMai\b/g, 'May')
    .replace(/\bJuni\b/g, 'June')
    .replace(/\bJuli\b/g, 'July')
    .replace(/\bOkt\./g, 'Oct.')
    .replace(/\bDez\./g, 'Dec.');

function buildEn(): Profile {
  const { internalNote: _n, portraitAlts, ...all } = en;
  // Leere Felder (das CMS speichert sie als "" oder []) fallen auf Deutsch zurück
  const text = Object.fromEntries(
    Object.entries(all).filter(([, v]) => (Array.isArray(v) ? v.length > 0 : v !== '' && v != null)),
  ) as Partial<typeof all>;
  const portraits = Object.fromEntries(
    Object.entries(profile.portraits).map(([slot, p]) => [slot, { ...p, alt: portraitAlts?.[slot as keyof typeof portraitAlts] || p.alt }]),
  ) as Profile['portraits'];
  return {
    ...profile,
    ...text,
    languages: profile.languages.map((l) => LANGUAGE_NAMES[l] ?? l),
    career: profile.career.map((c) => ({ ...c, period: periodEn(c.period) })),
    portraits,
  };
}

const byLang: Record<Lang, Profile> = { de: profile, en: buildEn() };

/** Profil in der gewünschten Sprache. Fehlende englische Texte fallen auf Deutsch zurück. */
export const getProfile = (lang: Lang = 'de'): Profile => byLang[lang];
