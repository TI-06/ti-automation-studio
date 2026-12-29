/**
 * Stable canonical forms for top-level index pages.
 *
 * Google has indexed /solutions/ while the sitemap historically linked /solutions.
 * Choose one URL for the sitemap and both slash variants of every index page.
 * Service/guide detail pages preserve their existing explicit canonicals.
 */
export const coreCanonicalPaths = [
  '/',
  '/services',
  '/works',
  '/price',
  '/solutions/',
  '/tools',
  '/about',
] as const;

const canonicalVariants: Record<string, string> = {
  '/solutions': '/solutions/',
  '/solutions/': '/solutions/',
  '/services/': '/services',
  '/works/': '/works',
  '/price/': '/price',
  '/tools/': '/tools',
  '/about/': '/about',
  '/privacy/': '/privacy',
  '/stories': '/stories/',
  '/industries': '/industries/',
  '/services/vba-repair/': '/services/vba-repair',
  '/services/gas-repair/': '/services/gas-repair',
};

export function canonicalizeCorePath(pathname: string): string {
  if (/^\/(works|tools)\/[^/]+\/$/.test(pathname)) return pathname.slice(0, -1);
  return canonicalVariants[pathname] ?? pathname;
}
