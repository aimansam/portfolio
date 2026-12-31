/** Pieces shared by the pages. Everything is rendered to plain HTML at build time; src/scripts/site.ts adds the behaviour. */
import { ArrowRightIcon, ArrowUpRightIcon, MoonIcon, SunIcon } from 'lucide-react';
import { cn } from 'cn';
import type { CSSProperties, ElementType } from 'react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { FOOTER, HERO, NAV, type Project } from '@/lib/content';
import { isExternal, link, url } from '@/lib/links';

export const wrap = 'px-4 py-20 md:px-8 lg:py-32';

/** Text whose words slide up when it scrolls into view. */
export const Words = ({ children, as: Tag = 'p', className, id }: { children: string; as?: ElementType; className?: string; id?: string }) => (
  <Tag id={id} className={cn('words', className)}>
    {children.split(/\s+/).flatMap((word, i) => [
      <span key={i}><span style={{ '--i': Math.min(i, 24) } as CSSProperties}>{word}</span></span>,
      ' '
    ])}
  </Tag>
);

export const Arrow = ({ href, className }: { href: string; className?: string }) => {
  const Icon = isExternal(href) ? ArrowUpRightIcon : ArrowRightIcon;
  return <Icon aria-hidden className={cn('size-5 shrink-0', className)} />;
};

export const Heading = ({ id, children, className }: { id: string; children: string; className?: string }) => (
  <Words as="h2" id={id} className={cn('text-5xl leading-[0.95] font-bold tracking-tighter text-balance md:text-7xl lg:text-8xl', className)}>{children}</Words>
);

export const More = ({ href, label }: { href: string; label: string }) => (
  <a {...link(href)} className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'rounded-full')}>
    {label}
    <Arrow href={href} className="size-4" />
  </a>
);

export const Tags = ({ items }: { items: string[] }) => (
  <ul className="flex flex-wrap gap-2">
    {items.map((tag) => <li key={tag}><Badge variant="secondary">{tag}</Badge></li>)}
  </ul>
);

/** A project's numbers: a big value with a short label under it. */
export const Proof = ({ items, large = false }: { items: { value: string; label: string }[]; large?: boolean }) => (
  <dl className={cn('flex flex-wrap', large ? 'gap-x-12 gap-y-6' : 'gap-x-8 gap-y-3')}>
    {items.map(({ value, label }) => (
      <div key={label} className="flex flex-col gap-1">
        <dt className={cn('leading-none font-bold tracking-tighter text-brand', large ? 'text-5xl md:text-6xl' : 'text-4xl')}>{value}</dt>
        <dd className={cn('text-muted-foreground', large ? 'md:text-lg' : 'text-sm')}>{label}</dd>
      </div>
    ))}
  </dl>
);

