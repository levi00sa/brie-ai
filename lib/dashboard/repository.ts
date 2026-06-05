import type { AuthSession, OnboardingProfile } from '@/lib/auth/session'
import { isSupabaseConfigured, supabaseRequest } from '@/lib/db/supabase'
import type {
  CalendarEntry,
  ChatMessage,
  ChatSession,
  ChatSessionSummary,
  ContentFormat,
  SocialPlatform,
} from './types'

type ProfileRecord = {
  workspace_id: string
  user_email: string
  user_name: string
  brand_name: string
  brand_voice: string | null
  plan_name: string
  niche: string
  audience: string
  goal: string
  pillars: string[]
  platforms: string[]
}

type CalendarEntryRecord = {
  id?: number
  workspace_id: string
  title: string
  hook: string
  script?: string
  caption: string
  format: ContentFormat
  platform: SocialPlatform
  hashtags: string[]
  pillar: string
  scheduled_at: string
  status: CalendarEntry['status']
}

export function getWorkspaceId(session: AuthSession, profile: OnboardingProfile) {
  return `${slugify(session.email)}-${slugify(profile.brandName)}`
}

export async function saveOnboardingProfile(
  session: AuthSession,
  profile: OnboardingProfile,
) {
  if (!isSupabaseConfigured()) {
    return
  }

  const record: ProfileRecord = {
    workspace_id: getWorkspaceId(session, profile),
    user_email: session.email,
    user_name: session.name,
    brand_name: profile.brandName,
    brand_voice: profile.brandVoice || null,
    plan_name: profile.planName,
    niche: profile.niche,
    audience: profile.audience,
    goal: profile.goal,
    pillars: profile.pillars,
    platforms: profile.platforms,
  }

  try {
    await supabaseRequest('/rest/v1/brie_profiles?on_conflict=workspace_id', {
      method: 'POST',
      body: JSON.stringify([record]),
      prefer: 'resolution=merge-duplicates,return=minimal',
    })
  } catch (error) {
    if (!isMissingColumnError(error, 'brand_voice')) {
      throw error
    }

    await supabaseRequest('/rest/v1/brie_profiles?on_conflict=workspace_id', {
      method: 'POST',
      body: JSON.stringify([omitBrandVoice(record)]),
      prefer: 'resolution=merge-duplicates,return=minimal',
    })
  }
}

export async function getSavedCalendarEntries(workspaceId: string) {
  if (!isSupabaseConfigured()) {
    return []
  }

  const rows = await supabaseRequest<CalendarEntryRecord[]>(
    `/rest/v1/brie_calendar_entries?workspace_id=eq.${encodeURIComponent(workspaceId)}&order=scheduled_at.asc&select=id,workspace_id,title,hook,script,caption,format,platform,hashtags,pillar,scheduled_at,status`,
  )

  return rows.map(mapCalendarEntryRecord)
}

export async function replaceSavedCalendarEntries(
  workspaceId: string,
  entries: CalendarEntry[],
) {
  if (!isSupabaseConfigured()) {
    return
  }

  await supabaseRequest(
    `/rest/v1/brie_calendar_entries?workspace_id=eq.${encodeURIComponent(workspaceId)}`,
    {
      method: 'DELETE',
      prefer: 'return=minimal',
    },
  )

  if (!entries.length) {
    return
  }

  const records: CalendarEntryRecord[] = entries.map((entry) => ({
    workspace_id: workspaceId,
    title: entry.title,
    hook: entry.hook,
    script: entry.script,
    caption: entry.caption,
    format: entry.format,
    platform: entry.platform,
    hashtags: entry.hashtags,
    pillar: entry.pillar,
    scheduled_at: entry.scheduledAt,
    status: entry.status,
  }))

  try {
    await supabaseRequest('/rest/v1/brie_calendar_entries', {
      method: 'POST',
      body: JSON.stringify(records),
      prefer: 'return=minimal',
    })
  } catch (error) {
    if (!isMissingColumnError(error, 'script')) {
      throw error
    }

    await supabaseRequest('/rest/v1/brie_calendar_entries', {
      method: 'POST',
      body: JSON.stringify(records.map(omitScript)),
      prefer: 'return=minimal',
    })
  }
}

