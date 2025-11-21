import { useState, KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, Paperclip, X } from 'lucide-react';

interface ChatInputProps {
  onSend: (message: string, fileIds?: string[]) => void;
  onFileAttach: () => void;
  disabled?: boolean;
  attachedFiles?: Array<{ fileId: string; filename: string }>;
  onRemoveFile?: (fileId: string) => void;
}

export function ChatInput({
  onSend,
  onFileAttach,
  disabled,
  attachedFiles = [],
  onRemoveFile,
}: ChatInputProps) {
  const [message, setMessage] = useState('');

  const handleSend = () => {
    if (message.trim() && !disabled) {
      const fileIds = attachedFiles.length > 0 ? attachedFiles.map(f => f.fileId) : undefined;
      onSend(message, fileIds);
      setMessage('');
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="pt-4">
      {attachedFiles.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {attachedFiles.map((file) => (
            <div
              key={file.fileId}
              className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5"
            >
              <Paperclip className="h-3 w-3 text-zinc-400" />
              <span className="text-xs text-zinc-300">{file.filename}</span>
              {onRemoveFile && (
                <button
                  onClick={() => onRemoveFile(file.fileId)}
                  className="text-zinc-400 hover:text-white transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Button
          size="icon"
          variant="ghost"
          onClick={onFileAttach}
          disabled={disabled}
          className="text-zinc-400 hover:text-white hover:bg-zinc-900"
        >
          <Paperclip className="h-5 w-5" />
        </Button>
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe your optimization problem..."
          disabled={disabled}
          className="min-h-[60px] max-h-[200px] resize-none bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-500"
        />
        <Button
          size="icon"
          onClick={handleSend}
          disabled={disabled || !message.trim()}
          className="bg-white text-black hover:bg-zinc-200 disabled:opacity-50"
        >
          <Send className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
