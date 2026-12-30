import { ArrowRightIcon, ArrowUpRightIcon, BugIcon, MoonIcon, SunIcon } from 'lucide-react';
import { cn } from 'cn';
import type { CSSProperties, ElementType } from 'react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { ABOUT, FOOTER, HERO, HOME, NAV, POSTS, PROJECTS } from '@/lib/content';
import { isExternal, link, url } from '@/lib/links';

const Words = ({ children, as: Tag = 'p', className, id }: { children: string; as?: ElementType; className?: string; id?: string }) => (
  <Tag id={id} className={cn('words', className)}>
    {children.split(/\s+/).flatMap((word, i) => [
      <span key={i}><span style={{ '--i': Math.min(i, 24) } as CSSProperties}>{word}</span></span>,
      ' '
    ])}
  </Tag>
);

const Arrow = ({ href, className }: { href: string; className?: string }) => {
  const Icon = isExternal(href) ? ArrowUpRightIcon : ArrowRightIcon;
  return <Icon aria-hidden className={cn('size-5 shrink-0', className)} />;
};

const Heading = ({ id, children, className }: { id: string; children: string; className?: string }) => (
  <Words as="h2" id={id} className={cn('text-5xl leading-[0.95] font-bold tracking-tighter text-balance md:text-7xl lg:text-8xl', className)}>{children}</Words>
);

const More = ({ href, label }: { href: string; label: string }) => (
  <a {...link(href)} className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'rounded-full')}>
    {label}
    <Arrow href={href} className="size-4" />
  </a>
);

const Tags = ({ items }: { items: string[] }) => (
  <ul className="flex flex-wrap gap-2">
    {items.map((tag) => <li key={tag}><Badge variant="secondary">{tag}</Badge></li>)}
  </ul>
);

const bar = 'flex h-16 items-center justify-between px-4 md:px-8';
const menuButton = 'flex cursor-pointer items-center gap-3 text-base font-medium';

const Header = () => (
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
                <a {...link(href)} aria-current={url(href) === '/' ? 'page' : undefined} className="flex items-center gap-4 text-6xl font-bold tracking-tighter transition duration-300 aria-[current=page]:text-brand md:text-8xl">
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

const Hero = () => {
  // "0 day collector": the last word goes on the second line, after the badge.
  const words = HERO.tagline.split(' ');
  const last = words.pop();
  return (
    <section>
      <div className="flex min-h-[62dvh] flex-col items-center justify-center px-4 pt-24 pb-12 md:min-h-[68dvh]">
        <div className="flex flex-col gap-6 md:gap-8">
          <h1 className="text-lg font-medium text-muted-foreground md:text-2xl">{HERO.title}</h1>
          <p className="text-[clamp(3.25rem,13.5vw,11rem)] leading-[0.95] font-light tracking-tight">
            {words.join(' ')}
            <span className="flex items-center gap-[0.18em]">
              <span aria-hidden className="flex h-[0.78em] w-[1.15em] shrink-0 items-center justify-center rounded-full bg-linear-to-br from-[#ff4a3d] from-30% to-[#a80500] text-white">
                <BugIcon className="size-[0.48em]" strokeWidth={1.75} />
              </span>
              {last}
            </span>
          </p>
          <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5">
            <p className="text-lg text-muted-foreground md:text-2xl">{HERO.intro}</p>
            <div className="flex gap-2">
              <a {...link(HERO.primaryAction.href)} className={cn(buttonVariants({ size: 'lg' }), 'rounded-full')}>{HERO.primaryAction.label}</a>
              <a href={url(HERO.secondaryAction.href)} download={HERO.secondaryAction.download} className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'rounded-full')}>{HERO.secondaryAction.label}</a>
            </div>
          </div>
        </div>
      </div>
      <div className="aspect-square w-full overflow-hidden md:aspect-2/1">
        <img
          src="/assets/images/me/aimansamwinner.webp"
          srcSet="/assets/images/me/aimansamwinner-720.webp 720w, /assets/images/me/aimansamwinner.webp 1600w"
          sizes="100vw"
          alt="Aiman Sam at the UM Cybersecurity Summit"
          width={1600}
          height={1600}
          fetchPriority="high"
          className="parallax size-full object-cover object-[50%_46%]"
        />
      </div>
    </section>
  );
};

const wrap = 'px-4 py-20 md:px-8 lg:py-32';

const About = () => (
  <section aria-labelledby="about-title" className={cn(wrap, 'flex flex-col gap-8')}>
    <Heading id="about-title" className="max-w-[12ch]">{ABOUT.title}</Heading>
    <Words className="max-w-3xl text-xl leading-relaxed text-muted-foreground md:text-2xl md:leading-relaxed">{ABOUT.intro}</Words>
    <div><More href="./about.html" label="About" /></div>
  </section>
);

