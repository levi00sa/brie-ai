'use client'

import { useEffect, useState } from 'react'
import { CheckCircle, AlertCircle, Puzzle, X } from 'lucide-react'

type Notification = {
  type: 'success' | 'error'
  message: string
}

export function NotionIntegrationCard({ isConnected }: { isConnected: boolean }) {
  const [notification, setNotification] = useState<Notification | null>(() =>
    getNotionOAuthNotification(),
  )
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!notification) {
      return
    }

    if (notification.type === 'success') {
      document.cookie = 'notion_oauth_success=; path=/; max-age=0'
    } else {
      document.cookie = 'notion_oauth_error=; path=/; max-age=0'
    }

    const timer = setTimeout(() => setNotification(null), 5000)
    return () => clearTimeout(timer)
  }, [notification])

  const handleConnect = () => {
    // Redirect to Notion OAuth - use the exact redirect_uri registered in Notion
    const clientId = process.env.NEXT_PUBLIC_NOTION_CLIENT_ID
    if (!clientId) {
      setNotification({
        type: 'error',
        message: 'Notion client ID is not configured.',
      })
      return
    }

    const redirectUri = process.env.NEXT_PUBLIC_NOTION_REDIRECT_URI || `${window.location.origin}/api/auth/notion/callback`
    const state = Math.random().toString(36).substring(7)
    
    // Store state in a cookie so server can verify it after redirect
    document.cookie = `notion_oauth_state=${state}; path=/; max-age=600; SameSite=Lax`
    
    const notionAuthUrl = new URL('https://api.notion.com/v1/oauth/authorize')
    notionAuthUrl.searchParams.set('client_id', clientId || '')
    notionAuthUrl.searchParams.set('redirect_uri', redirectUri)
    notionAuthUrl.searchParams.set('response_type', 'code')
    notionAuthUrl.searchParams.set('owner', 'user')
    notionAuthUrl.searchParams.set('state', state)
    
    window.location.href = notionAuthUrl.toString()
  }

  const handleSync = async () => {
    setIsLoading(true)

    try {
      const response = await fetch('/api/sync-notion', { method: 'POST' })
      const result = await response.json() as {
        syncedCount?: number
        error?: string
      }

      if (!response.ok) {
        throw new Error(result.error || 'Unable to sync calendar to Notion')
      }

      setNotification({
        type: 'success',
        message: `Synced ${result.syncedCount} calendar entries to Notion!`,
      })
    } catch (error) {
      setNotification({
        type: 'error',
        message: `Failed to sync: ${error instanceof Error ? error.message : 'Unknown error'}`,
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section className="rounded-[28px] border border-[#e9eaf1] bg-white p-5 shadow-[0_14px_32px_rgba(15,23,42,0.04)]">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f2ebff] text-[#6a45e6]">
        <Puzzle className="h-6 w-6" />
      </div>
      <h3 className="text-lg font-semibold text-[#171b26]">Notion Integration</h3>
      <p className="mt-2 text-sm text-[#667085]">
        {isConnected
          ? 'Your calendar is synced to Notion'
          : 'Connect your Notion workspace to auto-sync your content calendar'}
      </p>
      <button
        type="button"
        onClick={isConnected ? handleSync : handleConnect}
        disabled={isLoading}
        className="mt-6 rounded-2xl bg-[#6a45e6] px-6 py-3 text-sm font-medium text-white hover:bg-[#5a38d6] disabled:opacity-50"
      >
        {isLoading ? 'Syncing...' : isConnected ? 'Sync Now' : 'Connect Notion'}
      </button>

      {notification && (
        <div
          className={`mt-4 flex items-start gap-3 rounded-[16px] p-4 ${
            notification.type === 'success'
              ? 'bg-[#ecfdf5] border border-[#d1fae5]'
              : 'bg-[#fef2f2] border border-[#fee2e2]'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle className="h-5 w-5 shrink-0 text-[#10b981] mt-0.5" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0 text-[#ef4444] mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <p
              className={`text-sm font-medium ${
                notification.type === 'success' ? 'text-[#065f46]' : 'text-[#7f1d1d]'
              }`}
            >
              {notification.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="shrink-0 text-[#9ca3af] hover:text-[#6b7280]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </section>
  )
}

function getNotionOAuthNotification(): Notification | null {
  if (typeof document === 'undefined') {
    return null
  }

  const success = getCookie('notion_oauth_success')
  const error = getCookie('notion_oauth_error')

  if (success) {
    return {
      type: 'success',
      message: 'Successfully connected to Notion. You can now sync your calendar.',
    }
  }

  if (error) {
    return {
      type: 'error',
      message: `Connection failed: ${decodeURIComponent(error)}`,
    }
  }

  return null
}

function getCookie(name: string) {
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)

  return parts.length === 2 ? parts[1].split(';')[0] : null
}
