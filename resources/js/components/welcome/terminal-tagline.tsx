import { useEffect, useState } from 'react';

const TAGLINE = 'LEARN. PRACTICE. DEFEND.';
const TYPE_SPEED_MS = 75;
const DELETE_SPEED_MS = 35;
const PAUSE_AFTER_TYPE_MS = 2200;
const PAUSE_AFTER_DELETE_MS = 450;

export function TerminalTagline() {
    const [reducedMotion, setReducedMotion] = useState(false);
    const [visibleLength, setVisibleLength] = useState(TAGLINE.length);
    const [phase, setPhase] = useState<'typing' | 'pausing_full' | 'deleting' | 'pausing_empty'>('typing');

    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return;

        const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        const syncPreference = () => {
            const prefersReduced = mediaQuery.matches;
            setReducedMotion(prefersReduced);
            if (prefersReduced) {
                setVisibleLength(TAGLINE.length);
            } else {
                setVisibleLength(0);
                setPhase('typing');
            }
        };

        syncPreference();
        mediaQuery.addEventListener('change', syncPreference);
        return () => mediaQuery.removeEventListener('change', syncPreference);
    }, []);

    useEffect(() => {
        if (reducedMotion) return;

        let timer: number;

        if (phase === 'typing') {
            if (visibleLength < TAGLINE.length) {
                timer = window.setTimeout(() => setVisibleLength((n) => n + 1), TYPE_SPEED_MS);
            } else {
                setPhase('pausing_full');
            }
        } else if (phase === 'pausing_full') {
            timer = window.setTimeout(() => setPhase('deleting'), PAUSE_AFTER_TYPE_MS);
        } else if (phase === 'deleting') {
            if (visibleLength > 0) {
                timer = window.setTimeout(() => setVisibleLength((n) => n - 1), DELETE_SPEED_MS);
            } else {
                setPhase('pausing_empty');
            }
        } else {
            timer = window.setTimeout(() => setPhase('typing'), PAUSE_AFTER_DELETE_MS);
        }

        return () => window.clearTimeout(timer);
    }, [phase, visibleLength, reducedMotion]);

    const displayed = reducedMotion ? TAGLINE : TAGLINE.slice(0, visibleLength);

    return (
        <div className="mt-8 flex justify-center sm:mt-10">
            <div
                aria-label={TAGLINE}
                className="relative inline-flex max-w-full flex-col overflow-hidden rounded-none border border-[#1E3A8A]/45 bg-[#0B132B] shadow-[0_6px_20px_rgba(11,19,43,0.22)]"
            >
                {/* Subtle Red Team / Blue Team top accent bar */}
                <div className="flex h-[2px] w-full" aria-hidden="true">
                    <span className="w-1/2 bg-[#B30604]" />
                    <span className="w-1/2 bg-[#00008B]" />
                </div>

                <div className="flex items-center gap-2.5 px-4 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
                    {/* Minimal Red & Blue terminal status dots */}
                    <span className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
                        <span className="size-2 bg-[#B30604]" />
                        <span className="size-2 bg-[#1D4ED8]" />
                    </span>

                    <span className="font-mono text-xs font-bold text-[#B30604] select-none sm:text-sm" aria-hidden="true">
                        &gt;_
                    </span>

                    {/* Zero-layout-shift grid: invisible full text reserves exact dimensions */}
                    <span className="inline-grid font-mono text-[12px] font-bold tracking-[0.14em] whitespace-nowrap text-[#EDEBDD] sm:text-[15px] sm:tracking-[0.2em] lg:text-[16px]">
                        <span aria-hidden="true" className="invisible col-start-1 row-start-1 pr-2">
                            {TAGLINE}
                        </span>
                        <span className="col-start-1 row-start-1 inline-flex items-center">
                            <span>{displayed}</span>
                            {!reducedMotion && (
                                <span
                                    aria-hidden="true"
                                    className="guidesec-cursor-blink ml-0.5 inline-block h-[1.05em] w-[2px] bg-[#EDEBDD]"
                                />
                            )}
                        </span>
                    </span>
                </div>
            </div>
        </div>
    );
}
