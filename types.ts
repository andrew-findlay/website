export interface MasterCvPerson {
  name: string;
  headline: string;
  location: string;
  summary: string;
}

export interface MasterCvExperience {
  employer: string;
  title: string;
  employment_type: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  summary: string;
  achievements: string[];
}

export interface MasterCvContactMethod {
  kind: string;
  value: string;
  label?: string;
}

export interface MasterCvSocialProfile {
  platform: string;
  url: string;
  handle?: string;
}

export interface MasterCvEducation {
  institution: string;
  credential: string;
  field_of_study?: string;
  start_year?: number;
  end_year?: number;
}

export interface MasterCvCertification {
  name: string;
  issuer: string;
  issue_year?: number;
  credential_url?: string;
}
