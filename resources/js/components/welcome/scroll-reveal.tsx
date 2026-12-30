import { cn } from '@/lib/utils';
import { type ReactNode, type RefObject, useEffect, useRef, useState } from 'react';

export function prefersReducedMotion(): boolean {
    if (typeof window === 'undefined') {
        return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface UseInViewOnceOptions {
    threshold?: number;
    rootMargin?: string;
}

/**
 * Observes an element with IntersectionObserver and triggers once when visible.
 * Automatically disconnects after triggering and respects `prefers-reduced-motion`.
 */
export function useInViewOnce<T extends Element>(
    ref: RefObject<T | null>,
    { threshold = 0.25, rootMargin = '0px 0px -40px 0px' }: UseInViewOnceOptions = {},
): boolean {
    const [inView, setInView] = useState<boolean>(() => prefersReducedMotion());

    useEffect(() => {
        if (inView) {
            return;
        }

        const element = ref.current;
        if (!element || typeof IntersectionObserver === 'undefined') {
            setInView(true);
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        setInView(true);
                        observer.disconnect();
                        break;
                    }
                }
            },
            { threshold, rootMargin },
        );

        observer.observe(element);

        return () => {
            observer.disconnect();
        };
    }, [ref, threshold, rootMargin, inView]);

    return inView;
}

interface TextRevealProps {
    children: ReactNode;
    className?: string;
    delayMs?: number;
    durationMs?: number;
    /** Optional externally controlled trigger (e.g., from a parent section observer). */
    triggered?: boolean;
    threshold?: number;
}

/**
 * Scroll-triggered text reveal moving from 50px below its final position (opacity 0)
 * to its resting position (opacity 1) once when visible.
 */
export function TextReveal({ children, className, delayMs = 0, durationMs = 550, triggered, threshold = 0.2 }: TextRevealProps) {
    const localRef = useRef<HTMLDivElement | null>(null);
    const localInView = useInViewOnce(localRef, { threshold });
    const isVisible = triggered !== undefined ? triggered : localInView;
    const reduced = prefersReducedMotion();

    return (
        <div
            ref={localRef}
            className={cn('will-change-[transform,opacity]', className)}
            style={
                reduced
                    ? undefined
                    : {
                          opacity: isVisible ? 1 : 0,
                          transform: isVisible ? 'translate3d(0, 0px, 0)' : 'translate3d(0, 50px, 0)',
                          transitionProperty: 'opacity, transform',
                          transitionDuration: `${durationMs}ms`,
                          transitionTimingFunction: 'ease-in-out',
                          transitionDelay: `${delayMs}ms`,
                      }
            }
        >
            {children}
        </div>
    );
}
