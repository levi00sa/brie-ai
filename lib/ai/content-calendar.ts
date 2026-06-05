import type { OnboardingProfile } from '@/lib/auth/session'
import type { ContentFormat, SocialPlatform } from '@/lib/dashboard/types'
import { getGeminiApiKeys, requestGeminiGenerateContent } from '@/lib/ai/gemini-client'

export type GeneratedCalendarEntry = {
  id: string
  title: string
  hook: string
  script: string
  caption: string
  format: ContentFormat
  platform: SocialPlatform
  hashtags: string[]
  scheduledAt: string
  recommendedTime: string
  pillar: string
  status: 'draft' | 'scheduled' | 'published'
}

export type GeneratedContentCalendar = {
  source: 'ai' | 'fallback'
  entries: GeneratedCalendarEntry[]
}

type CalendarGenerationOptions = {
  startDate?: Date
  entryCount?: number
}

type GroqResponse = {
  choices?: Array<{
    message?: {
      content?: string
    }
  }>
}

const groqEndpoint = 'https://api.groq.com/openai/v1/chat/completions'
const defaultGroqModel = 'llama-3.3-70b-versatile'
const allowedPlatforms: SocialPlatform[] = ['Instagram', 'TikTok', 'Facebook', 'LinkedIn']
const allowedFormats: ContentFormat[] = ['Reel', 'Carousel', 'Static Post', 'Short Video', 'Thread']

export async function generateContentCalendar(
  profile: OnboardingProfile,
  options: CalendarGenerationOptions = {},
): Promise<GeneratedContentCalendar> {
  const provider = process.env.AI_PROVIDER?.toLowerCase()
  const apiKeys = getGeminiApiKeys()

  if (provider === 'groq') {
    return generateGroqCalendar(profile, options)
  }

  if (!apiKeys.length) {
    return {
      source: 'fallback',
      entries: buildFallbackEntries(profile, options),
    }
  }

  try {
    const responseText = await generateGeminiText(buildCalendarPrompt(profile, options), apiKeys)

    return {
      source: 'ai',
      entries: normalizeEntries(JSON.parse(responseText), profile, options),
    }
  } catch (error) {
    logAiFallback('calendar generation', error)

    return {
      source: 'fallback',
      entries: buildFallbackEntries(profile, options),
    }
  }
}

export async function generateReplacementCalendarEntry(
  profile: OnboardingProfile,
  currentEntry: GeneratedCalendarEntry,
  avoidTitles: string[] = [],
) {
  const provider = process.env.AI_PROVIDER?.toLowerCase()
  const blockedTitles = [...avoidTitles, currentEntry.title]
  const replacement =
    provider === 'groq'
      ? await generateGroqReplacement(profile, currentEntry, blockedTitles)
      : await generateGeminiReplacement(profile, currentEntry, blockedTitles)

  return {
    ...(replacement ?? buildFallbackReplacementEntry(profile, currentEntry, blockedTitles)),
    id: currentEntry.id,
    scheduledAt: currentEntry.scheduledAt,
    status: currentEntry.status,
  }
}

async function generateGeminiReplacement(
  profile: OnboardingProfile,
  currentEntry: GeneratedCalendarEntry,
  avoidTitles: string[],
) {
  const apiKeys = getGeminiApiKeys()

  if (!apiKeys.length) {
    return null
  }

  try {
    const responseText = await generateGeminiText(
      buildReplacementPrompt(profile, currentEntry, avoidTitles),
      apiKeys,
      1,
    )

    return normalizeReplacementEntry(JSON.parse(responseText), profile, currentEntry, avoidTitles)
  } catch (error) {
    logAiFallback('replacement generation', error)
    return null
  }
}

