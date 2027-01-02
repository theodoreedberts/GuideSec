import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { MessageSquare } from 'lucide-react';
import { ReactNode } from 'react';
import { type AssistantContext, DashboardAiAssistant } from './dashboard-ai-assistant';

interface DashboardShellProps {
    children: ReactNode;
    assistantContext: AssistantContext;
    geminiConfigured: boolean;
    geminiModel: string;
    assistantWelcome: string;
    suggestedPrompts: string[];
}

export function DashboardShell({
    children,
    assistantContext,
    geminiConfigured,
    geminiModel,
    assistantWelcome,
    suggestedPrompts,
}: DashboardShellProps) {
    return (
        <div className="flex min-h-[calc(100vh-4rem)] flex-1 flex-col bg-[#EDEBDD] text-[#1B1717] xl:flex-row">
            {/* Main Dashboard Column */}
            <div className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
                {/* Mobile / Tablet AI Assistant Trigger */}
                <div className="mb-5 flex justify-end xl:hidden">
                    <Sheet>
                        <SheetTrigger asChild>
                            <button
                                type="button"
                                className="inline-flex items-center gap-2 rounded-none border border-[#810100] bg-[#810100] px-3.5 py-2 text-xs font-semibold tracking-wide text-[#EDEBDD] transition-colors hover:bg-[#630000]"
                            >
                                <MessageSquare className="size-3.5" />
                                Open AI Assistant
                            </button>
                        </SheetTrigger>
                        <SheetContent side="right" className="w-[92vw] max-w-[400px] border-l border-[#1B1717]/20 bg-[#F2F0E4] p-0">
                            <SheetTitle className="sr-only">GuideSec AI Assistant</SheetTitle>
                            <DashboardAiAssistant
                                context={assistantContext}
                                geminiConfigured={geminiConfigured}
                                geminiModel={geminiModel}
                                welcomeMessage={assistantWelcome}
                                suggestedPrompts={suggestedPrompts}
                                className="h-full"
                            />
                        </SheetContent>
                    </Sheet>
                </div>

                <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">{children}</div>
            </div>

            {/* Persistent Desktop Right-Side AI Assistant Panel */}
            <div className="hidden xl:block xl:w-[380px] xl:shrink-0 xl:border-l xl:border-[#1B1717]/15">
                <div className="sticky top-16 h-[calc(100vh-4rem)]">
                    <DashboardAiAssistant
                        context={assistantContext}
                        geminiConfigured={geminiConfigured}
                        geminiModel={geminiModel}
                        welcomeMessage={assistantWelcome}
                        suggestedPrompts={suggestedPrompts}
                    />
                </div>
            </div>
        </div>
    );
}
