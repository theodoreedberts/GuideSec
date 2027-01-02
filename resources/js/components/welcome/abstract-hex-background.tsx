import { cn } from '@/lib/utils';
import { useMemo } from 'react';

interface HexFieldConfig {
    id: string;
    top: string;
    left: string;
    width: number;
    height: number;
    cols: number;
    rows: number;
    /** Focal point (0..1) where triangles are largest, fading smoothly outward like the reference */
    focusX: number;
    focusY: number;
    /** Falloff radius in normalized coordinates */
    falloff: number;
    opacity: number;
    rotate: number;
    wx: number;
    wy: number;
    wr: number;
    duration: number;
    delay: number;
    visibility?: string;
}

/**
 * Distributed halftone triangular-hexagonal lattice fields faithfully following
 * the reference image's visual structure: alternating upright & inverted equilateral
 * triangles arranged in a hexagonal grid that scale smoothly from bold to micro-dots.
 */
const HEX_FIELDS: HexFieldConfig[] = [
    // Upper-Right Hero Flank (echoes reference's top-right dense diagonal fade)
    {
        id: 'ref-field-top-right',
        top: '0%',
        left: '56%',
        width: 560,
        height: 440,
        cols: 18,
        rows: 11,
        focusX: 0.82,
        focusY: 0.28,
        falloff: 0.72,
        opacity: 0.13,
        rotate: 0,
        wx: 6,
        wy: 5,
        wr: 1.4,
        duration: 3.8,
        delay: -0.5,
    },
    // Mid-Left Flank (balances the Red/Blue visual section)
    {
        id: 'ref-field-mid-left',
        top: '34%',
        left: '-6%',
        width: 460,
        height: 400,
        cols: 15,
        rows: 10,
        focusX: 0.22,
        focusY: 0.48,
        falloff: 0.68,
        opacity: 0.115,
        rotate: 0,
        wx: -6,
        wy: 5,
        wr: -1.5,
        duration: 4.2,
        delay: -1.9,
        visibility: 'hidden sm:block',
    },
    // Lower-Right Flank (frames the Features Bento Grid)
    {
        id: 'ref-field-bottom-right',
        top: '68%',
        left: '58%',
        width: 520,
        height: 420,
        cols: 17,
        rows: 10,
        focusX: 0.78,
        focusY: 0.62,
        falloff: 0.7,
        opacity: 0.12,
        rotate: 0,
        wx: 5,
        wy: -6,
        wr: 1.3,
        duration: 3.5,
        delay: -2.7,
    },
];

function ReferenceHexHalftoneField({ config }: { config: HexFieldConfig }) {
    const triangles = useMemo(() => {
        const items: Array<{ key: string; points: string }> = [];
        const stepX = config.width / config.cols;
        const stepY = config.height / config.rows;
        const triWidth = stepX * 1.05;
        const triHeight = stepY * 0.92;

        for (let r = 0; r < config.rows; r++) {
            for (let c = 0; c < config.cols; c++) {
                // Alternating upright / inverted equilateral triangles forming hexagonal rosettes
                const isUp = (r + c) % 2 === 0;
                const cx = (c + 0.5) * stepX;
                const cy = (r + 0.5) * stepY;

                // Normalized distance from focal point for organic halftone size gradient
                const nx = cx / config.width;
                const ny = cy / config.height;
                const dx = nx - config.focusX;
                const dy = ny - config.focusY;
                const dist = Math.sqrt(dx * dx + dy * dy);

                // Smoothstep falloff matching the reference's crisp-to-micro-dot fade
                const raw = Math.max(0, 1 - dist / config.falloff);
                const scale = raw * raw * (3 - 2 * raw) * 0.86;

                if (scale < 0.08) continue;

                const hw = (triWidth * scale) / 2;
                const hh = (triHeight * scale) / 2;

                const points = isUp
                    ? `${cx.toFixed(1)},${(cy - hh).toFixed(1)} ${(cx + hw).toFixed(1)},${(cy + hh).toFixed(1)} ${(cx - hw).toFixed(1)},${(cy + hh).toFixed(1)}`
                    : `${(cx - hw).toFixed(1)},${(cy - hh).toFixed(1)} ${(cx + hw).toFixed(1)},${(cy - hh).toFixed(1)} ${cx.toFixed(1)},${(cy + hh).toFixed(1)}`;

                items.push({ key: `${r}-${c}`, points });
            }
        }

        return items;
    }, [config]);

    return (
        <div
            className={cn('guidesec-hex-wiggle absolute will-change-transform', config.visibility)}
            style={
                {
                    top: config.top,
                    left: config.left,
                    width: `${config.width}px`,
                    height: `${config.height}px`,
                    opacity: config.opacity,
                    '--hex-rot': `${config.rotate}deg`,
                    '--hex-wx': `${config.wx}px`,
                    '--hex-wy': `${config.wy}px`,
                    '--hex-wr': `${config.wr}deg`,
                    '--hex-dur': `${config.duration}s`,
                    '--hex-delay': `${config.delay}s`,
                } as React.CSSProperties
            }
        >
            <svg viewBox={`0 0 ${config.width} ${config.height}`} className="h-full w-full overflow-visible" aria-hidden="true">
                {triangles.map((tri) => (
                    <polygon key={tri.key} points={tri.points} fill="#1B1717" />
                ))}
            </svg>
        </div>
    );
}

export function AbstractHexBackground() {
    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] overflow-hidden select-none">
            {HEX_FIELDS.map((field) => (
                <ReferenceHexHalftoneField key={field.id} config={field} />
            ))}
        </div>
    );
}