export async function createSavedCalendarEntry(
  workspaceId: string,
  entry: Omit<CalendarEntry, 'id'>,
) {
  if (!isSupabaseConfigured()) {
    return null
  }

  const record: CalendarEntryRecord = {
    workspace_id: workspaceId,
    title: entry.title,
    hook: entry.hook,
    script: entry.script,
    caption: entry.caption,
    format: entry.format,
    platform: entry.platform,
    hashtags: entry.hashtags,
    pillar: entry.pillar,
    scheduled_at: entry.scheduledAt,
    status: entry.status,
  }

  try {
    const rows = await supabaseRequest<CalendarEntryRecord[]>('/rest/v1/brie_calendar_entries', {
      method: 'POST',
      body: JSON.stringify([record]),
      prefer: 'return=representation',
    })

    return rows[0] ? mapCalendarEntryRecord(rows[0]) : null
  } catch (error) {
    if (!isMissingColumnError(error, 'script')) {
      throw error
    }

    const rows = await supabaseRequest<CalendarEntryRecord[]>('/rest/v1/brie_calendar_entries', {
      method: 'POST',
      body: JSON.stringify([omitScript(record)]),
      prefer: 'return=representation',
    })

    return rows[0] ? mapCalendarEntryRecord(rows[0]) : null
  }
}

export async function updateSavedCalendarEntry(
  entryId: string,
  updates: Pick<CalendarEntry, 'title' | 'hook' | 'script' | 'caption' | 'format' | 'platform' | 'hashtags' | 'pillar' | 'status'>,
) {
  if (!isSupabaseConfigured()) {
    return
  }

  const numericId = getSavedEntryId(entryId)

  if (!numericId) {
    throw new Error('This calendar entry has not been saved yet')
  }

  const record = {
      title: updates.title,
      hook: updates.hook,
      script: updates.script,
      caption: updates.caption,
      format: updates.format,
      platform: updates.platform,
      hashtags: updates.hashtags,
      pillar: updates.pillar,
      status: updates.status,
      updated_at: new Date().toISOString(),
    }

  try {
    await supabaseRequest(`/rest/v1/brie_calendar_entries?id=eq.${numericId}`, {
      method: 'PATCH',
      body: JSON.stringify(record),
      prefer: 'return=minimal',
    })
  } catch (error) {
    if (!isMissingColumnError(error, 'script')) {
      throw error
    }

    // script column doesn't exist in this deployment — save without it
    console.warn('updateSavedCalendarEntry: script column missing, saving without it')
    await supabaseRequest(`/rest/v1/brie_calendar_entries?id=eq.${numericId}`, {
      method: 'PATCH',
      body: JSON.stringify(omitScript(record)),
      prefer: 'return=minimal',
    })
  }
}

export async function deleteSavedCalendarEntry(entryId: string) {
  if (!isSupabaseConfigured()) {
    return
  }

  const numericId = getSavedEntryId(entryId)

  if (!numericId) {
    throw new Error('This calendar entry has not been saved yet')
  }

  await supabaseRequest(`/rest/v1/brie_calendar_entries?id=eq.${numericId}`, {
    method: 'DELETE',
    prefer: 'return=minimal',
  })
}

export async function getSavedCalendarEntry(entryId: string) {
  if (!isSupabaseConfigured()) {
    return null
  }

  const numericId = getSavedEntryId(entryId)

  if (!numericId) {
    return null
  }

  const rows = await supabaseRequest<CalendarEntryRecord[]>(
    `/rest/v1/brie_calendar_entries?id=eq.${numericId}&select=id,workspace_id,title,hook,script,caption,format,platform,hashtags,pillar,scheduled_at,status&limit=1`,
  )

  return rows[0] ? mapCalendarEntryRecord(rows[0]) : null
}

function mapCalendarEntryRecord(row: CalendarEntryRecord): CalendarEntry {
  return {
    id: row.id ? `saved-post-${row.id}` : `${row.workspace_id}-${row.scheduled_at}`,
    title: row.title,
    hook: row.hook,
    script: row.script ?? '',
    caption: row.caption,
    format: row.format,
    platform: row.platform,
    hashtags: row.hashtags,
    pillar: row.pillar,
    scheduledAt: row.scheduled_at,
    status: row.status,
  }
}