async function generateGroqCalendar(
  profile: OnboardingProfile,
  options: CalendarGenerationOptions = {},
): Promise<GeneratedContentCalendar> {
  const apiKey = process.env.GROQ_API_KEY
  const model = getGroqModel()

  if (!apiKey || !model) {
    return {
      source: 'fallback',
      entries: buildFallbackEntries(profile, options),
    }
  }

  try {
    const response = await fetch(groqEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: 'You are Sage, Brie AI’s content strategist. Return valid JSON only.',
          },
          {
            role: 'user',
            content: buildCalendarPrompt(profile, options),
          },
        ],
        temperature: 0.75,
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      throw new Error(`Groq request failed: ${response.status}`)
    }

    const data = (await response.json()) as GroqResponse
    const text = data.choices?.[0]?.message?.content

    if (!text) {
      throw new Error('Groq returned an empty response')
    }

    return {
      source: 'ai',
      entries: normalizeEntries(JSON.parse(text), profile, options),
    }
  } catch (error) {
    logAiFallback('calendar generation', error)

    return {
      source: 'fallback',
      entries: buildFallbackEntries(profile, options),
    }
  }
}

async function generateGroqReplacement(
  profile: OnboardingProfile,
  currentEntry: GeneratedCalendarEntry,
  avoidTitles: string[],
) {
  const apiKey = process.env.GROQ_API_KEY
  const model = getGroqModel()

  if (!apiKey || !model) {
    return null
  }

  try {
    const response = await fetch(groqEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: 'You are Sage, Brie AI’s content strategist. Return valid JSON only.',
          },
          {
            role: 'user',
            content: buildReplacementPrompt(profile, currentEntry, avoidTitles),
          },
        ],
        temperature: 1,
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      throw new Error(`Groq request failed: ${response.status}`)
    }

    const data = (await response.json()) as GroqResponse
    const text = data.choices?.[0]?.message?.content

    if (!text) {
      throw new Error('Groq returned an empty response')
    }

    return normalizeReplacementEntry(JSON.parse(text), profile, currentEntry, avoidTitles)
  } catch (error) {
    logAiFallback('replacement generation', error)
    return null
  }
}

function logAiFallback(context: string, error: unknown) {
  const message = error instanceof Error ? error.message : String(error)

  console.warn(`AI ${context} failed; using local fallback. ${message}`)
}

function getGroqModel() {
  const provider = process.env.AI_PROVIDER?.toLowerCase()

  return process.env.GROQ_MODEL || (provider === 'groq' ? process.env.AI_MODEL : undefined) || defaultGroqModel
}

async function generateGeminiText(prompt: string, apiKeys: string[], temperature = 0.75) {
  void apiKeys

  return requestGeminiGenerateContent({
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ],
    temperature,
    responseMimeType: 'application/json',
  })
}

// Returns format-specific shot-list instructions so the AI writes real scripts,
// not generic "Open/Show/Close" placeholders.
function buildScriptGuide(format: ContentFormat): string {
  switch (format) {
    case 'Reel':
    case 'Short Video':
      return `Write a shot-by-shot creator script with timing cues. Example:
[0–3s]  Hook: Deliver the opening line direct-to-camera.
[3–8s]  Setup: Name the specific problem or question the viewer has.
[8–22s] Value: Walk through the core tip or transformation, step by step.
[22–27s] Proof: Flash a quick result, stat, or before/after.
[27–30s] Close: CTA — tell them to save this, follow, or drop a comment.`

    case 'Carousel':
      return `Write a slide-by-slide breakdown. Example:
Slide 1 (Cover): Bold hook text that matches the title.
Slide 2: State the exact problem the reader recognises.
Slides 3–6: One actionable step or insight per slide; keep each scannable.
Slide 7 (Recap): Quick summary or checklist they can screenshot.
Last slide (CTA): Follow, save, or share prompt.`

    case 'Static Post':
      return `Write a brief visual + copy direction. Example:
Visual: Describe the image or graphic to create (scene, props, colours).
Text overlay: Any short copy displayed on the image itself.
Mood: Lighting, tone, or style notes for the shoot or design.
Caption anchor: The first sentence that makes them stop and keep reading.`

    case 'Thread':
      return `Write a tweet-by-tweet breakdown. Example:
Tweet 1 (Hook): Attention-grabbing opener with a cliffhanger.
Tweets 2–5: One idea or insight per tweet, each building on the last.
Tweet 6 (Payoff): The key takeaway or surprising conclusion.
Last tweet (CTA): Question to spark replies, or ask them to retweet/follow.`

    default:
      return `Write a step-by-step creator script. Open with the hook, deliver the core value clearly with one step per line, and close with a specific call to action.`
  }
}

