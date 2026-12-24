import { memo } from "react";
import { skillGroups } from "@/data/skills";

export const Expertise = memo(function Expertise() {
    return (
        <section className="py-20 md:py-24 border-y backdrop-blur-sm border-border bg-bg-sunken" id="skills">
            <div className="max-w-5xl mx-auto px-6">
                <h2 className="text-3xl md:text-4xl font-bold mb-10">
                    Skills <span className="text-primary-ink">& Tools</span>
                </h2>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
                    {skillGroups.map((group) => (
                        <div key={group.title}>
                            <h3 className="font-bold text-text-primary mb-3">{group.title}</h3>
                            <ul className="flex flex-wrap gap-2">
                                {group.skills.map((skill) => (
                                    <li
                                        key={skill}
                                        className="text-sm px-3 py-1.5 rounded-full border border-border bg-surface text-text-secondary"
                                    >
                                        {skill}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
});