function getSavedEntryId(entryId: string) {
  const match = entryId.match(/^saved-post-(\d+)$/)

  return match?.[1] ?? null
}

function isMissingColumnError(error: unknown, column: string) {
  return error instanceof Error && error.message.includes(`'${column}' column`)
}

function omitScript<T extends { script?: unknown }>(record: T) {
  const nextRecord = { ...record }
  delete nextRecord.script

  return nextRecord
}

function omitBrandVoice<T extends { brand_voice?: unknown }>(record: T) {
  const nextRecord = { ...record }
  delete nextRecord.brand_voice

  return nextRecord
}

type NotionIntegrationRecord = {
  access_token: string
  notion_database_id: string
}

export async function getNotionIntegration(workspaceId: string) {
  if (!isSupabaseConfigured()) {
    return null
  }

  const rows = await supabaseRequest<NotionIntegrationRecord[]>(
    `/rest/v1/brie_integrations?workspace_id=eq.${encodeURIComponent(workspaceId)}&provider=eq.notion&limit=1`,
  )

  return rows[0] || null
}

export async function saveNotionIntegration(
  workspaceId: string,
  accessToken: string,
  databaseId: string,
  refreshToken?: string,
  notionWorkspaceId?: string,
) {
  if (!isSupabaseConfigured()) {
    return
  }

  await supabaseRequest('/rest/v1/brie_integrations?on_conflict=workspace_id,provider', {
    method: 'POST',
    body: JSON.stringify([{
      workspace_id: workspaceId,
      provider: 'notion',
      access_token: accessToken,
      refresh_token: refreshToken || null,
      notion_database_id: databaseId,
      notion_workspace_id: notionWorkspaceId || null,
      is_active: true,
    }]),
    prefer: 'resolution=merge-duplicates,return=minimal',
  })
}

export async function recordCalendarSync(
  entryId: number,
  provider: string,
  externalId: string,
) {
  if (!isSupabaseConfigured()) {
    return
  }

  await supabaseRequest('/rest/v1/brie_calendar_syncs', {
    method: 'POST',
    body: JSON.stringify([{
      calendar_entry_id: entryId,
      provider,
      external_id: externalId,
    }]),
    prefer: 'return=minimal',
  })
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export async function saveGoogleCalendarIntegration(
  workspaceId: string,
  accessToken: string,
  refreshToken?: string,
) {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured')
  }

  await supabaseRequest('/rest/v1/brie_integrations?on_conflict=workspace_id,provider', {
    method: 'POST',
    body: JSON.stringify([{
      workspace_id: workspaceId,
      provider: 'google_calendar',
      access_token: accessToken,
      refresh_token: refreshToken || null,
      is_active: true,
    }]),
    prefer: 'resolution=merge-duplicates,return=minimal',
  })
}

export async function getGoogleCalendarIntegration(workspaceId: string) {
  if (!isSupabaseConfigured()) {
    return null
  }

  const rows = await supabaseRequest<{
    access_token: string
    refresh_token: string | null
  }[]>(
    `/rest/v1/brie_integrations?workspace_id=eq.${encodeURIComponent(workspaceId)}&provider=eq.google_calendar&is_active=eq.true&select=access_token,refresh_token&limit=1`,
  )

  return rows[0] || null
}

type ChatSessionRecord = {
  id?: number
  workspace_id: string
  title: string
  updated_at: string
}

type ChatMessageRecord = {
  id?: number
  session_id: number
  role: ChatMessage['role']
  content: string
  created_at?: string
}

export async function listChatSessions(workspaceId: string): Promise<ChatSessionSummary[]> {
  if (!isSupabaseConfigured()) {
    return []
  }

  const rows = await supabaseRequest<ChatSessionRecord[]>(
    `/rest/v1/brie_chat_sessions?workspace_id=eq.${encodeURIComponent(workspaceId)}&order=updated_at.desc&select=id,title,updated_at`,
  )

  return rows.map(mapChatSessionSummaryRecord)
}

