/** The JSON content. Edit the text in content/, not here. */
import about from '@content/site/about.json';
import hero from '@content/site/hero.json';
import home from '@content/site/index.json';
import footer from '@content/site/footer.json';
import navigation from '@content/site/navigation.json';
import projects from '@content/site/projects.json';
import certificates from '@content/site/certificates.json';
import gallery from '@content/site/gallery.json';
import blog from '@content/site/blog-preview.json';
import seo from '@content/site/seo.json';
import sites from '@content/site/sites.json';

export const ABOUT = about.about;
export const SKILLS = about.skills;
export const STATS = about.stats;
export const CERTIFICATES = certificates.certificates;
export const GALLERY = gallery.gallery;
export const HERO = hero.hero;
export const HOME = home;
export const NAV = navigation.navigation;
export const FOOTER = footer.footer;
/** Optional fields are listed here, because the types otherwise come from whatever the current cards use. */
export type Project = Omit<(typeof projects.projects.items)[number], 'githubUrl' | 'image' | 'proof'> & { githubUrl?: string; image?: string; imageBackground?: string; proof?: { value: string; label: string }[] };
export const PROJECTS = { ...projects.projects, items: projects.projects.items as Project[] };
export const POSTS = blog.blogPreview.items;
/** The newest Research post. The image is empty when the post has no public one. */
export const LATEST_FIND = blog.blogPreview.latestFind as { title: string; summary: string; url: string; image: string } | null;
export const SEO = seo.seo;
/** Cloudflare Web Analytics; an empty token adds nothing. */
export const ANALYTICS_TOKEN = sites.analytics.cloudflareWebAnalytics.portfolio;
