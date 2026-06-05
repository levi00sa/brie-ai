'use client'

import { useEffect, useState, useTransition } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import ReactMarkdown from 'react-markdown'
import {
  Bot,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy, 
  LogOut,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  RefreshCw,
  SendHorizonal,
  Sun,
  Trash2,
  X,
} from 'lucide-react'

import {
  deleteChatSessionAction,
  getAssistantChatResponseAction,
  listChatSessionsAction,
  loadChatSessionAction,
  saveChatSessionAction,
  signOutAction,
} from '@/app/actions'
import {
  createNewChatSession,
  deriveSessionTitle,
  readChatStore,
  sortSessionsByUpdatedAt,
  writeChatStore,
} from '@/lib/chat/client-storage'
import CalendarGrid from '@/components/CalendarGrid'
import { primaryNav, toolNav, type NavItem } from '@/data/dashboard'
import type { ChatMessage, ChatSession, DashboardSnapshot } from '@/lib/dashboard/types'
import { cn } from '@/lib/utils'

// ─── Theme Toggle ────────────────────────────────────────────────────────────

function ThemeToggle({ isCollapsed }: { isCollapsed: boolean }) {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'flex h-12 w-full items-center rounded-full border transition',
        'border-[#dcc8ff] bg-white/62 text-sm font-semibold text-[#667085] hover:bg-white',
        'dark:border-[#3a2f4a] dark:bg-[#1e1529]/80 dark:text-[#c4a8f0] dark:hover:bg-[#2a1f3d]',
        isCollapsed ? 'justify-center' : 'gap-2 px-4',
      )}
    >
      {isDark ? <Sun className="h-5 w-5 shrink-0" /> : <Moon className="h-5 w-5 shrink-0" />}
      {!isCollapsed && (isDark ? 'Light Mode' : 'Dark Mode')}
    </button>
  )
}

// ─── Sidebar Nav ─────────────────────────────────────────────────────────────

function SidebarNav({
  title,
  items,
  isCollapsed,
  pathname,
}: {
  title?: string
  items: NavItem[]
  isCollapsed: boolean
  pathname: string
}) {
  return (
    <div className="space-y-2">
      {title && !isCollapsed ? (
        <p className="px-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8f86a8] dark:text-[#6b5f80]">
          {title}
        </p>
      ) : null}

      {items.map((item) => {
        const Icon = item.icon
        const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)

        return (
          <Link
            key={item.label}
            title={isCollapsed ? item.label : undefined}
            href={item.href}
            className={cn(
              'flex h-12 w-full items-center rounded-full text-left text-[15px] transition',
              isCollapsed ? 'justify-center px-0' : 'gap-3 px-4',
              isActive
                ? 'bg-black font-semibold text-white dark:bg-[#c4a8f0] dark:text-[#0f0b17]'
                : 'text-[#615d6d] hover:bg-white/80 hover:text-[#111318] dark:text-[#a590c4] dark:hover:bg-white/10 dark:hover:text-white',
            )}
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span className={cn('truncate', isCollapsed && 'sr-only')}>{item.label}</span>
          </Link>
        )
      })}
    </div>
  )
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────

