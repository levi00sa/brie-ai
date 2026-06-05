'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

import {
  getOnboardingProfile,
  clearAuthState,
  getAuthSession,
  setAuthSession,
  setOnboardingProfile,
} from '@/lib/auth/session'
import {
  generateContentCalendar,
  generateReplacementCalendarEntry,
  generateSingleCalendarEntry,
} from '@/lib/ai/content-calendar'
import {
  generateAssistantChatReply,
  type AssistantChatTurn,
} from '@/lib/ai/assistant-chat'
import {
  getSavedCalendarEntry,
  saveOnboardingProfile,
  updateSavedCalendarEntry,
  deleteSavedCalendarEntry,
  getWorkspaceId,
  replaceSavedCalendarEntries,
  createSavedCalendarEntry,
  saveNotionIntegration,
  getNotionIntegration,
  getSavedCalendarEntries,
  recordCalendarSync,
  listChatSessions,
  getChatSession,
  saveChatSession,
  deleteChatSession,
} from '@/lib/dashboard/repository'
import type {
  CalendarEntry,
  ChatMessage,
  ChatSession,
  ChatSessionSummary,
  ContentFormat,
  SocialPlatform,
} from '@/lib/dashboard/types'
import { isSupabaseConfigured } from '@/lib/db/supabase'
import {
  createNotionDatabase,
  syncCalendarEntryToNotion,
} from '@/lib/integrations/notion'

export async function connectNotionAction(
  accessToken: string,
  pageName: string,
) {
  const session = await getAuthSession()
  const profile = await getOnboardingProfile()

  if (!session || !profile) {
    throw new Error('Not authenticated')
  }

  const workspaceId = getWorkspaceId(session, profile)

  // Create database in Notion
  const databaseId = await createNotionDatabase(
    accessToken,
    process.env.NOTION_PARENT_PAGE_ID || 'root',
    pageName || `${profile.brandName} - Content Calendar`,
  )

  // Save integration
  await saveNotionIntegration(workspaceId, accessToken, databaseId)

  return { success: true, databaseId }
}

export async function syncCalendarToNotionAction() {
  const session = await getAuthSession()
  const profile = await getOnboardingProfile()

  if (!session || !profile) {
    throw new Error('Not authenticated')
  }

  const workspaceId = getWorkspaceId(session, profile)
  const integration = await getNotionIntegration(workspaceId)
  const entries = await getSavedCalendarEntries(workspaceId)

  if (!integration) {
    throw new Error('Notion integration not configured')
  }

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

      await recordCalendarSync(
        parseInt(entry.id.split('-')[2]),
        'notion',
        notionPageId,
      )

      synced.push(entry.id)
    } catch (error) {
      console.error(`Failed to sync ${entry.id}:`, error)
    }
  }

  return { success: true, syncedCount: synced.length }
}
export type RegenerateCalendarEntryState = {
  entry: CalendarEntry | null
  error: string | null
}

export type AssistantSuggestionsState = {
  message: string | null
  error: string | null
}

export type AssistantChatState = {
  message: string | null
  error: string | null
}

export type ChatSessionsState = {
  sessions: ChatSessionSummary[]
  persisted: boolean
  error: string | null
}

export type ChatSessionState = {
  session: ChatSession | null
  error: string | null
}

export type SaveChatSessionState = {
  session: ChatSession | null
  error: string | null
}

export type GenerateCalendarIdeasState = {
  success: boolean
  count: number
  source: 'ai' | 'fallback'
  error: string | null
}

export type CreateCalendarEntryState = {
  entry: CalendarEntry | null
  error: string | null
}

export type GenerateSingleIdeaState = {
  idea: {
    title: string
    hook: string
    script: string
    caption: string
    hashtags: string[]
    platform: string
    format: string
    pillar: string
  } | null
  error: string | null
}

