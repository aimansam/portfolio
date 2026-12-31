import { cn } from 'cn';
import { Heading, More, Proof, Tags, Words, wrap } from '@/components/parts';
import { buttonVariants } from '@/components/ui/button';
import { PROJECTS } from '@/lib/content';
import { link, url } from '@/lib/links';
import type { Study } from '@/lib/projects';

const Header = ({ study }: { study: Study }) => {
  const [width, height] = study.headerImageSize ?? [];
  const { imageBackground: background, proof } = PROJECTS.items.find(({ id }) => id === study.id) ?? {};
  return (
    <header className={cn('grid items-center gap-x-16 gap-y-10 px-4 pt-28 pb-16 md:px-8 md:pt-40 lg:pb-24', study.headerImage && 'lg:grid-cols-[7fr_5fr]')}>
      <div className="flex flex-col items-start gap-6">
        <a href="/projects.html" className="text-muted-foreground underline-offset-4 hover:text-brand hover:underline">← Back to projects</a>
        <p className="text-lg font-medium text-brand md:text-xl">{study.category}</p>
        <Words as="h1" className="text-5xl leading-[0.95] font-bold tracking-tighter text-balance md:text-7xl">{study.title}</Words>
        <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground md:text-xl md:leading-relaxed">{study.description}</p>
        {proof && <Proof items={proof} large />}
        <Tags items={study.focus} />
        {(study.githubUrl || study.websiteUrl) && (
          <div className="flex flex-wrap gap-3">
            {study.githubUrl && <a {...link(study.githubUrl)} className={cn(buttonVariants({ size: 'lg' }), 'rounded-full')}>View source on GitHub</a>}
            {study.websiteUrl && <a {...link(study.websiteUrl)} className={cn(buttonVariants({ size: 'lg', variant: 'outline' }), 'rounded-full')}>Visit website</a>}
          </div>
        )}
      </div>
      {study.headerImage && (
        <div className={cn('overflow-hidden rounded-2xl', background && 'py-16')} style={{ background }}>
          <img src={url(study.headerImage)} alt={study.title} width={width} height={height} className="mx-auto w-full rounded-2xl" style={{ maxWidth: width }} />
        </div>
      )}
    </header>
  );
};

const Section = ({ section, id }: { section: Study['sections'][number]; id: string }) => {
  const { figure, bullets } = section;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-6">
      <Words as="h2" id={id} className="text-3xl leading-none font-bold tracking-tighter md:text-5xl">{section.title}</Words>
      {section.content.map((text) => <p key={text} className="text-lg leading-relaxed text-muted-foreground md:text-xl md:leading-relaxed">{text}</p>)}
      {figure && (
        <figure className="flex flex-col gap-3">
          <a href={url(figure.image)} data-lightbox data-caption={figure.caption} className="block overflow-hidden rounded-2xl border bg-white p-3 md:p-6">
            <img src={url(figure.image)} alt={figure.alt} width={figure.width} height={figure.height} loading="lazy" className="w-full" />
          </a>
          {figure.caption && <figcaption className="text-muted-foreground">{figure.caption}</figcaption>}
        </figure>
      )}
      {bullets && (
        <ul className="border-t">
          {bullets.map((text) => <li key={text} className="border-b py-4 text-lg leading-relaxed text-muted-foreground">{text}</li>)}
        </ul>
      )}
    </section>
  );
};

const Gallery = ({ items }: { items: NonNullable<Study['gallery']> }) => (
  <section aria-labelledby="gallery-title" className="flex flex-col gap-6">
    <Words as="h2" id="gallery-title" className="text-3xl leading-none font-bold tracking-tighter md:text-5xl">Gallery / Notes</Words>
    <ul className="grid gap-4 md:grid-cols-2">
      {items.map(({ image, caption, width }) => (
        <li key={image} className={cn('flex flex-col gap-2', width !== 'half' && 'md:col-span-2')}>
          <a href={url(image)} data-lightbox data-caption={caption} className="block overflow-hidden rounded-2xl">
            <img src={url(image)} alt={caption || 'Project image'} loading="lazy" className="w-full" />
          </a>
          {caption && <p className="text-muted-foreground">{caption}</p>}
        </li>
      ))}
    </ul>
  </section>
);

export default function CaseStudy({ study, next }: { study: Study; next: Study }) {
  return (
    <>
      <Header study={study} />
      <div className="grid gap-x-16 gap-y-14 border-t px-4 py-16 md:px-8 lg:grid-cols-[18rem_1fr] lg:py-24">
        <dl className="grid gap-6 self-start sm:grid-cols-2 lg:sticky lg:top-24 lg:grid-cols-1">
          {study.facts.map(({ label, value }) => (
            <div key={label} className="flex flex-col gap-1">
              <dt className="font-medium text-brand">{label}</dt>
              <dd className="text-lg">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex max-w-4xl min-w-0 flex-col gap-16 lg:gap-24">
          {study.sections.map((section, i) => <Section key={section.title} section={section} id={`section-${i + 1}`} />)}
          {study.gallery?.length ? <Gallery items={study.gallery} /> : null}
        </div>
      </div>
      <nav aria-label="More projects" className={cn(wrap, 'flex flex-col items-start gap-6 bg-primary text-primary-foreground')}>
        <p className="text-lg font-medium md:text-xl">Next project</p>
        <a href={`/projects/${next.id}/`} className="underline-offset-8 hover:underline"><Heading id="next-title">{next.title}</Heading></a>
        <div className="text-foreground"><More href="./projects.html" label="All projects" /></div>
      </nav>
    </>
  );
}
