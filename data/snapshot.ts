import type {
  MasterCvCertification, MasterCvContactMethod, MasterCvEducation,
  MasterCvExperience, MasterCvPerson, MasterCvSocialProfile
} from '../types';

export interface DashboardSnapshot {
  person: MasterCvPerson;
  contact_methods: MasterCvContactMethod[];
  social_profiles: MasterCvSocialProfile[];
  experience: (MasterCvExperience & {
    tenure_months: number;
    skills_used: { skill: string; category: string }[];
  })[];
  skills: { category: string; skill: string; years_experience: number; roles_used_in: number }[];
  education: MasterCvEducation[];
  certifications: MasterCvCertification[];
  projects: {
    name: string;
    description: string;
    repo_url: string | null;
    demo_url: string | null;
    start_year: number;
    end_year: number | null;
    skills: string[];
  }[];
}