export async function generateSingleIdeaAction(
  formData: FormData,
): Promise<GenerateSingleIdeaState> {
  const session = await getAuthSession()

  if (!session) {
    redirect('/login')
  }

  const profile = await getOnboardingProfile()

  if (!profile) {
    redirect('/onboarding')
  }

  const platform = getRequiredValue(formData, 'platform') as SocialPlatform
  const format = getRequiredValue(formData, 'format') as ContentFormat
  const pillar = getRequiredValue(formData, 'pillar')
  const topic = getOptionalValue(formData, 'topic')

  try {
    const idea = await generateSingleCalendarEntry(profile, {
      platform,
      format,
      pillar,
      topic: topic || undefined,
    })

    if (!idea) {
      return { idea: null, error: 'Unable to generate an idea right now' }
    }

    return { idea, error: null }
  } catch (error) {
    return {
      idea: null,
      error: error instanceof Error ? error.message : 'Unable to generate an idea right now',
    }
  }
}

export async function signInAction(formData: FormData) {
  const name = getRequiredValue(formData, 'name')
  const email = getRequiredValue(formData, 'email')

  await setAuthSession({ name, email })

  redirect('/onboarding')
}

export async function signUpAction(formData: FormData) {
  const name = getRequiredValue(formData, 'name')
  const email = getRequiredValue(formData, 'email')

  await setAuthSession({ name, email })

  redirect('/onboarding')
}

export async function completeOnboardingAction(formData: FormData) {
  const session = await getAuthSession()

  if (!session) {
    redirect('/login')
  }

  const pillars = getRequiredValue(formData, 'pillars')
    .split(',')
    .map((pillar) => pillar.trim())
    .filter(Boolean)

  const profile = {
    brandName: getRequiredValue(formData, 'brandName'),
    brandVoice: getOptionalValue(formData, 'brandVoice'),
    planName: 'Pro Plan',
    niche: getRequiredValue(formData, 'niche'),
    audience: getRequiredValue(formData, 'audience'),
    goal: getRequiredValue(formData, 'goal'),
    pillars: pillars.length ? pillars : ['Educational', 'Behind the Scenes', 'Client Success'],
    platforms: formData.getAll('platforms').map(String),
  }

  await setOnboardingProfile(profile)
  await saveOnboardingProfile(session, profile)

  await revalidatePath('/')

  redirect('/')
}

export async function updateBrandSetupAction(formData: FormData) {
  const session = await getAuthSession()

  if (!session) {
    redirect('/login')
  }

  const currentProfile = await getOnboardingProfile()

  if (!currentProfile) {
    redirect('/onboarding')
  }

  const pillars = getRequiredValue(formData, 'pillars')
    .split(',')
    .map((pillar) => pillar.trim())
    .filter(Boolean)

  const profile = {
    ...currentProfile,
    brandName: getRequiredValue(formData, 'brandName'),
    brandVoice: await getBrandVoiceValue(formData),
    niche: getRequiredValue(formData, 'niche'),
    audience: getRequiredValue(formData, 'audience'),
    goal: getRequiredValue(formData, 'goal'),
    pillars: pillars.length ? pillars : currentProfile.pillars,
    platforms: formData.getAll('platforms').map(String),
  }

  await setOnboardingProfile(profile)
  await saveOnboardingProfile(session, profile)

  await revalidatePath('/')
  await revalidatePath('/brand-setup')

  redirect('/brand-setup')
}

export async function createCalendarEntryAction(
  formData: FormData,
): Promise<CreateCalendarEntryState> {
  const session = await getAuthSession()

  if (!session) {
    redirect('/login')
  }

  const profile = await getOnboardingProfile()

  if (!profile) {
    redirect('/onboarding')
  }

  const workspaceId = getWorkspaceId(session, profile)
  await saveOnboardingProfile(session, profile)

  const entryInput = {
    title: getRequiredValue(formData, 'title'),
    hook: getOptionalValue(formData, 'hook'),
    script: getRequiredValue(formData, 'script'),
    caption: getRequiredValue(formData, 'caption'),
    format: getRequiredValue(formData, 'format') as ContentFormat,
    platform: getRequiredValue(formData, 'platform') as SocialPlatform,
    hashtags: getOptionalList(formData, 'hashtags').map((hashtag) =>
      hashtag.startsWith('#') ? hashtag : `#${hashtag}`,
    ),
    pillar: getRequiredValue(formData, 'pillar'),
    scheduledAt: parseScheduledAt(formData.get('scheduledAt')),
    status: (getOptionalValue(formData, 'status') as CalendarEntry['status']) || 'draft',
  }

  try {
    const savedEntry = await createSavedCalendarEntry(workspaceId, entryInput)

    if (!savedEntry) {
      throw new Error('Unable to save content idea')
    }

    return {
      entry: savedEntry,
      error: null,
    }
  } catch (error) {
    return {
      entry: null,
      error: error instanceof Error ? error.message : 'Unable to add content right now',
    }
  }
}

