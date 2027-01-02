import { AbstractHexBackground } from '@/components/welcome/abstract-hex-background';
import { JellyDottedCursor } from '@/components/welcome/jelly-dotted-cursor';
import { PixelRevealImage, PixelRevealText } from '@/components/welcome/pixel-reveal';
import { TextReveal, useInViewOnce } from '@/components/welcome/scroll-reveal';
import { TerminalTagline } from '@/components/welcome/terminal-tagline';
import { WelcomeGlassOverlay } from '@/components/welcome/welcome-glass-overlay';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const NAVBAR_SCROLL_THRESHOLD = 160;

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;

    // Independent scroll-triggered observers per section (each fires once when visible)
    const heroSectionRef = useRef<HTMLElement | null>(null);
    const visualSectionRef = useRef<HTMLElement | null>(null);
    const featuresSectionRef = useRef<HTMLElement | null>(null);

    const heroInView = useInViewOnce(heroSectionRef, { threshold: 0.15, rootMargin: '0px' });
    const visualInView = useInViewOnce(visualSectionRef, { threshold: 0.3, rootMargin: '0px 0px -40px 0px' });
    const featuresInView = useInViewOnce(featuresSectionRef, { threshold: 0.2, rootMargin: '0px 0px -40px 0px' });

    // Navbar scroll state for iPhone-style glassmorphism morph
    const [isScrolled, setIsScrolled] = useState<boolean>(false);

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY >= NAVBAR_SCROLL_THRESHOLD);
        };

        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const primaryCtaHref = auth.user ? route('dashboard') : route('register');
    const primaryCtaLabel = auth.user ? 'Continue Your Journey' : 'Start Your Journey';

    return (
        <>
            <Head title="GuideSec — Socratic Cybersecurity ITS" />

            <div
                id="top"
                className="font-montserrat relative min-h-screen overflow-x-clip bg-[#EDEBDD] text-[#1B1717] antialiased selection:bg-[#810100] selection:text-[#EDEBDD]"
            >
                {/* Layer 2: Decorative Abstract Hex Vector (z-[1], autonomous wiggle) */}
                <AbstractHexBackground />

                {/* Layer 3: Morphing Jelly Dotted Cursor + Trail (z-[2], behind Glass Effect) */}
                <JellyDottedCursor />

                {/* Layer 4: Translucent Glassmorphism + Prism Light Overlay (z-[3], over background, hexagons & dotted cursor) */}
                <WelcomeGlassOverlay />
                {/* Fixed Morphing Navbar: Initial Flat Left-Aligned -> Scrolled iPhone-Style Glass Pill */}
                <header
                    className={cn(
                        'fixed inset-x-0 z-50 flex justify-center transition-[top,padding] duration-300 ease-in-out',
                        isScrolled ? 'top-3 px-4 sm:top-4 sm:px-6' : 'top-0 px-0',
                    )}
                >
                    <div
                        className={cn(
                            'relative flex w-full items-center justify-between transition-all duration-300 ease-in-out',
                            isScrolled
                                ? 'h-[54px] max-w-[680px] rounded-full border border-white/60 bg-[#EDEBDD]/72 px-6 shadow-[0_8px_32px_rgba(27,23,23,0.12),inset_0_1px_0_rgba(255,255,255,0.65)] ring-1 ring-[#1B1717]/10 backdrop-blur-xl backdrop-saturate-150 sm:h-[58px] sm:px-7'
                                : 'h-[80px] max-w-[1280px] rounded-none border border-transparent bg-transparent px-4 shadow-none sm:px-8 lg:px-12',
                        )}
                    >
                        {/* Brand Title: Left-aligned from initial load and preserved smoothly in glass state */}
                        <Link
                            href={route('home')}
                            className="pt-[1px] text-[18px] leading-none font-bold tracking-[-0.015em] text-[#1B1717] transition-colors duration-200 ease-in-out hover:text-[#810100] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#810100]"
                        >
                            GuideSec
                        </Link>

                        <nav aria-label="Authentication navigation" className="relative z-10 flex items-center gap-4">
                            {auth.user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="pt-[1px] text-[13px] leading-none font-semibold tracking-[0.02em] text-[#1B1717] underline-offset-4 transition-colors duration-200 ease-in-out hover:text-[#810100] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#810100] sm:text-[14px]"
                                >
                                    Dashboard
                                </Link>
                            ) : (
                                <Link
                                    href={route('login')}
                                    className="pt-[1px] text-[13px] leading-none font-semibold tracking-[0.02em] text-[#1B1717] underline-offset-4 transition-colors duration-200 ease-in-out hover:text-[#810100] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#810100] sm:text-[14px]"
                                >
                                    Sign In
                                </Link>
                            )}
                        </nav>
                    </div>
                </header>

                {/* Spacer preserving exact initial header height so fixed navbar causes zero layout shift */}
                <div aria-hidden="true" className="h-[80px]" />

                <main className="relative z-10 mx-auto max-w-[1280px] px-4 sm:px-8 lg:px-12">
                    {/* Hero Section with Scroll-Triggered Text Reveal */}
                    <section ref={heroSectionRef} className="pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-14 lg:pb-20">
                        <TextReveal triggered={heroInView} delayMs={0}>
                            <h1 className="-ml-[2px] max-w-[820px] text-[36px] leading-[1.12] font-bold tracking-[-0.025em] text-[#1B1717] sm:text-[46px] lg:text-[60px] lg:leading-[1.1]">
                                &ldquo;Socratic, Guide-Only
                                <br />
                                Intelligent Tutoring for
                                <br />
                                Balanced Cybersecurity
                                <br />
                                Education
                            </h1>
                        </TextReveal>

                        <TextReveal triggered={heroInView} delayMs={120}>
                            <p className="mt-6 max-w-[680px] text-[15px] leading-[1.6] font-semibold text-[#1B1717] italic sm:mt-7 sm:text-[17px] lg:text-[18px]">
                                Master both <span className="font-bold text-[#810100]">Red Team</span> offensive reasoning and{' '}
                                <span className="font-bold text-[#00008B]">Blue Team</span> defensive operations through tiered Level 1-3 Socratic
                                hints, scenario analysis, and auditable ethical guardrails.
                            </p>
                        </TextReveal>

                        <TextReveal triggered={heroInView} delayMs={220}>
                            <div className="mt-8 sm:mt-9">
                                <Link
                                    href={primaryCtaHref}
                                    className="group inline-flex w-full items-center justify-center gap-2 rounded-none bg-[#810100] py-[15px] pr-[24px] pl-[30px] text-[15px] leading-none font-semibold tracking-[0.02em] text-[#EDEBDD] transition-all duration-200 hover:bg-[#630000] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B1717] active:scale-[0.98] active:bg-[#4D0000] sm:w-auto sm:text-[16px]"
                                >
                                    <span className="pt-[1px]">{primaryCtaLabel}</span>
                                    <ChevronRight
                                        className="size-[18px] shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                                        strokeWidth={2.25}
                                        aria-hidden="true"
                                    />
                                </Link>
                            </div>
                        </TextReveal>
                    </section>

                    {/* Main Visual Section: Bottom-to-Top Pixel Reveal (1. BLUE -> 2. HAT & TRACKS -> 3. RED) */}
                    <section
                        ref={visualSectionRef}
                        aria-label="Red and Blue Team Tracks"
                        className="relative mx-auto my-6 max-w-[960px] py-6 sm:my-10 sm:py-10 lg:my-12 lg:py-12"
                    >
                        <div className="relative mx-auto flex min-h-[300px] flex-col items-center justify-center sm:min-h-[440px] lg:min-h-[540px]">
                            {/* 3. RED — Top Left (Appears LAST after Hat & TRACKS) */}
                            <div className="pointer-events-none relative z-0 self-start sm:absolute sm:top-0 sm:left-0 lg:top-2 lg:left-2">
                                <PixelRevealText
                                    text="RED"
                                    maskColor="#EDEBDD"
                                    delayMs={820}
                                    durationMs={340}
                                    columns={10}
                                    rows={4}
                                    seed={3}
                                    triggered={visualInView}
                                    className="text-[68px] leading-[0.86] font-extrabold tracking-[-0.03em] sm:text-[118px] lg:text-[164px]"
                                    textClassName="bg-gradient-to-b from-[#B30604] via-[#810100] to-[#4A0000] bg-clip-text text-transparent"
                                />
                            </div>

                            {/* 2. Hat Centerpiece + TRACKS Overlay (Appears SECOND after BLUE) */}
                            <div className="relative z-10 -mt-4 mb-2 flex w-[250px] items-center justify-center sm:my-0 sm:w-[370px] sm:-translate-y-6 lg:w-[460px] lg:-translate-y-8">
                                <PixelRevealImage
                                    src="/images/red-blue-hat.png"
                                    alt="GuideSec Red Team and Blue Team split fedora hat"
                                    mirrorX
                                    delayMs={340}
                                    durationMs={480}
                                    triggered={visualInView}
                                    className="w-full"
                                />

                                <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                                    <PixelRevealText
                                        text="TRACKS"
                                        delayMs={540}
                                        durationMs={260}
                                        seed={29}
                                        triggered={visualInView}
                                        className="pt-[2px] text-[28px] leading-none font-bold tracking-[0.06em] text-[#EDEBDD] drop-shadow-[0_2px_10px_rgba(27,23,23,0.75)] sm:text-[42px] lg:text-[52px]"
                                    />
                                </div>
                            </div>

                            {/* 1. BLUE — Lower Bottom Right (Appears FIRST, positioned lower so hat does not obscure it) */}
                            <div className="pointer-events-none relative z-20 mt-1 self-end sm:absolute sm:right-0 sm:bottom-0 sm:mt-0 lg:right-2 lg:bottom-0">
                                <PixelRevealText
                                    text="BLUE"
                                    maskColor="#EDEBDD"
                                    delayMs={0}
                                    durationMs={340}
                                    columns={12}
                                    rows={4}
                                    seed={11}
                                    triggered={visualInView}
                                    className="text-[68px] leading-[0.86] font-extrabold tracking-[-0.03em] sm:text-[118px] lg:text-[164px]"
                                    textClassName="bg-gradient-to-b from-[#1E40AF] via-[#00008B] to-[#000048] bg-clip-text text-transparent"
                                />
                            </div>
                        </div>

                        <TerminalTagline />
                    </section>

                    {/* Feature Section: Asymmetric Bento Grid with Scroll-Triggered Reveal */}
                    <section
                        ref={featuresSectionRef}
                        id="features"
                        aria-label="Core Platform Features"
                        className="scroll-mt-24 pt-10 pb-20 sm:pt-14 sm:pb-24 lg:pt-16 lg:pb-28"
                    >
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-7">
                            {/* Left Tall Feature Card */}
                            <TextReveal triggered={featuresInView} delayMs={0} className="lg:row-span-2">
                                <article className="group flex h-full flex-col justify-between rounded-none border border-[#1B1717]/20 bg-[#F2F0E4] p-7 transition-all duration-250 ease-out sm:p-9 lg:p-11 [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:border-[#1B1717] [@media(hover:hover)]:hover:shadow-[6px_6px_0px_#1B1717]">
                                    <div>
                                        <h2 className="-ml-[1px] text-[28px] leading-[1.18] font-bold tracking-[-0.02em] text-[#1B1717] transition-colors duration-200 group-hover:text-[#810100] sm:text-[34px] lg:text-[42px]">
                                            Tiered Socratic
                                            <br />
                                            Mentor
                                        </h2>
                                        <p className="mt-6 max-w-[38ch] text-[16px] leading-[1.65] font-normal text-[#1B1717]/90 sm:mt-7 sm:text-[18px] lg:pl-6 lg:text-[20px] lg:leading-[1.7]">
                                            Gemini-Powered Learning Assistance. Get gentle hints, conceptual guidance, and step-by-step breakdowns to
                                            understand and solve problems independently.
                                        </p>
                                    </div>
                                </article>
                            </TextReveal>

                            {/* Right Top Feature Card */}
                            <TextReveal triggered={featuresInView} delayMs={120}>
                                <article className="group rounded-none border border-[#1B1717]/20 bg-[#F2F0E4] p-7 transition-all duration-250 ease-out sm:p-9 lg:p-10 [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:border-[#1B1717] [@media(hover:hover)]:hover:shadow-[6px_6px_0px_#1B1717]">
                                    <h2 className="-ml-[1px] text-[26px] leading-[1.2] font-bold tracking-[-0.02em] text-[#1B1717] transition-colors duration-200 group-hover:text-[#810100] sm:text-[32px] lg:text-[36px]">
                                        Guardrail Engine
                                    </h2>
                                    <p className="mt-4 max-w-[44ch] text-[15px] leading-[1.65] font-normal text-[#1B1717]/90 sm:mt-5 sm:text-[17px] lg:pl-6 lg:text-[18px]">
                                        Intercepts direct-answer requests, execution prompts, and malicious payloads with full audit logging.
                                    </p>
                                </article>
                            </TextReveal>

                            {/* Right Bottom Feature Card */}
                            <TextReveal triggered={featuresInView} delayMs={220}>
                                <article className="group rounded-none border border-[#1B1717]/20 bg-[#F2F0E4] p-7 transition-all duration-250 ease-out sm:p-9 lg:p-10 [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:border-[#1B1717] [@media(hover:hover)]:hover:shadow-[6px_6px_0px_#1B1717]">
                                    <h2 className="-ml-[1px] text-[26px] leading-[1.2] font-bold tracking-[-0.02em] text-[#1B1717] transition-colors duration-200 group-hover:text-[#810100] sm:text-[32px] lg:text-[36px]">
                                        Research Telemetry
                                    </h2>
                                    <p className="mt-4 max-w-[44ch] text-[15px] leading-[1.65] font-normal text-[#1B1717]/90 sm:mt-5 sm:text-[17px] lg:pl-6 lg:text-[18px]">
                                        3NF PostgreSQL analytics capturing hint progression, token usage, and formative assessments.
                                    </p>
                                </article>
                            </TextReveal>
                        </div>
                    </section>
                </main>

                {/* Full-Width Dark Footer */}
                <footer className="relative z-10 w-full border-t border-[#1B1717] bg-[#1B1717] text-[#EDEBDD]">
                    <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-8 lg:px-12">
                        <Link
                            href="#top"
                            className="text-[18px] font-medium tracking-[-0.01em] text-[#EDEBDD] transition-opacity duration-200 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EDEBDD]"
                        >
                            GuideSec
                        </Link>

                        <a
                            href="#features"
                            className="text-[16px] font-normal text-[#EDEBDD]/90 underline-offset-4 transition-all duration-200 hover:text-[#EDEBDD] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EDEBDD]"
                        >
                            About us
                        </a>

                        <div className="flex items-center gap-4">
                            <a
                                href="https://www.linkedin.com"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="GuideSec on LinkedIn"
                                className="inline-flex size-9 items-center justify-center rounded-none text-[#EDEBDD] transition-all duration-200 hover:bg-[#EDEBDD]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EDEBDD]"
                            >
                                <svg className="size-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                                </svg>
                            </a>

                            <a
                                href="https://github.com/theodoreedberts/GuideSec"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="GuideSec on GitHub"
                                className="inline-flex size-9 items-center justify-center rounded-none text-[#EDEBDD] transition-all duration-200 hover:bg-[#EDEBDD]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EDEBDD]"
                            >
                                <svg className="size-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2z" />
                                </svg>
                            </a>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}
