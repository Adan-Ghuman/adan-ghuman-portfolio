import { education } from "@/data/education";
import { experiences } from "@/data/experience";
import type { Education, Experience } from "@/types";

interface BaseStop {
  id: string;
  /** Name on the panel and on the route line. */
  city: string;
  /** Caption for the landmark in view. */
  landmark: string;
  /** Months since year 0, for the date that runs along with the journey. */
  month: number;
}

export type Stop = BaseStop & ({ kind: "job"; item: Experience } | { kind: "study"; item: Education; place: string });

const job = (id: string): { kind: "job"; item: Experience } => {
  const item = experiences.find((e) => e.id === id);
  if (!item) throw new Error(`No experience with id "${id}"`);
  return { kind: "job", item };
};

const study = (id: string, place: string): { kind: "study"; item: Education; place: string } => {
  const item = education.find((e) => e.id === id);
  if (!item) throw new Error(`No education with id "${id}"`);
  return { kind: "study", item, place };
};

const month = (year: number, m: number) => year * 12 + m - 1;

/** The journey, oldest first. The order matches the landmarks in world/landmarks.ts. */
export const stops: Stop[] = [
  { id: "sialkot", city: "Sialkot", landmark: "University of Sialkot", month: month(2021, 12), ...study("sialkot", "Sialkot, Pakistan") },
  { id: "fabtechsol", city: "Sialkot", landmark: "Clock Tower, Sialkot", month: month(2024, 6), ...job("fabtechsol") },
  { id: "karachi", city: "Karachi", landmark: "Mazar-e-Quaid, Karachi", month: month(2025, 9), ...job("systems-limited") },
  { id: "daska", city: "Daska", landmark: "Farm country, Daska", month: month(2026, 1), ...job("soby-agri-tech") },
  { id: "lahore", city: "Lahore", landmark: "Minar-e-Pakistan, Lahore", month: month(2026, 6), ...job("synexify") },
  { id: "germany", city: "Germany", landmark: "Cologne Cathedral, Germany", month: month(2026, 10), ...study("siegen", "Germany") },
];