// Extracts brand voice as a clearly labelled prompt section so the AI
// treats it as a first-class instruction rather than buried profile JSON.
function buildVoiceSection(profile: OnboardingProfile): string {
  if (!profile.brandVoice?.trim()) return ''

  return `
BRAND VOICE — apply to every title, hook, script, and caption:
${profile.brandVoice.trim()}`
}

function buildCalendarPrompt(profile: OnboardingProfile, options: CalendarGenerationOptions = {}) {
  const entryCount = options.entryCount ?? 12
  const scheduleLine = options.startDate
    ? `Start the schedule on ${formatPromptDate(options.startDate)}.`
    : 'Schedule posts across the next 30 days.'
  const voiceSection = buildVoiceSection(profile)

  return `
You are Sage, Brie AI's content strategist for ${profile.brandName}.

Brand Profile:
${JSON.stringify(profile, null, 2)}
${voiceSection}

Create a specific, compelling 30-day content calendar.

CRITICAL TITLE RULES:
- NO generic words like "Idea", "Guide", "Tips", "Story", "Content"
- START with a hook: number, question, or surprising statement
- Include the SPECIFIC problem or transformation
- Make it scroll-stopping and specific to the pillar

EXAMPLES OF GOOD TITLES:
✅ "The $5K mistake every solopreneur makes with their brand"
✅ "How I automated my design process and saved 10 hours/week"
✅ "3 design tools that actually save time (not Instagram hype)"
✅ "Why your logo looks good but your brand is confusing"
✅ "The one thing every founder gets wrong about website design"

EXAMPLES OF BAD TITLES:
❌ "Design Mistakes Idea"
❌ "Client Success Stories Guide"
❌ "Tools & Resources Idea"

HOOK RULES:
- Direct, specific, and curiosity-driving
- Should make someone stop scrolling
- Examples: "Here's the design mistake costing you clients" or "I spent $10K on this before realizing the fix"

SCRIPT RULES:
- Write a real shot-by-shot or slide-by-slide creator script for each entry.
- Match the script structure to the format: use timing cues for Reels/Short Videos, slide labels for Carousels, tweet labels for Threads.
- Never use generic placeholder lines like "Open: hook" or "Show: value".
- Each script must open with the hook delivered as a specific line of spoken or written copy, build through the value, and close with a clear call to action.

Return valid JSON only. The JSON must match this shape:
{
  "entries": [
    {
      "title": "specific, compelling title (follow rules above)",
      "hook": "opening hook that stops scrollers",
      "script": "format-appropriate creator script with real copy at each step",
      "caption": "ready-to-use caption in the brand voice, 2–5 sentences with specific examples",
      "format": "Reel | Carousel | Static Post | Short Video | Thread",
      "platform": "Instagram | TikTok | Facebook | LinkedIn",
      "hashtags": ["#example", "#example"],
      "scheduledAt": "ISO date-time string",
      "recommendedTime": "human readable local posting time",
      "pillar": "one of the user's content pillars"
    }
  ]
}

Rules:
- Create ${entryCount} entries.
- Use only the user's selected platforms when possible.
- Rotate across content pillars.
- Titles must be specific and compelling (not generic).
- Captions should include specific examples, not platitudes.
- Hooks should be direct and scroll-stopping.
- Scripts must be real, usable creator scripts — not abstract outlines.
- Make all copy feel like it's from ${profile.brandName}'s unique POV.
- ${scheduleLine}
`.trim()
}

