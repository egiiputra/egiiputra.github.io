import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '../i18n/ui';

/** Route slug for a post; set `routeSlug` in frontmatter for translated posts. */
export function postSlug(post: CollectionEntry<'blog'>): string {
  return post.data.routeSlug ?? post.id;
}

export async function getPosts(lang: Lang): Promise<CollectionEntry<'blog'>[]> {
  const posts = await getCollection(
    'blog',
    ({ data }) => data.draft !== true && data.lang === lang
  );

  return posts.sort(
    (a, b) => b.data.publishDate.valueOf() - a.data.publishDate.valueOf()
  );
}
