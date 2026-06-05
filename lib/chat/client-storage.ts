import type { ChatMessage, ChatSession, ChatSessionSummary } from '@/lib/dashboard/types'

type ChatStore = {
  sessions: ChatSession[]
  activeSessionId: string | null
}

function getStorageKey(workspaceId: string) {
  return `sage-chat-store-${workspaceId}`
}

export function readChatStore(workspaceId: string): ChatStore {
  if (typeof window === 'undefined') {
    return { sessions: [], activeSessionId: null }
  }

  try {
    const raw = window.localStorage.getItem(getStorageKey(workspaceId))
    if (!raw) {
      return { sessions: [], activeSessionId: null }
    }

    const parsed = JSON.parse(raw) as ChatStore
    return {
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      activeSessionId: parsed.activeSessionId ?? null,
    }
  } catch {
    return { sessions: [], activeSessionId: null }
  }
}

export function writeChatStore(workspaceId: string, store: ChatStore) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(getStorageKey(workspaceId), JSON.stringify(store))
}

export function createLocalSessionId() {
  return `local-session-${Date.now()}`
}

export function createLocalMessageId(role: 'user' | 'assistant') {
  return `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function buildIntroMessage(content: string): ChatMessage {
  return {
    id: 'sage-intro',
    role: 'assistant',
    content,
  }
}

export function createNewChatSession(introMessage: string, title = 'New chat'): ChatSession {
  const now = new Date().toISOString()

  return {
    id: createLocalSessionId(),
    title,
    updatedAt: now,
    messages: [buildIntroMessage(introMessage)],
  }
}

export function deriveSessionTitle(messages: ChatMessage[], fallback = 'New chat') {
  const firstUserMessage = messages.find((message) => message.role === 'user')

  if (!firstUserMessage) {
    return fallback
  }

  const trimmed = firstUserMessage.content.trim().replace(/\s+/g, ' ')
  if (!trimmed) {
    return fallback
  }

  return trimmed.length > 48 ? `${trimmed.slice(0, 48)}…` : trimmed
}

export function toSessionSummaries(sessions: ChatSession[]): ChatSessionSummary[] {
  return sessions.map(({ id, title, updatedAt }) => ({ id, title, updatedAt }))
}

export function sortSessionsByUpdatedAt(sessions: ChatSession[]) {
  return [...sessions].sort(
    (left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
  )
}