function buildReplacementPrompt(
  profile: OnboardingProfile,
  currentEntry: GeneratedCalendarEntry,
  avoidTitles: string[],
) {
  const voiceSection = buildVoiceSection(profile)

  return `
You are Sage, Brie AI's content strategist for ${profile.brandName}.

Brand Profile:
${JSON.stringify(profile, null, 2)}
${voiceSection}

Replace this calendar idea with one fresh, specific idea for the same slot:
${JSON.stringify(currentEntry, null, 2)}

Do not reuse, paraphrase, or closely mirror these existing titles:
${JSON.stringify(avoidTitles, null, 2)}

Return valid JSON only. The JSON must match this shape:
{
  "entry": {
    "title": "specific, compelling title",
    "hook": "opening hook that stops scrollers",
    "script": "format-appropriate creator script with real copy at each step — no generic placeholder lines",
    "caption": "ready-to-use caption in the brand voice, 2–5 sentences with specific examples",
    "format": "Reel | Carousel | Static Post | Short Video | Thread",
    "platform": "Instagram | TikTok | Facebook | LinkedIn",
    "hashtags": ["#example", "#example"],
    "scheduledAt": "ISO date-time string",
    "recommendedTime": "human readable local posting time",
    "pillar": "one of the user's content pillars"
  }
}

Rules:
- Generate exactly one replacement idea.
- Keep it aligned with the current pillar "${currentEntry.pillar}" unless a better adjacent pillar fits.
- Use ${currentEntry.platform} when it fits the idea.
- Avoid generic words like "Idea", "Guide", "Tips", "Story", and "Content" in the title.
- The new title, hook, and caption must be meaningfully different from the current entry.
- The script must be a real shot-by-shot or slide-by-slide script with actual copy, not an abstract outline.
- Make all copy feel specific to ${profile.brandName}'s audience: ${profile.audience}.
`.trim()
}

function normalizeEntries(
  value: unknown,
  profile: OnboardingProfile,
  options: CalendarGenerationOptions = {},
) {
  if (!isGeneratedEntryList(value)) {
    throw new Error('AI calendar response did not match the expected shape')
  }

  if (!value.entries.length) {
    throw new Error('AI calendar response did not include any entries')
  }

  const entryCount = options.entryCount ?? 30
  const entries = value.entries.slice(0, entryCount).map((entry, index) => {
    const fallback = buildFallbackEntry(profile, index, options)
    const platform = normalizePlatform(entry.platform, profile) ?? fallback.platform
    const format = normalizeFormat(entry.format) ?? fallback.format

    return {
      id: `ai-post-${index + 1}`,
      title: normalizeText(entry.title, fallback.title),
      hook: normalizeText(entry.hook, fallback.hook),
      script: normalizeText(entry.script, fallback.script),
      caption: normalizeText(entry.caption, fallback.caption),
      format,
      platform,
      hashtags: normalizeHashtags(entry.hashtags, fallback.hashtags),
      scheduledAt: normalizeDate(entry.scheduledAt, index, options.startDate, entryCount),
      recommendedTime: normalizeText(entry.recommendedTime, fallback.recommendedTime),
      pillar: normalizeText(entry.pillar, fallback.pillar),
      status: 'scheduled' as const,
    }
  })

  if (!entries.length) {
    return buildFallbackEntries(profile, options)
  }

  return options.startDate ? rebaseEntriesSchedule(entries, options.startDate) : entries
}

function normalizeReplacementEntry(
  value: unknown,
  profile: OnboardingProfile,
  currentEntry: GeneratedCalendarEntry,
  avoidTitles: string[],
) {
  const entryValue = unwrapReplacementEntry(value)
  const fallback = buildFallbackReplacementEntry(profile, currentEntry, avoidTitles)
  const platform = normalizePlatform(entryValue?.platform, profile) ?? currentEntry.platform
  const format = normalizeFormat(entryValue?.format) ?? getNextFormat(currentEntry.format)

  return {
    id: currentEntry.id,
    title: normalizeUniqueTitle(entryValue?.title, fallback.title, avoidTitles),
    hook: normalizeText(entryValue?.hook, fallback.hook),
    script: normalizeText(entryValue?.script, fallback.script),
    caption: normalizeText(entryValue?.caption, fallback.caption),
    format,
    platform,
    hashtags: normalizeHashtags(entryValue?.hashtags, fallback.hashtags),
    scheduledAt: currentEntry.scheduledAt,
    recommendedTime: currentEntry.recommendedTime,
    pillar: normalizeText(entryValue?.pillar, currentEntry.pillar),
    status: currentEntry.status,
  }
}

function unwrapReplacementEntry(value: unknown) {
  if (typeof value !== 'object' || value === null) {
    return null
  }

  if ('entry' in value) {
    return unwrapReplacementEntry((value as { entry?: unknown }).entry)
  }

  return value as {
    title?: unknown
    hook?: unknown
    script?: unknown
    caption?: unknown
    format?: unknown
    platform?: unknown
    hashtags?: unknown
    pillar?: unknown
  }
}

