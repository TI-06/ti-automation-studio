import type { APIRoute } from 'astro';

// The former dynamic [slug] route returned visitors to the list for old slugs.
// Workers serves known static assets first. Keep deeper paths as 404s.
export const prerender = false;
export const GET: APIRoute = ({ params, redirect }) =>
  params.missing && !params.missing.includes('/')
    ? redirect('/works')
    : new Response(null, { status: 404 });
