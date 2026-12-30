/** Content uses "./about.html" (from the site root) and "../assets/x.webp" (in content/projects) style paths. */
export const url = (href: string) => (href === './index.html' ? '/' : href.replace(/^\.{1,2}\//, '/'));
export const isExternal = (href: string) => /^https?:/.test(href);
/** Attributes for a link that may leave the site. */
export const link = (href: string) => ({
  href: url(href),
  ...(isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})
});