function isGeneratedEntryList(value: unknown): value is {
  entries: Array<{
    title?: unknown
    hook?: unknown
    script?: unknown
    caption?: unknown
    format?: unknown
    platform?: unknown
    hashtags?: unknown
    scheduledAt?: unknown
    recommendedTime?: unknown
    pillar?: unknown
  }>
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'entries' in value &&
    Array.isArray((value as { entries?: unknown }).entries)
  )
}

function buildFallbackEntries(profile: OnboardingProfile, options: CalendarGenerationOptions = {}) {
  const entryCount = options.entryCount ?? 12

  return Array.from({ length: entryCount }, (_, index) => buildFallbackEntry(profile, index, options))
}

function buildFallbackEntry(
  profile: OnboardingProfile,
  index: number,
  options: CalendarGenerationOptions = {},
): GeneratedCalendarEntry {
  const pillar = profile.pillars[index % profile.pillars.length] || profile.niche
  const platform = normalizePlatform(profile.platforms[index % profile.platforms.length], profile) ?? 'Instagram'
  const scheduledAt = options.startDate
    ? getScheduledDateFromAnchor(options.startDate, index, options.entryCount ?? 12)
    : getScheduledDate(index)
  const format = allowedFormats[index % allowedFormats.length]

  const specificTitles: { [key: string]: string } = {
    default: `The ${pillar} mistake costing you clients`,
    strategy: `Why most ${pillar} fails (and the one thing that works)`,
    tools: `${pillar}: which ones are worth your time`,
    mistakes: `The $${5 + index}K ${pillar} mistake I made`,
    transformation: `How I went from confused to confident with ${pillar}`,
  }

  const titleKey = Object.keys(specificTitles)[index % Object.keys(specificTitles).length]
  const title = specificTitles[titleKey]

  return {
    id: `fallback-post-${index + 1}`,
    title,
    hook: `Here's what nobody tells you about ${pillar.toLowerCase()}.`,
    script: buildCreatorScript(
      `Here's what nobody tells you about ${pillar.toLowerCase()}.`,
      `Show one ${pillar.toLowerCase()} mistake, the practical fix, and the result your audience can expect.`,
    ),
    caption: `If your goal is ${profile.goal}, start with one simple ${pillar.toLowerCase()} habit. Keep it focused, make it repeatable, and turn it into content your audience can act on today.`,
    format,
    platform,
    hashtags: buildHashtags(profile, pillar),
    scheduledAt: scheduledAt.toISOString(),
    recommendedTime: formatRecommendedTime(scheduledAt),
    pillar,
    status: 'scheduled',
  }
}

function buildFallbackReplacementEntry(
  profile: OnboardingProfile,
  currentEntry: GeneratedCalendarEntry,
  avoidTitles: string[],
): GeneratedCalendarEntry {
  const pillar = currentEntry.pillar || profile.pillars[0] || profile.niche
  const audience = profile.audience || 'your audience'
  const niche = profile.niche || pillar
  const goal = profile.goal || 'grow with more clarity'
  const index = Math.floor(Math.random() * replacementAngles.length)
  const candidates = replacementAngles.map((angle, offset) => {
    const variant = replacementAngles[(index + offset) % replacementAngles.length]
    const title = variant.title({ audience, goal, niche, pillar })
    const hook = variant.hook({ audience, goal, niche, pillar })
    const caption = variant.caption({ audience, goal, niche, pillar })

    return {
      id: currentEntry.id,
      title,
      hook,
      script: buildCreatorScript(hook, caption),
      caption,
      format: getNextFormat(currentEntry.format, offset + 1),
      platform: currentEntry.platform,
      hashtags: buildHashtags(profile, pillar),
      scheduledAt: currentEntry.scheduledAt,
      recommendedTime: currentEntry.recommendedTime,
      pillar,
      status: currentEntry.status,
    }
  })

  return candidates.find((entry) => isUniqueTitle(entry.title, avoidTitles)) ?? candidates[0]
}

type ReplacementAngleInput = {
  audience: string
  goal: string
  niche: string
  pillar: string
}

