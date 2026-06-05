// ChatAI.tsx

'use client'

import { useState, useEffect, useRef } from 'react'
import { Send, X, Sparkles, Pencil, RotateCcw, Check, Copy} from 'lucide-react'
import ReactMarkdown from 'react-markdown'

import { getAssistantChatResponseAction } from '@/app/actions'
import type { CalendarEntry } from '@/lib/dashboard/types'

type Message = {
  id: string
  role: 'model' | 'user'
  text: string
  isLoading?: boolean
}

type ChatAIProps = {
  onClose?: () => void
  profile?: {
    brandName?: string
    niche?: string
    audience?: string
    goal?: string
    pillars?: string[]
    platforms?: string[]
    postCount?: number
  }
  calendarEntries?: CalendarEntry[]
}

const QUICK_ACTIONS = [
  'Suggest content pillars according to my niche',
  'Suggest better hooks for my next post',
  'What should I post this week?',
  'How can I improve my content calendar?',
]

function MessageActions({
  message,
  onRegenerate,
  onEdit,
}: {
  message: Message
  onRegenerate: () => void
  onEdit: () => void
}) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(message.text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="mt-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
      <button
        type="button"
        onClick={onRegenerate}
        title="Regenerate"
        className="flex h-6 w-6 items-center justify-center rounded-md text-white/30 transition-colors hover:bg-white/8 hover:text-white/70"
      >
        <RotateCcw className="h-3 w-3" />
      </button>
      <button
        type="button"
        onClick={onEdit}
        title="Edit"
        className="flex h-6 w-6 items-center justify-center rounded-md text-white/30 transition-colors hover:bg-white/8 hover:text-white/70"
      >
        <Pencil className="h-3 w-3" />
      </button>
      <button
        type="button"
        onClick={handleCopy}
        title="Copy"
        className="flex h-6 w-6 items-center justify-center rounded-md text-white/30 transition-colors hover:bg-white/8 hover:text-white/70"
      >
        {copied ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
      </button>
    </div>
  )
}

export default function ChatAI({ onClose, profile, calendarEntries = [] }: ChatAIProps) {
  const welcomeText =
    profile?.postCount != null
      ? `You have ${profile.postCount} upcoming posts${profile.niche ? ` for ${profile.niche}` : ''}. Want ideas that support "${profile.goal || 'your content goal'}"?`
      : `Hey! I'm Sage, your content strategist. Ask me anything about your content strategy, or pick a quick action below.`

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      text: welcomeText,
    },
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage(text: string) {
    if (!text.trim() || isLoading) return

    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', text: text.trim() }
    const loadingMsg: Message = { id: 'loading', role: 'model', text: '', isLoading: true }

    setMessages((prev) => [...prev, userMsg, loadingMsg])
    setInput('')
    setIsLoading(true)

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }

    const history = [...messages, userMsg]
      .filter((m) => !m.isLoading)
      .map((m) => ({
        role: m.role,
        text: m.text,
      }))

    try {
      const state = await getAssistantChatResponseAction(history, calendarEntries)

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== 'loading'),
        {
          id: crypto.randomUUID(),
          role: 'model',
          text:
            state.message ||
            state.error ||
            "Sorry, I couldn't connect right now. Check your API key or try again in a moment.",
        },
      ])
    } catch {
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== 'loading'),
        {
          id: crypto.randomUUID(),
          role: 'model',
          text: "Sorry, I couldn't connect right now. Check your API key or try again in a moment.",
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  async function regenerateLastResponse() {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')
    if (!lastUserMsg) return
    // Remove last model response and resend
    setMessages((prev) => {
      const lastModelIdx = [...prev].reverse().findIndex((m) => m.role === 'model' && !m.isLoading)
      if (lastModelIdx === -1) return prev
      const actualIdx = prev.length - 1 - lastModelIdx
      return prev.slice(0, actualIdx)
    })
    await sendMessage(lastUserMsg.text)
  }

  function handleEditMessage(msg: Message) {
    setInput(msg.text)
    textareaRef.current?.focus()
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  const showQuickActions = messages.length <= 2

  return (
    // full panel container
    <div className="flex h-full flex-col bg-[#15101f] text-white"> 
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#6f42ff]">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="text-[15px] font-semibold leading-none text-white">Sage</p>
            <p className="mt-1 text-xs text-white/40">Your assistant</p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/40 transition-colors hover:bg-white/8 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-5 space-y-3">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                msg.role === 'user'
                  ? 'bg-[#6f42ff]/20 text-white/90'
                  : 'bg-[#1e1630] text-white/85'
              }`}
            >
              {msg.isLoading ? (
                <div className="flex items-center gap-1.5 py-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#6f42ff]" style={{ animationDelay: '0ms' }} />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#6f42ff]" style={{ animationDelay: '150ms' }} />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#6f42ff]" style={{ animationDelay: '300ms' }} />
                </div>
              ) : msg.role === 'model' ? (
                <div className="prose prose-sm prose-invert max-w-none
                  prose-p:leading-relaxed prose-p:my-1
                  prose-headings:font-semibold prose-headings:text-white
                  prose-ul:my-2 prose-ol:my-2
                  prose-li:my-0.5 prose-li:text-white/85
                  prose-strong:text-white prose-strong:font-semibold
                  prose-code:bg-white/10 prose-code:px-1 prose-code:rounded prose-code:text-xs
                  prose-blockquote:border-[#6f42ff] prose-blockquote:text-white/60">
                  <ReactMarkdown>{msg.text}</ReactMarkdown>
                </div>
              ) : (
                <p className="whitespace-pre-wrap">{msg.text}</p>
              )}
            </div>

            {/* Action icons — only on model messages */}
            {msg.role === 'model' && !msg.isLoading && (
              <MessageActions
                message={msg}
                onRegenerate={regenerateLastResponse}
                onEdit={() => handleEditMessage(msg)}
              />
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Quick actions */}
      {showQuickActions && (
        <div className="grid grid-cols-2 gap-2 px-4 pb-3">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={action}
              type="button"
              onClick={() => sendMessage(action)}
              disabled={isLoading}
              className="rounded-xl border border-white/10 bg-[#1e1630] px-3 py-3 text-left text-[13px] font-medium leading-snug text-[#8b7fbc] transition-colors hover:border-[#6f42ff]/40 hover:bg-[#261f35] hover:text-white disabled:opacity-50"
            >
              {action}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="border-t border-white/8 px-4 py-3">
        <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-[#1e1630] px-4 py-2">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              e.target.style.height = 'auto'
              e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ask me anything..."
            disabled={isLoading}
            className="flex-1 resize-none bg-transparent text-sm text-white/85 placeholder-white/25 outline-none disabled:opacity-50"
            style={{ minHeight: '24px' }}
          />
          <button
            type="button"
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || isLoading}
            className="mb-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[#6f42ff] text-white transition-all hover:bg-[#5a32e0] disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
