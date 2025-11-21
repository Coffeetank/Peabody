const API_BASE_URL = 'https://highbit-api.rorical.blue';
const WS_BASE_URL = 'wss://highbit-api.rorical.blue';

export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  created_at: string;
  is_active: boolean;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface FileInfo {
  file_id: string;
  filename: string;
  size: number;
  mime_type: string;
  uploaded_at: string;
  status: string;
}

export interface SessionInfo {
  session_id: string;
  created_at: string;
  last_activity: string;
  status: string;
  current_task: string | null;
  is_active: boolean;
  message_count: number;
  message_counts_by_role: {
    user: number;
    assistant: number;
    tool: number;
  };
}

export interface Message {
  role: 'user' | 'assistant' | 'tool';
  content: string;
  timestamp: string;
  file_ids?: string[];
  tool_calls?: any[];
  tool_call_id?: string;
  name?: string;
}

export interface ConversationHistory {
  session_id: string;
  messages: Message[];
  total_tokens: number | null;
  max_tokens: number;
}

class ApiClient {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('auth_token', token);
  }

  getToken(): string | null {
    if (!this.token) {
      this.token = localStorage.getItem('auth_token');
    }
    return this.token;
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('auth_token');
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string> || {}),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async register(data: {
    username: string;
    email: string;
    password: string;
    full_name: string;
  }): Promise<User> {
    return this.request<User>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.setToken(response.access_token);
    return response;
  }

  async getCurrentUser(): Promise<User> {
    return this.request<User>('/api/v1/auth/me');
  }

  async refreshToken(): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/api/v1/auth/refresh', {
      method: 'POST',
    });
    this.setToken(response.access_token);
    return response;
  }

  async uploadFile(file: File): Promise<FileInfo> {
    const formData = new FormData();
    formData.append('file', file);

    const headers: Record<string, string> = {};
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}/api/v1/files`, {
      method: 'PUT',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Upload failed' }));
      throw new Error(error.message || error.error || 'Upload failed');
    }

    return response.json();
  }

  async getFiles(limit = 50, offset = 0): Promise<{ files: FileInfo[]; total: number }> {
    return this.request<{ files: FileInfo[]; total: number }>(
      `/api/v1/files?limit=${limit}&offset=${offset}`
    );
  }

  async deleteFile(fileId: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/api/v1/files/${fileId}`, {
      method: 'DELETE',
    });
  }

  async getSessions(activeOnly = true, limit = 50): Promise<SessionInfo[]> {
    return this.request<SessionInfo[]>(
      `/api/v1/sessions?active_only=${activeOnly}&limit=${limit}`
    );
  }

  async getSessionInfo(sessionId: string): Promise<SessionInfo> {
    return this.request<SessionInfo>(`/api/v1/sessions/${sessionId}`);
  }

  async deactivateSession(sessionId: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/api/v1/sessions/${sessionId}`, {
      method: 'DELETE',
    });
  }

  async getConversationHistory(sessionId: string): Promise<ConversationHistory> {
    return this.request<ConversationHistory>(
      `/api/v1/conversations/${sessionId}/history`
    );
  }

  async clearConversationHistory(sessionId: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(
      `/api/v1/conversations/${sessionId}/history`,
      { method: 'DELETE' }
    );
  }

  createWebSocket(sessionId?: string): WebSocket {
    const token = this.getToken();
    if (!token) {
      throw new Error('No authentication token available');
    }

    const url = sessionId
      ? `${WS_BASE_URL}/ws/chat?token=${token}&session_id=${sessionId}`
      : `${WS_BASE_URL}/ws/chat?token=${token}`;

    return new WebSocket(url);
  }
}

export const apiClient = new ApiClient();
