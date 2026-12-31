/** The case studies in content/projects, in the order of the projects page, then any that are not listed there. */
import { PROJECTS } from '@/lib/content';

interface Figure { image: string; alt: string; caption?: string; width: number; height: number }

export interface Study {
  id: string;
  title: string;
  category: string;
  focus: string[];
  facts: { label: string; value: string }[];
  githubUrl?: string;
  websiteUrl?: string;
  description: string;
  headerImage?: string;
  headerImageSize?: [number, number];
  sections: { title: string; content: string[]; figure?: Figure; bullets?: string[] }[];
  gallery?: { image: string; caption?: string; width?: 'half' }[];
}

const files = import.meta.glob<Omit<Study, 'id'>>('@content/projects/*.json', { eager: true, import: 'default' });
const order = (id: string) => {
  const place = PROJECTS.items.findIndex((project) => project.id === id);
  return place < 0 ? PROJECTS.items.length : place;
};

export const STUDIES: Study[] = Object.entries(files)
  .map(([file, study]) => ({
    ...study,
    id: file.split('/').pop()!.replace('.json', ''),
    gallery: study.gallery?.filter(({ image }) => image !== study.headerImage)
  }))
  .sort((a, b) => order(a.id) - order(b.id) || a.id.localeCompare(b.id));
