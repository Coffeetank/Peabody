import { useState, useEffect } from 'react';
import { apiClient, SessionInfo } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageSquare, Trash2, Loader2, Plus } from 'lucide-react';

interface SessionManagerProps {
  open: boolean;
  onClose: () => void;
  onSelectSession: (sessionId: string) => void;
  onNewSession: () => void;
  currentSessionId?: string | null;
}

export function SessionManager({
  open,
  onClose,
  onSelectSession,
  onNewSession,
  currentSessionId,
}: SessionManagerProps) {
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [loading, setLoading] = useState(false);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const data = await apiClient.getSessions();
      setSessions(data);
    } catch (error) {
      console.error('Failed to load sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadSessions();
    }
  }, [open]);

  const handleDelete = async (sessionId: string) => {
    try {
      await apiClient.deactivateSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.session_id !== sessionId));
    } catch (error) {
      console.error('Failed to delete session:', error);
    }
  };

  const handleNewSession = () => {
    onNewSession();
    onClose();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-2xl">
        <DialogHeader>
          <DialogTitle>Session Manager</DialogTitle>
          <DialogDescription className="text-zinc-400">
            Switch between conversations or start a new one
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Button
            onClick={handleNewSession}
            className="w-full bg-white text-black hover:bg-zinc-200"
          >
            <Plus className="mr-2 h-4 w-4" />
            New Session
          </Button>

          <ScrollArea className="h-[400px] rounded-lg border border-zinc-800 bg-black">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
              </div>
            ) : sessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-zinc-500 p-8">
                <MessageSquare className="h-12 w-12 mb-3 opacity-50" />
                <p>No sessions found</p>
              </div>
            ) : (
              <div className="p-2 space-y-1">
                {sessions.map((session) => {
                  const isCurrent = session.session_id === currentSessionId;
                  return (
                    <div
                      key={session.session_id}
                      className={`flex items-start justify-between p-4 rounded-lg transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-white/10 border border-white/20'
                          : 'hover:bg-zinc-900'
                      }`}
                      onClick={() => {
                        onSelectSession(session.session_id);
                        onClose();
                      }}
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <MessageSquare className="h-5 w-5 text-zinc-400 flex-shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-medium text-white">
                              Session {session.session_id.slice(-8)}
                            </p>
                            {isCurrent && (
                              <span className="text-xs bg-white/10 text-white px-2 py-0.5 rounded">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-zinc-500">
                            <span>{session.message_count} messages</span>
                            <span>•</span>
                            <span>{formatDate(session.last_activity)}</span>
                          </div>
                          {session.current_task && (
                            <p className="text-xs text-zinc-400 mt-1 truncate">
                              {session.current_task}
                            </p>
                          )}
                        </div>
                      </div>
                      {!isCurrent && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(session.session_id);
                          }}
                          className="text-zinc-400 hover:text-white hover:bg-zinc-800"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
