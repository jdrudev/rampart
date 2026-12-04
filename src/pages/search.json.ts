// The header search's index: every published post's title, description, tags, date and URL.
// Fetched the first time someone uses the search, so it doesn't weigh on normal page loads.
import { getCollection } from 'astro:content';
import { searchText, type SearchEntry } from '../scripts/post-search';

export async function GET() {
  const posts = (await getCollection('blog')).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
  const entries: SearchEntry[] = posts.map((post) => ({
    title: post.data.title,
    description: post.data.description,
    tags: post.data.tags,
    date: post.data.date.toISOString(),
    url: `${import.meta.env.BASE_URL}blog/${post.id}/`,
    text: searchText(post.data)
  }));
  return new Response(JSON.stringify(entries), { headers: { 'Content-Type': 'application/json' } });
}
