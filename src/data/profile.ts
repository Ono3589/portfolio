import data from './profile.json';

/**
 * Single Source of Truth für Person, Positionierung und Kontakt.
 * Die Daten liegen in profile.json und werden im CMS (Keystatic, /keystatic) als Singleton "Profil" gepflegt.
 * Seiten, JSON-LD, llms.txt und /profile.json lesen alle von hier.
 * internalNote ist nur für die Pflege gedacht und wird hier entfernt, damit sie nie veröffentlicht wird.
 */
const { internalNote: _internal, ...publicData } = data;

export const profile = publicData;
export type Profile = typeof profile;
