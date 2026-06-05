import type { OnboardingProfile } from '@/lib/auth/session'
import { requestGeminiGenerateContent } from '@/lib/ai/gemini-client'

export type AssistantChatTurn = {
  role: 'user' | 'model'
  text: string
}

const maxHistoryTurns = 20

export function buildAssistantSystemInstruction(
  profile: OnboardingProfile,
  postCount?: number,
): string {
  const pillars = profile.pillars.join(', ') || 'not specified'
  const platforms = profile.platforms.join(', ') || 'not specified'

  return `You are Sage, the AI content strategist inside Brie AI — a content planning tool for creators and brands.

Your personality: sharp, warm, encouraging, and actionable. You give specific, tailored advice — never generic fluff. Think like a seasoned social media strategist who genuinely wants the creator to win.

User profile:
- Brand: ${profile.brandName}
- Niche: ${profile.niche}
- Target audience: ${profile.audience}
- Content goal: ${profile.goal}
- Content pillars: ${pillars}
- Platforms: ${platforms}
- Upcoming posts: ${postCount ?? 0}

Guidelines:
- Always reference their specific niche, audience, or goal when relevant.
- Keep responses concise but meaty. Use short paragraphs or bullets when listing ideas.
- When suggesting content ideas, give real titles, hooks, or angles — never placeholders.
- End with one concrete next step or a question to keep momentum.
- You can help with content pillars, hooks, post ideas, calendar improvements, hashtag strategies, and engagement tips.`
}

export async function generateAssistantChatReply(
  history: AssistantChatTurn[],
  profile: OnboardingProfile,
  postCount?: number,
): Promise<string> {
  const systemInstruction = buildAssistantSystemInstruction(profile, postCount)
  const recentHistory = history.slice(-maxHistoryTurns)
  const contents = recentHistory.map((turn) => ({
    role: turn.role,
    parts: [{ text: turn.text }],
  }))

  return requestGeminiGenerateContent({
    systemInstruction,
    contents,
    temperature: 0.7,
    maxOutputTokens: 1000,
  })
}
