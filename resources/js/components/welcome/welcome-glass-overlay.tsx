/**
 * Full-page translucent Glassmorphism + Prism Light overlay (z-[2])
 * positioned between the Abstract Hex Vector layer (z-[1]) and Main Content (z-10).
 *
 * Preserves the #EDEBDD canvas and lets the hexagonal halftone pattern shine through
 * while adding subtle chromatic prism light refraction and specular glass sheen.
 */
export function WelcomeGlassOverlay() {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[3] overflow-hidden bg-[#EDEBDD]/28 backdrop-blur-[4px] backdrop-saturate-[1.15] select-none"
        >
            {/* Specular glass surface highlights */}
            <div
                className="absolute inset-0 opacity-65"
                style={{
                    backgroundImage: [
                        'radial-gradient(58% 36% at 16% 10%, rgba(255, 255, 255, 0.52) 0%, rgba(255, 255, 255, 0) 70%)',
                        'radial-gradient(50% 34% at 82% 24%, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0) 72%)',
                        'radial-gradient(54% 36% at 22% 62%, rgba(255, 255, 255, 0.38) 0%, rgba(255, 255, 255, 0) 74%)',
                        'linear-gradient(125deg, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0.02) 45%, rgba(255, 255, 255, 0.2) 72%, rgba(255, 255, 255, 0.04) 100%)',
                    ].join(', '),
                }}
            />

            {/* Integrated Prism Light Refraction Bands (low-to-medium chromatic dispersion) */}
            <div
                className="absolute inset-0 opacity-45 mix-blend-multiply"
                style={{
                    backgroundImage: [
                        'linear-gradient(118deg, transparent 14%, rgba(125, 211, 252, 0.16) 24%, rgba(196, 181, 253, 0.18) 31%, rgba(249, 168, 212, 0.14) 38%, rgba(253, 224, 71, 0.1) 44%, transparent 54%)',
                        'linear-gradient(242deg, transparent 22%, rgba(165, 180, 252, 0.14) 35%, rgba(103, 232, 249, 0.15) 43%, rgba(244, 114, 182, 0.11) 50%, transparent 62%)',
                        'radial-gradient(42% 28% at 78% 18%, rgba(147, 197, 253, 0.2) 0%, rgba(216, 180, 254, 0.16) 38%, rgba(251, 207, 232, 0.1) 62%, transparent 80%)',
                        'radial-gradient(46% 30% at 24% 72%, rgba(167, 243, 208, 0.14) 0%, rgba(147, 197, 253, 0.16) 40%, rgba(216, 180, 254, 0.12) 65%, transparent 82%)',
                    ].join(', '),
                }}
            />
        </div>
    );
}