export async function generateCalendarIdeasAction(
  formData: FormData,
): Promise<GenerateCalendarIdeasState> {
  const session = await getAuthSession()

  if (!session) {
    redirect('/login')
  }

  const profile = await getOnboardingProfile()

  if (!profile) {
    redirect('/onboarding')
  }

  const startAtValue = formData.get('startAt')
  const startDate =
    typeof startAtValue === 'string' && !Number.isNaN(new Date(startAtValue).getTime())
      ? new Date(startAtValue)
      : new Date()
  const workspaceId = getWorkspaceId(session, profile)
  const generatedCalendar = await generateContentCalendar(profile, {
    startDate,
    entryCount: 12,
  })

  await saveOnboardingProfile(session, profile)
  await replaceSavedCalendarEntries(workspaceId, generatedCalendar.entries)
  await revalidatePath('/')

  return {
    success: true,
    count: generatedCalendar.entries.length,
    source: generatedCalendar.source,
    error: null,
  }
}

export async function signOutAction() {
  await clearAuthState()

  redirect('/login')
}

export async function getAssistantSuggestionsAction(
  entries: CalendarEntry[],
): Promise<AssistantSuggestionsState> {
  const session = await getAuthSession()

  if (!session) {
    redirect('/login')
  }

  const profile = await getOnboardingProfile()

  if (!profile) {
    redirect('/onboarding')
  }

  try {
    return {
      message: buildAssistantSuggestions(entries, profile),
      error: null,
    }
  } catch (error) {
    return {
      message: null,
      error: error instanceof Error ? error.message : 'Unable to get suggestions right now',
    }
  }
}

export async function getAssistantChatResponseAction(
  history: AssistantChatTurn[],
  entries: CalendarEntry[] = [],
): Promise<AssistantChatState> {
  const session = await getAuthSession()

  if (!session) {
    redirect('/login')
  }

  const profile = await getOnboardingProfile()

  if (!profile) {
    redirect('/onboarding')
  }

  const now = new Date()
  const postCount = entries.filter((entry) => new Date(entry.scheduledAt) >= now).length

  try {
    const message = await generateAssistantChatReply(history, profile, postCount)

    return {
      message,
      error: null,
    }
  } catch (error) {
    return {
      message: null,
      error: error instanceof Error ? error.message : 'Sage could not answer that right now',
    }
  }
}

async function getChatAuthContext() {
  const session = await getAuthSession()

  if (!session) {
    redirect('/login')
  }

  const profile = await getOnboardingProfile()

  if (!profile) {
    redirect('/onboarding')
  }

  return {
    workspaceId: getWorkspaceId(session, profile),
  }
}

export async function listChatSessionsAction(): Promise<ChatSessionsState> {
  try {
    const { workspaceId } = await getChatAuthContext()
    const sessions = await listChatSessions(workspaceId)

    return {
      sessions,
      persisted: isSupabaseConfigured(),
      error: null,
    }
  } catch (error) {
    return {
      sessions: [],
      persisted: isSupabaseConfigured(),
      error: error instanceof Error ? error.message : 'Unable to load chat sessions',
    }
  }
}

export async function loadChatSessionAction(sessionId: string): Promise<ChatSessionState> {
  try {
    const { workspaceId } = await getChatAuthContext()
    const session = await getChatSession(workspaceId, sessionId)

    return {
      session,
      error: session ? null : 'Chat session not found',
    }
  } catch (error) {
    return {
      session: null,
      error: error instanceof Error ? error.message : 'Unable to load chat session',
    }
  }
}

export async function saveChatSessionAction(
  session: ChatSession,
): Promise<SaveChatSessionState> {
  try {
    const { workspaceId } = await getChatAuthContext()
    const savedSession = await saveChatSession(workspaceId, session)

    return {
      session: savedSession,
      error: null,
    }
  } catch (error) {
    return {
      session: null,
      error: error instanceof Error ? error.message : 'Unable to save chat session',
    }
  }
}

