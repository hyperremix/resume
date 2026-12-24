import { Skill } from '@/skill/Skill';
import { ReactNode } from 'react';
import { ExperienceSlug } from './ExperienceSlug';
import { TRole } from './TRole';

export type TExperience = {
  slug: ExperienceSlug;
  title: string;
  // What he says when the walk stops here
  note: string;
  icon?: ReactNode;
  from: string;
  to?: string;
  location?: string;
  roles?: TRole[];
  companyDescription?: string;
  projectDescription?: string;
  skills?: Skill[];
  subExperiences?: TExperience[];
};
