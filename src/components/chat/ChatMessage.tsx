import { ChatMessage as ChatMessageType } from '@/types/chat';
import { Bot, User, Settings, CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';

interface ChatMessageProps {
  message: ChatMessageType;
}

export function ChatMessage({ message }: ChatMessageProps) {
  if (message.type === 'tool_call') {
    return (
      <div className="flex items-start gap-3 px-4 py-3 rounded-lg bg-blue-500/10 border border-blue-500/20 animate-in slide-in-from-bottom-2 duration-300">
        <div className="bg-blue-500/20 p-2 rounded-lg mt-1 flex-shrink-0">
          <Settings className="h-4 w-4 text-blue-400 animate-spin" style={{ animationDuration: '3s' }} />
        </div>
        <div className="flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-blue-300">Tool Execution</p>
            <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">Running</span>
          </div>
          <p className="text-sm text-zinc-200 leading-relaxed">{message.description}</p>
          <p className="text-xs text-zinc-500">
            {new Date(message.timestamp).toLocaleTimeString()}
          </p>
        </div>
      </div>
    );
  }

  if (message.type === 'tool_response') {
    return (
      <div className="flex items-start gap-3 px-4 py-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 animate-in slide-in-from-bottom-2 duration-300">
        <div className="bg-emerald-500/20 p-2 rounded-lg mt-1 flex-shrink-0">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
        </div>
        <div className="flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-emerald-300">Tool Result</p>
            <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">Complete</span>
          </div>
          <p className="text-sm text-zinc-200 leading-relaxed">{message.description}</p>
          <p className="text-xs text-zinc-500">
            {new Date(message.timestamp).toLocaleTimeString()}
          </p>
        </div>
      </div>
    );
  }

  if (message.type === 'status' && message.status === 'error') {
    return (
      <div className="flex items-start gap-3 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 animate-in slide-in-from-bottom-2 duration-300">
        <div className="bg-red-500/20 p-2 rounded-lg mt-1 flex-shrink-0">
          <AlertCircle className="h-4 w-4 text-red-400" />
        </div>
        <div className="flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-red-300">Error</p>
            <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full">Failed</span>
          </div>
          <p className="text-sm text-zinc-200 leading-relaxed">{message.content}</p>
          <p className="text-xs text-zinc-500">
            {new Date(message.timestamp).toLocaleTimeString()}
          </p>
        </div>
      </div>
    );
  }

  const isUser = message.type === 'user';

  return (
    <div
      className={cn(
        'flex items-start gap-3 px-4 py-3 rounded-lg animate-in slide-in-from-bottom-2 duration-300',
        isUser ? 'bg-zinc-900' : 'bg-transparent'
      )}
    >
      <div
        className={cn(
          'p-2 rounded-lg mt-1',
          isUser ? 'bg-white' : 'bg-white/10'
        )}
      >
        {isUser ? (
          <User className="h-4 w-4 text-black" />
        ) : (
          <Bot className="h-4 w-4 text-white" />
        )}
      </div>
      <div className="flex-1 space-y-1">
        <p className="text-sm font-medium text-white">
          {isUser ? 'You' : 'HighBit'}
        </p>
        <div className="text-sm text-zinc-300 leading-relaxed prose prose-invert prose-sm max-w-none prose-pre:bg-zinc-900 prose-pre:border prose-pre:border-zinc-800 prose-code:text-blue-400 prose-code:before:content-none prose-code:after:content-none prose-p:my-1 prose-ul:my-1 prose-ol:my-1">
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeHighlight]}
            >
              {message.content}
            </ReactMarkdown>
          )}
        </div>
        {message.file_ids && message.file_ids.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {message.file_ids.map((fileId) => (
              <div
                key={fileId}
                className="flex items-center gap-1.5 text-xs bg-zinc-800/80 border border-zinc-700 text-zinc-300 px-2.5 py-1.5 rounded-md"
              >
                <svg className="h-3 w-3 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                </svg>
                <span className="font-medium">{fileId}</span>
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-zinc-500">
          {new Date(message.timestamp).toLocaleTimeString()}
        </p>
      </div>
    </div>
  );
}
