import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, BookOpen, CheckCircle2, Circle, ClipboardCheck, Clock } from 'lucide-react';

interface LessonItem {
    lesson_id: string;
    title: string;
    lesson_type: string;
    order_index: number;
    status: 'not_started' | 'in_progress' | 'completed';
    highest_hint_level: number;
}

interface AssessmentItem {
    assessment_id: string;
    assessment_type: string;
    question_prompt: string;
    max_score: number;
}

interface ModuleItem {
    module_id: string;
    title: string;
    difficulty: string;
    order_index: number;
    learning_objectives: string;
    lessons: LessonItem[];
    assessments: AssessmentItem[];
}

interface TrackDetail {
    track_id: string;
    title: string;
    category: 'red_team' | 'blue_team' | 'foundations';
    description: string;
    enrollment_status: string | null;
    modules: ModuleItem[];
}

export default function TrackShow({ track }: { track: TrackDetail }) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Learning Tracks', href: '/tracks' },
        { title: track.title, href: `/tracks/${track.track_id}` },
    ];

    const enroll = () => {
        router.post(`/tracks/${track.track_id}/enroll`);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${track.title} — GuideSec`} />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <Card>
                    <CardHeader className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="space-y-2">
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
                            <CardTitle className="text-2xl">{track.title}</CardTitle>
                            <CardDescription className="max-w-3xl">{track.description}</CardDescription>
                        </div>

                        {!track.enrollment_status ? (
                            <Button onClick={enroll}>Enroll Now</Button>
                        ) : (
                            <Badge variant="outline" className="gap-1.5 px-3 py-1.5 text-emerald-600">
                                <CheckCircle2 className="size-4" /> Active Enrollment
                            </Badge>
                        )}
                    </CardHeader>
                </Card>

                <div className="space-y-6">
                    {track.modules.map((module) => (
                        <Card key={module.module_id}>
                            <CardHeader>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <CardTitle className="text-lg">
                                        Module {module.order_index}: {module.title}
                                    </CardTitle>
                                    <Badge variant="secondary" className="capitalize">
                                        {module.difficulty}
                                    </Badge>
                                </div>
                                <CardDescription>{module.learning_objectives}</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <div className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">Lessons</div>
                                    {module.lessons.map((lesson) => (
                                        <Link
                                            key={lesson.lesson_id}
                                            href={`/lessons/${lesson.lesson_id}`}
                                            className="hover:bg-muted/50 flex items-center justify-between gap-4 rounded-lg border p-3 transition"
                                        >
                                            <div className="flex items-center gap-3">
                                                {lesson.status === 'completed' ? (
                                                    <CheckCircle2 className="size-5 text-emerald-600" />
                                                ) : lesson.status === 'in_progress' ? (
                                                    <Clock className="size-5 text-amber-500" />
                                                ) : (
                                                    <Circle className="text-muted-foreground size-5" />
                                                )}
                                                <div>
                                                    <div className="font-medium">
                                                        {lesson.order_index}. {lesson.title}
                                                    </div>
                                                    <div className="text-muted-foreground flex items-center gap-2 text-xs">
                                                        <span className="flex items-center gap-1 capitalize">
                                                            <BookOpen className="size-3" /> {lesson.lesson_type.replace('_', ' ')}
                                                        </span>
                                                        {lesson.highest_hint_level > 0 && (
                                                            <span>· Max Hint: Level {lesson.highest_hint_level}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <ArrowRight className="text-muted-foreground size-4" />
                                        </Link>
                                    ))}
                                </div>

                                {module.assessments.length > 0 && (
                                    <div className="space-y-2 pt-2">
                                        <div className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                                            Formative Assessments
                                        </div>
                                        {module.assessments.map((assessment) => (
                                            <Link
                                                key={assessment.assessment_id}
                                                href={`/assessments/${assessment.assessment_id}`}
                                                className="hover:bg-muted/50 flex items-center justify-between gap-4 rounded-lg border border-dashed p-3 transition"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <ClipboardCheck className="text-primary size-5" />
                                                    <div>
                                                        <div className="font-medium capitalize">
                                                            {assessment.assessment_type.replace('_', ' ')} Checkpoint
                                                        </div>
                                                        <div className="text-muted-foreground line-clamp-1 text-xs">
                                                            {assessment.question_prompt}
                                                        </div>
                                                    </div>
                                                </div>
                                                <Badge variant="outline">Max {assessment.max_score} pts</Badge>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
