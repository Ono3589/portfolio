import type { CollectionEntry } from 'astro:content';
import { profile } from '../data/profile';

/** schema.org JSON-LD für Suchmaschinen und KI-Agenten. */
export function personLd(site: URL, imageUrl?: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': new URL('/#person', site).href,
    name: profile.name,
    url: site.href,
    jobTitle: profile.currentRole,
    worksFor: { '@type': 'Organization', name: profile.currentEmployer },
    description: profile.summary,
    knowsAbout: profile.pillars.flatMap((p) => p.skills),
    knowsLanguage: profile.languages,
    email: profile.links.email || undefined,
    image: imageUrl,
    sameAs: [profile.links.linkedin, profile.links.github].filter(Boolean),
  };
}

export function websiteLd(site: URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': new URL('/#website', site).href,
    url: site.href,
    name: `${profile.name} Portfolio`,
    inLanguage: 'de-DE',
    author: { '@id': new URL('/#person', site).href },
  };
}

export function caseLd(entry: CollectionEntry<'cases'>, site: URL) {
  const d = entry.data;
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    '@id': new URL(`/cases/${entry.id}/`, site).href,
    name: d.title,
    abstract: d.summary,
    ...(d.year ? { dateCreated: String(d.year) } : {}),
    inLanguage: 'de-DE',
    creator: { '@id': new URL('/#person', site).href },
    sourceOrganization: { '@type': 'Organization', name: d.client },
    genre: d.industry,
    keywords: [...d.services, ...d.tools].join(', '),
    url: new URL(`/cases/${entry.id}/`, site).href,
    ...(d.cover ? { image: new URL(d.cover.image.src, site).href } : {}),
    ...(d.liveUrl ? { sameAs: d.liveUrl } : {}),
  };
}

/** Kompakte, stabile JSON-Repräsentation einer Case Study für Agenten. */
export function caseJson(entry: CollectionEntry<'cases'>, site: URL) {
  // Pflegefelder (Status, Freigabe, interne Notiz) gehören nicht in die öffentliche Ausgabe.
  const { status: _status, aiVisible: _ai, internalNote: _note, related, cover, gallery, ...data } = entry.data;
  // Bilder als absolute URL mit Alt-Text, damit Agenten sie direkt zitieren können.
  const img = (i: { image: { src: string; width: number; height: number }; alt: string; caption?: string | null; aiLabel?: string }) => ({
    url: new URL(i.image.src, site).href,
    width: i.image.width,
    height: i.image.height,
    alt: i.alt,
    ...(i.caption ? { caption: i.caption } : {}),
    // Kennzeichnung AI-generierter Bilder, auch für Agenten.
    aiGenerated: Boolean(i.aiLabel),
    ...(i.aiLabel ? { aiLabel: i.aiLabel } : {}),
  });
  return {
    id: entry.id,
    url: new URL(`/cases/${entry.id}/`, site).href,
    markdown: new URL(`/cases/${entry.id}.md`, site).href,
    ...data,
    ...(cover ? { cover: img(cover) } : {}),
    images: gallery.map(img),
    related: related.map((r) => r.id),
    body: entry.body ?? '',
  };
}