const replacementAngles: Array<{
  title: (input: ReplacementAngleInput) => string
  hook: (input: ReplacementAngleInput) => string
  caption: (input: ReplacementAngleInput) => string
}> = [
  {
    title: ({ audience, pillar }) => `3 ${pillar} mistakes ${audience} notice immediately`,
    hook: ({ pillar }) => `Your ${pillar.toLowerCase()} may be sending the wrong signal before you say a word.`,
    caption: ({ audience, pillar }) =>
      `Before you publish, check whether your ${pillar.toLowerCase()} answers the question your ${audience} already has. Make the first line concrete, show one real example, and end with a next step they can use today.`,
  },
  {
    title: ({ goal }) => `What I would fix first before trying to ${goal}`,
    hook: ({ goal }) => `If ${goal.toLowerCase()} is the goal, this is the first bottleneck I would inspect.`,
    caption: ({ niche, pillar }) =>
      `Most ${niche.toLowerCase()} content skips the simple diagnostic step. Start by naming the exact ${pillar.toLowerCase()} problem, show what "better" looks like, and invite your audience to compare it with their own process.`,
  },
  {
    title: ({ niche, pillar }) => `The ${niche} shortcut that makes ${pillar} easier`,
    hook: ({ pillar }) => `This is the tiny ${pillar.toLowerCase()} shift that saves the most decision fatigue.`,
    caption: ({ audience }) =>
      `Give your ${audience} one repeatable move they can borrow. Break it into a before, an after, and the reason it works so the post feels useful instead of abstract.`,
  },
  {
    title: ({ audience, pillar }) => `Why ${audience} scroll past most ${pillar} posts`,
    hook: ({ audience }) => `Your ${audience} are not ignoring you because they do not care.`,
    caption: ({ pillar }) =>
      `They are skipping posts that take too long to become useful. Lead with the specific ${pillar.toLowerCase()} tension, then show the quick win, the tradeoff, and the result they can expect.`,
  },
  {
    title: ({ pillar }) => `The 10-minute ${pillar} audit I would do today`,
    hook: ({ pillar }) => `Set a timer and look for these ${pillar.toLowerCase()} signals first.`,
    caption: ({ audience, goal }) =>
      `This gives your ${audience} a fast, practical checkpoint tied to ${goal.toLowerCase()}. Keep the post tactical: one thing to inspect, one thing to change, and one metric or feeling that tells them it worked.`,
  },
  {
    title: ({ niche }) => `A behind-the-scenes decision that changed my ${niche} process`,
    hook: ({ niche }) => `This looked small inside the ${niche.toLowerCase()} workflow, but it changed the outcome.`,
    caption: ({ pillar }) =>
      `Tell the story through the decision, not the highlight reel. Show the old assumption, the new ${pillar.toLowerCase()} rule, and how it made the final content stronger.`,
  },
  {
    title: ({ pillar }) => `The question I ask before posting about ${pillar}`,
    hook: ({ pillar }) => `One question can turn a vague ${pillar.toLowerCase()} post into a useful one.`,
    caption: ({ audience }) =>
      `Frame the post around what your ${audience} need to decide next. Then answer that question with one example, one caveat, and one action they can take without overthinking it.`,
  },
  {
    title: ({ goal, niche }) => `How to make ${niche} content support ${goal}`,
    hook: ({ goal }) => `Every post should earn its place in the path toward ${goal.toLowerCase()}.`,
    caption: ({ pillar }) =>
      `Connect the post to one clear job: educate, prove, invite, or reassure. Use the ${pillar.toLowerCase()} angle to make that job obvious from the first sentence.`,
  },
]

function getNextFormat(format: ContentFormat, offset = 1) {
  const currentIndex = allowedFormats.indexOf(format)

  return allowedFormats[(currentIndex + offset + allowedFormats.length) % allowedFormats.length]
}

function normalizeUniqueTitle(value: unknown, fallback: string, avoidTitles: string[]) {
  const title = normalizeText(value, fallback)

  return isUniqueTitle(title, avoidTitles) ? title : fallback
}

function isUniqueTitle(title: string, avoidTitles: string[]) {
  const normalizedTitle = normalizeComparableTitle(title)

  return avoidTitles.every((avoidTitle) => normalizeComparableTitle(avoidTitle) !== normalizedTitle)
}

