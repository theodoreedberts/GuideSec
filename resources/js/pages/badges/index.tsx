import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import { Award, Lock } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Badges', href: '/badges' },
];

interface BadgeItem {
    badge_id: string;
    name: string;
    description: string;
    criteria_code: string;
    earned: boolean;
    awarded_at: string | null;
}

export default function BadgesIndex({ badges }: { badges: BadgeItem[] }) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Badges — GuideSec" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="text-center">
                    <h1 className="text-2xl font-bold tracking-tight">Achievement Badges</h1>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Earned automatically for independent problem-solving and balanced Red Team / Blue Team exploration.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {badges.map((badge) => (
                        <Card key={badge.badge_id} className={badge.earned ? '' : 'opacity-65'}>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div
                                        className={`flex size-10 items-center justify-center rounded-none ${
                                            badge.earned ? 'bg-amber-500/15 text-amber-500' : 'bg-muted text-muted-foreground'
                                        }`}
                                    >
                                        {badge.earned ? <Award className="size-5" /> : <Lock className="size-4" />}
                                    </div>
                                    <Badge variant={badge.earned ? 'default' : 'outline'}>{badge.earned ? 'Earned' : 'Locked'}</Badge>
                                </div>
                                <CardTitle className="mt-3 text-base">{badge.name}</CardTitle>
                                <CardDescription>{badge.description}</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="text-muted-foreground font-mono text-xs">Rule: {badge.criteria_code}</div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
