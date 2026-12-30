import { prefersReducedMotion } from '@/components/welcome/scroll-reveal';
import { cn } from '@/lib/utils';
import { useEffect, useMemo, useRef, useState } from 'react';

/** Deterministic pseudo-random [0, 1) generator so pixel tiles dissolve organically without hydration mismatch. */
function seededNoise(index: number, seed: number): number {
    const x = Math.sin((index + 1) * 12.9898 + seed * 78.233) * 43758.5453;
    return x - Math.floor(x);
}

interface PixelRevealImageProps {
    src: string;
    alt: string;
    className?: string;
    delayMs?: number;
    durationMs?: number;
    mirrorX?: boolean;
    /** Starts the pixel reveal when true; stays hidden until triggered. */
    triggered: boolean;
    onComplete?: () => void;
}

/**
 * True pixelated image reveal using HTML5 Canvas.
 * Steps down from coarse pixel blocks (34px -> 1px) while progressively revealing pixel tiles
 * from bottom to top in a deterministic mosaic pattern, then settles on the crisp <img> with zero layout shift.
 */
export function PixelRevealImage({
    src,
    alt,
    className,
    delayMs = 0,
    durationMs = 480,
    mirrorX = false,
    triggered,
    onComplete,
}: PixelRevealImageProps) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [done, setDone] = useState<boolean>(() => prefersReducedMotion());

    useEffect(() => {
        if (!triggered || done) {
            return;
        }

        let cancelled = false;
        let rafId = 0;
        const img = new Image();
        img.src = src;

        const startAnimation = () => {
            if (cancelled) return;
            const canvas = canvasRef.current;
            if (!canvas) {
                setDone(true);
                onComplete?.();
                return;
            }

            const ctx = canvas.getContext('2d');
            if (!ctx) {
                setDone(true);
                onComplete?.();
                return;
            }

            const size = 560;
            canvas.width = size;
            canvas.height = size;

            // Offscreen buffer holding the full-res (optionally mirrored) hat
            const sourceCanvas = document.createElement('canvas');
            sourceCanvas.width = size;
            sourceCanvas.height = size;
            const sCtx = sourceCanvas.getContext('2d');
            if (!sCtx) {
                setDone(true);
                onComplete?.();
                return;
            }

            sCtx.save();
            if (mirrorX) {
                sCtx.translate(size, 0);
                sCtx.scale(-1, 1);
            }
            sCtx.drawImage(img, 0, 0, size, size);
            sCtx.restore();

            // Offscreen scratch buffer for crisp nearest-neighbor pixelation
            const tempCanvas = document.createElement('canvas');
            const tCtx = tempCanvas.getContext('2d');
            if (!tCtx) {
                setDone(true);
                onComplete?.();
                return;
            }

            const startTime = performance.now() + delayMs;
            const pixelSteps = [34, 26, 18, 12, 8, 5, 3, 1];
            const tileGrid = 14;
            const tileSize = size / tileGrid;

            const renderFrame = (now: number) => {
                if (cancelled) return;

                if (now < startTime) {
                    ctx.clearRect(0, 0, size, size);
                    rafId = requestAnimationFrame(renderFrame);
                    return;
                }

                const rawProgress = Math.min(1, (now - startTime) / durationMs);
                const eased = 1 - Math.pow(1 - rawProgress, 2.2);

                const stepIndex = Math.min(pixelSteps.length - 1, Math.floor(eased * pixelSteps.length));
                const blockSize = pixelSteps[stepIndex];

                const scaledW = Math.max(1, Math.floor(size / blockSize));
                const scaledH = Math.max(1, Math.floor(size / blockSize));
                tempCanvas.width = scaledW;
                tempCanvas.height = scaledH;

                tCtx.imageSmoothingEnabled = false;
                tCtx.clearRect(0, 0, scaledW, scaledH);
                tCtx.drawImage(sourceCanvas, 0, 0, scaledW, scaledH);

                ctx.clearRect(0, 0, size, size);
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(tempCanvas, 0, 0, scaledW, scaledH, 0, 0, size, size);

                // Dissolve unrevealed pixel tiles bottom-to-top during the first 72% of the animation
                if (rawProgress < 0.72) {
                    const revealThreshold = rawProgress / 0.72;
                    ctx.globalCompositeOperation = 'destination-out';
                    ctx.fillStyle = '#000000';
                    for (let row = 0; row < tileGrid; row++) {
                        // Bottom rows reveal earlier than top rows
                        const bottomBias = (tileGrid - 1 - row) / Math.max(1, tileGrid - 1);
                        for (let col = 0; col < tileGrid; col++) {
                            const idx = row * tileGrid + col;
                            const threshold = seededNoise(idx, 17) * 0.65 + bottomBias * 0.35;
                            if (threshold > revealThreshold) {
                                ctx.fillRect(
                                    Math.floor(col * tileSize),
                                    Math.floor(row * tileSize),
                                    Math.ceil(tileSize) + 1,
                                    Math.ceil(tileSize) + 1,
                                );
                            }
                        }
                    }
                    ctx.globalCompositeOperation = 'source-over';
                }

                if (rawProgress < 1) {
                    rafId = requestAnimationFrame(renderFrame);
                } else {
                    setDone(true);
                    onComplete?.();
                }
            };

            rafId = requestAnimationFrame(renderFrame);
        };

        if (img.complete && img.naturalWidth > 0) {
            startAnimation();
        } else {
            img.onload = startAnimation;
            img.onerror = () => {
                if (!cancelled) {
                    setDone(true);
                    onComplete?.();
                }
            };
        }

        return () => {
            cancelled = true;
            cancelAnimationFrame(rafId);
        };
    }, [src, delayMs, durationMs, mirrorX, triggered, done, onComplete]);

    return (
        <div className={cn('relative aspect-square select-none', className)}>
            <img
                src={src}
                alt={alt}
                draggable={false}
                className={cn('h-full w-full object-contain', mirrorX && '-scale-x-100', done ? 'opacity-100' : 'opacity-0')}
            />
            {!done && (
                <canvas
                    ref={canvasRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    style={{ imageRendering: 'pixelated' }}
                />
            )}
        </div>
    );
}

