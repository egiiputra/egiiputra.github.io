import type { APIRoute, GetStaticPaths } from 'astro';
import projects from '../../../data/projects.json';
import { renderOgPng } from '../../../lib/og-image';

export const getStaticPaths = (() =>
  projects.map((project) => ({
    params: { slug: project.slug },
    props: { project },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { project } = props as { project: (typeof projects)[number] };

  const png = await renderOgPng({
    label: `// PROJECT · ${project.category}`,
    title: project.name,
    footer: project.technologies.join(' · '),
  });

  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png' },
  });
};
