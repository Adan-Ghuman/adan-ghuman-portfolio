import { memo } from "react";
import { GraduationCap, Languages } from "lucide-react";
import { education, languages } from "@/data/education";

export const Education = memo(function Education() {
    return (
        <section className="py-20 md:py-24" id="education">
            <div className="max-w-5xl mx-auto px-6">
                <h2 className="text-3xl md:text-4xl font-bold mb-10">
                    Education <span className="text-primary-ink">& Languages</span>
                </h2>

                <div className="grid md:grid-cols-3 gap-6">
                    {education.map((item) => (
                        <div key={item.id} className="p-6 rounded-2xl border bg-surface border-border shadow-sm dark:shadow-none">
                            <GraduationCap className="w-6 h-6 text-primary-ink mb-4" aria-hidden="true" />
                            <h3 className="text-lg font-bold text-text-primary leading-snug">{item.degree}</h3>
                            <p className="text-text-secondary mt-1">{item.school}</p>
                            <p className="text-sm text-text-muted mt-3">{item.period}</p>
                            <p className="text-sm text-text-muted">{item.location}</p>
                        </div>
                    ))}

                    <div className="p-6 rounded-2xl border bg-surface border-border shadow-sm dark:shadow-none">
                        <Languages className="w-6 h-6 text-primary-ink mb-4" aria-hidden="true" />
                        <h3 className="text-lg font-bold text-text-primary leading-snug">Languages</h3>
                        <dl className="mt-2 space-y-2">
                            {languages.map(({ name, level }) => (
                                <div key={name}>
                                    <dt className="text-text-secondary">{name}</dt>
                                    <dd className="text-sm text-text-muted">{level}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </div>
            </div>
        </section>
    );
});
