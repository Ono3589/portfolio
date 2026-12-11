import { getCollection } from 'astro:content';

/** Cases für die Website: live, im Dev-Server auch Entwürfe. */
export async function getCases() {
  const all = await getCollection('cases', ({ data }) => import.meta.env.DEV || data.status === 'live');
  return all.sort((a, b) => Number(b.data.featured) - Number(a.data.featured) || (b.data.year ?? 0) - (a.data.year ?? 0));
}

/** Cases für Maschinen (llms.txt, JSON, Chat): nur live und für KI freigegeben, auch im Dev-Server. */
export async function getAiCases() {
  return (await getCases()).filter((c) => c.data.status === 'live' && c.data.aiVisible);
}
