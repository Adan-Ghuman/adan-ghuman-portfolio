export interface Project {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  problem: string;
  approach: string;
  tradeoff: string;
  tech: string[];
  link?: string;
  image?: string;
}

export interface Insight {
  id: string;
  title: string;
  description: string;
  accentWord: string;
}

export interface Experience {
  id: string;
  role: string;
  company: string;
  type: "Internship" | "Full-time" | "Part-time" | "Contract";
  note?: string;
  startDate: string;
  endDate: string;
  duration: string;
  location: string;
  bullets: string[];
  skills: string[];
  logo?: string;
}

export interface Education {
  id: string;
  degree: string;
  school: string;
  location: string;
  period: string;
  current?: boolean;
}

export interface SocialLink {
  label: string;
  url: string;
}
