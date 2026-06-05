import type { CalendarEntry } from '@/lib/dashboard/types'

export type NotionIntegrationConfig = {
  accessToken: string
  databaseId: string
  workspaceId: string
}

export type NotionPageProperties = {
  Title: { title: Array<{ text: { content: string } }> }
  'Hook/Opening': { rich_text: Array<{ text: { content: string } }> }
  Caption: { rich_text: Array<{ text: { content: string } }> }
  Format: { select: { name: string } }
  Platform: { select: { name: string } }
  'Content Pillar': { select: { name: string } }
  'Scheduled Date': { date: { start: string } }
  Status: { select: { name: string } }
  Hashtags: { multi_select: Array<{ name: string }> }
}

function sanitizeText(text: string): string {
  return text.trim().slice(0, 2000)
}

function buildRichText(content: string): Array<{ text: { content: string } }> {
  const sanitized = sanitizeText(content)
  return sanitized ? [{ text: { content: sanitized } }] : []
}

async function handleNotionError(response: Response): Promise<never> {
  const text = await response.text()
  throw new Error(`Notion API error (${response.status}): ${text}`)
}

export async function createNotionDatabase(
  accessToken: string,
  parentPageId: string,
  title: string,
): Promise<string> {
  const response = await fetch('https://api.notion.com/v1/databases', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'Notion-Version': '2026-03-11',
    },
    body: JSON.stringify({
      parent: { type: 'workspace', workspace: true },
      title: [{ text: { content: title } }],
      properties: {
        'Title': { title: {} },
        'Hook/Opening': { rich_text: {} },
        'Caption': { rich_text: {} },
        'Format': { select: { options: [
          { name: 'Reel', color: 'blue' },
          { name: 'Carousel', color: 'purple' },
          { name: 'Static Post', color: 'green' },
          { name: 'Short Video', color: 'red' },
          { name: 'Thread', color: 'pink' },
        ] } },
        'Platform': { select: { options: [
          { name: 'Instagram', color: 'pink' },
          { name: 'TikTok', color: 'gray' },
          { name: 'Facebook', color: 'blue' },
          { name: 'LinkedIn', color: 'purple' },
        ] } },
        'Content Pillar': { select: {} },
        'Scheduled Date': { date: {} },
        'Status': { select: { options: [
          { name: 'draft', color: 'gray' },
          { name: 'scheduled', color: 'yellow' },
          { name: 'published', color: 'green' },
        ] } },
        'Hashtags': { multi_select: {} },
      },
    }),
  })

  if (!response.ok) {
    await handleNotionError(response)
  }

  const data = await response.json() as { id: string }
  return data.id
}

export async function syncCalendarEntryToNotion(
  config: NotionIntegrationConfig,
  entry: CalendarEntry,
): Promise<string> {
  const response = await fetch('https://api.notion.com/v1/pages', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.accessToken}`,
      'Content-Type': 'application/json',
      'Notion-Version': '2026-03-11',
    },
    body: JSON.stringify({
      parent: { database_id: config.databaseId },
      properties: {
        'Title': { title: [{ text: { content: sanitizeText(entry.title) } }] },
        'Hook/Opening': { rich_text: buildRichText(entry.hook) },
        'Caption': { rich_text: buildRichText(entry.caption) },
        'Format': { select: { name: entry.format } },
        'Platform': { select: { name: entry.platform } },
        'Content Pillar': { select: { name: entry.pillar } },
        'Scheduled Date': { date: { start: entry.scheduledAt.split('T')[0] } },
        'Status': { select: { name: entry.status } },
        'Hashtags': { multi_select: entry.hashtags.map((tag) => ({ name: sanitizeText(tag) })) },
      },
    }),
  })

  if (!response.ok) {
    await handleNotionError(response)
  }

  const data = await response.json() as { id: string }
  return data.id
}

export async function updateNotionPage(
  accessToken: string,
  pageId: string,
  entry: CalendarEntry,
): Promise<void> {
  const response = await fetch(`https://api.notion.com/v1/pages/${pageId}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'Notion-Version': '2026-03-11',
    },
    body: JSON.stringify({
      properties: {
        'Title': { title: [{ text: { content: sanitizeText(entry.title) } }] },
        'Hook/Opening': { rich_text: buildRichText(entry.hook) },
        'Caption': { rich_text: buildRichText(entry.caption) },
        'Format': { select: { name: entry.format } },
        'Platform': { select: { name: entry.platform } },
        'Content Pillar': { select: { name: entry.pillar } },
        'Scheduled Date': { date: { start: entry.scheduledAt.split('T')[0] } },
        'Status': { select: { name: entry.status } },
        'Hashtags': { multi_select: entry.hashtags.map((tag) => ({ name: sanitizeText(tag) })) },
      },
    }),
  })

  if (!response.ok) {
    await handleNotionError(response)
  }
}