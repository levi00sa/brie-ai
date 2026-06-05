import { generateContentCalendar } from '@/lib/ai/content-calendar'
import type { AuthSession, OnboardingProfile } from '@/lib/auth/session'
import {
  getSavedCalendarEntries,
  getWorkspaceId,
  replaceSavedCalendarEntries,
  getNotionIntegration,
  saveOnboardingProfile,
  getGoogleCalendarIntegration,
} from '@/lib/dashboard/repository'
import type {
  CalendarEntry,
  ContentPillar,
  DashboardSnapshot,
  RecentIdea,
} from './types'

type DashboardSource = {
  session: AuthSession
  profile: OnboardingProfile
}

export async function getDashboardSnapshot({
  session,
  profile,
}: DashboardSource): Promise<DashboardSnapshot> {
  const now = new Date()
  const workspaceId = getWorkspaceId(session, profile)
  await saveOnboardingProfile(session, profile)

  const notionIntegration = await getNotionIntegration(workspaceId)
  const googleCalendarIntegration = await getGoogleCalendarIntegration(workspaceId)
  const contentPillars = getContentPillars(profile)

  let entries = await getSavedCalendarEntries(workspaceId)

  if (!entries.length) {
    const generatedCalendar = await generateContentCalendar(profile)
    entries = generatedCalendar.entries
    await replaceSavedCalendarEntries(workspaceId, entries)
  }

  const calendarStartsAt = getCalendarStartDate(entries, now)

  return {
    user: {
      name: session.name,
      email: session.email,
      initials: getInitials(session.name),
    },
    workspace: {
      id: workspaceId,
      name: profile.brandName,
      planName: profile.planName,
    },
    assistant: {
      name: 'Sage',
      role: 'Your AI Content Strategist',
      message: buildAssistantMessage(entries, now, profile),
    },
    calendar: {
      startsAt: calendarStartsAt.toISOString(),
      endsAt: addDays(calendarStartsAt, 34).toISOString(),
      entries,
    },
    overviewStats: [
      { id: 'planned', value: String(entries.length), label: 'Posts Planned', tone: 'blue' },
      {
        id: 'platforms',
        value: String(new Set(entries.map((entry) => entry.platform)).size),
        label: 'Platforms',
        tone: 'teal',
      },
      {
        id: 'consistency',
        value: `${getConsistencyScore(entries)}%`,
        label: 'Consistency',
        tone: 'amber',
      },
      {
        id: 'engagement',
        value: getEngagementTrend(now),
        label: 'Engagement',
        tone: 'pink',
      },
    ],
    recentIdeas: getRecentIdeas(entries),
    contentPillars,
    hasNotionIntegration: !!notionIntegration,
    hasGoogleCalendarIntegration: !!googleCalendarIntegration,
  }
}

const ideaAccents = [
  'from-[#495321] to-[#9cb34a]',
  'from-[#6d4b3b] to-[#d8a27c]',
  'from-[#214056] to-[#5ca0d3]',
]

function getRecentIdeas(entries: CalendarEntry[]): RecentIdea[] {
  return entries.slice(0, 3).map((entry, index) => ({
    id: `idea-${index + 1}`,
    title: entry.title,
    publishDate: entry.scheduledAt,
    platform: entry.platform,
    accent: ideaAccents[index],
  }))
}

function getContentPillars(profile: OnboardingProfile): ContentPillar[] {
  const accents = [
    'from-[#31441f] to-[#8aa95b]',
    'from-[#4d362f] to-[#af7c68]',
    'from-[#294261] to-[#5b9dd0]',
    'from-[#203f38] to-[#59aa96]',
  ]

  return profile.pillars.map((title, index) => ({
    id: slugify(title),
    title,
    accent: accents[index % accents.length],
  }))
}

function buildAssistantMessage(
  entries: CalendarEntry[],
  now: Date,
  profile: OnboardingProfile,
) {
  const upcomingPosts = entries.filter((entry) => new Date(entry.scheduledAt) >= now).length

  if (upcomingPosts === 0) {
    return 'Your calendar is clear. Want me to help plan the next 30 days?'
  }

  return `You have ${upcomingPosts} upcoming posts for ${profile.audience}. Want ideas that support "${profile.goal}"?`
}

function getConsistencyScore(entries: CalendarEntry[]) {
  return Math.min(100, Math.round((entries.length / 15) * 100))
}

function getEngagementTrend(now: Date) {
  const trend = 18 + (now.getUTCDate() % 17)

  return `+${trend}%`
}

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

function getStartOfWeek(value: Date) {
  const start = new Date(value)
  start.setUTCHours(0, 0, 0, 0)
  start.setUTCDate(start.getUTCDate() - start.getUTCDay())

  return start
}

function getCalendarStartDate(entries: CalendarEntry[], now: Date) {
  const currentStart = getStartOfWeek(now)
  const currentEnd = addDays(currentStart, 34)
  const datedEntries = entries
    .map((entry) => new Date(entry.scheduledAt))
    .filter((date) => !Number.isNaN(date.getTime()))
    .sort((first, second) => first.getTime() - second.getTime())

  const hasVisibleEntry = datedEntries.some(
    (date) => date >= currentStart && date <= currentEnd,
  )

  if (hasVisibleEntry) {
    return currentStart
  }

  return getStartOfWeek(datedEntries.find((date) => date >= now) ?? datedEntries[0] ?? now)
}

function addDays(value: Date, days: number) {
  const date = new Date(value)
  date.setUTCDate(date.getUTCDate() + days)

  return date
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}
