import { useEffect, useRef } from 'react';

interface PhyllotaxisDot {
    /** Base normalized polar coordinates in unit disk */
    nx: number;
    ny: number;
    /** Base normalized radius (0 at center, 1 at outer edge) */
    nr: number;
    /** Base dot radius in px */
    radius: number;
    /** Slight per-dot phase lag factor for organic jelly cohesion */
    lag: number;
}

const DOT_COUNT = 48;
const MAX_RADIUS = 30;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5)); // ~2.399963 rad
const MAX_TRAIL_SNAPSHOTS = 6;
const TRAIL_MIN_DIST_SQ = 36; // 6px minimum movement before recording a trail frame

interface TrailSnapshot {
    x: number;
    y: number;
    morphVx: number;
    morphVy: number;
    alpha: number;
}

/**
 * Generates an organic, non-grid interior distribution of dots using a
 * Phyllotaxis (Fibonacci spiral) disk with the cursor at the exact center.
 */
function createPhyllotaxisDots(): PhyllotaxisDot[] {
    const dots: PhyllotaxisDot[] = [];
    for (let i = 0; i < DOT_COUNT; i++) {
        const nr = Math.sqrt((i + 0.35) / DOT_COUNT);
        const angle = i * GOLDEN_ANGLE;
        dots.push({
            nx: Math.cos(angle) * nr,
            ny: Math.sin(angle) * nr,
            nr,
            // Slightly larger near center, finer toward outer edge
            radius: 2.15 - nr * 0.8,
            // Subtle per-dot lag variation so outer dots trail slightly more like jelly
            lag: 0.15 + nr * 0.35,
        });
    }
    return dots;
}

/**
 * Morphing Jelly Dotted Cursor (z-[3], pointer-events-none, Canvas-rendered).
 *
 * - 48 densely distributed interior dots (Phyllotaxis spiral) centered on the cursor.
 * - Radial opacity gradient: brightest near center, fading smoothly toward outer edge.
 * - Directional Morph Effect: volume-preserving squash-and-stretch along cursor
 *   velocity vector + spring inertia, smoothly returning to a stable circle at rest.
 * - Zero DOM thrashing; auto-pauses RAF loop when settled; disabled on touch
 *   devices and when prefers-reduced-motion is enabled.
 */
