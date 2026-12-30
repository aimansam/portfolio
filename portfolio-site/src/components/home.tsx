import { ArrowRightIcon, ArrowUpRightIcon } from 'lucide-react';
import { cn } from 'cn';
import type { CSSProperties, ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { FOOTER, HERO, HOME, POSTS, PROJECTS } from '@/lib/content';
import { isExternal, link, url } from '@/lib/links';

/** Place in the entrance order. */
const step = (i: number) => ({ '--i': i }) as CSSProperties;

const Arrow = ({ href, className }: { href: string; className?: string }) => {
  const Icon = isExternal(href) ? ArrowUpRightIcon : ArrowRightIcon;
  return <Icon aria-hidden className={cn('size-4 shrink-0', className)} />;
};

const Section = ({ id, i, title, more, children }: { id: string; i: number; title: string; more?: { href: string; label: string }; children: ReactNode }) => (
  <section id={id} aria-labelledby={`${id}-title`} className="blur-fade flex flex-col gap-6" style={step(i)}>
    <div className="flex items-baseline justify-between gap-4">
      <h2 id={`${id}-title`} className="text-xl font-bold">{title}</h2>
      {more && (
        <a {...link(more.href)} className="group flex items-center gap-1 text-sm font-medium text-brand underline-offset-4 hover:underline">
          {more.label}
          <Arrow href={more.href} />
        </a>
      )}
    </div>
    {children}
  </section>
);

const Hero = () => (
  <section id="hero" className="flex flex-col gap-6">
    <div className="flex flex-col justify-between gap-x-2 gap-y-6 md:flex-row">
      <div className="order-2 flex flex-col gap-2 md:order-1">
        <h1 className="blur-fade text-4xl font-semibold tracking-tighter lg:text-5xl">{HERO.title}</h1>
        <p className="blur-fade font-mono text-sm font-medium text-brand" style={step(1)}>{HERO.tagline}</p>
        <p className="blur-fade max-w-[600px] text-muted-foreground md:text-lg lg:text-xl" style={step(1)}>{HERO.intro}</p>
      </div>
      <div className="blur-fade order-1 size-24 shrink-0 overflow-hidden rounded-full border shadow-lg ring-4 ring-muted md:order-2 md:size-32">
        {/* The photo shows the whole stage, so zoom in on the person. */}
        <img
          src="/assets/images/me/aimansamwinner-720.webp"
          alt="Aiman Sam at the UM Cybersecurity Summit"
          width={720}
          height={720}
          fetchPriority="high"
          className="size-full origin-[49%_42%] scale-170"
        />
      </div>
    </div>
    <div className="blur-fade flex flex-wrap items-center gap-x-6 gap-y-4" style={step(2)}>
      <div className="flex gap-2">
        <a {...link(HERO.primaryAction.href)} className={buttonVariants()}>{HERO.primaryAction.label}</a>
        <a href={url(HERO.secondaryAction.href)} download={HERO.secondaryAction.download} className={buttonVariants({ variant: 'outline' })}>
          {HERO.secondaryAction.label}
        </a>
      </div>
      <ul className="flex gap-1" aria-label="Social and contact links">
        {HERO.socialLinks.map(({ href, label, icon }) => (
          <li key={href}>
            <a {...link(href)} aria-label={label} title={label} className={buttonVariants({ variant: 'ghost', size: 'icon', className: 'text-muted-foreground' })}>
              {/* A mask gives every logo the text colour, in light and dark. */}
              <span aria-hidden className="size-5 bg-current mask-contain mask-center mask-no-repeat" style={{ maskImage: `url(${url(icon)})` }} />
            </a>
          </li>
        ))}
      </ul>
    </div>
    <p className="blur-fade flex items-center gap-2 text-sm text-muted-foreground" style={step(3)}>
      <span aria-hidden className="size-2 rounded-full bg-emerald-500" />
      {HERO.availability}
    </p>
  </section>
);

const Research = () => {
  const item = HOME.featuredResearch;
  return (
    <section id="research" aria-labelledby="research-title" className="blur-fade" style={step(4)}>
      <article className="group relative overflow-hidden rounded-xl border transition-shadow hover:ring-2 hover:ring-muted">
        <img src={url(item.image)} alt="" width={1121} height={655} className="w-full border-b bg-black" />
        <div className="flex flex-col items-start gap-3 p-6">
          <Badge className="rounded-xl bg-brand px-3 py-1 text-background">{item.label}</Badge>
          <h2 id="research-title" className="text-xl font-bold tracking-tight text-pretty sm:text-2xl">
            <a {...link(item.href)} className="after:absolute after:inset-0">{item.title}</a>
          </h2>
          <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{item.summary}</p>
          <Tags items={item.tags} />
          <span className="flex items-center gap-1 text-sm font-medium text-brand group-hover:underline">
            {item.hrefLabel}
            <Arrow href={item.href} />
          </span>
        </div>
      </article>
    </section>
  );
};

const Tags = ({ items }: { items: string[] }) => (
  <ul className="flex flex-wrap gap-1">
    {items.map((tag) => (
      <li key={tag}><Badge variant="outline" className="h-6 rounded-md text-[11px]">{tag}</Badge></li>
    ))}
  </ul>
);

const Highlights = () => (
  <Section id="highlights" i={5} title={HOME.stats.heading}>
    <dl className="divide-y rounded-xl border">
      {HOME.proof.items.map(({ value, label }) => (
        <div key={value} className="grid grid-cols-[7.5rem_1fr] items-baseline gap-4 px-5 py-3.5">
          <dt className="font-semibold tabular-nums">{value}</dt>
          <dd className="text-sm text-muted-foreground">{label}</dd>
        </div>
      ))}
    </dl>
  </Section>
);

const Projects = () => {
  const { heading, ids, viewAllHref, viewAllLabel } = HOME.featuredProjects;
  const items = ids.map((id) => PROJECTS.items.find((project) => project.id === id)).filter((project) => project !== undefined);
  return (
    <Section id="projects" i={6} title={heading} more={{ href: viewAllHref, label: viewAllLabel }}>
      <ul className="grid gap-3 sm:grid-cols-2">
        {items.map((project) => (
          <li key={project.id} className="relative flex flex-col overflow-hidden rounded-xl border transition-shadow hover:ring-2 hover:ring-muted">
            <img src={url(project.image)} alt="" loading="lazy" decoding="async" className={cn('aspect-[1200/742] w-full border-b', project.imageBackground ? 'object-contain' : 'object-cover')} style={{ background: project.imageBackground }} />
            <div className="flex flex-1 flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-balance">
                  <a {...link(project.href)} className="after:absolute after:inset-0">{project.title}</a>
                </h3>
                <Arrow href={project.href} className="mt-1 text-muted-foreground" />
              </div>
              <p className="flex-1 text-sm leading-relaxed text-pretty text-muted-foreground">{project.summary}</p>
              <Tags items={project.tools} />
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
};

const Posts = () => (
  <Section id="posts" i={7} title={HOME.latestPosts.heading} more={{ href: HOME.blogPreview.viewAllHref, label: HOME.latestPosts.viewAllLabel }}>
    <ul className="flex flex-col gap-6">
      {POSTS.map((post) => (
        <li key={post.url} className="group relative flex flex-col gap-1">
          <time className="text-xs text-muted-foreground tabular-nums">{post.date}</time>
          <h3 className="font-semibold text-balance">
            <a {...link(post.url)} className="underline-offset-4 group-hover:underline after:absolute after:inset-0">{post.title}</a>
          </h3>
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{post.description}</p>
        </li>
      ))}
    </ul>
  </Section>
);

export default function Home() {
  return (
    <main id="main-content" className="flex flex-col gap-14">
      <Hero />
      <Research />
      <Highlights />
      <Projects />
      <Posts />
      <footer className="border-t pt-6 text-sm text-muted-foreground">{FOOTER.copy}</footer>
    </main>
  );
}
