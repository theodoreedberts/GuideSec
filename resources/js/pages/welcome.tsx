import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, BookOpenCheck, Lock, Shield, ShieldCheck, Sparkles, Swords } from 'lucide-react';

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;

    return (
        <>
            <Head title="GuideSec — Socratic Cybersecurity ITS" />
            <div className="bg-background text-foreground min-h-screen">
                <header className="border-border/60 border-b">
                    <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
                        <div className="flex items-center gap-2.5">
                            <div className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-lg">
                                <ShieldCheck className="size-5" />
                            </div>
                            <div>
                                <div className="leading-none font-bold tracking-tight">GuideSec</div>
                                <div className="text-muted-foreground text-xs">Guide, Don&apos;t Execute</div>
                            </div>
                        </div>

                        <nav className="flex items-center gap-3">
                            {auth.user ? (
                                <Button asChild>
                                    <Link href={route('dashboard')}>
                                        Go to Dashboard
                                        <ArrowRight className="ml-2 size-4" />
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button variant="ghost" asChild>
                                        <Link href={route('login')}>Log in</Link>
                                    </Button>
                                    <Button asChild>
                                        <Link href={route('register')}>Get Started</Link>
                                    </Button>
                                </>
                            )}
                        </nav>
                    </div>
                </header>

                <main className="mx-auto max-w-6xl px-6 py-16">
                    <section className="mx-auto max-w-3xl text-center">
                        <Badge variant="secondary" className="mb-4 px-3 py-1">
                            ICAIE Research Platform · Powered by Google Gemini API
                        </Badge>
                        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
                            Socratic, Guide-Only Intelligent Tutoring for Balanced Cybersecurity Education
                        </h1>
                        <p className="text-muted-foreground mt-5 text-lg">
                            Master both <span className="text-foreground font-semibold">Red Team</span> offensive reasoning and{' '}
                            <span className="text-foreground font-semibold">Blue Team</span> defensive operations through tiered Level 1–3
                            Socratic hints, scenario analysis, and auditable ethical guardrails.
                        </p>
                        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                            {auth.user ? (
                                <Button size="lg" asChild>
                                    <Link href={route('tracks.index')}>
                                        Explore Learning Tracks
                                        <ArrowRight className="ml-2 size-4" />
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button size="lg" asChild>
                                        <Link href={route('register')}>
                                            Start Learning Free
                                            <ArrowRight className="ml-2 size-4" />
                                        </Link>
                                    </Button>
                                    <Button size="lg" variant="outline" asChild>
                                        <Link href={route('login')}>Sign In</Link>
                                    </Button>
                                </>
                            )}
                        </div>
                    </section>

                    <section className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                        <Card>
                            <CardHeader>
                                <Swords className="mb-2 size-6 text-red-500" />
                                <CardTitle className="text-base">Red &amp; Blue Tracks</CardTitle>
                                <CardDescription>Dual-track curriculum covering vulnerability concepts, log review, and code audits.</CardDescription>
                            </CardHeader>
                        </Card>

                        <Card>
                            <CardHeader>
                                <Sparkles className="mb-2 size-6 text-amber-500" />
                                <CardTitle className="text-base">Tiered Socratic Mentor</CardTitle>
                                <CardDescription>
                                    Gemini-powered Level 1 Nudge, Level 2 Conceptual Direction, and Level 3 Structured Breakdown.
                                </CardDescription>
                            </CardHeader>
                        </Card>

                        <Card>
                            <CardHeader>
                                <Lock className="mb-2 size-6 text-blue-500" />
                                <CardTitle className="text-base">Guardrail Engine</CardTitle>
                                <CardDescription>
                                    Intercepts direct-answer requests, execution prompts, and malicious payloads with full audit logging.
                                </CardDescription>
                            </CardHeader>
                        </Card>

                        <Card>
                            <CardHeader>
                                <BookOpenCheck className="mb-2 size-6 text-emerald-500" />
                                <CardTitle className="text-base">Research Telemetry</CardTitle>
                                <CardDescription>
                                    3NF PostgreSQL analytics capturing hint progression, token usage, and formative assessments.
                                </CardDescription>
                            </CardHeader>
                        </Card>
                    </section>

                    <section className="mt-14">
                        <Card className="border-dashed">
                            <CardHeader>
                                <div className="flex items-center gap-2">
                                    <Shield className="text-primary size-5" />
                                    <CardTitle className="text-base">Demo Accounts (Password: password)</CardTitle>
                                </div>
                                <CardDescription>
                                    Seeded in PostgreSQL for testing all three roles defined in the GuideSec specification:
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="grid gap-3 text-sm md:grid-cols-3">
                                <div className="bg-muted/50 rounded-md p-3">
                                    <div className="font-semibold">Learner</div>
                                    <div className="text-muted-foreground font-mono text-xs">learner@guidesec.edu</div>
                                </div>
                                <div className="bg-muted/50 rounded-md p-3">
                                    <div className="font-semibold">Instructor / Researcher</div>
                                    <div className="text-muted-foreground font-mono text-xs">instructor@guidesec.edu</div>
                                </div>
                                <div className="bg-muted/50 rounded-md p-3">
                                    <div className="font-semibold">Administrator</div>
                                    <div className="text-muted-foreground font-mono text-xs">admin@guidesec.edu</div>
                                </div>
                            </CardContent>
                        </Card>
                    </section>
                </main>
            </div>
        </>
    );
}
