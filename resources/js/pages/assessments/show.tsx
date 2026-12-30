import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { ClipboardCheck, LoaderCircle, Sparkles } from 'lucide-react';
import { FormEventHandler } from 'react';

interface AttemptItem {
    attempt_id: string;
    submitted_answer: string;
    score: number;
    ai_feedback: string | null;
    attempted_at: string;
}

interface AssessmentShowProps {
    assessment: {
        assessment_id: string;
        question_prompt: string;
        assessment_type: string;
        max_score: number;
        module_title: string;
        track_id: string;
        track_title: string;
        track_category: string;
    };
    attempts: AttemptItem[];
}

export default function AssessmentShow({ assessment, attempts }: AssessmentShowProps) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Tracks', href: '/tracks' },
        { title: assessment.track_title, href: `/tracks/${assessment.track_id}` },
        { title: 'Assessment', href: `/assessments/${assessment.assessment_id}` },
    ];

    const { data, setData, post, processing, errors, reset } = useForm({
        submitted_answer: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(`/assessments/${assessment.assessment_id}/submit`, {
            onSuccess: () => reset('submitted_answer'),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Assessment — ${assessment.module_title}`} />
            <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 p-4 md:p-6">
                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge variant="secondary" className="capitalize">
                                {assessment.assessment_type.replace('_', ' ')}
                            </Badge>
                            <Badge variant="outline">Max Score: {assessment.max_score}</Badge>
                        </div>
                        <CardTitle className="mt-2 flex items-center gap-2 text-xl">
                            <ClipboardCheck className="text-primary size-5" />
                            {assessment.module_title}
                        </CardTitle>
                        <CardDescription>
                            Evaluated server-side against confidential grading rubrics. Multiple attempts are allowed for formative learning.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="bg-muted/40 rounded-lg border p-4 text-sm leading-relaxed">{assessment.question_prompt}</div>

                        <form onSubmit={submit} className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="submitted_answer">Your Analytical Response</Label>
                                <textarea
                                    id="submitted_answer"
                                    rows={6}
                                    value={data.submitted_answer}
                                    onChange={(e) => setData('submitted_answer', e.target.value)}
                                    disabled={processing}
                                    required
                                    placeholder="Explain the root cause, security impact, and concrete defensive mitigations..."
                                    className="border-input bg-background focus-visible:ring-ring w-full rounded-md border p-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                                />
                                <InputError message={errors.submitted_answer} />
                            </div>
                            <Button type="submit" disabled={processing}>
                                {processing && <LoaderCircle className="mr-2 size-4 animate-spin" />}
                                Submit for Formative AI Evaluation
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Attempt History ({attempts.length})</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {attempts.length === 0 ? (
                            <p className="text-muted-foreground text-sm">No attempts submitted yet.</p>
                        ) : (
                            attempts.map((attempt, index) => (
                                <div key={attempt.attempt_id} className="rounded-lg border p-4">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-muted-foreground text-xs">Attempt #{attempts.length - index}</span>
                                        <Badge variant={attempt.score >= assessment.max_score * 0.8 ? 'default' : 'secondary'}>
                                            Score: {attempt.score} / {assessment.max_score}
                                        </Badge>
                                    </div>
                                    <p className="mt-2 text-sm whitespace-pre-wrap">{attempt.submitted_answer}</p>
                                    {attempt.ai_feedback && (
                                        <div className="bg-muted/50 mt-3 rounded-md p-3 text-xs">
                                            <div className="mb-1 flex items-center gap-1.5 font-semibold">
                                                <Sparkles className="size-3.5 text-amber-500" /> Formative AI Feedback
                                            </div>
                                            <p className="text-muted-foreground leading-relaxed">{attempt.ai_feedback}</p>
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
