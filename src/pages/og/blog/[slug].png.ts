import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { postSlug } from '../../../lib/blog';
import { renderOgPng } from '../../../lib/og-image';

interface BlogProps {
  title: string;
  footer: string;
}

export const getStaticPaths = (async () => {
  const posts = await getCollection(
    'blog',
    ({ data }) => data.draft !== true && data.lang === 'en'
  );

  return posts.map((post) => ({
    params: { slug: postSlug(post) },
    props: {
      title: post.data.title,
      footer: [
        post.data.publishDate.toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
        ...post.data.tags,
      ].join(' · '),
    },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { title, footer } = props as BlogProps;

  const png = await renderOgPng({ label: '// BLOG', title, footer });

  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png' },
  });
};
