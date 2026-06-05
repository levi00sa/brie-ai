'use client'

import { useCallback, useEffect, useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertCircle,
  CheckCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  Plus,
  Share2,
  Shuffle,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'

import {
  createCalendarEntryAction,
  deleteCalendarEntryAction,
  generateCalendarIdeasAction,
  generateSingleIdeaAction,
  regenerateCalendarEntryAction,
  updateCalendarEntryAction,
} from '@/app/actions'
import type { RegenerateCalendarEntryState } from '@/app/actions'
import { calendarDays } from '@/data/dashboard'
import type {
  CalendarEntry,
  ContentFormat,
  DashboardSnapshot,
  SocialPlatform,
} from '@/lib/dashboard/types'
import { cn } from '@/lib/utils'

const platformLegend: Record<SocialPlatform, { color: string; tone: string; darkTone: string }> = {
  Instagram: { color: '#7353c7', tone: 'bg-[#f5f0ff] text-[#7353c7]', darkTone: 'dark:bg-[#2a1f45] dark:text-[#c4a8f0]' },
  TikTok: { color: '#2fa75b', tone: 'bg-[#eefbef] text-[#2c9656]', darkTone: 'dark:bg-[#0f2e1a] dark:text-[#4ade80]' },
  Facebook: { color: '#3563d8', tone: 'bg-[#eef4ff] text-[#3563d8]', darkTone: 'dark:bg-[#0f1f3d] dark:text-[#7ba7f7]' },
  LinkedIn: { color: '#f59c1a', tone: 'bg-[#fff6e9] text-[#bf7a12]', darkTone: 'dark:bg-[#2e1f05] dark:text-[#fbbf24]' },
  Substack: { color: '#ff6600', tone: 'bg-[#ffe8d1] text-[#cc5200]', darkTone: 'dark:bg-[#2e1200] dark:text-[#fb923c]' },
}

const formats: ContentFormat[] = ['Reel', 'Carousel', 'Static Post', 'Short Video', 'Thread']
const platforms: SocialPlatform[] = ['Instagram', 'TikTok', 'Facebook', 'LinkedIn', 'Substack']
const statuses: CalendarEntry['status'][] = ['draft', 'scheduled', 'published']
const initialRegenerateState: RegenerateCalendarEntryState = {
  entry: null,
  error: null,
}
type CalendarNotice = {
  type: 'success' | 'error'
  message: string
}

export default function CalendarGrid({
  calendar,
  contentPillars,
  hasNotionIntegration,
  hasGoogleCalendarIntegration,
  className,
}: {
  calendar: DashboardSnapshot['calendar']
  contentPillars: DashboardSnapshot['contentPillars']
  hasNotionIntegration: boolean
  hasGoogleCalendarIntegration: boolean
  className?: string
}) {
  const [replacementEntries, setReplacementEntries] = useState<Record<string, CalendarEntry>>({})
  const [selectedEntry, setSelectedEntry] = useState<CalendarEntry | null>(null)
  const [visibleStart, setVisibleStart] = useState(() => new Date(calendar.startsAt))
  const [showFilters, setShowFilters] = useState(false)
  const [showDateMenu, setShowDateMenu] = useState(false)
  const [showFullCalendar, setShowFullCalendar] = useState(false)
  const [showExportMenu, setShowExportMenu] = useState(false)
  const [showAddEntryModal, setShowAddEntryModal] = useState(false)
  const [addEntryScheduledAt, setAddEntryScheduledAt] = useState(() => new Date(calendar.startsAt))
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>(platforms)
  const [selectedStatuses, setSelectedStatuses] = useState<CalendarEntry['status'][]>(statuses)
  const [isGoogleCalendarConnected, setIsGoogleCalendarConnected] = useState(hasGoogleCalendarIntegration)
  const [notice, setNotice] = useState<CalendarNotice | null>(null)
  const [isCreating, startCreating] = useTransition()
  const [isGenerating, startGenerating] = useTransition()
  const [isSyncing, startSyncing] = useTransition()
  const router = useRouter()
  const visibleEnd = useMemo(() => addDays(visibleStart, 34), [visibleStart])
  const cells = useMemo(() => getCalendarCells(visibleStart), [visibleStart])
  const allEntries = useMemo(
    () => calendar.entries.map((entry) => replacementEntries[entry.id] ?? entry),
    [calendar.entries, replacementEntries],
  )
  const entries = useMemo(
    () => allEntries.filter(
      (entry) =>
        selectedPlatforms.includes(entry.platform) &&
        selectedStatuses.includes(entry.status),
    ),
    [allEntries, selectedPlatforms, selectedStatuses],
  )
  const entriesByDate = useMemo(
    () => groupEntriesByDate(entries),
    [entries],
  )
  const hasActiveFilters =
    selectedPlatforms.length !== platforms.length || selectedStatuses.length !== statuses.length
  const hasConnectedExportTarget = hasNotionIntegration || isGoogleCalendarConnected

  useEffect(() => {
    let isMounted = true

    async function syncGoogleCalendarConnectionState() {
      await Promise.resolve()

      const error = consumeCookie('google_calendar_oauth_error')
      const success = consumeCookie('google_calendar_oauth_success')

      try {
        const response = await fetch('/api/sync-google-calendar', {
          method: 'GET',
          cache: 'no-store',
        })
        const result = await response.json() as {
          connected?: boolean
          error?: string
        }

        if (!isMounted) {
          return
        }

        if (response.ok) {
          const isConnected = !!result.connected
          setIsGoogleCalendarConnected(isConnected)

          if (success && isConnected) {
            setNotice({
              type: 'success',
              message: 'Google Calendar is connected. You can export your calendar now.',
            })
          } else if (success) {
            setNotice({
              type: 'error',
              message: 'Google Calendar connection could not be verified. Please reconnect Google Calendar.',
            })
          } else if (error) {
            setNotice({
              type: 'error',
              message: `Google Calendar connection failed: ${error}`,
            })
          }
        } else if (success) {
          setIsGoogleCalendarConnected(false)
          setNotice({
            type: 'error',
            message: result.error || 'Google Calendar connection could not be verified. Please reconnect Google Calendar.',
          })
        } else if (error) {
          setIsGoogleCalendarConnected(false)
          setNotice({
            type: 'error',
            message: `Google Calendar connection failed: ${error}`,
          })
        }
      } catch {
        // Keep the server-rendered connection state if the lightweight check fails.
        if (isMounted && success) {
          setIsGoogleCalendarConnected(true)
          setNotice({
            type: 'success',
            message: 'Google Calendar is connected. You can export your calendar now.',
          })
        }
      }
    }

    syncGoogleCalendarConnectionState()

    return () => {
      isMounted = false
    }
  }, [])

  const handleEntryRegenerated = useCallback((replacement: CalendarEntry) => {
    setReplacementEntries((currentEntries) => ({
      ...currentEntries,
      [replacement.id]: replacement,
    }))
    setSelectedEntry((currentEntry) =>
      currentEntry?.id === replacement.id ? replacement : currentEntry,
    )
  }, [])

  const handleExportToNotion = () => {
    setNotice(null)

    if (!hasNotionIntegration) {
      try {
        startNotionOAuth()
      } catch (error) {
        setNotice({
          type: 'error',
          message: error instanceof Error ? error.message : 'Unable to connect Notion',
        })
      }
      return
    }

    startSyncing(async () => {
      try {
        const response = await fetch('/api/sync-notion', { method: 'POST' })
        const result = await response.json() as {
          syncedCount?: number
          error?: string
        }

        if (!response.ok) {
          throw new Error(result.error || 'Unable to export calendar to Notion')
        }

        setNotice({
          type: 'success',
          message: `Exported ${result.syncedCount ?? 0} calendar entries to Notion.`,
        })
      } catch (error) {
        setNotice({
          type: 'error',
          message: error instanceof Error ? error.message : 'Unable to export calendar to Notion',
        })
      }
    })
  }

  const handleExportToGoogleCalendar = () => {
    setNotice(null)

    if (!isGoogleCalendarConnected) {
      try {
        startGoogleCalendarOAuth()
      } catch (error) {
        setNotice({
          type: 'error',
          message: error instanceof Error ? error.message : 'Unable to connect Google Calendar',
        })
      }
      return
    }

    startSyncing(async () => {
      try {
        const response = await fetch('/api/sync-google-calendar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ entries: allEntries }),
        })
        const result = await response.json() as {
          syncedCount?: number
          error?: string
        }

        if (!response.ok) {
          if (response.status === 401) {
            setIsGoogleCalendarConnected(false)
          }

          throw new Error(result.error || 'Unable to export calendar to Google Calendar')
        }

        setNotice({
          type: 'success',
          message: `Exported ${result.syncedCount ?? 0} calendar entries to Google Calendar.`,
        })
      } catch (error) {
        setNotice({
          type: 'error',
          message: error instanceof Error ? error.message : 'Unable to export calendar to Google Calendar',
        })
      }
    })
  }

  const handleExport = (platform: 'notion' | 'google-calendar') => {
    setShowExportMenu(false)
    if (platform === 'notion') {
      handleExportToNotion()
    } else if (platform === 'google-calendar') {
      handleExportToGoogleCalendar()
    }
  }

  const togglePlatform = (platform: SocialPlatform) => {
    setSelectedPlatforms((currentPlatforms) =>
      currentPlatforms.includes(platform)
        ? currentPlatforms.filter((currentPlatform) => currentPlatform !== platform)
        : [...currentPlatforms, platform],
    )
  }

  const toggleStatus = (status: CalendarEntry['status']) => {
    setSelectedStatuses((currentStatuses) =>
      currentStatuses.includes(status)
        ? currentStatuses.filter((currentStatus) => currentStatus !== status)
        : [...currentStatuses, status],
    )
  }

  const resetFilters = () => {
    setSelectedPlatforms(platforms)
    setSelectedStatuses(statuses)
  }

  const handleAddContent = (scheduledAt: Date = visibleStart) => {
    setNotice(null)
    setSelectedEntry(null)
    setAddEntryScheduledAt(scheduledAt)
    setShowAddEntryModal(true)
  }

  const handleCreateEntry = (formData: FormData) => {
    setNotice(null)

    startCreating(async () => {
      try {
        const state = await createCalendarEntryAction(formData)

        if (state.error) {
          throw new Error(state.error)
        }

        setNotice({
          type: 'success',
          message: 'Your content idea has been added to the calendar.',
        })
        setShowAddEntryModal(false)
        router.refresh()
      } catch (error) {
        setNotice({
          type: 'error',
          message: error instanceof Error ? error.message : 'Unable to add content right now',
        })
      }
    })
  }

  const handleGenerateIdeas = () => {
    setNotice(null)

    startGenerating(async () => {
      try {
        const formData = new FormData()
        formData.set('startAt', visibleStart.toISOString())

        const result = await generateCalendarIdeasAction(formData)

        setNotice({
          type: 'success',
          message: `Generated ${result.count} ideas for this calendar.`,
        })
        router.refresh()
      } catch (error) {
        setNotice({
          type: 'error',
          message: error instanceof Error ? error.message : 'Unable to generate ideas right now',
        })
      }
    })
  }

  return (
    <section
      className={cn(
        'flex min-h-0 flex-col rounded-[30px] border p-5',
        'border-[#e9eaf1] bg-white shadow-[0_22px_60px_rgba(76,45,126,0.12)]',
        'dark:border-[#2a1f3d] dark:bg-[#130d1e] dark:shadow-[0_22px_60px_rgba(0,0,0,0.4)]',
        className,
      )}
    >
      <div className="flex shrink-0 flex-col gap-4 pb-5 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-[1.85rem] font-semibold tracking-[-0.04em] text-[#171b26] dark:text-[#e8e0f5]">
              Your Content Calendar
            </h2>
            <Info className="h-4 w-4 text-[#a4aabd] dark:text-[#4a3f5c]" />
          </div>
          <p className="mt-1 text-sm text-[#667085] dark:text-[#6b5f80]">30-day overview</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => handleAddContent(visibleStart)}
            className="flex items-center gap-2 rounded-2xl border px-5 py-3 text-sm font-medium transition border-[#e5e7ef] text-[#171b26] hover:bg-[#f8f9fc] dark:border-[#2a1f3d] dark:text-[#c4a8f0] dark:hover:bg-[#1e1529]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Content</span>
          </button>
          <button
            type="button"
            onClick={handleGenerateIdeas}
            disabled={isGenerating}
            className="flex items-center gap-2 rounded-2xl border px-5 py-3 text-sm font-medium transition border-[#e5e7ef] text-[#171b26] hover:bg-[#f8f9fc] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#2a1f3d] dark:text-[#c4a8f0] dark:hover:bg-[#1e1529]"
          >
            <Sparkles className={`h-4 w-4 ${isGenerating ? 'animate-pulse' : ''}`} />
            <span>{isGenerating ? 'Generating...' : 'Generate Ideas'}</span>
          </button>
          <button
            type="button"
            onClick={() => setVisibleStart((currentStart) => addDays(currentStart, -35))}
            aria-label="Previous calendar range"
            className="rounded-2xl border p-3 transition border-[#e5e7ef] text-[#171b26] hover:bg-[#f8f9fc] dark:border-[#2a1f3d] dark:text-[#c4a8f0] dark:hover:bg-[#1e1529]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setVisibleStart(getStartOfWeek(new Date()))}
            className="rounded-2xl border px-5 py-3 text-sm font-medium transition border-[#e5e7ef] text-[#171b26] hover:bg-[#f8f9fc] dark:border-[#2a1f3d] dark:text-[#c4a8f0] dark:hover:bg-[#1e1529]"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setVisibleStart((currentStart) => addDays(currentStart, 35))}
            aria-label="Next calendar range"
            className="rounded-2xl border p-3 transition border-[#e5e7ef] text-[#171b26] hover:bg-[#f8f9fc] dark:border-[#2a1f3d] dark:text-[#c4a8f0] dark:hover:bg-[#1e1529]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowDateMenu((isOpen) => !isOpen)}
              className="flex items-center gap-2 rounded-2xl border px-5 py-3 text-sm font-medium transition border-[#e5e7ef] text-[#171b26] hover:bg-[#f8f9fc] dark:border-[#2a1f3d] dark:text-[#c4a8f0] dark:hover:bg-[#1e1529]"
            >
              <span>{formatDateRange(visibleStart, visibleEnd)}</span>
              <ChevronDown className="h-4 w-4" />
            </button>
            {showDateMenu ? (
              <div className="absolute right-0 z-20 mt-2 w-56 rounded-2xl border p-2 text-sm shadow-[0_18px_42px_rgba(15,23,42,0.12)] border-[#e5e7ef] bg-white dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:shadow-[0_18px_42px_rgba(0,0,0,0.4)]">
                <button
                  type="button"
                  onClick={() => {
                    setVisibleStart(getStartOfWeek(new Date()))
                    setShowDateMenu(false)
                  }}
                  className="w-full rounded-xl px-3 py-2 text-left font-medium text-[#171b26] hover:bg-[#f8f9fc] dark:text-[#c4a8f0] dark:hover:bg-[#2a1f3d]"
                >
                  Current 30 days
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVisibleStart(getStartOfWeek(addDays(new Date(), 35)))
                    setShowDateMenu(false)
                  }}
                  className="w-full rounded-xl px-3 py-2 text-left font-medium text-[#171b26] hover:bg-[#f8f9fc] dark:text-[#c4a8f0] dark:hover:bg-[#2a1f3d]"
                >
                  Next 30 days
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVisibleStart(getStartOfWeek(new Date(allEntries[0]?.scheduledAt ?? calendar.startsAt)))
                    setShowDateMenu(false)
                  }}
                  className="w-full rounded-xl px-3 py-2 text-left font-medium text-[#171b26] hover:bg-[#f8f9fc] dark:text-[#c4a8f0] dark:hover:bg-[#2a1f3d]"
                >
                  First planned post
                </button>
              </div>
            ) : null}
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowFilters((isOpen) => !isOpen)}
              className={`rounded-2xl border px-5 py-3 text-sm font-medium transition hover:bg-[#f8f9fc] dark:hover:bg-[#1e1529] ${
                hasActiveFilters
                  ? 'border-[#2d6df6] bg-[#eef4ff] text-[#2d6df6] dark:border-[#3a5cb5] dark:bg-[#0f1f3d] dark:text-[#7ba7f7]'
                  : 'border-[#e5e7ef] text-[#171b26] dark:border-[#2a1f3d] dark:text-[#c4a8f0]'
              }`}
            >
              Filters{hasActiveFilters ? ` (${entries.length})` : ''}
            </button>
            {showFilters ? (
              <div className="absolute right-0 z-20 mt-2 w-72 rounded-2xl border p-4 text-sm shadow-[0_18px_42px_rgba(15,23,42,0.12)] border-[#e5e7ef] bg-white dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:shadow-[0_18px_42px_rgba(0,0,0,0.4)]">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-[#171b26] dark:text-[#e8e0f5]">Filters</p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="font-medium text-[#2d6df6] hover:text-[#1f56cc] dark:text-[#7ba7f7] dark:hover:text-[#a5c4fc]"
                  >
                    Reset
                  </button>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8f96ab] dark:text-[#6b5f80]">
                    Platforms
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {platforms.map((platform) => (
                      <label key={platform} className="flex items-center gap-2 rounded-xl border px-3 py-2 border-[#edf0f6] text-[#344054] dark:border-[#2a1f3d] dark:text-[#c4a8f0]">
                        <input
                          type="checkbox"
                          checked={selectedPlatforms.includes(platform)}
                          onChange={() => togglePlatform(platform)}
                          className="h-4 w-4 accent-[#2d6df6]"
                        />
                        <span>{platform}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8f96ab] dark:text-[#6b5f80]">
                    Status
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {statuses.map((status) => (
                      <label key={status} className="flex items-center gap-2 rounded-xl border px-3 py-2 border-[#edf0f6] text-[#344054] dark:border-[#2a1f3d] dark:text-[#c4a8f0]">
                        <input
                          type="checkbox"
                          checked={selectedStatuses.includes(status)}
                          onChange={() => toggleStatus(status)}
                          className="h-4 w-4 accent-[#2d6df6]"
                        />
                        <span className="capitalize">{status}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowExportMenu((isOpen) => !isOpen)}
              disabled={isSyncing}
              className="flex items-center gap-2 rounded-2xl bg-[#9d62f0] px-5 py-3 text-sm font-semibold text-white hover:bg-[#8a51e8] disabled:cursor-not-allowed disabled:opacity-60">
              <Share2 className="h-4 w-4" />
              <span>
                {isSyncing ? 'Exporting...' : hasConnectedExportTarget ? 'Export' : 'Connect'}
              </span>
              <ChevronDown className="h-4 w-4" />
            </button>
            {showExportMenu ? (
              <div className="absolute right-0 z-20 mt-2 w-72 rounded-2xl border shadow-[0_18px_42px_rgba(15,23,42,0.12)] border-[#e5e7ef] bg-white dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:shadow-[0_18px_42px_rgba(0,0,0,0.4)]">
                <button
                  type="button"
                  onClick={() => handleExport('notion')}
                  disabled={isSyncing}
                  className="w-full px-4 py-3 text-left text-sm font-medium hover:bg-[#f8f9fc] disabled:opacity-50 disabled:cursor-not-allowed first:rounded-t-2xl text-[#171b26] dark:text-[#c4a8f0] dark:hover:bg-[#2a1f3d]"
                >
                  <div className="flex items-center justify-between">
                    <span>{hasNotionIntegration ? 'Export to Notion' : 'Connect Notion'}</span>
                    {hasNotionIntegration ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-[#2d6df6] dark:text-[#7ba7f7]">
                        <CheckCircle className="h-4 w-4" />
                        Connected
                      </span>
                    ) : null}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleExport('google-calendar')}
                  disabled={isSyncing}
                  className="w-full px-4 py-3 text-left text-sm font-medium hover:bg-[#f8f9fc] disabled:opacity-50 disabled:cursor-not-allowed border-t last:rounded-b-2xl text-[#171b26] border-[#edf0f6] dark:text-[#c4a8f0] dark:border-[#2a1f3d] dark:hover:bg-[#2a1f3d]"
                >
                  <div className="flex items-center justify-between">
                    <span>{isGoogleCalendarConnected ? 'Export to Google Calendar' : 'Connect Google Calendar'}</span>
                    {isGoogleCalendarConnected ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-[#2d6df6] dark:text-[#7ba7f7]">
                        <CheckCircle className="h-4 w-4" />
                        Connected
                      </span>
                    ) : null}
                  </div>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {notice ? (
        <div
          className={`mt-4 flex items-start gap-3 rounded-2xl border p-4 text-sm ${
            notice.type === 'success'
              ? 'border-[#d1fae5] bg-[#ecfdf5] text-[#065f46] dark:border-[#064e3b] dark:bg-[#022c22] dark:text-[#6ee7b7]'
              : 'border-[#fee2e2] bg-[#fef2f2] text-[#7f1d1d] dark:border-[#4a1515] dark:bg-[#2a0a0a] dark:text-[#fca5a5]'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle className="mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          )}
          <p className="font-medium">{notice.message}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="ml-auto text-current/70 hover:text-current"
            aria-label="Dismiss calendar notice"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <div className="grid min-h-[620px] flex-1 grid-cols-7 grid-rows-[auto_repeat(5,minmax(0,1fr))] overflow-hidden rounded-[22px] border border-[#edf0f6] dark:border-[#2a1f3d]">
        {calendarDays.map((day) => (
          <div
            key={day}
            className="border-b border-[#edf0f6] bg-[#fbfcfe] px-3 py-3 text-center text-xs font-semibold text-[#667085] sm:text-sm dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#6b5f80]"
          >
            {day}
          </div>
        ))}

        {cells.map((date, index) => {
          const dayEntries = entriesByDate.get(getEntryKey(date)) ?? []
          const isEndOfWeek = (index + 1) % 7 === 0

          return (
            <div
              key={date.toISOString()}
              className={`group relative min-h-0 overflow-hidden border-t border-[#edf0f6] p-2.5 sm:p-3 dark:border-[#2a1f3d] ${
                isEndOfWeek ? '' : 'border-r dark:border-r-[#2a1f3d]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleAddContent(date)}
                  className="text-sm text-[#363c4a] hover:text-[#111318] dark:text-[#6b5f80] dark:hover:text-[#c4a8f0]"
                  aria-label={`Add content for ${date.toDateString()}`}
                >
                  {date.getDate()}
                </button>

                <button
                  type="button"
                  onClick={() => handleAddContent(date)}
                  aria-label={`Add content for ${date.toDateString()}`}
                  title="Add content"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-transparent text-[#8f96ab] opacity-0 transition hover:border-[#e5e7ef] hover:bg-white hover:text-[#111318] group-hover:opacity-100 focus:opacity-100 dark:text-[#4a3f5c] dark:hover:border-[#2a1f3d] dark:hover:bg-[#1e1529] dark:hover:text-[#c4a8f0]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 max-h-[calc(100%-1.75rem)] space-y-2 overflow-y-auto pr-1">
                {dayEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className={`rounded-xl px-2.5 py-2 text-xs ${platformLegend[entry.platform].tone} ${platformLegend[entry.platform].darkTone}`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedEntry(entry)}
                      className="w-full text-left"
                    >
                      <p className="line-clamp-2 font-semibold">{entry.title}</p>
                      <p className="mt-1 opacity-80">{formatTime(entry.scheduledAt)}</p>
                      <p className="mt-1 opacity-70">{entry.platform} · {entry.format}</p>
                      <p className="mt-1 truncate opacity-70">{entry.pillar}</p>
                        <span className={cn(
                          'mt-1.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                          entry.status === 'published' && 'bg-green-500/20 text-green-700 dark:text-green-400',
                          entry.status === 'scheduled' && 'bg-blue-500/20 text-blue-700 dark:text-blue-400',
                          entry.status === 'draft' && 'bg-white/30 text-current',
                        )}>
                          {entry.status}
                        </span>
                    </button>
                    <RegenerateEntryButton
                      entry={entry}
                      avoidTitles={entries.map((calendarEntry) => calendarEntry.title)}
                      onRegenerated={handleEntryRegenerated}
                      compact
                    />
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-4 flex shrink-0 flex-col gap-4 text-sm text-[#667085] md:flex-row md:items-center md:justify-between dark:text-[#6b5f80]">
        <div className="flex flex-wrap items-center gap-5">
          {Object.entries(platformLegend).map(([label, platform]) => (
            <div key={label} className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: platform.color }}
              />
              <span>{label}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowFullCalendar(true)}
          className="font-medium text-[#2d6df6] hover:text-[#1f56cc] dark:text-[#7ba7f7] dark:hover:text-[#a5c4fc]"
        >
          View Full Calendar
        </button>
      </div>

      {selectedEntry ? (
        <EditEntryModal
          entry={selectedEntry}
          avoidTitles={entries.map((calendarEntry) => calendarEntry.title)}
          onRegenerated={handleEntryRegenerated}
          onClose={() => setSelectedEntry(null)}
        />
      ) : null}

      {showFullCalendar ? (
        <FullCalendarModal
          entries={entries}
          onSelectEntry={setSelectedEntry}
          onClose={() => setShowFullCalendar(false)}
        />
      ) : null}

      {showAddEntryModal ? (
        <AddEntryModal
          contentPillars={contentPillars}
          defaultPlatform={selectedPlatforms[0] ?? platforms[0]}
          defaultScheduledAt={addEntryScheduledAt}
          onCreate={handleCreateEntry}
          onClose={() => setShowAddEntryModal(false)}
          isSaving={isCreating}
        />
      ) : null}
    </section>
  )
}

function RegenerateEntryButton({
  entry,
  avoidTitles,
  onRegenerated,
  compact = false,
}: {
  entry: CalendarEntry
  avoidTitles: string[]
  onRegenerated: (entry: CalendarEntry) => void
  compact?: boolean
}) {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function formAction(formData: FormData) {
    setError(null)

    startTransition(async () => {
      const state = await regenerateCalendarEntryAction(initialRegenerateState, formData)

      if (state.entry) {
        onRegenerated(state.entry)
        return
      }

      setError(state.error)
    })
  }

  return (
    <form
      action={formAction}
      className={compact ? 'mt-2' : 'shrink-0'}
      title={error ?? undefined}
    >
      <input type="hidden" name="entryId" value={entry.id} />
      <input type="hidden" name="title" value={entry.title} />
      <input type="hidden" name="hook" value={entry.hook} />
      <input type="hidden" name="script" value={entry.script} />
      <input type="hidden" name="caption" value={entry.caption} />
      <input type="hidden" name="format" value={entry.format} />
      <input type="hidden" name="platform" value={entry.platform} />
      <input type="hidden" name="hashtags" value={entry.hashtags.join(', ')} />
      <input type="hidden" name="pillar" value={entry.pillar} />
      <input type="hidden" name="scheduledAt" value={entry.scheduledAt} />
      <input type="hidden" name="status" value={entry.status} />
      <input type="hidden" name="avoidTitles" value={JSON.stringify(avoidTitles)} />
      <button
        type="submit"
        disabled={isPending}
        title={error ?? 'Generate a new idea for this slot'}
        aria-label="Generate a new idea for this slot"
        className={`inline-flex cursor-pointer items-center justify-center rounded-full border border-current/20 bg-white/70 text-current transition hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed dark:bg-white/10 dark:hover:bg-white/20 ${
          compact ? 'h-7 w-7' : 'h-9 w-9'
        }`}
      >
        <Shuffle className={`${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} ${isPending ? 'animate-spin' : ''}`} />
      </button>
    </form>
  )
}

function createRegenerateFormData(entry: CalendarEntry, avoidTitles: string[]) {
  const formData = new FormData()

  formData.set('entryId', entry.id)
  formData.set('title', entry.title)
  formData.set('hook', entry.hook)
  formData.set('script', entry.script)
  formData.set('caption', entry.caption)
  formData.set('format', entry.format)
  formData.set('platform', entry.platform)
  formData.set('hashtags', entry.hashtags.join(', '))
  formData.set('pillar', entry.pillar)
  formData.set('scheduledAt', entry.scheduledAt)
  formData.set('status', entry.status)
  formData.set('avoidTitles', JSON.stringify(avoidTitles))

  return formData
}

function EditEntryModal({
  entry,
  avoidTitles,
  onRegenerated,
  onClose,
}: {
  entry: CalendarEntry
  avoidTitles: string[]
  onRegenerated: (entry: CalendarEntry) => void
  onClose: () => void
}) {
  const [draftEntry, setDraftEntry] = useState(entry)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const [isSaving, startSaving] = useTransition()
  const [isDeleting, startDeleting] = useTransition()
  const [confirmDelete, setConfirmDelete] = useState(false)

  const updateDraftEntry = useCallback((updates: Partial<CalendarEntry>) => {
    setDraftEntry((currentEntry) => ({ ...currentEntry, ...updates }))
  }, [])

  const platformMeta = platformLegend[draftEntry.platform]

  function handleShuffle() {
    setError(null)
    startTransition(async () => {
      const formData = createRegenerateFormData(draftEntry, avoidTitles)
      const state = await regenerateCalendarEntryAction(initialRegenerateState, formData)
      if (state.entry) {
        setDraftEntry(state.entry)
        onRegenerated(state.entry)
        return
      }
      setError(state.error)
    })
  }

  function handleSave(formData: FormData) {
    setError(null)
    startSaving(async () => {
      try {
        await updateCalendarEntryAction(formData)
        onClose()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to save changes')
      }
    })
  }

  function handleDelete() {
    setError(null)
    startDeleting(async () => {
      try {
        await deleteCalendarEntryAction(draftEntry.id)
        onClose()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to delete this post')
        setConfirmDelete(false)
      }
    })
  }

  const statusConfig = {
    draft: {
      label: 'Draft',
      bg: 'bg-[#f5f5f5] dark:bg-white/8',
      active: 'bg-white dark:bg-[#2a1f3d] shadow-sm text-[#344054] dark:text-[#e8e0f5]',
      dot: 'bg-[#8f96ab]',
    },
    scheduled: {
      label: 'Scheduled',
      bg: 'bg-[#f5f5f5] dark:bg-white/8',
      active: 'bg-white dark:bg-[#0f1f3d] shadow-sm text-[#2d6df6] dark:text-[#7ba7f7]',
      dot: 'bg-[#2d6df6]',
    },
    published: {
      label: 'Published',
      bg: 'bg-[#f5f5f5] dark:bg-white/8',
      active: 'bg-white dark:bg-[#0f2e1a] shadow-sm text-[#2c9656] dark:text-[#4ade80]',
      dot: 'bg-[#2c9656]',
    },
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#111318]/40 backdrop-blur-[3px]">
      {/* Backdrop close */}
      <button
        type="button"
        aria-label="Close edit panel"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      {/* Delete confirm dialog */}
      {confirmDelete ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center px-4">
          <div className="w-[360px] rounded-3xl p-6 shadow-[0_30px_90px_rgba(15,23,42,0.28)] bg-white dark:bg-[#1a1325]">
            <div className="flex flex-col items-center text-center">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#fff1f0] dark:bg-[#2a0a0a]">
                <Trash2 className="h-5 w-5 text-[#c2410c] dark:text-[#fca5a5]" />
              </div>
              <h3 className="text-base font-semibold text-[#111318] dark:text-[#e8e0f5]">
                Delete this entry?
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#667085] dark:text-[#6b5f80]">
                This will permanently remove this post from your calendar and cannot be undone.
              </p>
            </div>
            <div className="mt-6 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={isDeleting}
                className="flex-1 rounded-2xl border px-4 py-2.5 text-sm font-medium disabled:opacity-60 border-[#e5e7ef] text-[#667085] hover:bg-[#f8f9fc] dark:border-[#2a1f3d] dark:text-[#a590c4] dark:hover:bg-[#2a1f3d]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex-1 rounded-2xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 bg-[#c2410c] hover:bg-[#b91c1c]"
              >
                {isDeleting ? 'Deleting...' : 'Yes, delete'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Panel */}
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[520px] flex-col bg-white shadow-[0_30px_90px_rgba(15,23,42,0.2)] dark:bg-[#130d1e] dark:shadow-[0_30px_90px_rgba(0,0,0,0.6)]">

        {/* ── Header ── */}
        <div className="flex-shrink-0 border-b border-[#edf0f6] dark:border-[#2a1f3d]">
          {/* Top bar */}
          <div className="flex items-center justify-between px-6 pt-5 pb-4">
            <div className="flex items-center gap-2.5">
              {/* Platform dot */}
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: platformMeta.color }}
              />
              <span className={cn(
                'rounded-full px-2.5 py-1 text-xs font-semibold',
                platformMeta.tone,
                platformMeta.darkTone,
              )}>
                {draftEntry.platform}
              </span>
              <span className="text-[#d0d5dd] dark:text-[#3a2f4a]">·</span>
              <span className="text-xs font-medium text-[#667085] dark:text-[#6b5f80]">
                {draftEntry.format}
              </span>
              <span className="text-[#d0d5dd] dark:text-[#3a2f4a]">·</span>
              <span className="text-xs font-medium text-[#667085] dark:text-[#6b5f80]">
                {formatShortDate(draftEntry.scheduledAt)} · {formatTime(draftEntry.scheduledAt)}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleShuffle}
                disabled={isPending || isSaving}
                title="Regenerate idea"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#667085] transition hover:bg-[#f4f0ff] hover:text-[#9d62f0] disabled:opacity-40 dark:text-[#6b5f80] dark:hover:bg-[#2a1f3d] dark:hover:text-[#c4a8f0]"
              >
                <Shuffle className={cn('h-4 w-4', isPending && 'animate-spin')} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#667085] transition hover:bg-[#f4f0ff] hover:text-[#111318] dark:text-[#6b5f80] dark:hover:bg-[#2a1f3d] dark:hover:text-[#e8e0f5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Title + error */}
          <div className="px-6 pb-5">
            <h2 className="text-[1.4rem] font-semibold leading-snug tracking-[-0.03em] text-[#111318] dark:text-[#e8e0f5]">
              {draftEntry.title}
            </h2>
            {error ? (
              <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-[#c2410c]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#c2410c]" />
                {error}
              </p>
            ) : null}
          </div>
        </div>

        {/* ── Form ── */}
        <form action={handleSave} className="flex min-h-0 flex-1 flex-col">
          <input type="hidden" name="entryId" value={draftEntry.id} />
          <input type="hidden" name="scheduledAt" value={draftEntry.scheduledAt} />

          <div className="min-h-0 flex-1 overflow-y-auto">

            {/* Section: Status */}
            <div className="px-6 py-5 border-b border-[#f2f4f7] dark:border-[#1e1529]">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8f96ab] dark:text-[#4a3f5c]">
                Status
              </p>
              <input type="hidden" name="status" value={draftEntry.status} />
              <div className="flex gap-2">
                {(['draft', 'scheduled', 'published'] as const).map((s) => {
                  const cfg = statusConfig[s]
                  const isActive = draftEntry.status === s
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => updateDraftEntry({ status: s })}
                      className={cn(
                        'flex flex-1 items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium transition',
                        isActive
                          ? cn(
                              'border-transparent',
                              s === 'draft' && 'bg-[#f2f4f7] text-[#344054] dark:bg-[#2a1f3d] dark:text-[#e8e0f5]',
                              s === 'scheduled' && 'bg-[#eef4ff] text-[#2d6df6] dark:bg-[#0f1f3d] dark:text-[#7ba7f7]',
                              s === 'published' && 'bg-[#ecfdf5] text-[#2c9656] dark:bg-[#0f2e1a] dark:text-[#4ade80]',
                            )
                          : 'border-[#edf0f6] bg-white text-[#667085] hover:bg-[#f8f9fc] dark:border-[#2a1f3d] dark:bg-transparent dark:text-[#6b5f80] dark:hover:bg-[#1e1529]',
                      )}
                    >
                      <span className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        isActive
                          ? s === 'draft' ? 'bg-[#8f96ab]'
                          : s === 'scheduled' ? 'bg-[#2d6df6] dark:bg-[#7ba7f7]'
                          : 'bg-[#2c9656] dark:bg-[#4ade80]'
                          : 'bg-[#d0d5dd] dark:bg-[#3a2f4a]',
                      )} />
                      <span className="capitalize">{s}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Section: Content */}
            <div className="space-y-4 px-6 py-5 border-b border-[#f2f4f7] dark:border-[#1e1529]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8f96ab] dark:text-[#4a3f5c]">
                Content
              </p>

              <label className="block">
                <span className="text-xs font-medium text-[#667085] dark:text-[#6b5f80]">Title</span>
                <input
                  required
                  name="title"
                  value={draftEntry.title}
                  onChange={(e) => updateDraftEntry({ title: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#edf0f6] bg-[#fafbfc] px-3.5 py-2.5 text-sm text-[#111318] outline-none transition focus:border-[#9d62f0] focus:bg-white focus:ring-3 focus:ring-[#9d62f0]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#c4a8f0]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#667085] dark:text-[#6b5f80]">Hook</span>
                <input
                  required
                  name="hook"
                  value={draftEntry.hook}
                  onChange={(e) => updateDraftEntry({ hook: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#edf0f6] bg-[#fafbfc] px-3.5 py-2.5 text-sm text-[#111318] outline-none transition focus:border-[#9d62f0] focus:bg-white focus:ring-3 focus:ring-[#9d62f0]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#c4a8f0]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#667085] dark:text-[#6b5f80]">Script</span>
                <textarea
                  required
                  name="script"
                  rows={5}
                  value={draftEntry.script}
                  onChange={(e) => updateDraftEntry({ script: e.target.value })}
                  className="mt-1.5 w-full resize-none rounded-xl border border-[#edf0f6] bg-[#fafbfc] px-3.5 py-2.5 text-sm leading-6 text-[#111318] outline-none transition focus:border-[#9d62f0] focus:bg-white focus:ring-3 focus:ring-[#9d62f0]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#c4a8f0]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#667085] dark:text-[#6b5f80]">Caption</span>
                <textarea
                  required
                  name="caption"
                  rows={5}
                  value={draftEntry.caption}
                  onChange={(e) => updateDraftEntry({ caption: e.target.value })}
                  className="mt-1.5 w-full resize-none rounded-xl border border-[#edf0f6] bg-[#fafbfc] px-3.5 py-2.5 text-sm leading-6 text-[#111318] outline-none transition focus:border-[#9d62f0] focus:bg-white focus:ring-3 focus:ring-[#9d62f0]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#c4a8f0]"
                />
              </label>
            </div>

            {/* Section: Publishing */}
            <div className="space-y-4 px-6 py-5 border-b border-[#f2f4f7] dark:border-[#1e1529]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8f96ab] dark:text-[#4a3f5c]">
                Publishing
              </p>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-[#667085] dark:text-[#6b5f80]">Platform</span>
                  <select
                    required
                    name="platform"
                    value={draftEntry.platform}
                    onChange={(e) => updateDraftEntry({ platform: e.target.value as SocialPlatform })}
                    className="mt-1.5 w-full rounded-xl border border-[#edf0f6] bg-[#fafbfc] px-3.5 py-2.5 text-sm text-[#111318] outline-none transition focus:border-[#9d62f0] focus:bg-white focus:ring-3 focus:ring-[#9d62f0]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#c4a8f0]"
                  >
                    {platforms.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#667085] dark:text-[#6b5f80]">Format</span>
                  <select
                    required
                    name="format"
                    value={draftEntry.format}
                    onChange={(e) => updateDraftEntry({ format: e.target.value as ContentFormat })}
                    className="mt-1.5 w-full rounded-xl border border-[#edf0f6] bg-[#fafbfc] px-3.5 py-2.5 text-sm text-[#111318] outline-none transition focus:border-[#9d62f0] focus:bg-white focus:ring-3 focus:ring-[#9d62f0]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#c4a8f0]"
                  >
                    {formats.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </label>
              </div>
            </div>

            {/* Section: Details */}
            <div className="space-y-4 px-6 py-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8f96ab] dark:text-[#4a3f5c]">
                Details
              </p>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-[#667085] dark:text-[#6b5f80]">Pillar</span>
                  <input
                    required
                    name="pillar"
                    value={draftEntry.pillar}
                    onChange={(e) => updateDraftEntry({ pillar: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-[#edf0f6] bg-[#fafbfc] px-3.5 py-2.5 text-sm text-[#111318] outline-none transition focus:border-[#9d62f0] focus:bg-white focus:ring-3 focus:ring-[#9d62f0]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#c4a8f0]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#667085] dark:text-[#6b5f80]">Hashtags</span>
                  <input
                    required
                    name="hashtags"
                    value={draftEntry.hashtags.join(', ')}
                    onChange={(e) => updateDraftEntry({
                      hashtags: e.target.value.split(',').map((h) => h.trim()).filter(Boolean),
                    })}
                    className="mt-1.5 w-full rounded-xl border border-[#edf0f6] bg-[#fafbfc] px-3.5 py-2.5 text-sm text-[#111318] outline-none transition focus:border-[#9d62f0] focus:bg-white focus:ring-3 focus:ring-[#9d62f0]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#c4a8f0]"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* ── Footer ── */}
          <div className="flex-shrink-0 flex items-center justify-between gap-3 border-t border-[#edf0f6] px-6 py-4 dark:border-[#2a1f3d] bg-white dark:bg-[#130d1e]">
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              disabled={isSaving || isPending || isDeleting}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium disabled:opacity-50 border-[#fecdca] text-[#c2410c] hover:bg-[#fff1f0] dark:border-[#4a1515] dark:text-[#fca5a5] dark:hover:bg-[#2a0a0a]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving || isDeleting}
                className="rounded-xl border px-4 py-2 text-sm font-medium disabled:opacity-50 border-[#e5e7ef] text-[#667085] hover:bg-[#f8f9fc] dark:border-[#2a1f3d] dark:text-[#a590c4] dark:hover:bg-[#1e1529]"
              >
                Cancel
              </button>
              <button
                disabled={isSaving || isPending || isDeleting}
                className="rounded-xl px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 bg-[#9d62f0] hover:bg-[#8a51e8] dark:bg-[#c4a8f0] dark:text-[#0f0b17] dark:hover:bg-[#d4bcf5]"
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  )
}

function FullCalendarModal({
  entries,
  onSelectEntry,
  onClose,
}: {
  entries: CalendarEntry[]
  onSelectEntry: (entry: CalendarEntry) => void
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 bg-[#111318]/35 backdrop-blur-[2px]">
      <button
        type="button"
        aria-label="Close full calendar"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[560px] flex-col shadow-[0_30px_90px_rgba(15,23,42,0.28)] bg-white dark:bg-[#130d1e] dark:shadow-[0_30px_90px_rgba(0,0,0,0.6)]">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b px-6 py-5 border-[#edf0f6] bg-white dark:border-[#2a1f3d] dark:bg-[#130d1e]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8f96ab] dark:text-[#4a3f5c]">
              Full Calendar
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[#111318] dark:text-[#e8e0f5]">
              {entries.length} planned posts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border p-2 border-[#e5e7ef] text-[#667085] hover:bg-[#f8f9fc] dark:border-[#2a1f3d] dark:text-[#6b5f80] dark:hover:bg-[#1e1529]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {entries.length ? (
            <div className="space-y-3">
              {entries
                .slice()
                .sort(
                  (first, second) =>
                    new Date(first.scheduledAt).getTime() - new Date(second.scheduledAt).getTime(),
                )
                .map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      onSelectEntry(entry)
                      onClose()
                    }}
                    className="w-full rounded-2xl border p-4 text-left transition hover:border-[#d8deeb] hover:bg-white border-[#edf0f6] bg-[#fcfcfd] dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:hover:border-[#3a2f4a] dark:hover:bg-[#1e1529]"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#667085] dark:text-[#6b5f80]">
                      <span>{formatShortDate(entry.scheduledAt)}</span>
                      <span>-</span>
                      <span>{formatTime(entry.scheduledAt)}</span>
                      <span>-</span>
                      <span>{entry.platform}</span>
                      <span>-</span>
                      <span className={cn(
                        'inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                        entry.status === 'published' && 'bg-green-500/20 text-green-700 dark:text-green-400',
                        entry.status === 'scheduled' && 'bg-blue-500/20 text-blue-700 dark:text-blue-400',
                        entry.status === 'draft' && 'bg-white/30 text-current',
                      )}>
                        {entry.status}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-semibold leading-5 text-[#171b26] dark:text-[#e8e0f5]">
                      {entry.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#667085] dark:text-[#6b5f80]">
                      {entry.caption}
                    </p>
                  </button>
                ))}
            </div>
          ) : (
            <div className="rounded-2xl border p-5 text-sm border-[#edf0f6] bg-[#fcfcfd] text-[#667085] dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#6b5f80]">
              No posts match the current filters.
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}

function AddEntryModal({
  contentPillars,
  defaultPlatform,
  defaultScheduledAt,
  onCreate,
  onClose,
  isSaving,
}: {
  contentPillars: DashboardSnapshot['contentPillars']
  defaultPlatform: SocialPlatform
  defaultScheduledAt: Date
  onCreate: (formData: FormData) => void
  onClose: () => void
  isSaving: boolean
}) {
  const defaultPillar = contentPillars[0]?.title ?? ''

  const [title, setTitle] = useState('')
  const [hook, setHook] = useState('')
  const [script, setScript] = useState('')
  const [caption, setCaption] = useState('')
  const [hashtags, setHashtags] = useState('')
  const [platform, setPlatform] = useState<SocialPlatform>(defaultPlatform)
  const [format, setFormat] = useState<ContentFormat>(formats[0])
  const [pillar, setPillar] = useState(defaultPillar)
  const [topic, setTopic] = useState('')
  const [generateError, setGenerateError] = useState<string | null>(null)
  const [isGenerating, startGenerating] = useTransition()

  const handleGenerateIdea = () => {
    setGenerateError(null)

    startGenerating(async () => {
      const formData = new FormData()
      formData.set('platform', platform)
      formData.set('format', format)
      formData.set('pillar', pillar || defaultPillar || 'general')
      if (topic.trim()) formData.set('topic', topic.trim())

      const result = await generateSingleIdeaAction(formData)

      if (result.error || !result.idea) {
        setGenerateError(result.error ?? 'Unable to generate an idea right now')
        return
      }

      const { idea } = result
      setTitle(idea.title)
      setHook(idea.hook)
      setScript(idea.script)
      setCaption(idea.caption)
      setHashtags(idea.hashtags.join(' '))
    })
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#111318]/35 backdrop-blur-[2px]">
      <button
        type="button"
        aria-label="Close add content panel"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[560px] flex-col shadow-[0_30px_90px_rgba(15,23,42,0.28)] bg-white dark:bg-[#130d1e] dark:shadow-[0_30px_90px_rgba(0,0,0,0.6)]">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b px-6 py-5 border-[#edf0f6] bg-white dark:border-[#2a1f3d] dark:bg-[#130d1e]">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8f96ab] dark:text-[#4a3f5c]">
              Add Content
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[#111318] dark:text-[#e8e0f5]">
              Create a new idea
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border p-2 border-[#e5e7ef] text-[#667085] hover:bg-[#f8f9fc] dark:border-[#2a1f3d] dark:text-[#6b5f80] dark:hover:bg-[#1e1529]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form action={onCreate} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">

            <div className="rounded-2xl border px-4 py-4 border-[#e5e7ef] bg-[#fbfcfe] dark:border-[#2a1f3d] dark:bg-[#1a1325]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#9d62f0]" />
                  <span className="text-sm font-semibold text-[#344054] dark:text-[#c4a8f0]">Generate with AI</span>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateIdea}
                  disabled={isGenerating || isSaving}
                  className="flex items-center gap-2 rounded-xl bg-[#9d62f0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8a51e8] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isGenerating ? (
                    <>
                      <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      <span>Generating…</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Generate idea</span>
                    </>
                  )}
                </button>
              </div>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Optional: describe a topic or niche (e.g. skincare for beginners)"
                className="mt-3 w-full rounded-xl border px-3 py-2.5 text-sm outline-none border-[#dfe4ee] bg-white focus:border-[#9d62f0] focus:ring-4 focus:ring-[#9d62f0]/10 dark:border-[#2a1f3d] dark:bg-[#0f0b17] dark:text-[#e8e0f5] dark:placeholder:text-[#4a3f5c] dark:focus:border-[#9d62f0]"
              />
              {generateError ? (
                <p className="mt-2 text-xs font-medium text-red-500">{generateError}</p>
              ) : isGenerating ? (
                <p className="mt-2 text-xs text-[#8f96ab] dark:text-[#4a3f5c]">Asking Sage to brainstorm your content idea…</p>
              ) : null}
            </div>

            <label className="block">
              <span className="text-sm font-medium text-[#344054] dark:text-[#a590c4]">Title</span>
              <input
                required
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="A specific, scroll-stopping title"
                className="mt-2 w-full rounded-2xl border border-[#dfe4ee] px-4 py-3 text-sm outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#7ba7f7]"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-[#344054] dark:text-[#a590c4]">Hook</span>
              <input
                required
                name="hook"
                value={hook}
                onChange={(e) => setHook(e.target.value)}
                placeholder="A strong opening line"
                className="mt-2 w-full rounded-2xl border border-[#dfe4ee] px-4 py-3 text-sm outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#7ba7f7]"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-[#344054] dark:text-[#a590c4]">Script</span>
              <textarea
                required
                name="script"
                rows={6}
                value={script}
                onChange={(e) => setScript(e.target.value)}
                placeholder="Shot list or speaking notes"
                className="mt-2 w-full resize-none rounded-2xl border border-[#dfe4ee] px-4 py-3 text-sm leading-6 outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#7ba7f7]"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-[#344054] dark:text-[#a590c4]">Caption</span>
              <textarea
                required
                name="caption"
                rows={6}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write the caption your audience will actually read"
                className="mt-2 w-full resize-none rounded-2xl border border-[#dfe4ee] px-4 py-3 text-sm leading-6 outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#7ba7f7]"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-[#344054] dark:text-[#a590c4]">Platform</span>
                <select
                  required
                  name="platform"
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as SocialPlatform)}
                  className="mt-2 w-full rounded-2xl border border-[#dfe4ee] px-4 py-3 text-sm outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#7ba7f7]"
                >
                  {platforms.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-sm font-medium text-[#344054] dark:text-[#a590c4]">Format</span>
                <select
                  required
                  name="format"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as ContentFormat)}
                  className="mt-2 w-full rounded-2xl border border-[#dfe4ee] px-4 py-3 text-sm outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#7ba7f7]"
                >
                  {formats.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-[#344054] dark:text-[#a590c4]">Pillar</span>
                <input
                  required
                  name="pillar"
                  value={pillar}
                  onChange={(e) => setPillar(e.target.value)}
                  placeholder={defaultPillar || 'Your content pillar'}
                  className="mt-2 w-full rounded-2xl border border-[#dfe4ee] px-4 py-3 text-sm outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#7ba7f7]"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-[#344054] dark:text-[#a590c4]">Scheduled for</span>
                <input
                  required
                  type="datetime-local"
                  name="scheduledAt"
                  defaultValue={formatDateTimeLocal(getDefaultScheduledAt(defaultScheduledAt))}
                  className="mt-2 w-full rounded-2xl border border-[#dfe4ee] px-4 py-3 text-sm outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#7ba7f7]"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-sm font-medium text-[#344054] dark:text-[#a590c4]">Hashtags</span>
              <input
                name="hashtags"
                value={hashtags}
                onChange={(e) => setHashtags(e.target.value)}
                placeholder="#brand #content #strategy"
                className="mt-2 w-full rounded-2xl border border-[#dfe4ee] px-4 py-3 text-sm outline-none focus:border-[#2d6df6] focus:ring-4 focus:ring-[#2d6df6]/10 dark:border-[#2a1f3d] dark:bg-[#1a1325] dark:text-[#e8e0f5] dark:focus:border-[#7ba7f7]"
              />
            </label>

            <input type="hidden" name="status" value="draft" />
          </div>

          <div className="sticky bottom-0 flex justify-end gap-3 border-t px-6 py-4 border-[#edf0f6] bg-white dark:border-[#2a1f3d] dark:bg-[#130d1e]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border px-5 py-3 text-sm font-medium border-[#e5e7ef] text-[#667085] hover:bg-[#f8f9fc] dark:border-[#2a1f3d] dark:text-[#a590c4] dark:hover:bg-[#1e1529]"
            >
              Cancel
            </button>
            <button
              disabled={isSaving}
              className="rounded-2xl px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 bg-[#111318] hover:bg-[#1b1f27] dark:bg-[#c4a8f0] dark:text-[#0f0b17] dark:hover:bg-[#d4bcf5]"
            >
              {isSaving ? 'Saving...' : 'Save Content'}
            </button>
          </div>
        </form>
      </aside>
    </div>
  )
}

function formatDateTimeLocal(value: Date) {
  const pad = (number: number) => String(number).padStart(2, '0')
  const year = value.getFullYear()
  const month = pad(value.getMonth() + 1)
  const day = pad(value.getDate())
  const hours = pad(value.getHours())
  const minutes = pad(value.getMinutes())

  return `${year}-${month}-${day}T${hours}:${minutes}`
}

function getDefaultScheduledAt(anchor: Date) {
  const date = new Date(anchor)
  date.setHours(9, 0, 0, 0)

  return date
}

function startNotionOAuth() {
  const clientId = process.env.NEXT_PUBLIC_NOTION_CLIENT_ID

  if (!clientId) {
    throw new Error('Notion client ID is not configured')
  }

  const redirectUri =
    process.env.NEXT_PUBLIC_NOTION_REDIRECT_URI ||
    `${window.location.origin}/api/auth/notion/callback`
  const state = Math.random().toString(36).slice(2)

  document.cookie = `notion_oauth_state=${state}; path=/; max-age=600; SameSite=Lax`

  const notionAuthUrl = new URL('https://api.notion.com/v1/oauth/authorize')
  notionAuthUrl.searchParams.set('client_id', clientId)
  notionAuthUrl.searchParams.set('redirect_uri', redirectUri)
  notionAuthUrl.searchParams.set('response_type', 'code')
  notionAuthUrl.searchParams.set('owner', 'user')
  notionAuthUrl.searchParams.set('state', state)

  window.location.href = notionAuthUrl.toString()
}

function startGoogleCalendarOAuth() {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

  if (!clientId) {
    throw new Error('Google Client ID is not configured')
  }

  const redirectUri =
    process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_REDIRECT_URI ||
    `${window.location.origin}/api/auth/google-calendar/callback`
  const scope = 'https://www.googleapis.com/auth/calendar'
  const state = Math.random().toString(36).slice(2)

  document.cookie = `google_oauth_state=${state}; path=/; max-age=600; SameSite=Lax`

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  authUrl.searchParams.set('client_id', clientId)
  authUrl.searchParams.set('redirect_uri', redirectUri)
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('scope', scope)
  authUrl.searchParams.set('state', state)
  authUrl.searchParams.set('access_type', 'offline')

  window.location.href = authUrl.toString()
}

function consumeCookie(name: string) {
  const cookie = document.cookie
    .split('; ')
    .find((currentCookie) => currentCookie.startsWith(`${name}=`))

  if (!cookie) {
    return null
  }

  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`

  return decodeURIComponent(cookie.slice(name.length + 1))
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('en', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function formatShortDate(value: string | Date) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(value))
}

function formatDateRange(startsAt: string | Date, endsAt: string | Date) {
  return `${formatShortDate(startsAt)} - ${formatShortDate(endsAt)}, ${new Date(endsAt).getFullYear()}`
}

function getCalendarCells(startsAt: Date) {
  const start = new Date(startsAt)
  return Array.from({ length: 35 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return date
  })
}

function getEntryKey(value: string | Date) {
  return new Date(value).toISOString().slice(0, 10)
}

function getStartOfWeek(value: Date) {
  const start = new Date(value)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - start.getDay())

  return start
}

function addDays(value: Date, days: number) {
  const date = new Date(value)
  date.setDate(date.getDate() + days)

  return date
}

function groupEntriesByDate(entries: CalendarEntry[]) {
  return entries.reduce<Map<string, CalendarEntry[]>>((groups, entry) => {
    const key = getEntryKey(entry.scheduledAt)
    const dayEntries = groups.get(key) ?? []

    dayEntries.push(entry)
    dayEntries.sort(
      (first, second) =>
        new Date(first.scheduledAt).getTime() - new Date(second.scheduledAt).getTime(),
    )
    groups.set(key, dayEntries)

    return groups
  }, new Map())
}
