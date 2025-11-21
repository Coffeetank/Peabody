export type AgentStatus = 'thinking' | 'tool_calling' | 'responding' | 'idle' | 'error' | 'finished';

export interface ChatMessage {
  id: string;
  type: 'user' | 'agent' | 'tool_call' | 'tool_response' | 'status';
  content?: string;
  timestamp: string;
  file_ids?: string[];
  call_id?: string;
  description?: string;
  status?: AgentStatus;
}

export interface WebSocketMessage {
  type: 'chat' | 'cancel' | 'retry' | 'agent_status' | 'agent_message' | 'tool_call' | 'tool_response' | 'session_connected';
  message?: string;
  content?: string;
  file_ids?: string[];
  session_id?: string;
  status?: AgentStatus;
  timestamp?: string;
  call_id?: string;
  description?: string;
}
