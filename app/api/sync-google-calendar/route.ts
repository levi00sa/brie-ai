// route.ts

import { NextResponse } from 'next/server'
import { getAuthSession, getOnboardingProfile } from '@/lib/auth/session'
import { getGoogleCalendarIntegration, getWorkspaceId } from '@/lib/dashboard/repository'
import type { CalendarEntry } from '@/lib/dashboard/types'

async function createGoogleCalendarEvent(
  calendarId: string,
  accessToken: string,
  entry: CalendarEntry,
) {
  const event = {
    summary: entry.title,
    description: `${entry.hook}\n\n${entry.caption}${entry.hashtags.length > 0 ? '\n\n' + entry.hashtags.join(' ') : ''}`,
    start: {
      dateTime: entry.scheduledAt,
      timeZone: 'UTC',
    },
    end: {
      dateTime: new Date(new Date(entry.scheduledAt).getTime() + 3600000).toISOString(), // 1 hour duration
      timeZone: 'UTC',
    },
    extendedProperties: {
      private: {
        platform: entry.platform,
        format: entry.format,
        pillar: entry.pillar,
        status: entry.status,
      },
    },
  }

  const response = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(event),
    }
  )

  if (!response.ok) {
    throw new Error(`Failed to create calendar event: ${response.statusText}`)
  }

  return response.json()
}

async function handleGoogleCalendarExport(
  session: Awaited<ReturnType<typeof getAuthSession>>,
  profile: Awaited<ReturnType<typeof getOnboardingProfile>>,
  entries: CalendarEntry[],
) {
  if (!session || !profile) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  try {
    // Get saved Google Calendar integration
    const workspaceId = getWorkspaceId(session, profile)
    const integration = await getGoogleCalendarIntegration(workspaceId)

    if (!integration) {
      return NextResponse.json({ error: 'Google Calendar not connected' }, { status: 401 })
    }

    const accessToken = integration.access_token
    const calendarId = 'primary'

    // Create events in Google Calendar
    let syncedCount = 0
    const errors: string[] = []

    for (const entry of entries) {
      try {
        await createGoogleCalendarEvent(calendarId, accessToken, entry)
        syncedCount++
      } catch (error) {
        errors.push(`Failed to create "${entry.title}": ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    if (errors.length > 0) {
      console.warn('Some Google Calendar events failed to sync:', errors)
    }

    return NextResponse.json({ success: true, syncedCount, errors: errors.length > 0 ? errors : undefined })
  } catch (error) {
    console.error('Error exporting to Google Calendar:', error)
    return NextResponse.json({ error: 'Failed to export to Google Calendar' }, { status: 500 })
  }
}

export async function GET() {
  try {
    const session = await getAuthSession()
    const profile = await getOnboardingProfile()

    if (!session || !profile) {
      return NextResponse.json({ connected: false }, { status: 401 })
    }

    const workspaceId = getWorkspaceId(session, profile)
    const integration = await getGoogleCalendarIntegration(workspaceId)

    return NextResponse.json({ connected: !!integration })
  } catch (error) {
    console.error('Error checking Google Calendar integration:', error)
    return NextResponse.json({ connected: false }, { status: 500 })
  }
}

// Handle POST requests from export button
export async function POST(request: Request) {
  try {
    const session = await getAuthSession()
    const profile = await getOnboardingProfile()

    const { entries } = await request.json() as { entries?: CalendarEntry[] }

    if (!entries || entries.length === 0) {
      return NextResponse.json({ error: 'No entries to export' }, { status: 400 })
    }

    return handleGoogleCalendarExport(session, profile, entries)
  } catch (error) {
    console.error('Error exporting to Google Calendar:', error)
    return NextResponse.json({ error: 'Failed to export to Google Calendar' }, { status: 500 })
  }
}
