import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { setLenis } from "@/lib/lenis";
import { prefersReducedMotion } from "@/lib/motion";

interface SmoothScrollProps {
    children: React.ReactNode;
}

export default function SmoothScroll({ children }: SmoothScrollProps) {
    useEffect(() => {
        if (prefersReducedMotion()) return;

        const lenis = new Lenis({
            duration: 0.8,
            easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            touchMultiplier: 1.0,
            wheelMultiplier: 1.0,
            infinite: false,
            syncTouch: false,
        });

        setLenis(lenis);

        lenis.on("scroll", ScrollTrigger.update);

        const tickerCallback = (time: number) => {
            lenis.raf(time * 1000);
        };
        gsap.ticker.add(tickerCallback);

        return () => {
            gsap.ticker.remove(tickerCallback);
            lenis.destroy();
            setLenis(null);
        };
    }, []);

    return <>{children}</>;
}
