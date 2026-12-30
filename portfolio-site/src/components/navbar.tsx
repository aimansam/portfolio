import { BriefcaseIcon, FileTextIcon, HouseIcon, ImagesIcon, MoonIcon, SunIcon, UserIcon } from 'lucide-react';
import { cn } from 'cn';
import type { ReactElement } from 'react';
import { Dock, DockIcon } from '@/components/dock';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { link, url } from '@/lib/links';
import content from '@content/site/navigation.json';

const ICONS: Record<string, typeof HouseIcon> = {
  Home: HouseIcon,
  About: UserIcon,
  Projects: BriefcaseIcon,
  Gallery: ImagesIcon,
  Blog: FileTextIcon
};

const circle = 'border bg-background text-muted-foreground transition-colors group-hover:bg-muted group-hover:text-foreground';
const item = 'group flex flex-col items-center gap-0.5 rounded-full';

// Phones have no hover, so the name is printed under the icon there and shown as a tooltip elsewhere.
const Label = ({ children }: { children: string }) => (
  <span aria-hidden className="text-[10px] leading-none font-medium text-muted-foreground sm:hidden">{children}</span>
);

const Tip = ({ label, children }: { label: string; children: ReactElement }) => (
  <Tooltip>
    <TooltipTrigger asChild>{children}</TooltipTrigger>
    <TooltipContent sideOffset={8} className="hidden rounded-xl px-4 py-2 text-sm sm:block">{label}</TooltipContent>
  </Tooltip>
);

const toggleTheme = () => {
  const dark = document.documentElement.classList.toggle('dark');
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  } catch {
    // Private windows can refuse storage; the theme still changes for this page.
  }
};

export default function Navbar({ path }: { path: string }) {
  return (
    <TooltipProvider>
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30">
        <Dock
          label="Primary navigation"
          className="pointer-events-auto h-16 gap-2 rounded-3xl bg-card/90 px-3 py-2 shadow-[0_0_10px_3px] shadow-foreground/5 backdrop-blur-3xl sm:h-14 sm:rounded-full sm:px-2"
        >
          {content.navigation.items.map(({ href, label }) => {
            const Icon = ICONS[label] ?? FileTextIcon;
            const current = url(href) === path;
            return (
              <Tip key={href} label={label}>
                <a {...link(href)} aria-label={label} aria-current={current ? 'page' : undefined} className={item}>
                  <DockIcon className={cn(circle, current && 'border-primary bg-primary text-primary-foreground group-hover:bg-primary group-hover:text-primary-foreground', 'max-sm:size-8!')}>
                    <Icon />
                  </DockIcon>
                  <Label>{label}</Label>
                </a>
              </Tip>
            );
          })}
          <span aria-hidden className="m-auto h-2/3 w-px bg-border" />
          <Tip label="Theme">
            <button type="button" aria-label="Switch between light and dark" onClick={toggleTheme} className={cn(item, 'cursor-pointer')}>
              <DockIcon className={cn(circle, 'max-sm:size-8!')}>
                <SunIcon className="dark:hidden" />
                <MoonIcon className="hidden dark:block" />
              </DockIcon>
              <Label>Theme</Label>
            </button>
          </Tip>
        </Dock>
      </div>
    </TooltipProvider>
  );
}