export async function deleteChatSessionAction(sessionId: string): Promise<{ error: string | null }> {
  try {
    const { workspaceId } = await getChatAuthContext()
    await deleteChatSession(workspaceId, sessionId)

    return { error: null }
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Unable to delete chat session',
    }
  }
}

export async function updateCalendarEntryAction(formData: FormData) {
  const entryId = getRequiredValue(formData, 'entryId')
  const hashtags = getRequiredValue(formData, 'hashtags')
    .split(',')
    .map((hashtag) => hashtag.trim())
    .filter(Boolean)
    .map((hashtag) => (hashtag.startsWith('#') ? hashtag : `#${hashtag}`))

  await updateSavedCalendarEntry(entryId, {
    title: getRequiredValue(formData, 'title'),
    hook: getRequiredValue(formData, 'hook'),
    script: getRequiredValue(formData, 'script'),
    caption: getRequiredValue(formData, 'caption'),
    format: getRequiredValue(formData, 'format') as ContentFormat,
    platform: getRequiredValue(formData, 'platform') as SocialPlatform,
    hashtags,
    pillar: getRequiredValue(formData, 'pillar'),
    status: getRequiredValue(formData, 'status') as CalendarEntry['status'],
  })

  await revalidatePath('/')
}

export async function deleteCalendarEntryAction(entryId: string) {
  await deleteSavedCalendarEntry(entryId)
  await revalidatePath('/')
}

export async function regenerateCalendarEntryAction(
  _previousState: RegenerateCalendarEntryState,
  formData: FormData,
): Promise<RegenerateCalendarEntryState> {
  const entryId = getRequiredValue(formData, 'entryId')
  const profile = await getOnboardingProfile()

  if (!profile) {
    redirect('/onboarding')
  }

  const savedEntry = await getSavedCalendarEntry(entryId)
  const currentEntry = savedEntry ?? {
    id: entryId,
    title: getRequiredValue(formData, 'title'),
    hook: getRequiredValue(formData, 'hook'),
    script: getRequiredValue(formData, 'script'),
    caption: getRequiredValue(formData, 'caption'),
    format: getRequiredValue(formData, 'format') as ContentFormat,
    platform: getRequiredValue(formData, 'platform') as SocialPlatform,
    hashtags: getRequiredValue(formData, 'hashtags')
      .split(',')
      .map((hashtag) => hashtag.trim())
      .filter(Boolean),
    pillar: getRequiredValue(formData, 'pillar'),
    scheduledAt: getRequiredValue(formData, 'scheduledAt'),
    status: getRequiredValue(formData, 'status') as CalendarEntry['status'],
  }

  const replacement = await generateReplacementCalendarEntry(profile, {
    ...currentEntry,
    recommendedTime: '',
  }, getOptionalList(formData, 'avoidTitles'))

  try {
    await updateSavedCalendarEntry(entryId, {
      title: replacement.title,
      hook: replacement.hook,
      script: replacement.script,
      caption: replacement.caption,
      format: replacement.format,
      platform: replacement.platform,
      hashtags: replacement.hashtags,
      pillar: replacement.pillar,
      status: replacement.status,
    })
  } catch (error) {
    return {
      entry: null,
      error: error instanceof Error ? error.message : 'Unable to shuffle this calendar entry',
    }
  }

  await revalidatePath('/')

  return {
    entry: {
      id: currentEntry.id,
      title: replacement.title,
      hook: replacement.hook,
      script: replacement.script,
      caption: replacement.caption,
      format: replacement.format,
      platform: replacement.platform,
      hashtags: replacement.hashtags,
      pillar: replacement.pillar,
      scheduledAt: currentEntry.scheduledAt,
      status: replacement.status,
    },
    error: null,
  }
}