export async function getChatSession(
  workspaceId: string,
  sessionId: string,
): Promise<ChatSession | null> {
  if (!isSupabaseConfigured()) {
    return null
  }

  const numericId = getChatSessionId(sessionId)
  if (!numericId) {
    return null
  }

  const sessions = await supabaseRequest<ChatSessionRecord[]>(
    `/rest/v1/brie_chat_sessions?id=eq.${numericId}&workspace_id=eq.${encodeURIComponent(workspaceId)}&select=id,workspace_id,title,updated_at&limit=1`,
  )

  const session = sessions[0]
  if (!session?.id) {
    return null
  }

  const messages = await supabaseRequest<ChatMessageRecord[]>(
    `/rest/v1/brie_chat_messages?session_id=eq.${session.id}&order=created_at.asc&select=id,role,content,created_at`,
  )

  return {
    id: `chat-session-${session.id}`,
    title: session.title,
    updatedAt: session.updated_at,
    messages: messages.map(mapChatMessageRecord),
  }
}

export async function saveChatSession(
  workspaceId: string,
  session: ChatSession,
): Promise<ChatSession> {
  if (!isSupabaseConfigured()) {
    return session
  }

  const existingId = getChatSessionId(session.id)
  const updatedAt = new Date().toISOString()
  let sessionNumericId = existingId

  if (sessionNumericId) {
    await supabaseRequest(`/rest/v1/brie_chat_sessions?id=eq.${sessionNumericId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        title: session.title,
        updated_at: updatedAt,
      }),
      prefer: 'return=minimal',
    })
  } else {
    const rows = await supabaseRequest<ChatSessionRecord[]>('/rest/v1/brie_chat_sessions', {
      method: 'POST',
      body: JSON.stringify([
        {
          workspace_id: workspaceId,
          title: session.title,
          updated_at: updatedAt,
        },
      ]),
      prefer: 'return=representation',
    })

    sessionNumericId = rows[0]?.id ? String(rows[0].id) : null
  }

  if (!sessionNumericId) {
    throw new Error('Unable to save chat session')
  }

  await supabaseRequest(`/rest/v1/brie_chat_messages?session_id=eq.${sessionNumericId}`, {
    method: 'DELETE',
    prefer: 'return=minimal',
  })

  if (session.messages.length) {
    const records: ChatMessageRecord[] = session.messages.map((message) => ({
      session_id: Number(sessionNumericId),
      role: message.role,
      content: message.content,
    }))

    await supabaseRequest('/rest/v1/brie_chat_messages', {
      method: 'POST',
      body: JSON.stringify(records),
      prefer: 'return=representation',
    })
  }

  const saved = await getChatSession(workspaceId, `chat-session-${sessionNumericId}`)
  return saved ?? {
    ...session,
    id: `chat-session-${sessionNumericId}`,
    updatedAt,
  }
}

export async function deleteChatSession(workspaceId: string, sessionId: string) {
  if (!isSupabaseConfigured()) {
    return
  }

  const numericId = getChatSessionId(sessionId)
  if (!numericId) {
    return
  }

  await supabaseRequest(
    `/rest/v1/brie_chat_sessions?id=eq.${numericId}&workspace_id=eq.${encodeURIComponent(workspaceId)}`,
    {
      method: 'DELETE',
      prefer: 'return=minimal',
    },
  )
}

function mapChatSessionSummaryRecord(row: ChatSessionRecord): ChatSessionSummary {
  return {
    id: row.id ? `chat-session-${row.id}` : `chat-session-${row.workspace_id}`,
    title: row.title,
    updatedAt: row.updated_at,
  }
}

function mapChatMessageRecord(row: ChatMessageRecord): ChatMessage {
  return {
    id: row.id ? `chat-message-${row.id}` : `chat-message-${row.session_id}-${row.created_at}`,
    role: row.role,
    content: row.content,
  }
}

function getChatSessionId(sessionId: string) {
  const match = sessionId.match(/^chat-session-(\d+)$/)
  return match?.[1] ?? null
}