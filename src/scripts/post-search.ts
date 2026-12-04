// What a post search looks at, and how it matches. Shared by the posts page filter and the header search,
// so they always agree. Pure functions: used at build time (PostRow, search.json) and in the browser.

export interface Searchable {
  title: string;
  description: string;
  tags: readonly string[];
}

/** One entry in search.json. */
export interface SearchEntry extends Searchable {
  /** ISO date. */
  date: string;
  url: string;
  /** searchText() of the post, precomputed at build time. */
  text: string;
}

/** The text a search runs against: title, description and tags, lower-cased. */
export const searchText = ({ title, description, tags }: Searchable) => [title, description, ...tags].join(' ').toLowerCase();

export const normaliseQuery = (query: string) => query.trim().toLowerCase();

/** Does a post's searchText() match an already-normalised query? An empty query matches everything. */
export const matches = (text: string, query: string) => !query || text.includes(query);

/** Lower is better: a title match beats a tag match beats a description match. */
export function rank(entry: Searchable, query: string) {
  if (entry.title.toLowerCase().includes(query)) return 0;
  if (entry.tags.some((tag) => tag.toLowerCase().includes(query))) return 1;
  if (entry.description.toLowerCase().includes(query)) return 2;
  return 3;
}

/** Every entry matching the query, best first, then newest first. */
export function search(entries: readonly SearchEntry[], rawQuery: string) {
  const query = normaliseQuery(rawQuery);
  if (!query) return [];
  return entries
    .filter((entry) => matches(entry.text, query))
    .map((entry) => ({ entry, rank: rank(entry, query) }))
    .sort((a, b) => a.rank - b.rank || b.entry.date.localeCompare(a.entry.date))
    .map(({ entry }) => entry);
}
