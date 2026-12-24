import type { LucideIcon } from 'lucide-react';
import { ArrowRight, CreditCard, GraduationCap, MapPin, Server } from 'lucide-react';
import { Button } from '../ui/Button';
import { HeroBackground } from '../ui/HeroBackground';
import { cn } from '@/lib/utils';
import myPic from '../../assets/my_pic.webp';

const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

function Badge({ Icon, label, value, className }: { Icon: LucideIcon; label: string; value: string; className: string }) {
    return (
        <div className={cn(
            "absolute z-20 px-3 py-2 md:px-4 md:py-3 rounded-2xl flex items-center gap-3 shadow-lg backdrop-blur-md border border-border bg-glass w-max",
            className
        )}>
            <Icon className="w-5 h-5 text-primary-ink" aria-hidden="true" />
            <div>
                <p className="text-xs text-text-muted">{label}</p>
                <p className="font-bold text-sm text-text-primary">{value}</p>
            </div>
        </div>
    );
}

export function Hero() {
    return (
        <section className="relative pt-28 md:pt-32 pb-20 overflow-hidden" id="about">
            <div className="max-w-7xl mx-auto px-6 relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-12 lg:gap-y-10 items-start">

                    <div className="space-y-6">
                        <h1 className="text-4xl sm:text-5xl md:text-6xl xl:text-7xl font-bold tracking-tight leading-none text-text-primary">
                            Hi, I'm <br />
                            <span className="text-primary-ink">M. Adan Ghuman</span>
                        </h1>

                        <p className="text-lg md:text-xl max-w-lg leading-relaxed text-text-secondary">
                            Software engineer in Siegen, Germany. I build backend and full-stack systems, most recently for fintech payments.
                        </p>

                        <div className="flex flex-wrap gap-3 pt-2">
                            <Button
                                className="px-6 md:px-8 py-3 text-base shadow-[0_0_20px_rgba(192,255,64,0.3)]"
                                onClick={() => scrollTo('projects')}
                            >
                                View My Work
                            </Button>
                            <Button
                                variant="outline"
                                className="rounded-full px-6 md:px-8 py-3 text-base gap-2 hover:border-border-hover"
                                onClick={() => scrollTo('contact')}
                            >
                                Contact Me <ArrowRight className="w-4 h-4" aria-hidden="true" />
                            </Button>
                        </div>
                    </div>

                    <div className="lg:row-span-2 flex justify-center lg:justify-end relative lg:pr-12">
                        <div className="relative w-full max-w-[17rem] md:max-w-md">
                            <div className="absolute inset-0 scale-110 translate-y-4">
                                <HeroBackground />
                            </div>

                            <img
                                src={myPic}
                                alt="Portrait of M. Adan Ghuman"
                                width={408}
                                height={612}
                                fetchPriority="high"
                                className="relative z-10 w-full h-auto rounded-2xl"
                            />

                            <Badge Icon={Server} label="Backend" value="Rails · Node.js" className="-top-6 -right-4 md:-right-12 hidden md:flex" />
                            <Badge Icon={MapPin} label="Based in" value="Siegen, Germany" className="top-[52%] -left-6 md:top-28 md:-left-12 md:animate-float" />
                            <Badge Icon={CreditCard} label="Fintech" value="Card payments" className="top-[70%] -right-6 md:-right-12 md:animate-float-delayed" />
                            <Badge Icon={GraduationCap} label="Studying" value="MSc Quantum Science" className="-bottom-6 left-1/2 -translate-x-1/2" />
                        </div>
                    </div>

                    <div className="w-full max-w-xl border rounded-xl overflow-hidden shadow-2xl bg-bg-elevated border-border">
                        <div className="px-4 py-2 flex items-center gap-2 border-b bg-bg-sunken border-border">
                            <div className="flex gap-1.5" aria-hidden="true">
                                <div className="w-3 h-3 rounded-full bg-dot-red"></div>
                                <div className="w-3 h-3 rounded-full bg-dot-yellow"></div>
                                <div className="w-3 h-3 rounded-full bg-dot-green"></div>
                            </div>
                            <span className="text-xs font-mono text-text-muted">developer.ts</span>
                        </div>

                        <div className="p-5 md:p-6 font-mono text-sm leading-loose text-text-code">
                            <p><span className="text-syntax-keyword">const</span> developer = {'{'}</p>
                            <p className="pl-6">role: <span className="text-syntax-string">"Software Engineer"</span>,</p>
                            <p className="pl-6">focus: <span className="text-syntax-string">"Backend & full-stack"</span>,</p>
                            <p className="pl-6">stack: [<span className="text-syntax-string">"TypeScript"</span>, <span className="text-syntax-string">"Rails"</span>, <span className="text-syntax-string">"Python"</span>],</p>
                            <p className="pl-6">principle: <span className="text-syntax-special">"Ship fast. Scale smart. Refactor intentionally."</span>,</p>
                            <p>{'};'}</p>
                            <span className="block mt-3 w-2 h-5 bg-primary animate-pulse" aria-hidden="true"></span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
