import { useRef, memo } from "react";
import { Briefcase } from "lucide-react";
import { gsap } from "gsap";
import { useGsap } from "@/hooks/useGsap";
import { experiences } from "@/data/experience";
import type { Experience as ExperienceType } from "@/types";

function ExperienceCard({ experience }: { experience: ExperienceType }) {
    return (
        <li className="relative pl-8 md:pl-0 md:grid md:grid-cols-[12rem_1fr] md:gap-16">
            <span
                aria-hidden="true"
                className="experience-dot absolute left-0 top-7 md:left-56 md:-translate-x-1/2 w-4 h-4 rounded-full bg-primary border-4 border-bg-elevated shadow-[0_0_12px_rgba(192,255,64,0.4)] z-10"
            />

            <div className="mb-3 md:mb-0 md:pt-6 md:text-right">
                <p className="font-semibold text-text-primary">
                    {experience.startDate} – {experience.endDate}
                </p>
                <p className="text-sm text-text-muted">{experience.duration}</p>
                <p className="text-sm text-text-muted">{experience.location}</p>
            </div>

            <div className="experience-card p-5 md:p-6 rounded-2xl border bg-surface border-border hover:border-primary/30 transition-colors duration-300 shadow-sm dark:shadow-none">
                <div className="flex items-start gap-4 mb-4">
                    <div className="shrink-0 w-12 h-12 rounded-xl overflow-hidden border border-border bg-white flex items-center justify-center">
                        {experience.logo ? (
                            <img
                                src={experience.logo}
                                alt=""
                                loading="lazy"
                                className="w-full h-full object-contain p-1"
                            />
                        ) : (
                            <Briefcase className="w-5 h-5 text-slate-600" aria-hidden="true" />
                        )}
                    </div>

                    <div>
                        <h3 className="text-lg font-bold text-text-primary leading-tight">
                            {experience.role}
                        </h3>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="text-sm font-medium text-primary-ink">
                                {experience.company}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary-ink font-medium">
                                {experience.type}
                            </span>
                        </div>
                        {experience.note && (
                            <p className="text-sm text-text-muted mt-1">{experience.note}</p>
                        )}
                    </div>
                </div>

                <ul className="space-y-2 mb-5">
                    {experience.bullets.map((bullet) => (
                        <li
                            key={bullet}
                            className="text-sm md:text-base text-text-secondary leading-relaxed flex items-start gap-2"
                        >
                            <span className="text-primary-ink shrink-0" aria-hidden="true">•</span>
                            <span>{bullet}</span>
                        </li>
                    ))}
                </ul>

                <ul className="flex flex-wrap gap-1.5" aria-label="Technologies">
                    {experience.skills.map((skill) => (
                        <li
                            key={skill}
                            className="text-xs px-2.5 py-1 rounded-full bg-surface-hover text-text-secondary font-medium"
                        >
                            {skill}
                        </li>
                    ))}
                </ul>
            </div>
        </li>
    );
}

export const Experience = memo(function Experience() {
    const containerRef = useRef<HTMLDivElement>(null);

    useGsap(containerRef, () => {
        gsap.from(".experience-line", {
            scaleY: 0,
            duration: 1.8,
            ease: "power2.inOut",
            scrollTrigger: { trigger: containerRef.current, start: "top 65%" },
        });

        gsap.utils.toArray<HTMLElement>(".experience-card").forEach((card) => {
            gsap.from(card, {
                opacity: 0,
                y: 24,
                duration: 0.6,
                ease: "power2.out",
                scrollTrigger: { trigger: card, start: "top 90%" },
            });
        });
    });

    return (
        <section
            className="py-20 md:py-32 relative overflow-hidden border-y backdrop-blur-lg bg-bg-sunken border-border"
            id="experience"
        >
            <div ref={containerRef} className="max-w-5xl mx-auto px-6">
                <div className="mb-14 md:mb-20 md:text-center">
                    <h2 className="text-4xl md:text-5xl font-bold mb-4">
                        Professional <span className="text-primary-ink">Experience</span>
                    </h2>
                    <p className="max-w-2xl md:mx-auto text-text-secondary text-lg">
                        From MERN intern to backend engineer on a fintech payments platform.
                    </p>
                </div>

                <div className="relative">
                    <div
                        aria-hidden="true"
                        className="experience-line absolute top-7 bottom-0 w-0.5 bg-primary/30 origin-top left-1.75 md:left-56 md:-translate-x-1/2"
                    />
                    <ol className="flex flex-col gap-12">
                        {experiences.map((exp) => (
                            <ExperienceCard key={exp.id} experience={exp} />
                        ))}
                    </ol>
                </div>
            </div>
        </section>
    );
});