function normalizeComparableTitle(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function buildCreatorScript(hook: string, detail: string) {
  return [
    `[0–3s]  Hook: ${hook}`,
    `[3–8s]  Setup: Name the specific problem your audience already feels.`,
    `[8–22s] Value: ${detail}`,
    `[22–27s] Proof: Share a quick result, stat, or before-and-after example.`,
    `[27–30s] Close: Save this if it helped — and follow for more like it.`,
  ].join('\n')
}

function normalizeText(value: unknown, fallback: string) {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function normalizePlatform(value: unknown, profile: OnboardingProfile): SocialPlatform | null {
  const selectedPlatforms = profile.platforms.filter((platform): platform is SocialPlatform =>
    allowedPlatforms.includes(platform as SocialPlatform),
  )
  const platform = String(value)

  if (selectedPlatforms.includes(platform as SocialPlatform)) {
    return platform as SocialPlatform
  }

  if (allowedPlatforms.includes(platform as SocialPlatform)) {
    return platform as SocialPlatform
  }

  return selectedPlatforms[0] ?? null
}

function normalizeFormat(value: unknown) {
  const format = String(value)

  return allowedFormats.includes(format as ContentFormat) ? (format as ContentFormat) : null
}

function normalizeHashtags(value: unknown, fallback: string[]) {
  if (!Array.isArray(value)) {
    return fallback
  }

  const hashtags = value
    .map((tag) => String(tag).trim())
    .filter(Boolean)
    .map((tag) => (tag.startsWith('#') ? tag : `#${tag}`))
    .slice(0, 6)

  return hashtags.length ? hashtags : fallback
}

function normalizeDate(
  value: unknown,
  index: number,
  startDate?: Date,
  entryCount = 30,
) {
  if (typeof value === 'string') {
    const date = new Date(value)

    if (!Number.isNaN(date.getTime())) {
      return date.toISOString()
    }
  }

  if (startDate) {
    return getScheduledDateFromAnchor(startDate, index, entryCount).toISOString()
  }

  return getScheduledDate(index).toISOString()
}

function getScheduledDate(index: number) {
  const date = new Date()
  date.setDate(date.getDate() + 2 + index * 2)
  date.setHours(9 + (index % 4) * 2, index % 2 === 0 ? 0 : 30, 0, 0)

  return date
}

function getScheduledDateFromAnchor(anchor: Date, index: number, entryCount: number) {
  const date = new Date(anchor)
  const spread = Math.max(1, entryCount - 1)
  const dayOffset = Math.round((index * 30) / spread)
  date.setDate(date.getDate() + dayOffset)
  date.setHours(9 + (index % 4) * 2, index % 2 === 0 ? 0 : 30, 0, 0)

  return date
}

function rebaseEntriesSchedule(entries: GeneratedCalendarEntry[], startDate: Date) {
  return entries.map((entry, index) => {
    const scheduledAt = getScheduledDateFromAnchor(startDate, index, entries.length)
    return {
      ...entry,
      scheduledAt: scheduledAt.toISOString(),
      recommendedTime: formatRecommendedTime(scheduledAt),
    }
  })
}

function formatPromptDate(value: Date) {
  return value.toISOString().slice(0, 10)
}

function formatRecommendedTime(value: Date) {
  return new Intl.DateTimeFormat('en', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(value)
}

function buildHashtags(profile: OnboardingProfile, pillar: string) {
  return [profile.brandName, profile.niche, pillar]
    .map((value) => value.replace(/[^a-z0-9]+/gi, ''))
    .filter(Boolean)
    .map((value) => `#${value}`)
    .slice(0, 3)
}

// ─── Single idea generation ────────────────────────────────────────────────

type SingleIdeaOptions = {
  platform: SocialPlatform
  format: ContentFormat
  pillar: string
  topic?: string
}

export type GeneratedSingleIdea = {
  title: string
  hook: string
  script: string
  caption: string
  hashtags: string[]
  platform: SocialPlatform
  format: ContentFormat
  pillar: string
}

export async function generateSingleCalendarEntry(
  profile: OnboardingProfile,
  options: SingleIdeaOptions,
): Promise<GeneratedSingleIdea | null> {
  const provider = process.env.AI_PROVIDER?.toLowerCase()
  const prompt = buildSingleIdeaPrompt(profile, options)

  try {
    let text: string

    if (provider === 'groq') {
      const apiKey = process.env.GROQ_API_KEY
      const model = getGroqModel()

      if (!apiKey || !model) return null

      const response = await fetch(groqEndpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: 'You are Sage, Brie AI\'s content strategist. Return valid JSON only.' },
            { role: 'user', content: prompt },
          ],
          temperature: 0.85,
          response_format: { type: 'json_object' },
        }),
      })

      if (!response.ok) throw new Error(`Groq request failed: ${response.status}`)

      const data = (await response.json()) as GroqResponse
      text = data.choices?.[0]?.message?.content ?? ''

      if (!text) throw new Error('Groq returned an empty response')
    } else {
      const apiKeys = getGeminiApiKeys()
      if (!apiKeys.length) return null
      text = await generateGeminiText(prompt, apiKeys, 0.85)
    }

    return normalizeSingleIdea(JSON.parse(text), profile, options)
  } catch (error) {
    logAiFallback('single idea generation', error)
    return null
  }
}

