export type SocialPlatform = 'Instagram' | 'TikTok' | 'Facebook' | 'LinkedIn' | 'Substack'
export type ContentFormat = 'Reel' | 'Carousel' | 'Static Post' | 'Short Video' | 'Thread' | 'Newsletter' | 'Article'

export type DashboardUser = {
  name: string
  email: string
  initials: string
}

export type WorkspaceSummary = {
  id: string
  name: string
  planName: string
}

export type AssistantSummary = {
  name: string
  role: string
  message: string
}

export type CalendarEntry = {
  id: string
  title: string
  hook: string
  script: string
  caption: string
  format: ContentFormat
  hashtags: string[]
  pillar: string
  scheduledAt: string
  platform: SocialPlatform
  status: 'draft' | 'scheduled' | 'published'
}

export type OverviewStat = {
  id: string
  value: string
  label: string
  tone: 'blue' | 'teal' | 'amber' | 'pink'
}

export type RecentIdea = {
  id: string
  title: string
  platform: SocialPlatform
  publishDate: string
  accent: string
}

export type ContentPillar = {
  id: string
  title: string
  accent: string
}

export type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
}

export type ChatSessionSummary = {
  id: string
  title: string
  updatedAt: string
}

export type ChatSession = ChatSessionSummary & {
  messages: ChatMessage[]
}

export type DashboardSnapshot = {
  user: DashboardUser
  workspace: WorkspaceSummary
  assistant: AssistantSummary
  calendar: {
    startsAt: string
    endsAt: string
    entries: CalendarEntry[]
  }
  overviewStats: OverviewStat[]
  recentIdeas: RecentIdea[]
  contentPillars: ContentPillar[]
  hasNotionIntegration: boolean
  hasGoogleCalendarIntegration: boolean
}
