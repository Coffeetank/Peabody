import { useState, useEffect, useCallback, useRef } from 'react';
import { apiClient } from '@/lib/api';
import { WebSocketMessage, ChatMessage, AgentStatus } from '@/types/chat';

interface UseWebSocketReturn {
  messages: ChatMessage[];
  status: AgentStatus;
  connected: boolean;
  sessionId: string | null;
  loading: boolean;
  sendMessage: (message: string, fileIds?: string[]) => void;
  cancelRequest: () => void;
  retryMessage: (message: string, fileIds?: string[]) => void;
  clearMessages: () => void;
  reconnect: (sessionId?: string) => void;
}

export function useWebSocket(initialSessionId?: string): UseWebSocketReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<AgentStatus>('idle');
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(initialSessionId || null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  const loadHistory = useCallback(async (sessId: string) => {
    setLoading(true);
    try {
      const history = await apiClient.getConversationHistory(sessId);
      const loadedMessages: ChatMessage[] = [];

      history.messages.forEach((msg, index) => {
        if (msg.role === 'user') {
          loadedMessages.push({
            id: `user-${index}-${msg.timestamp}`,
            type: 'user',
            content: msg.content,
            timestamp: msg.timestamp,
            file_ids: msg.file_ids,
          });
        } else if (msg.role === 'assistant') {
          if (msg.tool_calls && msg.tool_calls.length > 0) {
            msg.tool_calls.forEach((toolCall: any) => {
              loadedMessages.push({
                id: toolCall.id || `tool-call-${index}`,
                type: 'tool_call',
                description: toolCall.function?.name || 'Tool execution',
                call_id: toolCall.id,
                timestamp: msg.timestamp,
              });
            });
          }

          if (msg.content) {
            loadedMessages.push({
              id: `agent-${index}-${msg.timestamp}`,
              type: 'agent',
              content: msg.content,
              timestamp: msg.timestamp,
            });
          }
        } else if (msg.role === 'tool') {
          loadedMessages.push({
            id: `tool-response-${msg.tool_call_id || index}`,
            type: 'tool_response',
            description: msg.name || 'Tool completed',
            call_id: msg.tool_call_id,
            timestamp: msg.timestamp,
          });
        }
      });

      setMessages(loadedMessages);
    } catch (error) {
      console.error('Failed to load conversation history:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const connect = useCallback((sessId?: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN || wsRef.current?.readyState === WebSocket.CONNECTING) {
      return;
    }

    try {
      const ws = apiClient.createWebSocket(sessId);

      ws.onopen = () => {
        setConnected(true);
        if (sessId) {
          loadHistory(sessId);
        }
      };

      ws.onmessage = (event) => {
        const data: WebSocketMessage = JSON.parse(event.data);

        switch (data.type) {
          case 'session_connected':
            setSessionId(data.session_id || null);
            break;

          case 'agent_status':
            setStatus(data.status || 'idle');
            if (data.status === 'error' && data.message) {
              setMessages((prev) => [
                ...prev,
                {
                  id: `status-${Date.now()}`,
                  type: 'status',
                  content: data.message,
                  status: 'error',
                  timestamp: data.timestamp || new Date().toISOString(),
                },
              ]);
            }
            break;

          case 'agent_message':
            setMessages((prev) => [
              ...prev,
              {
                id: `agent-${Date.now()}`,
                type: 'agent',
                content: data.content,
                timestamp: data.timestamp || new Date().toISOString(),
              },
            ]);
            break;

          case 'tool_call':
            setMessages((prev) => [
              ...prev,
              {
                id: data.call_id || `tool-call-${Date.now()}`,
                type: 'tool_call',
                description: data.description,
                call_id: data.call_id,
                timestamp: data.timestamp || new Date().toISOString(),
              },
            ]);
            break;

          case 'tool_response':
            setMessages((prev) => [
              ...prev,
              {
                id: `tool-response-${data.call_id || Date.now()}`,
                type: 'tool_response',
                description: data.description,
                call_id: data.call_id,
                timestamp: data.timestamp || new Date().toISOString(),
              },
            ]);
            break;
        }
      };

      ws.onclose = (event) => {
        setConnected(false);

        if (event.code === 1008) {
          console.error('Session error:', event.reason);
          setSessionId(null);
        }

        reconnectTimeoutRef.current = setTimeout(() => {
          if (wsRef.current === ws) {
            connect();
          }
        }, 3000);
      };

      ws.onerror = () => {
        setConnected(false);
      };

      wsRef.current = ws;
    } catch (error) {
      console.error('WebSocket connection error:', error);
      setConnected(false);
    }
  }, [loadHistory]);

  useEffect(() => {
    if (initialSessionId !== undefined) {
      connect(initialSessionId);
    }

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [initialSessionId]);

  const sendMessage = useCallback((message: string, fileIds?: string[]) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        type: 'user',
        content: message,
        timestamp: new Date().toISOString(),
        file_ids: fileIds,
      };

      setMessages((prev) => [...prev, userMessage]);

      wsRef.current.send(JSON.stringify({
        type: 'chat',
        message,
        file_ids: fileIds,
        session_id: sessionId,
      }));
    }
  }, [sessionId]);

  const cancelRequest = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'cancel',
        session_id: sessionId,
      }));
    }
  }, [sessionId]);

  const retryMessage = useCallback((message: string, fileIds?: string[]) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'retry',
        message,
        file_ids: fileIds,
        session_id: sessionId,
      }));
    }
  }, [sessionId]);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  const reconnect = useCallback((sessId?: string) => {
    if (wsRef.current) {
      wsRef.current.close();
    }
    setSessionId(sessId || null);
    setMessages([]);
    connect(sessId);
  }, [connect]);

  return {
    messages,
    status,
    connected,
    sessionId,
    loading,
    sendMessage,
    cancelRequest,
    retryMessage,
    clearMessages,
    reconnect,
  };
}
