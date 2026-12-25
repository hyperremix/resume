import { Skill } from '@/skill/Skill';
import { TExperience } from './TExperience';
import { BrainwareGroupExperience } from './experiences/BrainwareGroupExperience';
import { Cdon2012Experience } from './experiences/Cdon2012Experience';
import { Cdon2013Experience } from './experiences/Cdon2013Experience';
import { LundUniversityExperience } from './experiences/LundUniversityExperience';
import { NetlightExperience } from './experiences/NetlightExperience';
import { TchiboExperience } from './experiences/TchiboExperience';

export const experiences = [
  TchiboExperience,
  NetlightExperience,
  BrainwareGroupExperience,
  Cdon2013Experience,
  Cdon2012Experience,
  LundUniversityExperience,
];

// Together with the projects within them, each of which has a page of its own
export const experiencesWithPage: TExperience[] = experiences.flatMap((experience) => [
  experience,
  ...(experience.subExperiences ?? []),
]);

export const findExperience = (slug?: string): TExperience | undefined =>
  experiencesWithPage.find((experience) => experience.slug === slug);

export const topSkills = [
  Skill.EngineeringManagement,
  Skill.TechnicalStrategy,
  Skill.AIEnablement,
  Skill.CoachingAndMentoring,
  Skill.Hiring,
  Skill.React,
  Skill.Kotlin,
  Skill.SpringBoot,
  Skill.AWS,
];

export const getSortedSkills = (): { skill: Skill; months: number }[] => {
  const skills = getRecursiveSkills(experiences);
  const sortedSkills = (Object.keys(skills) as Skill[]).sort(
    (a, b) => (skills[b] ?? 0) - (skills[a] ?? 0),
  );
  return sortedSkills.map((skill) => ({ skill, months: skills[skill] ?? 0 }));
};

export const getRecursiveSkills = (experiences: TExperience[]): Partial<Record<Skill, number>> => {
  const skills: Partial<Record<Skill, number>> = {};
  for (const experience of experiences) {
    for (const skill of (experience.skills ?? []).filter(withoutBasicSkills)) {
      const months = getMonthsBetween(experience.from, experience.to);
      skills[skill] = (skills[skill] || 0) + months;
    }

    if (!experience.subExperiences) {
      continue;
    }

    const recursiveSkills = getRecursiveSkills(experience.subExperiences);

    for (const skill of Object.keys(recursiveSkills) as Skill[]) {
      skills[skill] = (skills[skill] ?? 0) + (recursiveSkills[skill] ?? 0);
    }
  }

  return skills;
};

export const getMonthsBetween = (from: string, to?: string): number => {
  const fromDateTime = new Date(from);
  const toDateTime = to ? new Date(to) : new Date();

  const yearsDifference = toDateTime.getUTCFullYear() - fromDateTime.getUTCFullYear();
  const monthsDifference = toDateTime.getUTCMonth() - fromDateTime.getUTCMonth();

  const totalMonths = yearsDifference * 12 + monthsDifference;

  return totalMonths;
};

// AWS covers AWS Lambda, AWS S3 and friends
export const skillCovers = (skill: Skill, candidate: Skill) =>
  candidate === skill || candidate.startsWith(`${skill} `);

// Months spent in experiences that list the skill or one of its sub-skills. The projects within such
// an experience took place in the same months, so they do not count again.
export const getMonthsWithSkill = (skill: Skill, list: TExperience[] = experiences): number =>
  list.reduce((sum, experience) => {
    const hasSkill = (experience.skills ?? []).some((candidate) => skillCovers(skill, candidate));
    return (
      sum +
      (hasSkill
        ? getMonthsBetween(experience.skillsFrom ?? experience.from, experience.to)
        : getMonthsWithSkill(skill, experience.subExperiences ?? []))
    );
  }, 0);

export const getAllSkills = (list: TExperience[] = experiences): Skill[] =>
  Array.from(
    new Set(
      list.flatMap((experience) => [
        ...(experience.skills ?? []),
        ...getAllSkills(experience.subExperiences ?? []),
      ]),
    ),
  );

const withoutBasicSkills = (experience: Skill): boolean =>
  experience !== Skill.HTML &&
  experience !== Skill.CSS &&
  experience !== Skill.JavaScript &&
  experience !== Skill.Java &&
  experience !== Skill.SASS &&
  experience !== Skill.CoachingAndMentoring &&
  experience !== Skill.Hiring;