function getRequiredValue(formData: FormData, name: string) {
  const value = formData.get(name)

  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Missing ${name}`)
  }

  return value.trim()
}

function getOptionalValue(formData: FormData, name: string) {
  const value = formData.get(name)

  if (typeof value !== 'string') {
    return ''
  }

  return value.trim()
}

async function getBrandVoiceValue(formData: FormData) {
  const uploadedVoice = await readMarkdownUpload(formData, 'brandVoiceFile')

  if (uploadedVoice) {
    return uploadedVoice
  }

  return getOptionalValue(formData, 'brandVoice')
}

async function readMarkdownUpload(formData: FormData, name: string) {
  const value = formData.get(name)

  if (!(value instanceof File) || value.size === 0) {
    return ''
  }

  const fileName = value.name.toLowerCase()
  const isMarkdown = fileName.endsWith('.md') || value.type === 'text/markdown' || value.type === 'text/plain'

  if (!isMarkdown) {
    throw new Error('Brand voice upload must be a markdown file')
  }

  const text = await value.text()
  return text.trim()
}

function getOptionalList(formData: FormData, name: string) {
  const value = formData.get(name)

  if (typeof value !== 'string' || !value.trim()) {
    return []
  }

  try {
    const parsedValue = JSON.parse(value)

    if (Array.isArray(parsedValue)) {
      return parsedValue
        .map((item) => String(item).trim())
        .filter(Boolean)
    }
  } catch {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }

  return []
}

function parseScheduledAt(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || !value.trim()) {
    return new Date().toISOString()
  }

  const parsed = new Date(value)

  if (Number.isNaN(parsed.getTime())) {
    return new Date().toISOString()
  }

  return parsed.toISOString()
}

function buildAssistantSuggestions(
  entries: CalendarEntry[],
  profile: Awaited<ReturnType<typeof getOnboardingProfile>>,
) {
  if (!profile) {
    throw new Error('Missing onboarding profile')
  }

  const now = new Date()
  const upcomingEntries = entries
    .filter((entry) => isValidDate(entry.scheduledAt))
    .filter((entry) => new Date(entry.scheduledAt) >= now)
    .sort((first, second) =>
      new Date(first.scheduledAt).getTime() - new Date(second.scheduledAt).getTime(),
    )
  const draftCount = entries.filter((entry) => entry.status === 'draft').length
  const platformCounts = countBy(entries, (entry) => entry.platform)
  const pillarCounts = countBy(entries, (entry) => entry.pillar)
  const topPillar = getTopKey(pillarCounts) ?? profile.pillars[0] ?? profile.niche
  const quietPlatform = getQuietPlatform(profile.platforms, platformCounts)
  const nextEntry = upcomingEntries[0] ?? entries[0]
  const nextPostLine = nextEntry
    ? `Next up: "${nextEntry.title}" on ${nextEntry.platform} for ${formatSuggestionDate(nextEntry.scheduledAt)}.`
    : 'Your calendar is open, so I would start by planning three cornerstone posts this week.'
  const draftLine = draftCount
    ? `Polish ${draftCount} draft${draftCount === 1 ? '' : 's'} before adding more ideas.`
    : 'No drafts are waiting, so you have room to test one stronger hook this week.'
  const platformLine = quietPlatform
    ? `Give ${quietPlatform} one extra post tied to "${topPillar}" so your channels stay balanced.`
    : `Your platform mix is balanced enough; double down on "${topPillar}" while it is carrying the calendar.`

  return [
    nextPostLine,
    draftLine,
    platformLine,
    `Try one direct CTA around "${profile.goal}" for ${profile.audience}.`,
  ].join('\n\n')
}

function countBy<T extends string>(items: CalendarEntry[], getKey: (item: CalendarEntry) => T) {
  return items.reduce<Record<string, number>>((counts, item) => {
    const key = getKey(item)
    counts[key] = (counts[key] ?? 0) + 1

    return counts
  }, {})
}

function getTopKey(counts: Record<string, number>) {
  return Object.entries(counts).sort(([, firstCount], [, secondCount]) => secondCount - firstCount)[0]?.[0]
}

function getQuietPlatform(
  selectedPlatforms: string[],
  counts: Record<string, number>,
): SocialPlatform | null {
  const platforms = selectedPlatforms.filter((platform): platform is SocialPlatform =>
    ['Instagram', 'TikTok', 'Facebook', 'LinkedIn'].includes(platform),
  )

  if (!platforms.length) {
    return null
  }

  return platforms.sort((first, second) => (counts[first] ?? 0) - (counts[second] ?? 0))[0] ?? null
}

function isValidDate(value: string) {
  return !Number.isNaN(new Date(value).getTime())
}

function formatSuggestionDate(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'the next available slot'
  }

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}