export function JellyDottedCursor() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const hasFinePointer = window.matchMedia('(pointer: fine)').matches;

        if (prefersReducedMotion || !hasFinePointer) {
            return;
        }

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const dots = createPhyllotaxisDots();

        let width = window.innerWidth;
        let height = window.innerHeight;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);

        const resizeCanvas = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        resizeCanvas();

        // Cursor target & spring-driven jelly center
        let targetX = -200;
        let targetY = -200;
        let centerX = -200;
        let centerY = -200;
        let vx = 0;
        let vy = 0;

        // Smoothed morph velocity vector for elastic directional deformation
        let morphVx = 0;
        let morphVy = 0;

        // Bounded motion trail snapshots of the morphed dotted composition
        const trail: TrailSnapshot[] = [];
        let lastTrailX = -200;
        let lastTrailY = -200;

        let opacity = 0;
        let targetOpacity = 0;
        let isInitialized = false;
        let rafId: number | null = null;

        const STIFFNESS = 0.14;
        const DAMPING = 0.76;

        const drawMorphedCluster = (cx: number, cy: number, mvx: number, mvy: number, clusterOpacity: number, radiusScale = 1) => {
            const speed = Math.hypot(mvx, mvy);
            const angle = speed > 0.01 ? Math.atan2(mvy, mvx) : 0;
            const cosA = Math.cos(angle);
            const sinA = Math.sin(angle);

            // Volume-preserving elastic stretch along motion direction
            const stretch = 1 + Math.min(speed * 0.024, 0.42);
            const squash = 1 / Math.sqrt(stretch);
            const effectiveMaxRadius = MAX_RADIUS * radiusScale;

            for (let i = 0; i < dots.length; i++) {
                const dot = dots[i];

                const lx = dot.nx * effectiveMaxRadius;
                const ly = dot.ny * effectiveMaxRadius;

                const rx = lx * cosA + ly * sinA;
                const ry = -lx * sinA + ly * cosA;

                const sx = rx * stretch;
                const sy = ry * squash;

                const pullX = -mvx * dot.lag * 0.55;
                const pullY = -mvy * dot.lag * 0.55;

                const px = cx + (sx * cosA - sy * sinA) + pullX;
                const py = cy + (sx * sinA + sy * cosA) + pullY;

                // Radial opacity gradient based on live distance from morphed center
                const liveDist = Math.hypot(px - cx, py - cy);
                const distNorm = Math.min(liveDist / (effectiveMaxRadius * stretch), 1);
                const radialAlpha = Math.pow(1 - distNorm, 1.45) * 0.84 + 0.08;
                const finalAlpha = radialAlpha * clusterOpacity;

                ctx.fillStyle = `rgba(27, 23, 23, ${finalAlpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(px, py, dot.radius * radiusScale, 0, Math.PI * 2);
                ctx.fill();
            }
        };

        const renderFrame = () => {
            // Spring physics for jelly center (inertia + motion delay)
            const ax = (targetX - centerX) * STIFFNESS;
            const ay = (targetY - centerY) * STIFFNESS;
            vx = (vx + ax) * DAMPING;
            vy = (vy + ay) * DAMPING;
            centerX += vx;
            centerY += vy;

            // Smooth morph velocity (ease-in-out response to direction & speed)
            morphVx += (vx - morphVx) * 0.22;
            morphVy += (vy - morphVy) * 0.22;

            // Smooth visibility fade
            opacity += (targetOpacity - opacity) * 0.16;

            // Record bounded motion trail snapshot when moving fast enough
            const moveSpeed = Math.hypot(vx, vy);
            const tdx = centerX - lastTrailX;
            const tdy = centerY - lastTrailY;
            if (opacity > 0.15 && moveSpeed > 0.8 && tdx * tdx + tdy * tdy >= TRAIL_MIN_DIST_SQ) {
                lastTrailX = centerX;
                lastTrailY = centerY;
                trail.push({
                    x: centerX,
                    y: centerY,
                    morphVx,
                    morphVy,
                    alpha: Math.min(0.42, 0.18 + moveSpeed * 0.018),
                });
                if (trail.length > MAX_TRAIL_SNAPSHOTS) {
                    trail.shift();
                }
            }

            ctx.clearRect(0, 0, width, height);

            // Render & decay trail snapshots (oldest -> newest)
            for (let i = trail.length - 1; i >= 0; i--) {
                trail[i].alpha *= 0.85;
                if (trail[i].alpha < 0.012) {
                    trail.splice(i, 1);
                }
            }

            for (let i = 0; i < trail.length; i++) {
                const snap = trail[i];
                drawMorphedCluster(snap.x, snap.y, snap.morphVx, snap.morphVy, snap.alpha * opacity, 0.94);
            }

            // Render live primary Morphing Jelly Dotted Cursor on top of its trail
            if (opacity > 0.005) {
                drawMorphedCluster(centerX, centerY, morphVx, morphVy, opacity, 1);
            }

            // Pause RAF loop automatically once settled and all trail frames have faded
            const isMoving =
                trail.length > 0 ||
                Math.abs(targetX - centerX) > 0.08 ||
                Math.abs(targetY - centerY) > 0.08 ||
                Math.abs(vx) > 0.04 ||
                Math.abs(vy) > 0.04 ||
                Math.abs(morphVx) > 0.04 ||
                Math.abs(morphVy) > 0.04 ||
                Math.abs(targetOpacity - opacity) > 0.01;

            if (isMoving) {
                rafId = window.requestAnimationFrame(renderFrame);
            } else {
                rafId = null;
            }
        };

        const ensureLoop = () => {
            if (rafId === null) {
                rafId = window.requestAnimationFrame(renderFrame);
            }
        };

        const handlePointerMove = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;

            targetX = event.clientX;
            targetY = event.clientY;
            targetOpacity = 1;

            if (!isInitialized) {
                isInitialized = true;
                centerX = targetX;
                centerY = targetY;
                vx = 0;
                vy = 0;
                morphVx = 0;
                morphVy = 0;
            }

            ensureLoop();
        };

        const handlePointerLeave = () => {
            targetOpacity = 0;
            ensureLoop();
        };

        window.addEventListener('pointermove', handlePointerMove, { passive: true });
        window.addEventListener('resize', resizeCanvas, { passive: true });
        document.documentElement.addEventListener('pointerleave', handlePointerLeave, { passive: true });

        return () => {
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('resize', resizeCanvas);
            document.documentElement.removeEventListener('pointerleave', handlePointerLeave);
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
            }
        };
    }, []);

    return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[2] select-none" />;
}
