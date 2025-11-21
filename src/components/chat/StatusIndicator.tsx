import { AgentStatus } from '@/types/chat';
import { CheckCircle2, AlertCircle, Brain, Settings, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatusIndicatorProps {
  status: AgentStatus;
  connected: boolean;
}

export function StatusIndicator({ status, connected }: StatusIndicatorProps) {
  if (!connected) {
    return (
      <div className="flex items-center gap-2 px-4 py-2 bg-white/5">
        <AlertCircle className="h-4 w-4 text-white" />
        <span className="text-sm text-white">Disconnected - Reconnecting...</span>
      </div>
    );
  }

  const statusConfig = {
    idle: {
      icon: CheckCircle2,
      text: 'Ready',
      color: 'text-white',
      bgColor: 'bg-white/5',
      animate: false,
    },
    thinking: {
      icon: Brain,
      text: 'Thinking...',
      color: 'text-white',
      bgColor: 'bg-white/5',
      animate: true,
    },
    tool_calling: {
      icon: Settings,
      text: 'Executing optimization...',
      color: 'text-white',
      bgColor: 'bg-white/5',
      animate: true,
    },
    responding: {
      icon: MessageSquare,
      text: 'Generating response...',
      color: 'text-white',
      bgColor: 'bg-white/5',
      animate: true,
    },
    error: {
      icon: AlertCircle,
      text: 'Error occurred',
      color: 'text-white',
      bgColor: 'bg-white/5',
      animate: false,
    },
    finished: {
      icon: CheckCircle2,
      text: 'Completed',
      color: 'text-white',
      bgColor: 'bg-white/5',
      animate: false,
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div className={cn('flex items-center gap-2 px-4 py-2', config.bgColor)}>
      <Icon
        className={cn('h-4 w-4', config.color, config.animate && 'animate-pulse')}
      />
      <span className={cn('text-sm', config.color)}>{config.text}</span>
    </div>
  );
}
