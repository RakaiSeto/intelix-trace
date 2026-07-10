'use client'
import { useState, useMemo } from 'react'
import {
  Pulse,
  CaretLeft,
  CaretRight,
  SignOut,
  ArrowDown,
} from '@phosphor-icons/react'
import { fetchActivitiesFn } from '#/lib/activities'

interface Activity {
  act_id: string
  act_date: string
  act_user: string
  act_role: string
  act_project: string
  act_task: string
  act_detail: string
  is_overtime: boolean
  overtime_note: string | null
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfWeek(year: number, month: number) {
  return new Date(year, month, 1).getDay()
}

function formatDateISO(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export default function DashboardPage() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [activities, setActivities] = useState<Activity[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const user = useMemo(() => {
    if (typeof window === 'undefined') return null
    try {
      return JSON.parse(localStorage.getItem('user') || '{}') as Record<string, unknown>
    } catch {
      return null
    }
  }, [])

  const userId = useMemo(() => {
    if (!user) return ''
    return (user.user_id as string) || (user.username as string) || ''
  }, [user])

  const userName = useMemo(() => {
    if (!user) return ''
    return (user.user_name as string) || userId
  }, [user, userId])

  // Map activities by date string
  const activityMap = useMemo(() => {
    const map: Record<string, Activity[]> = {}
    for (const act of activities) {
      const dateKey = act.act_date.substring(0, 10)
      if (!map[dateKey]) map[dateKey] = []
      map[dateKey].push(act)
    }
    return map
  }, [activities])

  const daysInMonth = getDaysInMonth(year, month)
  const firstDay = getFirstDayOfWeek(year, month)

  async function handleSearch() {
    setLoading(true)
    setSearched(true)

    const startDate = formatDateISO(year, month, 1)
    const endDate = formatDateISO(year, month, daysInMonth)

    try {
      const token = localStorage.getItem('accessToken') || ''
      const result = await fetchActivitiesFn({
        data: { startDate, endDate, userId, token },
      })
      setActivities(result.success ? result.data : [])
    } catch {
      setActivities([])
    } finally {
      setLoading(false)
    }
  }

  function handleLogout() {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
    window.location.href = '/'
  }

  function prevMonth() {
    if (month === 0) {
      setMonth(11)
      setYear(year - 1)
    } else {
      setMonth(month - 1)
    }
    setActivities([])
    setSearched(false)
  }

  function nextMonth() {
    if (month === 11) {
      setMonth(0)
      setYear(year + 1)
    } else {
      setMonth(month + 1)
    }
    setActivities([])
    setSearched(false)
  }

  function handleExport() {
    // Build CSV content
    const rows = [['Date', 'Project', 'Task', 'Detail', 'Overtime']]
    for (const act of activities) {
      rows.push([
        act.act_date.substring(0, 10),
        act.act_project,
        act.act_task,
        act.act_detail.replace(/\n/g, ' '),
        act.is_overtime ? 'Yes' : 'No',
      ])
    }

    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `logbook-${userId}-${year}-${String(month + 1).padStart(2, '0')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-dvh bg-[var(--bg)]">
      {/* Top bar */}
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="page-wrap flex items-center justify-between py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)]">
              <Pulse className="h-4 w-4 text-white" weight="bold" />
            </span>
            <span className="text-sm font-bold tracking-tight text-[var(--ink)]">
              Intelix<span className="font-medium text-[var(--ink-soft)]">Trace</span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm text-[var(--ink-soft)]">
              {userName}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-soft)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            >
              <SignOut className="h-3.5 w-3.5" weight="bold" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="page-wrap px-4 py-8">
        {/* Controls */}
        <div className="mb-8 flex flex-wrap items-end gap-4">
          {/* Month/Year picker */}
          <div className="flex items-center gap-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--ink-soft)]">Month</label>
              <select
                value={month}
                onChange={(e) => { setMonth(Number(e.target.value)); setActivities([]); setSearched(false) }}
                className="rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--ink)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[var(--input-focus)] focus:border-[var(--accent)]"
              >
                {MONTHS.map((name, i) => (
                  <option key={i} value={i}>{name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--ink-soft)]">Year</label>
              <select
                value={year}
                onChange={(e) => { setYear(Number(e.target.value)); setActivities([]); setSearched(false) }}
                className="rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--ink)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[var(--input-focus)] focus:border-[var(--accent)]"
              >
                {Array.from({ length: 5 }, (_, i) => now.getFullYear() - 2 + i).map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Search button */}
          <button
            type="button"
            onClick={handleSearch}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--accent-dim)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : (
              'Search'
            )}
          </button>

          {/* Export button */}
          {searched && activities.length > 0 && (
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)]"
            >
              <ArrowDown className="h-4 w-4" weight="bold" />
              Export CSV
            </button>
          )}
        </div>

        {/* Calendar navigation */}
        {searched && (
          <div className="mb-6 flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)] transition-all duration-200 hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            >
              <CaretLeft className="h-4 w-4" weight="bold" />
            </button>
            <h2 className="text-lg font-bold tracking-tight text-[var(--ink)]">
              {MONTHS[month]} {year}
            </h2>
            <button
              type="button"
              onClick={nextMonth}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)] transition-all duration-200 hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            >
              <CaretRight className="h-4 w-4" weight="bold" />
            </button>
          </div>
        )}

        {/* Calendar grid */}
        {searched && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            {/* Day headers */}
            <div className="mb-2 grid grid-cols-7 gap-1">
              {DAYS.map((day) => (
                <div key={day} className="py-2 text-center text-xs font-semibold text-[var(--ink-muted)]">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar cells */}
            <div className="grid grid-cols-7 gap-1">
              {/* Empty cells before first day */}
              {Array.from({ length: firstDay }, (_, i) => (
                <div key={`empty-${i}`} className="aspect-square" />
              ))}

              {/* Day cells */}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = i + 1
                const dateKey = formatDateISO(year, month, day)
                const dayActivities = activityMap[dateKey] || []
                const hasActivity = dayActivities.length > 0
                const isToday =
                  day === now.getDate() &&
                  month === now.getMonth() &&
                  year === now.getFullYear()

                return (
                  <div
                    key={day}
                    className={`aspect-square rounded-xl border p-1.5 transition-all duration-200 ${
                      isToday
                        ? 'border-[var(--accent)] bg-[var(--accent-glow)]'
                        : hasActivity
                          ? 'border-[var(--border)] bg-[var(--surface-raised)]'
                          : 'border-transparent'
                    }`}
                  >
                    <div className={`text-xs font-semibold ${
                      isToday ? 'text-[var(--accent)]' : 'text-[var(--ink)]'
                    }`}>
                      {day}
                    </div>
                    {hasActivity && (
                      <div className="mt-0.5">
                        {dayActivities.slice(0, 2).map((act) => (
                          <div
                            key={act.act_id}
                            className="truncate rounded bg-[var(--accent)]/10 px-1 py-0.5 text-[10px] font-medium text-[var(--accent-dim)]"
                            title={`${act.act_project}: ${act.act_detail}`}
                          >
                            {act.act_task}
                          </div>
                        ))}
                        {dayActivities.length > 2 && (
                          <div className="text-[10px] text-[var(--ink-muted)]">
                            +{dayActivities.length - 2} more
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Activity list below calendar */}
        {searched && activities.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-3 text-sm font-bold text-[var(--ink)]">
              Activity Log ({activities.length} entries)
            </h3>
            <div className="space-y-2">
              {activities
                .slice()
                .sort((a, b) => b.act_date.localeCompare(a.act_date))
                .map((act) => (
                  <div
                    key={act.act_id}
                    className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 transition-all duration-200 hover:border-[var(--border-strong)]"
                  >
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-[var(--accent)]/10 text-xs font-bold text-[var(--accent)]">
                      {new Date(act.act_date).getDate()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[var(--ink)]">
                          {act.act_project}
                        </span>
                        <span className="rounded bg-[var(--surface-raised)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ink-muted)]">
                          {act.act_task}
                        </span>
                        {act.is_overtime && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                            OT
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--ink-soft)] whitespace-pre-line">
                        {act.act_detail}
                      </p>
                    </div>
                    <span className="flex-shrink-0 text-[10px] text-[var(--ink-muted)]">
                      {new Date(act.act_date).toLocaleDateString('en-US', { weekday: 'short' })}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Empty state */}
        {searched && !loading && activities.length === 0 && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center">
            <p className="text-sm text-[var(--ink-soft)]">
              No activities found for {MONTHS[month]} {year}.
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
