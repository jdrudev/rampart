// The header search's index: every listed post's title, description, tags, date and URL.
// Fetched the first time someone uses the search, so it doesn't weigh on normal page loads.
import { searchText, type SearchEntry } from '../scripts/post-search';
import { listedPosts } from '../utils/posts';

export async function GET() {
  const posts = await listedPosts();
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
