import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, BookOpen, CheckCircle2, ClipboardCheck, Layers } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Learning Tracks', href: '/tracks' },
];

interface TrackSummary {
    track_id: string;
    title: string;
    category: 'red_team' | 'blue_team' | 'foundations';
    description: string;
    is_published: boolean;
    modules_count: number;
    lessons_count: number;
    assessments_count: number;
    enrollment_status: string | null;
}

export default function TracksIndex({ tracks, activeCategory }: { tracks: TrackSummary[]; activeCategory: string }) {
    const categories = [
        { key: 'all', label: 'All Tracks' },
        { key: 'red_team', label: 'Red Team' },
        { key: 'blue_team', label: 'Blue Team' },
        { key: 'foundations', label: 'Foundations' },
    ];

    const filterCategory = (cat: string) => {
        router.get('/tracks', cat === 'all' ? {} : { category: cat }, { preserveState: true });
    };

    const enroll = (trackId: string) => {
        router.post(`/tracks/${trackId}/enroll`);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Learning Tracks — GuideSec" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Cybersecurity Learning Tracks</h1>
                        <p className="text-muted-foreground text-sm">
                            Enroll in Red Team, Blue Team, or Dual-Track Foundations curricula guided by the Socratic AI Mentor.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {categories.map((cat) => (
                            <Button
                                key={cat.key}
                                size="sm"
                                variant={activeCategory === cat.key ? 'default' : 'outline'}
                                onClick={() => filterCategory(cat.key)}
                            >
                                {cat.label}
                            </Button>
                        ))}
                    </div>
                </div>

                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {tracks.map((track) => (
                        <Card key={track.track_id} className="flex flex-col justify-between">
                            <CardHeader>
                                <div className="mb-2 flex items-center justify-between gap-2">
                                    <Badge
                                        className={
                                            track.category === 'red_team'
                                                ? 'bg-red-600 text-white hover:bg-red-600'
                                                : track.category === 'blue_team'
                                                  ? 'bg-blue-600 text-white hover:bg-blue-600'
                                                  : ''
                                        }
                                        variant={track.category === 'foundations' ? 'secondary' : 'default'}
                                    >
                                        {track.category === 'red_team'
                                            ? 'Red Team'
                                            : track.category === 'blue_team'
                                              ? 'Blue Team'
                                              : 'Foundations'}
                                    </Badge>
                                    {!track.is_published && <Badge variant="outline">Draft</Badge>}
                                    {track.enrollment_status && (
                                        <Badge variant="outline" className="gap-1 text-emerald-600">
                                            <CheckCircle2 className="size-3" /> Enrolled
                                        </Badge>
                                    )}
                                </div>
                                <CardTitle className="text-lg">{track.title}</CardTitle>
                                <CardDescription>{track.description}</CardDescription>
                            </CardHeader>

                            <CardContent>
                                <div className="text-muted-foreground flex items-center gap-4 text-xs">
                                    <span className="flex items-center gap-1">
                                        <Layers className="size-3.5" /> {track.modules_count} modules
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <BookOpen className="size-3.5" /> {track.lessons_count} lessons
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <ClipboardCheck className="size-3.5" /> {track.assessments_count} assessments
                                    </span>
                                </div>
                            </CardContent>

                            <CardFooter className="flex gap-2">
                                {!track.enrollment_status ? (
                                    <Button className="w-full" onClick={() => enroll(track.track_id)}>
                                        Enroll in Track
                                    </Button>
                                ) : (
                                    <Button className="w-full" asChild>
                                        <Link href={`/tracks/${track.track_id}`}>
                                            Continue Track
                                            <ArrowRight className="ml-2 size-4" />
                                        </Link>
                                    </Button>
                                )}
                                {!track.enrollment_status && (
                                    <Button variant="outline" asChild>
                                        <Link href={`/tracks/${track.track_id}`}>Preview</Link>
                                    </Button>
                                )}
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