/** `full` adds the topics and the GitHub link, for the projects page. */
export const ProjectCard = ({ project, full = false }: { project: Project; full?: boolean }) => (
  <li data-category={project.category} className="rise group relative flex flex-col gap-5 rounded-2xl border bg-card p-4 md:p-6">
    {project.image && (
      <div className="overflow-hidden rounded-xl" style={{ background: project.imageBackground }}>
        <img src={url(project.image)} alt="" loading="lazy" decoding="async" className={cn('aspect-[1200/742] w-full transition-transform duration-500 motion-safe:group-hover:scale-105', project.imageBackground ? 'object-contain' : 'object-cover')} />
      </div>
    )}
    <div className="flex flex-1 flex-col gap-3 px-1">
      {full && <p className="text-sm font-medium text-brand">{project.tags.join(' · ')}</p>}
      <h3 className="flex items-start justify-between gap-4 text-2xl leading-tight font-bold tracking-tight md:text-3xl">
        <a {...link(project.href)} className="after:absolute after:inset-0">{project.title}</a>
        <Arrow href={project.href} className="mt-1 text-brand" />
      </h3>
      <p className="flex-1 text-muted-foreground md:text-lg">{project.summary}</p>
      {project.proof && <Proof items={project.proof} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tags items={project.tools} />
        {full && project.githubUrl && (
          <a {...link(project.githubUrl)} aria-label={`${project.title} on GitHub`} className="relative z-10 text-sm font-medium underline underline-offset-4 hover:text-brand">GitHub</a>
        )}
      </div>
    </div>
  </li>
);

/** Top of every page except home. */
export const PageTitle = ({ kicker, title, intro }: { kicker: string; title: string; intro?: string }) => (
  <div className="flex flex-col gap-5 px-4 pt-32 pb-12 md:gap-8 md:px-8 md:pt-44 md:pb-20">
    <p className="text-lg font-medium text-brand md:text-2xl">{kicker}</p>
    <Words as="h1" className="text-[clamp(3.5rem,14vw,12rem)] leading-[0.85] font-bold tracking-tighter">{title}</Words>
    {intro && <p className="max-w-3xl text-xl text-muted-foreground md:text-2xl">{intro}</p>}
  </div>
);

/** Buttons that show one category (src/scripts/site.ts). They need JavaScript, so they are hidden without it. */
export const Filters = ({ target, label, items }: { target: string; label: string; items: { id: string; label: string }[] }) => (
  <div role="group" aria-label={label} data-filters={target} className="js-only flex flex-wrap gap-2">
    {items.map((item, i) => (
      <button key={item.id} type="button" data-filter={item.id} aria-pressed={i === 0} className="cursor-pointer rounded-full border px-4 py-2 font-medium transition-colors hover:border-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground md:px-5 md:text-lg">{item.label}</button>
    ))}
  </div>
);

const bar = 'flex h-16 items-center justify-between px-4 md:px-8';
const menuButton = 'flex cursor-pointer items-center gap-3 text-base font-medium';

/** "page" for the open page, "true" for the section a case study belongs to. */
const current = (href: string, path: string) => {
  const target = url(href);
  if (target === path) return 'page' as const;
  return target !== '/' && path.startsWith(target.replace('.html', '/')) ? ('true' as const) : undefined;
};

export const Header = ({ path }: { path: string }) => (
  <>
    <header className={cn(bar, 'fixed inset-x-0 top-0 z-30 bg-background/80 backdrop-blur-md')}>
      <a href="/" className="text-lg font-bold">{NAV.brand.label}<span className="text-brand">_</span></a>
      <div className="flex items-center gap-3 md:gap-5">
        <button type="button" data-theme-toggle aria-label="Switch between light and dark" className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'cursor-pointer')}>
          <SunIcon className="dark:hidden" />
          <MoonIcon className="hidden dark:block" />
        </button>
        <button type="button" data-menu-open aria-haspopup="dialog" className={menuButton}>
          Menu
          <span aria-hidden className="flex w-6 flex-col gap-1.5"><span className="h-0.5 bg-current" /><span className="h-0.5 bg-current" /></span>
        </button>
      </div>
    </header>
    <dialog className="menu bg-background text-foreground" aria-label="Menu">
      <div className="flex h-full flex-col">
        <div className={bar}>
          <span className="text-lg font-bold">{NAV.brand.label}<span className="text-brand">_</span></span>
          <button type="button" data-menu-close className={menuButton}>
            Close
            <span aria-hidden className="relative h-0.5 w-6"><span className="absolute inset-0 rotate-45 bg-current" /><span className="absolute inset-0 -rotate-45 bg-current" /></span>
          </button>
        </div>
        <nav aria-label="Primary navigation" className="flex flex-1 items-center px-4 md:px-8">
          <ul className="flex flex-col gap-1">
            {NAV.items.map(({ href, label }) => (
              <li key={href}>
                <a {...link(href)} aria-current={current(href, path)} className="flex items-center gap-4 text-6xl font-bold tracking-tighter transition duration-300 aria-[current]:text-brand md:text-8xl">
                  {label}
                  {isExternal(href) && <ArrowUpRightIcon aria-hidden className="size-8 md:size-14" />}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-wrap gap-x-6 gap-y-2 p-4 md:p-8"><Socials /></div>
      </div>
    </dialog>
  </>
);

const Socials = () => HERO.socialLinks.map(({ href, label }) => (
  <a key={href} {...link(href)} className="underline-offset-4 hover:text-brand hover:underline">{label.replace(' profile', '')}</a>
));

export const Footer = () => (
  <footer className="flex flex-col gap-16 overflow-hidden bg-muted/40 px-4 pt-12 md:px-8">
    <div className="flex flex-wrap justify-between gap-x-20 gap-y-10">
      <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
        {NAV.items.map(({ href, label }) => <a key={href} {...link(href)} className="underline-offset-4 hover:text-brand hover:underline">{label}</a>)}
      </nav>
      <div className="flex flex-wrap gap-x-6 gap-y-2"><Socials /></div>
    </div>
    <p className="flex items-center gap-2 text-muted-foreground"><span aria-hidden className="size-2 rounded-full bg-emerald-500" />{FOOTER.copy}</p>
    <p aria-hidden className="pb-6 text-[37vw] leading-[0.8] font-bold tracking-tighter select-none md:pb-10">{NAV.brand.label}</p>
  </footer>
);
