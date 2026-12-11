import { total } from './db.js';
export const SOURCES = [{ v: 'anime', l: 'Anime (AniList)' }, { v: 'manga', l: 'Manga (AniList)' }, { v: 'tv', l: 'TV (TVmaze)' }, { v: 'book', l: 'Books (Open Library)' }, { v: 'vn', l: 'Visual novels (VNDB)' }];
const J = { 'Content-Type': 'application/json' };

export async function searchMeta(source, q) {
  if (source === 'anime' || source === 'manga') {
    const type = source === 'anime' ? 'ANIME' : 'MANGA';
    const gql = 'query ($s: String, $t: MediaType) { Page(perPage: 6) { media(search: $s, type: $t) { title { romaji english native } episodes chapters format countryOfOrigin genres coverImage { large } } } }';
    const r = await fetch('https://graphql.anilist.co', { method: 'POST', headers: J, body: JSON.stringify({ query: gql, variables: { s: q, t: type } }) });
    const j = await r.json();
    return (j.data?.Page?.media || []).map(m => {
      let c = type === 'ANIME' ? (m.format === 'MOVIE' ? 'Movie' : 'Anime') : 'Manga';
      if (type === 'MANGA') c = m.format === 'NOVEL' ? 'Light Novel' : m.countryOfOrigin === 'KR' ? 'Manhwa' : m.countryOfOrigin === 'CN' ? 'Manhua' : 'Manga';
      return { title: m.title.english || m.title.romaji, alt: [m.title.romaji, m.title.native].filter(Boolean), genres: m.genres || [], category: c, total: total(m.episodes || m.chapters), cover: m.coverImage?.large || '' };
    });
  }
  if (source === 'tv') {
    const j = await (await fetch('https://api.tvmaze.com/search/shows?q=' + encodeURIComponent(q))).json();
    return j.slice(0, 6).map(x => ({ title: x.show.name, alt: [], genres: x.show.genres || [], category: 'TV Show', total: null, cover: x.show.image?.medium || '' }));
  }
  if (source === 'book') {
    const j = await (await fetch('https://openlibrary.org/search.json?limit=6&q=' + encodeURIComponent(q))).json();
    return (j.docs || []).map(b => ({ title: b.title, alt: [], genres: [], category: 'Novel', total: null, cover: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg` : '' }));
  }
  const r = await fetch('https://api.vndb.org/kana/vn', { method: 'POST', headers: J, body: JSON.stringify({ filters: ['search', '=', q], fields: 'title, alttitle, image.url', results: 6 }) });
  return ((await r.json()).results || []).map(v => ({ title: v.title, alt: v.alttitle ? [v.alttitle] : [], genres: [], category: 'Visual Novel', total: null, cover: v.image?.url || '' }));
}
