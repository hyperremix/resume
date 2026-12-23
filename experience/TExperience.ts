import { Skill } from '@/skill/Skill';
import { ReactNode } from 'react';
import { ExperienceSlug } from './ExperienceSlug';
import { TRole } from './TRole';

export type TExperience = {
  slug: ExperienceSlug;
  title: string;
  // The remark written in the margin of the home page, and the part of the entry it marks
  note: { text: string; on: 'title' | 'role' | 'duration' };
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
