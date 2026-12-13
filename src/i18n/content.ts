import type { Lang } from './ui';
import enCertifications from '../data/certifications.json';
import enExperience from '../data/experience.json';
import enProfile from '../data/profile.json';
import enProjects from '../data/projects.json';
import enSkills from '../data/skills.json';
import idCertifications from '../data/id/certifications.json';
import idExperience from '../data/id/experience.json';
import idProfile from '../data/id/profile.json';
import idProjects from '../data/id/projects.json';
import idSkills from '../data/id/skills.json';

const content = {
  en: {
    profile: enProfile,
    experience: enExperience,
    projects: enProjects,
    skills: enSkills,
    certifications: enCertifications,
  },
  id: {
    profile: idProfile,
    experience: idExperience,
    projects: idProjects,
    skills: idSkills,
    certifications: idCertifications,
  },
};

export function getContent(lang: Lang) {
  return content[lang];
}
