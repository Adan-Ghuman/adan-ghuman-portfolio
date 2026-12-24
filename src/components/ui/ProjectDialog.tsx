import { useEffect, useRef } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { getLenis } from "@/lib/lenis";
import type { Project } from "@/types";

interface ProjectDialogProps {
    project: Project;
    onClose: () => void;
}

export function ProjectDialog({ project, onClose }: ProjectDialogProps) {
    const ref = useRef<HTMLDialogElement>(null);

    // Native modal dialog: the browser handles focus trapping, Escape and focus return.
    useEffect(() => {
        const dialog = ref.current;
        if (dialog && !dialog.open) dialog.showModal();
        getLenis()?.stop();
        document.documentElement.style.overflow = "hidden";
        return () => {
            getLenis()?.start();
            document.documentElement.style.overflow = "";
        };
    }, []);

    const sections = [
        { title: "Problem", text: project.problem },
        { title: "Approach", text: project.approach },
        { title: "Tradeoff", text: project.tradeoff },
    ];

    return (
        <dialog
            ref={ref}
            aria-labelledby="project-dialog-title"
            onClose={onClose}
            onClick={(e) => {
                if (e.target === e.currentTarget) ref.current?.close();
            }}
            className="m-auto w-[calc(100%-2rem)] max-w-2xl max-h-[85vh] p-0 rounded-2xl border border-border-strong bg-bg-elevated text-text-primary backdrop:bg-black/70 overflow-hidden"
        >
            <div data-lenis-prevent className="max-h-[85vh] overflow-y-auto overscroll-contain p-6 md:p-8">
                <div className="flex items-start justify-between gap-4 mb-6">
                    <div>
                        <h2 id="project-dialog-title" className="text-2xl font-bold">{project.title}</h2>
                        <p className="text-text-secondary mt-1">{project.subtitle}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => ref.current?.close()}
                        aria-label="Close"
                        className="shrink-0 p-2 -m-2 rounded-lg text-text-secondary hover:text-text-primary"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="space-y-6">
                    {sections.map(({ title, text }) => (
                        <div key={title}>
                            <h3 className="font-bold text-primary-ink mb-1.5">{title}</h3>
                            <p className="text-text-secondary leading-relaxed">{text}</p>
                        </div>
                    ))}
                </div>

                <ul className="flex flex-wrap gap-2 mt-8" aria-label="Technologies">
                    {project.tech.map((tag) => (
                        <li key={tag} className="px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary-ink">
                            {tag}
                        </li>
                    ))}
                </ul>

                {project.link && (
                    <a
                        href={project.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 mt-8 text-primary-ink font-bold hover:underline"
                    >
                        View live project <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </a>
                )}
            </div>
        </dialog>
    );
}