function buildSingleIdeaPrompt(profile: OnboardingProfile, options: SingleIdeaOptions) {
  const topicLine = options.topic ? `\nContent topic or niche: ${options.topic}` : ''
  const voiceSection = buildVoiceSection(profile)
  const scriptGuide = buildScriptGuide(options.format)

  return `You are Sage, Brie AI's content strategist for ${profile.brandName}.

Brand:      ${profile.brandName}
Niche:      ${profile.niche}
Audience:   ${profile.audience}
Goal:       ${profile.goal}
Pillars:    ${profile.pillars.join(', ')}
${voiceSection}
Generate exactly one specific, compelling content idea for:
- Platform: ${options.platform}
- Format:   ${options.format}
- Pillar:   ${options.pillar}${topicLine}

TITLE RULES:
- NO generic words like "Idea", "Guide", "Tips", "Story", "Content"
- START with a hook: a number, a question, or a surprising statement
- Include the SPECIFIC problem or transformation
- Make it scroll-stopping and specific to the pillar

SCRIPT FORMAT — ${options.format}:
${scriptGuide}

Write the script field exactly like the format guide above, with real copy at every step.
Never use placeholder lines like "Open: hook" or "Show: value".

CAPTION RULES:
- Write in the brand voice defined above.
- 2–4 sentences with a concrete example or story detail.
- End with a specific call to action.

Return valid JSON only matching this shape:
{
  "title": "specific, compelling title",
  "hook": "opening hook that stops scrollers",
  "script": "complete ${options.format === 'Carousel' ? 'slide-by-slide' : 'shot-by-shot'} creator script with real copy",
  "caption": "ready-to-use caption in the brand voice with a call to action",
  "hashtags": ["#example", "#example"],
  "format": "${options.format}",
  "platform": "${options.platform}",
  "pillar": "${options.pillar}"
}`.trim()
}

function normalizeSingleIdea(
  value: unknown,
  profile: OnboardingProfile,
  options: SingleIdeaOptions,
): GeneratedSingleIdea {
  const data = typeof value === 'object' && value !== null ? value as Record<string, unknown> : {}
  const fallbackHashtags = buildHashtags(profile, options.pillar)
  const fallbackHook = `Here's what most ${profile.audience} get wrong about ${options.pillar.toLowerCase()}.`
  const fallbackScript = buildCreatorScript(fallbackHook, `the key ${options.pillar.toLowerCase()} insight your audience needs`)

  return {
    title: normalizeText(data.title, `A ${options.pillar} idea for ${options.platform}`),
    hook: normalizeText(data.hook, fallbackHook),
    script: normalizeText(data.script, fallbackScript),
    caption: normalizeText(data.caption, `Sharing a practical ${options.pillar.toLowerCase()} insight for ${profile.audience} today.`),
    hashtags: normalizeHashtags(data.hashtags, fallbackHashtags),
    platform: options.platform,
    format: options.format,
    pillar: options.pillar,
  }
}