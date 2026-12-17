import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '../i18n/ui';

/** Ein Case, egal in welcher Sprache. Die englische Fassung hat dasselbe Schema. */
export type CaseEntry = CollectionEntry<'cases'> | CollectionEntry<'casesEn'>;

const sort = <T extends CaseEntry>(list: T[]) =>
  list.sort((a, b) => Number(b.data.featured) - Number(a.data.featured) || (b.data.year ?? 0) - (a.data.year ?? 0));

/** Deutsche Cases für die Website: live, im Dev-Server auch Entwürfe. */
async function getCasesDe() {
  return sort(await getCollection('cases', ({ data }) => import.meta.env.DEV || data.status === 'live'));
}

/**
 * Englische Cases: nur, wenn es den deutschen Case gibt und er sichtbar ist.
 * So kann eine Übersetzung nie einen deutschen Entwurf oder einen gesperrten Case veröffentlichen.
 */
async function getCasesEn() {
  const de = new Map((await getCasesDe()).map((c) => [c.id, c]));
  const en = await getCollection('casesEn', ({ id, data }) => de.has(id) && (import.meta.env.DEV || data.status === 'live'));
  return sort(en.map((c) => ({ ...c, data: { ...c.data, aiVisible: c.data.aiVisible && de.get(c.id)!.data.aiVisible } })));
}

/** Cases für die Website in der gewünschten Sprache. */
export async function getCases(lang: Lang = 'de'): Promise<CaseEntry[]> {
  return lang === 'en' ? getCasesEn() : getCasesDe();
}

/** Cases für Maschinen (llms.txt, JSON, Chat): nur live und für AI freigegeben, auch im Dev-Server. */
export async function getAiCases(lang: Lang = 'de'): Promise<CaseEntry[]> {
  return (await getCases(lang)).filter((c) => c.data.status === 'live' && c.data.aiVisible);
}

/** Gibt es den Case auch in der anderen Sprache? Für Sprachumschalter und hreflang. */
export async function caseIds(lang: Lang) {
  return new Set((await getCases(lang)).map((c) => c.id));
}
