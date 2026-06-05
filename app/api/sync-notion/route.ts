import { NextResponse } from 'next/server'
import { getAuthSession, getOnboardingProfile } from '@/lib/auth/session'
import {
  getWorkspaceId,
  getNotionIntegration,
  getSavedCalendarEntries,
  recordCalendarSync,
} from '@/lib/dashboard/repository'
import { syncCalendarEntryToNotion } from '@/lib/integrations/notion'

export async function POST() {
  try {
    const session = await getAuthSession()
    const profile = await getOnboardingProfile()

    if (!session || !profile) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const workspaceId = getWorkspaceId(session, profile)
    const integration = await getNotionIntegration(workspaceId)

    if (!integration) {
      return NextResponse.json(
        { error: 'Notion integration not configured' },
        { status: 400 }
      )
    }

    const entries = await getSavedCalendarEntries(workspaceId)
    const synced = []

    for (const entry of entries) {
      try {
        const notionPageId = await syncCalendarEntryToNotion(
          {
            accessToken: integration.access_token,
            databaseId: integration.notion_database_id,
            workspaceId,
          },
          entry,
        )

        // Extract numeric ID if it's in the format "saved-post-123"
        const numericIdMatch = entry.id.match(/^saved-post-(\d+)$/)
        if (numericIdMatch) {
          await recordCalendarSync(
            parseInt(numericIdMatch[1]),
            'notion',
            notionPageId,
          )
        }

        synced.push(entry.id)
      } catch (error) {
        console.error(`Failed to sync ${entry.id}:`, error)
      }
    }

    return NextResponse.json({ success: true, syncedCount: synced.length })
  } catch (error) {
    console.error('Sync error:', error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Sync failed',
      },
      { status: 500 }
    )
  }
}