function Sidebar({
  dashboard,
  isCollapsed,
  onToggle,
  pathname,
}: {
  dashboard: DashboardSnapshot
  isCollapsed: boolean
  onToggle: () => void
  pathname: string
}) {
  return (
    <aside
      className={cn(
        'hidden min-h-[calc(100vh-2.5rem)] shrink-0 flex-col rounded-[28px] border px-5 py-7 shadow-[0_30px_80px_rgba(79,47,132,0.16)] backdrop-blur-xl transition-[width] duration-300 lg:flex',
        'border-white/55 bg-white/72',
        'dark:border-white/10 dark:bg-[#1a1325]/80 dark:shadow-[0_30px_80px_rgba(0,0,0,0.4)]',
        isCollapsed ? 'w-[92px]' : 'w-[304px]',
      )}
    >
      {/* Logo */}
      <div className={cn('mb-9 flex items-center', isCollapsed ? 'justify-center' : 'gap-3')}>
        {/* Light mode logo */}
        <Image
          src="/logos/brie-logo.svg"
          alt="Brie AI Logo"
          width={42}
          height={42}
          className="block dark:hidden h-10 w-10"
        />
        {/* Dark mode logo */}
        <Image
          src="/logos/brie-logo-dark.svg"
          alt="Brie AI Logo"
          width={42}
          height={42}
          className="hidden dark:block h-10 w-10"
        />
        {!isCollapsed ? (
          <p className="truncate text-3xl font-semibold tracking-[-0.04em] text-[#242129] dark:text-[#e8e0f5]">
            BRIE
          </p>
        ) : null}
        <button
          type="button"
          onClick={onToggle}
          title={isCollapsed ? 'Expand navigation' : 'Collapse navigation'}
          aria-label={isCollapsed ? 'Expand navigation' : 'Collapse navigation'}
          className={cn(
            'ml-auto inline-flex h-10 w-10 items-center justify-center rounded-full text-[#6d6678] hover:bg-white/80 hover:text-[#111318]',
            'dark:text-[#8a6fa8] dark:hover:bg-white/10 dark:hover:text-white',
            isCollapsed && 'ml-0 hidden',
          )}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      </div>

      {/* Collapsed expand button */}
      {isCollapsed ? (
        <button
          type="button"
          onClick={onToggle}
          title="Expand navigation"
          aria-label="Expand navigation"
          className="mb-5 inline-flex h-11 w-11 items-center justify-center self-center rounded-full bg-white/80 text-[#6d6678] hover:text-[#111318] dark:bg-white/10 dark:text-[#a590c4] dark:hover:text-white"
        >
          <PanelLeftOpen className="h-5 w-5" />
        </button>
      ) : null}

      {/* Primary Nav */}
      <SidebarNav items={primaryNav} isCollapsed={isCollapsed} pathname={pathname} />

      {/* Tools Nav */}
      <div className="mt-8">
        <SidebarNav title="Tools" items={toolNav} isCollapsed={isCollapsed} pathname={pathname} />
      </div>

      {/* Bottom section */}
      <div className="mt-auto space-y-3">
        {/* Theme toggle */}
        <ThemeToggle isCollapsed={isCollapsed} />

        {/* User card */}
        <div
          className={cn(
            'flex items-center rounded-[24px] border p-3 transition',
            'border-[#dcc8ff] bg-white/62',
            'dark:border-[#3a2f4a] dark:bg-[#1e1529]/60',
            isCollapsed ? 'justify-center' : 'gap-3',
          )}
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#ead7ff] font-semibold text-[#8a51e8] dark:bg-[#3a2054] dark:text-[#c4a8f0]">
            {dashboard.user.initials}
          </div>
          {!isCollapsed ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#171b26] dark:text-[#e8e0f5]">
                {dashboard.user.name}
              </p>
              <p className="truncate text-sm text-[#667085] dark:text-[#8a6fa8]">
                {dashboard.user.email}
              </p>
            </div>
          ) : null}
        </div>

        {/* Sign out */}
        <form action={signOutAction}>
          <button
            className={cn(
              'flex h-12 w-full items-center justify-center rounded-full border text-sm font-semibold transition',
              'border-[#dcc8ff] bg-white/62 text-[#667085] hover:bg-white',
              'dark:border-[#3a2f4a] dark:bg-[#1e1529]/80 dark:text-[#8a6fa8] dark:hover:bg-[#2a1f3d] dark:hover:text-[#c4a8f0]',
              !isCollapsed && 'gap-2',
            )}
            title={isCollapsed ? 'Sign out' : undefined}
          >
            {isCollapsed ? <LogOut className="h-5 w-5" /> : 'Sign Out'}
          </button>
        </form>
      </div>
    </aside>
  )
}

const SAGE_TEMPLATE_STORAGE_KEY = 'sage-show-template-questions'

