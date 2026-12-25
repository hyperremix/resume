import { Skill } from '@/skill/Skill';
import { ReactNode } from 'react';
import { ExperienceSlug } from './ExperienceSlug';
import { TRole } from './TRole';

export type TExperience = {
  slug: ExperienceSlug;
  title: string;
  // The remark written in the margin of the CV and the part of the entry it marks. On the walk he says it.
  note: { text: string; on: 'title' | 'role' | 'duration' };
  icon?: ReactNode;
  from: string;
  to?: string;
  location?: string;
  roles?: TRole[];
  companyDescription?: string;
  projectDescription?: string;
  // One line that stands for all the texts in the printout. For what was before 2020, to keep it short
  summary?: string;
  skills?: Skill[];
  // When the skills came into it, if that was later than the experience itself
  skillsFrom?: string;
  subExperiences?: TExperience[];
};
