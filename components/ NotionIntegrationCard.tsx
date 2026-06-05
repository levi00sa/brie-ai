'use client'

import { useState } from 'react'
import { Puzzle } from 'lucide-react'
import { connectNotionAction, syncCalendarToNotionAction } from '@/app/actions'

export function NotionIntegrationCard({ isConnected }: { isConnected: boolean }) {
  const [isLoading, setIsLoading] = useState(false)

  const handleConnect = async () => {
    setIsLoading(true)
    try {
      // Trigger Notion OAuth flow
      const result = await connectNotionAction(
        process.env.NEXT_PUBLIC_NOTION_ACCESS_TOKEN || '',
        'Content Calendar',
      )
      alert(`Connected! Database ID: ${result.databaseId}`)
    } catch (error) {
      alert(`Failed to connect: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSync = async () => {
    setIsLoading(true)
    try {
      const result = await syncCalendarToNotionAction()
      alert(`Synced ${result.syncedCount} calendar entries to Notion!`)
    } catch (error) {
      alert(`Failed to sync: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section className="rounded-[28px] border border-[#e9eaf1] bg-white p-5">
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
        onClick={isConnected ? handleSync : handleConnect}
        disabled={isLoading}
        className="mt-6 rounded-2xl bg-[#6a45e6] px-6 py-3 text-sm font-medium text-white hover:bg-[#5a38d6] disabled:opacity-50"
      >
        {isLoading ? 'Processing...' : isConnected ? 'Sync Now' : 'Connect Notion'}
      </button>
    </section>
  )
}