interface PixelRevealTextProps {
    text: string;
    /** Classes applied to the outer wrapper (font size, weight, tracking, leading). */
    className?: string;
    /** Classes applied directly to the text span (ideal for bg-gradient + bg-clip-text + text-transparent). */
    textClassName?: string;
    delayMs?: number;
    durationMs?: number;
    columns?: number;
    rows?: number;
    maskColor?: string;
    seed?: number;
    /** Starts the pixel reveal when true; stays masked/hidden until triggered. */
    triggered: boolean;
}

/**
 * Pixelated text reveal with bottom-to-top mosaic progression.
 * - When `maskColor` is provided (e.g. `#EDEBDD` for RED / BLUE on the canvas), overlays a crisp
 *   pixel-block grid that snaps away tile-by-tile from bottom to top.
 * - When `maskColor` is omitted (e.g. `TRACKS` over the hat), reveals each character through
 *   crisp stepped pixel slices from bottom to top with zero background box.
 */
export function PixelRevealText({
    text,
    className,
    textClassName,
    delayMs = 0,
    durationMs = 340,
    columns = 12,
    rows = 4,
    maskColor,
    seed = 1,
    triggered,
}: PixelRevealTextProps) {
    const reduced = prefersReducedMotion();
    const [active, setActive] = useState<boolean>(() => reduced);
    const [finished, setFinished] = useState<boolean>(() => reduced);

    useEffect(() => {
        if (!triggered || finished) {
            return;
        }

        const startTimer = window.setTimeout(() => {
            setActive(true);
        }, 16);

        const finishTimer = window.setTimeout(
            () => {
                setFinished(true);
            },
            delayMs + durationMs + 60,
        );

        return () => {
            window.clearTimeout(startTimer);
            window.clearTimeout(finishTimer);
        };
    }, [triggered, finished, delayMs, durationMs]);

    const tiles = useMemo(() => {
        const total = columns * rows;
        return Array.from({ length: total }, (_, idx) => {
            const row = Math.floor(idx / columns);
            const bottomBias = (rows - 1 - row) / Math.max(1, rows - 1);
            const noise = seededNoise(idx, seed);
            const normalized = noise * 0.62 + bottomBias * 0.38;
            return Math.round(delayMs + normalized * durationMs);
        });
    }, [columns, rows, seed, delayMs, durationMs]);

    // Transparent-background mode (for TRACKS sitting over the hat)
    if (!maskColor) {
        const chars = text.split('');
        return (
            <span className={cn('relative inline-flex select-none', className)} aria-label={text}>
                {chars.map((char, idx) => {
                    const charDelay = Math.round(delayMs + (seededNoise(idx, seed) * 0.45 + (idx / chars.length) * 0.55) * durationMs);
                    return (
                        <span
                            key={`${char}-${idx}`}
                            aria-hidden="true"
                            className={cn('inline-block', textClassName)}
                            style={
                                finished
                                    ? undefined
                                    : {
                                          opacity: active ? 1 : 0,
                                          clipPath: active ? 'inset(0% 0% 0% 0%)' : 'inset(100% 0% 0% 0%)',
                                          transitionProperty: 'clip-path, opacity',
                                          transitionDuration: '260ms, 180ms',
                                          transitionTimingFunction: 'steps(5, end), steps(3, end)',
                                          transitionDelay: `${charDelay}ms`,
                                      }
                            }
                        >
                            {char}
                        </span>
                    );
                })}
            </span>
        );
    }

    // Surface-matched mosaic pixel-block dissolve (for RED and BLUE, supporting text gradients)
    return (
        <span className={cn('relative inline-block select-none', className)}>
            <span className={cn('inline-block', textClassName)}>{text}</span>
            {!finished && (
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-1 grid"
                    style={{
                        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                        gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                    }}
                >
                    {tiles.map((tileDelay, idx) => (
                        <span
                            key={idx}
                            style={{
                                backgroundColor: maskColor,
                                opacity: active ? 0 : 1,
                                transitionProperty: 'opacity',
                                transitionDuration: '1ms',
                                transitionTimingFunction: 'steps(1, end)',
                                transitionDelay: `${tileDelay}ms`,
                            }}
                        />
                    ))}
                </span>
            )}
        </span>
    );
}