const Research = () => {
  const item = HOME.featuredResearch;
  return (
    <section aria-labelledby="research-title" className="bg-primary text-primary-foreground">
      <a {...link(item.href)} className={cn(wrap, 'group grid items-center gap-10 lg:grid-cols-2 lg:gap-16')}>
        <div className="flex flex-col items-start gap-6">
          <Badge className="bg-white px-3 py-1 text-black">{item.label}</Badge>
          <Words as="h2" id="research-title" className="text-4xl leading-none font-bold tracking-tighter text-pretty md:text-5xl xl:text-6xl">{item.title}</Words>
          <p className="max-w-xl text-lg leading-relaxed">{item.summary}</p>
          <span className="flex items-center gap-2 text-lg font-semibold underline-offset-4 group-hover:underline">{item.hrefLabel}<Arrow href={item.href} /></span>
        </div>
        <img src={url(item.image)} alt="" width={1121} height={655} loading="lazy" className="rise w-full rounded-2xl" />
      </a>
    </section>
  );
};

const Highlights = () => (
  <section aria-labelledby="highlights-title" className={cn(wrap, 'flex flex-col gap-12')}>
    <Heading id="highlights-title">{HOME.stats.heading}</Heading>
    <dl className="border-t">
      {HOME.proof.items.map(({ value, label }) => (
        <div key={value} className="rise flex flex-col justify-between gap-1 border-b py-6 md:flex-row md:items-baseline">
          <dt className="text-5xl font-bold tracking-tighter text-brand md:text-7xl">{value}</dt>
          <dd className="text-lg text-muted-foreground md:text-right md:text-xl">{label}</dd>
        </div>
      ))}
    </dl>
  </section>
);

const Projects = () => {
  const { heading, ids, viewAllHref, viewAllLabel } = HOME.featuredProjects;
  const items = ids.map((id) => PROJECTS.items.find((project) => project.id === id)).filter((project) => project !== undefined);
  return (
    <section aria-labelledby="projects-title" className={cn(wrap, 'flex flex-col gap-12')}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Heading id="projects-title">{heading}</Heading>
        <More href={viewAllHref} label={viewAllLabel} />
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {items.map((project) => (
          <li key={project.id} className="rise group relative flex flex-col gap-5 rounded-2xl border bg-card p-4 md:p-6">
            <div className="overflow-hidden rounded-xl" style={{ background: project.imageBackground }}>
              <img src={url(project.image)} alt="" loading="lazy" decoding="async" className={cn('aspect-[1200/742] w-full transition-transform duration-500 motion-safe:group-hover:scale-105', project.imageBackground ? 'object-contain' : 'object-cover')} />
            </div>
            <div className="flex flex-1 flex-col gap-3 px-1">
              <h3 className="flex items-start justify-between gap-4 text-2xl leading-tight font-bold tracking-tight md:text-3xl">
                <a {...link(project.href)} className="after:absolute after:inset-0">{project.title}</a>
                <Arrow href={project.href} className="mt-1 text-brand" />
              </h3>
              <p className="flex-1 text-muted-foreground md:text-lg">{project.summary}</p>
              <Tags items={project.tools} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

const Posts = () => (
  <section aria-labelledby="posts-title" className={cn(wrap, 'flex flex-col gap-12')}>
    <div className="flex flex-wrap items-end justify-between gap-6">
      <Heading id="posts-title" className="max-w-[10ch]">{HOME.latestPosts.heading}</Heading>
      <More href={HOME.blogPreview.viewAllHref} label={HOME.latestPosts.viewAllLabel} />
    </div>
    <ul className="border-t">
      {POSTS.map((post) => (
        <li key={post.url} className="rise group relative grid gap-x-10 gap-y-2 border-b py-8 lg:grid-cols-[12rem_1fr_auto]">
          <time className="text-muted-foreground lg:pt-1.5">{post.date}</time>
          <div className="flex max-w-3xl flex-col gap-2">
            <h3 className="text-2xl leading-tight font-bold tracking-tight text-balance transition-colors group-hover:text-brand md:text-3xl">
              <a {...link(post.url)} className="after:absolute after:inset-0">{post.title}</a>
            </h3>
            <p className="line-clamp-2 text-muted-foreground">{post.description}</p>
          </div>
          <Arrow href={post.url} className="hidden size-8 text-muted-foreground transition-colors group-hover:text-brand lg:block" />
        </li>
      ))}
    </ul>
  </section>
);

const Contact = () => (
  <section aria-labelledby="contact-title" className={cn(wrap, 'flex flex-col items-start gap-6')}>
    <Heading id="contact-title">{HOME.contact.title}</Heading>
    <Words className="max-w-2xl text-xl text-muted-foreground md:text-2xl">{HOME.contact.text}</Words>
    <a href={`mailto:${HOME.contact.email}`} className="text-[clamp(1.25rem,5.2vw,4rem)] font-bold tracking-tighter text-brand underline-offset-8 hover:underline">{HOME.contact.email}</a>
  </section>
);

const Footer = () => (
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

export default function Big() {
  return (
    <>
      <Header />
      <main id="main-content">
        <Hero />
        <About />
        <Research />
        <Highlights />
        <Projects />
        <Posts />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
