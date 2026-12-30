/** The JSON content. Edit the text in content/, not here. Do not import this from a component that runs in the browser: it would ship every file. */
import about from '@content/site/about.json';
import hero from '@content/site/hero.json';
import home from '@content/site/index.json';
import footer from '@content/site/footer.json';
import navigation from '@content/site/navigation.json';
import projects from '@content/site/projects.json';
import blog from '@content/site/blog-preview.json';
import seo from '@content/site/seo.json';

export const ABOUT = about.about;
export const HERO = hero.hero;
export const HOME = home;
export const NAV = navigation.navigation;
export const FOOTER = footer.footer;
export const PROJECTS = projects.projects;
export const POSTS = blog.blogPreview.items;
export const SEO = seo.seo;