function formatSessionTimestamp(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'Just now'
  }

  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMinutes = Math.floor(diffMs / 60000)

  if (diffMinutes < 1) return 'Just now'
  if (diffMinutes < 60) return `${diffMinutes}m ago`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}h ago`

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

const assistantMarkdownClassName = cn(
  'prose prose-sm max-w-none',
  'prose-headings:font-semibold prose-headings:text-gray-800',
  'prose-ul:my-2 prose-li:my-0.5',
  'prose-strong:text-gray-900',
  'prose-p:my-0 prose-p:leading-relaxed',
  'dark:prose-invert dark:prose-headings:text-[#e8e0f5] dark:prose-strong:text-[#f3eefb]',
)

// ─── Assistant Panel ──────────────────────────────────────────────────────────

function AssistantPanel({
  assistant,
  calendarEntries,
  workspaceId,
}: {
  assistant: DashboardSnapshot['assistant']
  calendarEntries: DashboardSnapshot['calendar']['entries']
  workspaceId: string
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [draftMessage, setDraftMessage] = useState('')
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [isSessionsReady, setIsSessionsReady] = useState(false)
  const [showSessionSidebar, setShowSessionSidebar] = useState(true)
  const [isSending, startSending] = useTransition()
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null)
  const [showTemplateQuestions, setShowTemplateQuestions] = useState(true)

  const activeSession =
    sessions.find((session) => session.id === activeSessionId) ??
    (sessions[0] ?? null)
  const messages = activeSession?.messages ?? []

  const templateQuestions = [
    'Suggest content pillars according to my niche',
    'Suggest better hooks for my next post',
    'What should I post this week?',
    'How can I improve my content calendar?',
  ]

  useEffect(() => {
    const stored = window.localStorage.getItem(SAGE_TEMPLATE_STORAGE_KEY)
    if (stored === 'false') {
      setShowTemplateQuestions(false)
    }
  }, [])

  useEffect(() => {
    if (!isOpen || isSessionsReady) {
      return
    }

    let cancelled = false

    async function hydrateSessions() {
      const localStore = readChatStore(workspaceId)
      const remote = await listChatSessionsAction()

      if (cancelled) {
        return
      }

      if (remote.persisted && remote.sessions.length) {
        const loadedSessions = (
          await Promise.all(
            remote.sessions.map(async (summary) => {
              const result = await loadChatSessionAction(summary.id)
              return result.session
            }),
          )
        ).filter((session): session is ChatSession => Boolean(session))

        if (loadedSessions.length) {
          const sortedSessions = sortSessionsByUpdatedAt(loadedSessions)
          const nextActiveId =
            localStore.activeSessionId &&
            sortedSessions.some((session) => session.id === localStore.activeSessionId)
              ? localStore.activeSessionId
              : sortedSessions[0].id

          setSessions(sortedSessions)
          setActiveSessionId(nextActiveId)
          writeChatStore(workspaceId, {
            sessions: sortedSessions,
            activeSessionId: nextActiveId,
          })
          setIsSessionsReady(true)
          return
        }
      }

      if (localStore.sessions.length) {
        const sortedSessions = sortSessionsByUpdatedAt(localStore.sessions)
        const nextActiveId =
          localStore.activeSessionId &&
          sortedSessions.some((session) => session.id === localStore.activeSessionId)
            ? localStore.activeSessionId
            : sortedSessions[0].id

        setSessions(sortedSessions)
        setActiveSessionId(nextActiveId)
        setIsSessionsReady(true)
        return
      }

      const initialSession = createNewChatSession(assistant.message)
      setSessions([initialSession])
      setActiveSessionId(initialSession.id)
      writeChatStore(workspaceId, {
        sessions: [initialSession],
        activeSessionId: initialSession.id,
      })
      setIsSessionsReady(true)
    }

    void hydrateSessions()

    return () => {
      cancelled = true
    }
  }, [assistant.message, isOpen, isSessionsReady, workspaceId])

  function persistSessions(nextSessions: ChatSession[], nextActiveId: string | null) {
    const sortedSessions = sortSessionsByUpdatedAt(nextSessions)
    writeChatStore(workspaceId, {
      sessions: sortedSessions,
      activeSessionId: nextActiveId,
    })

    const active = sortedSessions.find((session) => session.id === nextActiveId)
    if (!active) {
      return
    }

    void saveChatSessionAction(active).then((result) => {
      if (!result.session) {
        return
      }

      setSessions((current) => {
        const remapped = sortSessionsByUpdatedAt(
          current.map((session) =>
            session.id === active.id ? result.session! : session,
          ),
        )
        writeChatStore(workspaceId, {
          sessions: remapped,
          activeSessionId: nextActiveId === active.id ? result.session!.id : nextActiveId,
        })
        return remapped
      })

      if (nextActiveId === active.id && result.session.id !== active.id) {
        setActiveSessionId(result.session.id)
      }
    })
  }

  function updateActiveSessionMessages(
    updater: (currentMessages: ChatMessage[]) => ChatMessage[],
  ) {
    if (!activeSessionId) {
      return
    }

    setSessions((current) => {
      const nextSessions = current.map((session) => {
        if (session.id !== activeSessionId) {
          return session
        }

        const nextMessages = updater(session.messages)
        return {
          ...session,
          messages: nextMessages,
          title: deriveSessionTitle(nextMessages),
          updatedAt: new Date().toISOString(),
        }
      })

      const sortedSessions = sortSessionsByUpdatedAt(nextSessions)
      persistSessions(sortedSessions, activeSessionId)
      return sortedSessions
    })
  }

  function handleNewChat() {
    const nextSession = createNewChatSession(assistant.message)
    const nextSessions = sortSessionsByUpdatedAt([nextSession, ...sessions])
    setSessions(nextSessions)
    setActiveSessionId(nextSession.id)
    persistSessions(nextSessions, nextSession.id)
    setEditingMessageId(null)
    setDraftMessage('')
  }

  function handleSelectSession(sessionId: string) {
    setActiveSessionId(sessionId)
    writeChatStore(workspaceId, {
      sessions,
      activeSessionId: sessionId,
    })
    setEditingMessageId(null)
  }

  function handleDeleteSession(sessionId: string) {
    void deleteChatSessionAction(sessionId)

    const remainingSessions = sessions.filter((session) => session.id !== sessionId)

    if (!remainingSessions.length) {
      const nextSession = createNewChatSession(assistant.message)
      setSessions([nextSession])
      setActiveSessionId(nextSession.id)
      persistSessions([nextSession], nextSession.id)
      return
    }

    const nextActiveId =
      activeSessionId === sessionId ? remainingSessions[0].id : activeSessionId

    const sortedSessions = sortSessionsByUpdatedAt(remainingSessions)
    setSessions(sortedSessions)
    setActiveSessionId(nextActiveId)
    writeChatStore(workspaceId, {
      sessions: sortedSessions,
      activeSessionId: nextActiveId,
    })
  }

  function setTemplateQuestionsVisible(visible: boolean) {
    setShowTemplateQuestions(visible)
    window.localStorage.setItem(SAGE_TEMPLATE_STORAGE_KEY, String(visible))
  }

  function handleSendMessage() {
    const question = draftMessage.trim()
    if (!question || isSending || !activeSessionId) return

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: question,
    }

    const nextMessages = [...messages, userMessage]
    updateActiveSessionMessages((current) => [...current, userMessage])
    setDraftMessage('')
    if (showTemplateQuestions) {
      setTemplateQuestionsVisible(false)
    }

    startSending(async () => {
      const history = nextMessages.map((message) => ({
        role: message.role === 'user' ? ('user' as const) : ('model' as const),
        text: message.content,
      }))
      const state = await getAssistantChatResponseAction(history, calendarEntries)
      const sageMessage: ChatMessage = {
        id: `sage-${Date.now()}`,
        role: 'assistant',
        content:
          state.message ||
          state.error ||
          'I could not answer that yet. Try asking me about your next post or content pillars.',
      }
      updateActiveSessionMessages((current) => [...current, sageMessage])
    })
  }

  function handleCopyMessage(messageId: string, content: string) {
    void navigator.clipboard.writeText(content).then(() => {
      setCopiedMessageId(messageId)
      window.setTimeout(() => {
        setCopiedMessageId((current) => (current === messageId ? null : current))
      }, 2000)
    })
  }

  function handleStartEdit(messageId: string, content: string) {
    setEditingMessageId(messageId)
    setEditDraft(content)
  }

  function handleSaveEdit(messageId: string) {
    const trimmed = editDraft.trim()
    if (!trimmed) return

    updateActiveSessionMessages((current) =>
      current.map((message) =>
        message.id === messageId ? { ...message, content: trimmed } : message,
      ),
    )
    setEditingMessageId(null)
    setEditDraft('')
  }

  function handleCancelEdit() {
    setEditingMessageId(null)
    setEditDraft('')
  }

  function handleRegenerateMessage(messageId: string) {
    if (isSending) return

    const messageIndex = messages.findIndex((message) => message.id === messageId)
    if (messageIndex === -1) return

    let hasPrecedingUserMessage = false
    for (let index = messageIndex - 1; index >= 0; index -= 1) {
      if (messages[index].role === 'user') {
        hasPrecedingUserMessage = true
        break
      }
    }
    if (!hasPrecedingUserMessage) return

    const historyMessages = messages.slice(0, messageIndex)

    startSending(async () => {
      const history = historyMessages.map((message) => ({
        role: message.role === 'user' ? ('user' as const) : ('model' as const),
        text: message.content,
      }))
      const state = await getAssistantChatResponseAction(history, calendarEntries)
      const sageMessage = {
        id: `sage-${Date.now()}`,
        role: 'assistant' as const,
        content:
          state.message ||
          state.error ||
          'I could not answer that yet. Try asking me about your next post or content pillars.',
      }
      updateActiveSessionMessages((current) => {
        const index = current.findIndex((message) => message.id === messageId)
        if (index === -1) return current
        return [...current.slice(0, index), sageMessage]
      })
    })
  }

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
      {isOpen ? (
        <section
          className={cn(
            'flex h-[min(760px,calc(100vh-2rem))] w-[min(calc(100vw-2rem),760px)] overflow-hidden rounded-[30px] border shadow-[0_24px_70px_rgba(76,45,126,0.22)]',
            'border-[#ead7ff] bg-white',
            'dark:border-[#3a2f4a] dark:bg-[#130d1e] dark:shadow-[0_24px_70px_rgba(0,0,0,0.5)]',
          )}
        >
          {showSessionSidebar ? (
            <aside
              className={cn(
                'flex w-[196px] shrink-0 flex-col border-r px-3 py-4',
                'border-[#ead7ff] bg-[#faf7ff]',
                'dark:border-[#3a2f4a] dark:bg-[#17101f]',
              )}
            >
              <button
                type="button"
                onClick={handleNewChat}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-black px-3 text-sm font-semibold text-white transition hover:bg-[#302839] dark:bg-[#c4a8f0] dark:text-[#0f0b17] dark:hover:bg-[#e0d0ff]"
              >
                <Plus className="h-4 w-4" />
                New chat
              </button>

              <p className="mt-4 px-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8b8b8b] dark:text-[#6b5f80]">
                History
              </p>

              <div className="mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
                {!isSessionsReady ? (
                  <p className="px-2 py-2 text-sm text-[#8b8b8b] dark:text-[#6b5f80]">Loading chats...</p>
                ) : (
                  sessions.map((session) => {
                    const isActive = session.id === activeSessionId

                    return (
                      <div
                        key={session.id}
                        className={cn(
                          'group flex items-start gap-1 rounded-[16px] px-2 py-2 transition',
                          isActive
                            ? 'bg-[#ead7ff] dark:bg-[#2a1f3d]'
                            : 'hover:bg-[#f2e9ff] dark:hover:bg-[#1e1529]',
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectSession(session.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-2">
                            <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[#8a51e8] dark:text-[#c4a8f0]" />
                            <p className="truncate text-sm font-medium text-[#302839] dark:text-[#e8e0f5]">
                              {session.title}
                            </p>
                          </div>
                          <p className="mt-1 pl-5 text-[11px] text-[#8b8b8b] dark:text-[#6b5f80]">
                            {formatSessionTimestamp(session.updatedAt)}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSession(session.id)}
                          title="Delete chat"
                          aria-label={`Delete ${session.title}`}
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#8f96ab] opacity-0 transition hover:bg-white hover:text-[#d14343] group-hover:opacity-100 focus:opacity-100 dark:text-[#6b5f80] dark:hover:bg-[#3a2f4a] dark:hover:text-[#f2a3a3]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )
                  })
                )}
              </div>
            </aside>
          ) : null}

        <div className="flex min-w-0 flex-1 flex-col p-6 min-h-0 overflow-hidden">
          {/* Header */}
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowSessionSidebar((current) => !current)}
                  title={showSessionSidebar ? 'Hide chat history' : 'Show chat history'}
                  aria-label={showSessionSidebar ? 'Hide chat history' : 'Show chat history'}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#7a7487] hover:bg-[#f7f1ff] hover:text-[#111318] dark:text-[#6b5f80] dark:hover:bg-[#2a1f3d] dark:hover:text-[#c4a8f0]"
                >
                  {showSessionSidebar ? (
                    <PanelLeftClose className="h-4 w-4" />
                  ) : (
                    <PanelLeftOpen className="h-4 w-4" />
                  )}
                </button>
                <h3 className="truncate text-4xl font-semibold tracking-[-0.03em] text-black dark:text-[#e8e0f5]">
                  {assistant.name}
                </h3>
                <span className="rounded-2xl bg-[#f2e2ff] px-3 py-1 text-lg font-semibold text-[#9d62f0] dark:bg-[#2a1f3d] dark:text-[#c4a8f0]">
                  AI
                </span>
              </div>
              <p className="mt-1 truncate pl-11 text-lg text-[#8b8b8b] dark:text-[#6b5f80]">
                {activeSession?.title ?? 'Your assistant'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Collapse AI assistant"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#7a7487] hover:bg-[#f7f1ff] hover:text-[#111318] dark:text-[#6b5f80] dark:hover:bg-[#2a1f3d] dark:hover:text-[#c4a8f0]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="mt-6 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
            {!isSessionsReady ? (
              <div className="rounded-[20px] bg-[#f7efff] px-4 py-3 text-sm text-[#8a51e8] dark:bg-[#2a1f3d] dark:text-[#c4a8f0]">
                Loading conversation...
              </div>
            ) : null}
            {messages.map((message, messageIndex) => {
              const isAssistant = message.role === 'assistant'
              const isEditing = editingMessageId === message.id
              const canRegenerate =
                isAssistant &&
                messages.slice(0, messageIndex).some((entry) => entry.role === 'user')

              return (
                <div
                  key={message.id}
                  className={cn(
                    'max-w-[88%]',
                    message.role === 'user' && 'ml-auto',
                    isAssistant && 'group',
                  )}
                >
                  <div
                    className={cn(
                      'rounded-[20px] px-4 py-3 text-sm leading-6',
                      isAssistant
                        ? 'bg-[#f7efff] text-[#302839] dark:bg-[#2a1f3d] dark:text-[#e8e0f5]'
                        : 'bg-black text-white dark:bg-[#c4a8f0] dark:text-[#0f0b17]',
                    )}
                  >
                    {isEditing ? (
                      <textarea
                        value={editDraft}
                        onChange={(event) => setEditDraft(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Escape') {
                            event.preventDefault()
                            handleCancelEdit()
                          }
                          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                            event.preventDefault()
                            handleSaveEdit(message.id)
                          }
                        }}
                        className="min-h-[80px] w-full resize-y bg-transparent text-sm leading-6 outline-none"
                        autoFocus
                      />
                    ) : isAssistant ? (
                      <div className={assistantMarkdownClassName}>
                        <ReactMarkdown>{message.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-line">{message.content}</p>
                    )}
                  </div>

                  {isAssistant ? (
                    <div
                      className={cn(
                        'mt-1.5 flex items-center gap-0.5 transition',
                        isEditing ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100',
                      )}
                    >
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(message.id)}
                            disabled={!editDraft.trim()}
                            title="Save edit"
                            aria-label="Save edit"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#8a51e8] transition hover:bg-[#ead7ff] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#c4a8f0] dark:hover:bg-[#3a2f4a]"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={handleCancelEdit}
                            title="Cancel edit"
                            aria-label="Cancel edit"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#8f96ab] transition hover:bg-[#ead7ff] hover:text-[#302839] dark:text-[#6b5f80] dark:hover:bg-[#3a2f4a] dark:hover:text-[#c4a8f0]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleRegenerateMessage(message.id)}
                            disabled={!canRegenerate || isSending}
                            title="Regenerate response"
                            aria-label="Regenerate response"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#8f96ab] transition hover:bg-[#ead7ff] hover:text-[#8a51e8] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#6b5f80] dark:hover:bg-[#3a2f4a] dark:hover:text-[#c4a8f0]"
                          >
                            <RefreshCw className={cn('h-3.5 w-3.5', isSending && 'animate-spin')} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartEdit(message.id, message.content)}
                            title="Edit message"
                            aria-label="Edit message"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#8f96ab] transition hover:bg-[#ead7ff] hover:text-[#8a51e8] dark:text-[#6b5f80] dark:hover:bg-[#3a2f4a] dark:hover:text-[#c4a8f0]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(message.id, message.content)}
                            title={copiedMessageId === message.id ? 'Copied' : 'Copy response'}
                            aria-label={copiedMessageId === message.id ? 'Copied' : 'Copy response'}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#8f96ab] transition hover:bg-[#ead7ff] hover:text-[#8a51e8] dark:text-[#6b5f80] dark:hover:bg-[#3a2f4a] dark:hover:text-[#c4a8f0]"
                          >
                            {copiedMessageId === message.id ? (
                              <Check className="h-3.5 w-3.5 text-[#8a51e8] dark:text-[#c4a8f0]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </>
                      )}
                    </div>
                  ) : null}
                </div>
              )
            })}
            {isSending ? (
              <div className="w-fit rounded-[20px] bg-[#f7efff] px-4 py-3 text-sm text-[#8a51e8] dark:bg-[#2a1f3d] dark:text-[#c4a8f0]">
                Sage is thinking...
              </div>
            ) : null}
          </div>

          {/* Template questions */}
          {showTemplateQuestions ? (
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8b8b8b] dark:text-[#6b5f80]">
                  Suggested prompts
                </p>
                <button
                  type="button"
                  onClick={() => setTemplateQuestionsVisible(false)}
                  title="Hide suggested prompts"
                  aria-label="Hide suggested prompts"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#8b8b8b] transition hover:bg-[#f7f1ff] hover:text-[#111318] dark:text-[#6b5f80] dark:hover:bg-[#2a1f3d] dark:hover:text-[#c4a8f0]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {templateQuestions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => setDraftMessage(question)}
                    className="min-h-[64px] rounded-[18px] px-4 py-3 text-left text-sm font-medium leading-5 transition bg-[#f2e9ff] text-black hover:bg-[#ead7ff] dark:bg-[#1e1529] dark:text-[#c4a8f0] dark:hover:bg-[#2a1f3d]"
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setTemplateQuestionsVisible(true)}
              className="mt-5 text-left text-sm font-medium text-[#8a51e8] transition hover:text-[#6f42ff] dark:text-[#c4a8f0] dark:hover:text-[#e0d0ff]"
            >
              Show suggested prompts
            </button>
          )}

          {/* Input */}
          <form
            className={cn(
              'mt-5 flex items-center gap-3 rounded-[22px] border px-4 py-3',
              'border-[#dcc8ff]',
              'dark:border-[#3a2f4a]',
            )}
            onSubmit={(e) => {
              e.preventDefault()
              handleSendMessage()
            }}
          >
            <input
              value={draftMessage}
              onChange={(e) => setDraftMessage(e.target.value)}
              placeholder="Ask me anything..."
              className="min-w-0 flex-1 bg-transparent text-base text-[#111318] outline-none placeholder:text-[#8b8b8b] dark:text-[#e8e0f5] dark:placeholder:text-[#4a3f5c]"
            />
            <button
              type="submit"
              disabled={!draftMessage.trim() || isSending}
              aria-label="Send message to Sage"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#8b8b8b] hover:bg-[#f7efff] hover:text-[#8a51e8] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#6b5f80] dark:hover:bg-[#2a1f3d] dark:hover:text-[#c4a8f0]"
            >
              <SendHorizonal className="h-7 w-7" />
            </button>
          </form>
          </div>
        </section>
      ) : null}

      {/* FAB */}
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-label={isOpen ? 'Collapse AI assistant' : 'Expand AI assistant'}
        className="inline-flex h-16 w-16 items-center justify-center rounded-full border shadow-[0_18px_40px_rgba(76,45,126,0.24)] transition hover:bg-[#e5ccff] border-[#9d62f0] bg-[#d9b9ff] text-[#8a51e8] dark:border-[#6a3fa8] dark:bg-[#3a2054] dark:text-[#c4a8f0] dark:hover:bg-[#4a2a6a]"
      >
        {isOpen ? <ChevronRight className="h-7 w-7" /> : <Bot className="h-7 w-7" />}
      </button>
    </div>
  )
}

// ─── Dashboard Shell ──────────────────────────────────────────────────────────

export default function DashboardShell({ dashboard }: { dashboard: DashboardSnapshot }) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const pathname = usePathname()
  const firstName = dashboard.user.name.split(' ')[0] ?? dashboard.user.name

  return (
    <main className="min-h-screen bg-white text-[#111827] dark:bg-[#0f0b17] dark:text-[#e8e0f5]">
      <div className="flex min-h-screen gap-5 p-5">
        <Sidebar
          dashboard={dashboard}
          isCollapsed={isSidebarCollapsed}
          onToggle={() => setIsSidebarCollapsed((current) => !current)}
          pathname={pathname}
        />

        <section className="flex min-w-0 flex-1 flex-col px-1 py-4 lg:px-6 lg:py-8">
          {/* Page header */}
          <div className="mb-7 flex shrink-0 items-start justify-between gap-4">
            <div>
              {/* Mobile sidebar toggle */}
              <button
                type="button"
                onClick={() => setIsSidebarCollapsed((current) => !current)}
                className={cn(
                  'mb-5 inline-flex h-11 w-11 items-center justify-center rounded-full shadow-[0_12px_30px_rgba(76,45,126,0.14)] transition hover:text-[#111318] lg:hidden',
                  'bg-white/76 text-[#6d6678] hover:bg-white',
                  'dark:bg-[#1a1325]/80 dark:text-[#a590c4] dark:hover:bg-[#2a1f3d] dark:hover:text-white',
                )}
                aria-label={isSidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'}
              >
                {isSidebarCollapsed ? (
                  <PanelLeftOpen className="h-5 w-5" />
                ) : (
                  <PanelLeftClose className="h-5 w-5" />
                )}
              </button>

              <h1 className="text-[2.6rem] font-semibold leading-none tracking-[-0.04em] text-black sm:text-[3.8rem] dark:text-[#e8e0f5]">
                Good morning, {firstName}!
              </h1>
              <p className="mt-5 max-w-2xl text-lg text-[#3f3552] dark:text-[#8a6fa8]">
                Let&apos;s plan smart, create effortlessly, and grow your brand.
              </p>
            </div>
          </div>

          <CalendarGrid
            calendar={dashboard.calendar}
            contentPillars={dashboard.contentPillars}
            hasNotionIntegration={dashboard.hasNotionIntegration}
            hasGoogleCalendarIntegration={dashboard.hasGoogleCalendarIntegration}
            className="min-h-[720px] flex-1"
          />
        </section>

        <AssistantPanel
          assistant={dashboard.assistant}
          calendarEntries={dashboard.calendar.entries}
          workspaceId={dashboard.workspace.id}
        />
      </div>
    </main>
  )
}
