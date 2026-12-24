import { memo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { projects } from "@/data/projects";
import { Button } from "@/components/ui/Button";
import { ProjectDialog } from "@/components/ui/ProjectDialog";
import type { Project } from "@/types";

export const Projects = memo(function Projects() {
    const [selected, setSelected] = useState<Project | null>(null);

    return (
        <section className="py-20 md:py-32 relative border-y bg-bg-sunken border-border" id="projects">
            {selected && <ProjectDialog project={selected} onClose={() => setSelected(null)} />}

            <div className="max-w-7xl mx-auto px-6">
                <div className="mb-12 md:mb-16">
                    <h2 className="text-4xl font-bold mb-4">
                        Featured <span className="text-primary-ink">Projects</span>
                    </h2>
                    <p className="max-w-xl text-text-secondary">
                        Full-stack applications, with the problem, the approach and the tradeoffs behind each one.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {projects.map((project) => (
                        <article
                            key={project.id}
                            className="flex flex-col border rounded-2xl overflow-hidden border-border bg-surface hover:border-primary/30 transition-colors shadow-sm dark:shadow-none"
                        >
                            {project.image && (
                                <img
                                    src={project.image}
                                    alt={`${project.title} preview`}
                                    width={1200}
                                    height={800}
                                    loading="lazy"
                                    className="w-full h-auto"
                                />
                            )}
                            <div className="p-5 flex flex-col flex-1">
                                <h3 className="text-xl font-bold mb-1 text-text-primary">{project.title}</h3>
                                <p className="text-sm text-text-muted mb-3">{project.subtitle}</p>
                                <p className="text-sm text-text-secondary leading-relaxed mb-4">{project.description}</p>
                                <ul className="flex gap-2 mb-5 flex-wrap" aria-label="Main technologies">
                                    {project.tech.slice(0, 5).map((tag) => (
                                        <li key={tag} className="px-2 py-0.5 rounded-full text-xs font-medium bg-surface-hover text-text-secondary">
                                            {tag}
                                        </li>
                                    ))}
                                </ul>
                                <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setSelected(project)}
                                        aria-label={`How I built ${project.title}`}
                                    >
                                        How I built it
                                    </Button>
                                    {project.link && (
                                        <a
                                            href={project.link}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={`${project.title} live site`}
                                            className="inline-flex items-center gap-1.5 text-primary-ink font-bold text-sm hover:underline"
                                        >
                                            Live site <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                                        </a>
                                    )}
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
});
