import { getCollection } from 'astro:content';

// Every post the site lists, newest first. Posts with `unlisted: true` still get a page, but they're
// left out of the home page, the posts page, search and the status line, so only the link finds them.
export async function listedPosts() {
  const posts = await getCollection('blog', (post) => !post.data.unlisted);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}
