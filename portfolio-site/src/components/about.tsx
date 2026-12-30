import { cn } from 'cn';
import { Filters, Heading, PageTitle, Words, wrap } from '@/components/parts';
import { buttonVariants } from '@/components/ui/button';
import { ABOUT, CERTIFICATES, HERO, SKILLS, STATS } from '@/lib/content';
import { url } from '@/lib/links';

const Intro = () => (
  <section aria-labelledby="about-title" className="grid gap-12 px-4 pb-20 md:px-8 lg:grid-cols-[5fr_7fr] lg:gap-20 lg:pb-32">
    <div className="flex flex-col gap-8 lg:sticky lg:top-24 lg:self-start">
      <img
        src="/assets/images/me/aimansamwinner.webp"
        srcSet="/assets/images/me/aimansamwinner-720.webp 720w, /assets/images/me/aimansamwinner.webp 1600w"
        sizes="(min-width: 64rem) 40vw, 100vw"
        alt="Aiman Sam at the UM Cybersecurity Summit"
        width={1600}
        height={1600}
        className="aspect-4/5 w-full rounded-2xl object-cover"
      />
      <div className="flex flex-col gap-3">
        <h3 className="text-muted-foreground">{ABOUT.lookingLabel}</h3>
        <ul className="flex flex-col text-2xl font-bold tracking-tight">
          {ABOUT.roles.map((role) => <li key={role}>{role}</li>)}
        </ul>
      </div>
      <a href={url(HERO.secondaryAction.href)} download={HERO.secondaryAction.download} className={cn(buttonVariants({ size: 'lg' }), 'self-start rounded-full')}>{HERO.secondaryAction.label}</a>
    </div>
    <div className="flex flex-col gap-10">
      <Heading id="about-title">{ABOUT.title}</Heading>
      <Words className="text-xl leading-relaxed md:text-2xl md:leading-relaxed">{ABOUT.intro}</Words>
      <ul className="border-t">
        {ABOUT.points.map((point) => <li key={point} className="rise border-b py-6 text-lg leading-relaxed text-muted-foreground md:text-xl md:leading-relaxed">{point}</li>)}
      </ul>
    </div>
  </section>
);

/** Every skill once, with the filters it belongs to. The "All" filter shows a chosen selection, as set in about.json. */
const skills = [...new Set(SKILLS.pages.flatMap((page) => page.skills.map(({ name }) => name)))].map((name) => ({
  name,
  groups: SKILLS.pages.filter((page) => page.skills.some((skill) => skill.name === name)).map(({ id }) => id)
}));

const Skills = () => (
  <section aria-labelledby="skills-title" className={cn(wrap, 'flex flex-col gap-10 bg-primary text-primary-foreground')}>
    <Heading id="skills-title">{SKILLS.title}</Heading>
    <div className="[&_[aria-pressed=true]]:border-white [&_[aria-pressed=true]]:bg-white [&_[aria-pressed=true]]:text-black [&_button]:border-white/50 [&_button]:hover:border-white">
      <Filters target="skills" label="Skill categories" items={SKILLS.filters} />
    </div>
    <ul id="skills" className="flex flex-col text-3xl leading-tight font-bold tracking-tight md:text-5xl md:leading-tight lg:min-h-[30rem]">
      {skills.map(({ name, groups }) => <li key={name} data-category={groups.join(' ')} hidden={!groups.includes('all')}>{name}</li>)}
    </ul>
  </section>
);

const Certificates = () => (
  <section aria-labelledby="certs-title" className={cn(wrap, 'flex flex-col gap-12')}>
    <Heading id="certs-title">{CERTIFICATES.title}</Heading>
    <ul className="border-t">
      {CERTIFICATES.items.map(({ name, note, code, meta }) => (
        <li key={name} className="rise grid gap-x-10 gap-y-2 border-b py-6 md:grid-cols-[14rem_1fr] md:items-baseline md:py-8">
          <span className="text-lg font-medium text-brand">{code} · {meta}</span>
          <div className="flex flex-col gap-2">
            <h3 className="text-2xl leading-tight font-bold tracking-tight md:text-4xl">{name}</h3>
            <p className="text-muted-foreground md:text-lg">{note}</p>
          </div>
        </li>
      ))}
    </ul>
  </section>
);

const Receipts = () => (
  <section aria-labelledby="stats-title" className={cn(wrap, 'flex flex-col gap-12 pt-0 lg:pt-0')}>
    <Heading id="stats-title">{STATS.heading}</Heading>
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {STATS.items.map(({ value, label, note }) => (
        <li key={label} className="rise flex flex-col gap-3 rounded-2xl border bg-card p-6">
          <p className="text-5xl font-bold tracking-tighter text-brand md:text-6xl">{value}</p>
          <h3 className="mt-4 text-xl font-bold tracking-tight">{label}</h3>
          <p className="text-muted-foreground">{note}</p>
        </li>
      ))}
    </ul>
  </section>
);

export default function About() {
  return (
    <>
      <PageTitle kicker="Profile" title="About" intro="Who I am, what I've built, where I'm headed." />
      <Intro />
      <Skills />
      <Certificates />
      <Receipts />
    </>
  );
}
