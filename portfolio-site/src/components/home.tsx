import { BugIcon } from 'lucide-react';
import { cn } from 'cn';
import { Arrow, Heading, More, ProjectCard, Words, wrap } from '@/components/parts';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { ABOUT, HERO, HOME, LATEST_FIND, POSTS, PROJECTS } from '@/lib/content';
import { link, url } from '@/lib/links';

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
            <p className="text-lg text-muted-foreground md:text-2xl">{HERO.intro}<br />{HERO.availability}</p>
            <div className="flex gap-2">
              <a {...link(HERO.primaryAction.href)} className={cn(buttonVariants({ size: 'lg' }), 'rounded-full')}>{HERO.primaryAction.label}</a>
              <a href={url(HERO.secondaryAction.href)} download={HERO.secondaryAction.download} className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'rounded-full')}>{HERO.secondaryAction.label}</a>
            </div>
          </div>
        </div>
      </div>
      <figure className="relative aspect-square w-full overflow-hidden md:aspect-2/1">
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
        <figcaption className="absolute bottom-4 left-4 rounded-full bg-black/70 px-4 py-2 text-sm text-white md:bottom-8 md:left-8 md:text-base">UM Cybersecurity Summit 2026 · 1st Runner Up</figcaption>
      </figure>
    </section>
  );
};

const About = () => (
  <section aria-labelledby="about-title" className={cn(wrap, 'flex flex-col gap-8')}>
    <Heading id="about-title" className="max-w-[12ch]">{ABOUT.title}</Heading>
    <Words className="max-w-3xl text-xl leading-relaxed text-muted-foreground md:text-2xl md:leading-relaxed">{ABOUT.intro}</Words>
    <div><More href="./about.html" label="About" /></div>
  </section>
);

const Research = () => {
  if (!LATEST_FIND) return null;
  const { title, summary, url: href, image } = LATEST_FIND;
  const { label, hrefLabel } = HOME.featuredResearch;
  return (
    <section aria-labelledby="research-title" className="bg-primary text-primary-foreground">
      <a {...link(href)} className={cn(wrap, 'group grid items-center gap-10 lg:gap-16', image && 'lg:grid-cols-2')}>
        <div className="flex flex-col items-start gap-6">
          <Badge className="bg-white px-3 py-1 text-black">{label}</Badge>
          <Words as="h2" id="research-title" className={cn('text-4xl leading-none font-bold tracking-tighter text-pretty', image ? 'md:text-5xl xl:text-6xl' : 'max-w-[22ch] md:text-6xl xl:text-8xl')}>{title}</Words>
          <p className={cn('text-lg leading-relaxed', image ? 'max-w-xl' : 'max-w-3xl md:text-xl md:leading-relaxed')}>{summary}</p>
          <span className="flex items-center gap-2 text-lg font-semibold underline-offset-4 group-hover:underline">{hrefLabel}<Arrow href={href} /></span>
        </div>
        {image && <img src={image} alt="" loading="lazy" className="rise w-full rounded-2xl" />}
      </a>
    </section>
  );
};

const Highlights = () => (
  <section aria-labelledby="highlights-title" className={cn(wrap, 'flex flex-col gap-12')}>
    <div className="flex flex-wrap items-end justify-between gap-6">
      <Heading id="highlights-title">{HOME.stats.heading}</Heading>
      <div className="flex flex-wrap items-center gap-4">
        {HERO.badges.map(({ href, image, alt, width, height }) => (
          <a key={href} {...link(href)}><img src={url(image)} alt={alt} width={width} height={height} loading="lazy" className="h-12 w-auto" /></a>
        ))}
      </div>
    </div>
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
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((project) => <ProjectCard key={project.id} project={project} />)}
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

export default function Home() {
  return (
    <>
      <Hero />
      <About />
      <Research />
      <Highlights />
      <Projects />
      <Posts />
      <Contact />
    </>
  );
}
