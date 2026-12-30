/** Content uses "./about.html" style paths, meaning "from the site root". */
export const url = (href: string) => (href === './index.html' ? '/' : href.replace(/^\.\//, '/'));
export const isExternal = (href: string) => /^https?:/.test(href);
/** Attributes for a link that may leave the site. */
export const link = (href: string) => ({
  href: url(href),
  ...(isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})
});
