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
        <div className="min-h-[calc(100vh-4rem)] flex-1 bg-[#EDEBDD] text-[#1B1717]">
            <div className="px-4 py-6 sm:px-6 lg:px-8">
                <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">{children}</div>
            </div>

            {/* Floating Portal AI Assistant — completely independent of dashboard layout */}
            <DashboardAiAssistant
                context={assistantContext}
                geminiConfigured={geminiConfigured}
                geminiModel={geminiModel}
                welcomeMessage={assistantWelcome}
                suggestedPrompts={suggestedPrompts}
            />
        </div>
    );
}
