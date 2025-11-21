import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useWebSocket } from '@/hooks/useWebSocket';
import { ChatMessage } from '@/components/chat/ChatMessage';
import { ChatInput } from '@/components/chat/ChatInput';
import { StatusIndicator } from '@/components/chat/StatusIndicator';
import { FileManager } from '@/components/chat/FileManager';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Cpu, LogOut, MessageSquare, Trash2, Loader2, Plus } from 'lucide-react';
import { apiClient, SessionInfo } from '@/lib/api';

export function Chat() {
  const { user, logout } = useAuth();
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [initialSessionId, setInitialSessionId] = useState<string | undefined | null>(null);
  const websocketData = useWebSocket(initialSessionId === null ? undefined : initialSessionId);
  const { messages, status, connected, loading, sendMessage, clearMessages, reconnect } = websocketData;
  const [fileManagerOpen, setFileManagerOpen] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<Array<{ fileId: string; filename: string }>>([]);
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastLoadedSessionIdRef = useRef<string | null>(null);
  const hasInitializedRef = useRef(false);

  useEffect(() => {
    if (scrollRef.current) {
      const scrollElement = scrollRef.current;
      const isNearBottom = scrollElement.scrollHeight - scrollElement.scrollTop - scrollElement.clientHeight < 100;

      if (isNearBottom || messages.length === 1) {
        setTimeout(() => {
          scrollElement.scrollTo({
            top: scrollElement.scrollHeight,
            behavior: 'smooth'
          });
        }, 50);
      }
    }
  }, [messages, status]);

  useEffect(() => {
    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      loadSessionsAndInitialize();
    }
  }, []);

  useEffect(() => {
    if (websocketData.sessionId && websocketData.sessionId !== sessionId) {
      setSessionId(websocketData.sessionId);

      if (lastLoadedSessionIdRef.current !== websocketData.sessionId) {
        lastLoadedSessionIdRef.current = websocketData.sessionId;
        loadSessions();
      }
    }
  }, [websocketData.sessionId, sessionId]);

  const loadSessionsAndInitialize = async () => {
    setLoadingSessions(true);
    try {
      const data = await apiClient.getSessions();
      setSessions(data);

      if (data.length > 0) {
        const latestSession = data.sort((a, b) =>
          new Date(b.last_activity).getTime() - new Date(a.last_activity).getTime()
        )[0];
        setSessionId(latestSession.session_id);
        setInitialSessionId(latestSession.session_id);
      } else {
        setInitialSessionId(undefined);
      }
    } catch (error) {
      console.error('Failed to load sessions:', error);
      setInitialSessionId(undefined);
    } finally {
      setLoadingSessions(false);
    }
  };

  const loadSessions = async () => {
    try {
      const data = await apiClient.getSessions();
      setSessions(data);
    } catch (error) {
      console.error('Failed to load sessions:', error);
    }
  };

  const handleSendMessage = (message: string, fileIds?: string[]) => {
    sendMessage(message, fileIds);
    setAttachedFiles([]);
  };

  const handleSelectFile = (fileId: string, filename: string) => {
    setAttachedFiles((prev) => {
      const exists = prev.find(f => f.fileId === fileId);
      if (exists) {
        return prev.filter(f => f.fileId !== fileId);
      }
      return [...prev, { fileId, filename }];
    });
  };

  const handleRemoveFile = (fileId: string) => {
    setAttachedFiles((prev) => prev.filter(f => f.fileId !== fileId));
  };

  const handleSelectSession = (newSessionId: string) => {
    setSessionId(newSessionId);
    reconnect(newSessionId);
  };

  const handleNewSession = () => {
    setSessionId(undefined);
    clearMessages();
    reconnect();
  };

  const handleDeleteSession = async (sessionIdToDelete: string) => {
    try {
      await apiClient.deactivateSession(sessionIdToDelete);
      setSessions((prev) => prev.filter((s) => s.session_id !== sessionIdToDelete));
      if (sessionIdToDelete === sessionId) {
        handleNewSession();
      }
    } catch (error) {
      console.error('Failed to delete session:', error);
    }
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
    <div className="h-screen flex bg-black">
      <aside className="w-64 border-r border-zinc-800 bg-zinc-950 flex flex-col">
        <div className="p-4 border-b border-zinc-800">
          <div className="flex items-center gap-2 mb-4">
            <div className="bg-white p-2 rounded">
              <Cpu className="h-5 w-5 text-black" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">HighBit</h1>
              <p className="text-xs text-zinc-500">Optimization AI</p>
            </div>
          </div>
          <Button
            onClick={handleNewSession}
            className="w-full bg-white text-black hover:bg-zinc-200 text-sm"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Session
          </Button>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="p-4 pb-2">
            <p className="text-xs font-medium text-zinc-400 uppercase tracking-wide">Sessions</p>
          </div>
          <ScrollArea className="flex-1 px-4">
            {loadingSessions ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
              </div>
            ) : sessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-zinc-500">
                <MessageSquare className="h-8 w-8 mb-2 opacity-50" />
                <p className="text-xs">No sessions yet</p>
              </div>
            ) : (
              <div className="space-y-1 pb-4">
                {sessions.map((session) => {
                  const isCurrent = session.session_id === sessionId;
                  return (
                    <div
                      key={session.session_id}
                      className={`group relative p-3 rounded-lg cursor-pointer transition-colors ${
                        isCurrent
                          ? 'bg-white/10 border border-white/20'
                          : 'hover:bg-zinc-900'
                      }`}
                      onClick={() => handleSelectSession(session.session_id)}
                    >
                      <div className="flex items-start gap-2">
                        <MessageSquare className="h-4 w-4 text-zinc-400 flex-shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1 mb-1">
                            <p className="text-xs font-medium text-white truncate">
                              {session.session_id.slice(-8)}
                            </p>
                            {isCurrent && (
                              <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-white" />
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-zinc-500">
                            <span>{session.message_count} msgs</span>
                            <span>•</span>
                            <span>{formatDate(session.last_activity)}</span>
                          </div>
                        </div>
                      </div>
                      {!isCurrent && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSession(session.session_id);
                          }}
                          className="absolute top-2 right-2 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity text-zinc-400 hover:text-white hover:bg-zinc-800"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </div>

        <div className="p-4 border-t border-zinc-800">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-white" />
              <span className="text-sm text-white truncate max-w-[140px]">{user?.full_name}</span>
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={logout}
              className="text-zinc-400 hover:text-white hover:bg-zinc-800 h-8 w-8"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-zinc-600">Powered by Peabody</p>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-1 flex items-center justify-center overflow-hidden">
          <div className="w-full max-w-4xl h-full flex flex-col">
            <ScrollArea className="flex-1 px-6 overflow-y-auto" ref={scrollRef}>
              {loading ? (
                <div className="flex flex-col items-center justify-center h-full">
                  <Loader2 className="h-8 w-8 animate-spin text-zinc-400 mb-3" />
                  <p className="text-zinc-400">Loading conversation history...</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-12">
                  <div className="bg-white/5 p-8 rounded-xl mb-6">
                    <Cpu className="h-16 w-16 text-white" />
                  </div>
                  <h2 className="text-3xl font-bold text-white mb-3">
                    Welcome to HighBit
                  </h2>
                  <p className="text-zinc-400 max-w-lg mb-8">
                    Your AI-powered optimization assistant. Solve complex problems using probabilistic computing.
                  </p>
                  <div className="grid grid-cols-2 gap-4 max-w-2xl w-full text-left">
                    <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                      <h3 className="font-semibold text-white mb-2">Linear Programming</h3>
                      <p className="text-sm text-zinc-400">
                        Resource allocation and optimization
                      </p>
                    </div>
                    <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                      <h3 className="font-semibold text-white mb-2">Graph Problems</h3>
                      <p className="text-sm text-zinc-400">
                        TSP, max cut, spanning trees
                      </p>
                    </div>
                    <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                      <h3 className="font-semibold text-white mb-2">Quadratic Models</h3>
                      <p className="text-sm text-zinc-400">
                        QUBO and Ising formulations
                      </p>
                    </div>
                    <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                      <h3 className="font-semibold text-white mb-2">Custom Problems</h3>
                      <p className="text-sm text-zinc-400">
                        Upload data and define constraints
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-6 space-y-1">
                  {messages.map((message) => (
                    <ChatMessage key={message.id} message={message} />
                  ))}
                  {status === 'thinking' && (
                    <div className="flex items-start gap-3 px-4 py-4">
                      <div className="bg-white/10 p-2 rounded-lg mt-1">
                        <Loader2 className="h-4 w-4 text-white animate-spin" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-white">Thinking...</p>
                        <p className="text-xs text-zinc-500">Processing your request</p>
                      </div>
                    </div>
                  )}
                  {status === 'tool_calling' && (
                    <div className="flex items-start gap-3 px-4 py-4">
                      <div className="bg-white/10 p-2 rounded-lg mt-1">
                        <Loader2 className="h-4 w-4 text-white animate-spin" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-white">Executing optimization...</p>
                        <p className="text-xs text-zinc-500">Running tools</p>
                      </div>
                    </div>
                  )}
                  {status === 'responding' && (
                    <div className="flex items-start gap-3 px-4 py-4">
                      <div className="bg-white/10 p-2 rounded-lg mt-1">
                        <Loader2 className="h-4 w-4 text-white animate-spin" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-white">Writing response...</p>
                        <p className="text-xs text-zinc-500">Generating answer</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </ScrollArea>

            <div className="flex-shrink-0 border-t border-zinc-800">
              <StatusIndicator status={status} connected={connected} />
              <div className="px-6 pb-6 pt-4">
                <ChatInput
                  onSend={handleSendMessage}
                  onFileAttach={() => setFileManagerOpen(true)}
                  disabled={!connected || status !== 'idle'}
                  attachedFiles={attachedFiles}
                  onRemoveFile={handleRemoveFile}
                />
              </div>
            </div>
          </div>
        </div>
      </main>

      <FileManager
        open={fileManagerOpen}
        onClose={() => setFileManagerOpen(false)}
        onSelectFile={handleSelectFile}
        selectedFiles={attachedFiles.map(f => f.fileId)}
      />
    </div>
  );
}
