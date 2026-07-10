'use client'
import { useState, useMemo, useCallback, useEffect } from 'react'
import {
  Pulse,
  CaretLeft,
  CaretRight,
  SignOut,
  ArrowDown,
  MagnifyingGlass,
  X,
  CalendarDots,
  Warning,
} from '@phosphor-icons/react'
import { fetchCalendarFn } from '#/lib/activities'
import { generateLogbookPdfClient as generateLogbookPdf, type LogbookFormData } from '#/lib/exportPdf'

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

const DAYS_IN_MONTH = (y: number, m: number) => new Date(y, m + 1, 0).getDate()
const FIRST_DAY = (y: number, m: number) => new Date(y, m, 1).getDay()
const ISO = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`

export default function DashboardPage() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [activityMap, setActivityMap] = useState<Record<string, Activity[]>>({})
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showExportModal, setShowExportModal] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [selectedWeeks, setSelectedWeeks] = useState<string[]>(['all'])
  const [exportForm, setExportForm] = useState<LogbookFormData>(() => {
    try {
      const saved = localStorage.getItem('logbookExportForm')
      if (saved) return JSON.parse(saved) as LogbookFormData
    } catch {}
    return {
      nama: '',
      nim: '',
      dosenPembimbing: '',
      programStudi: 'Sarjana Terapan Teknik Informatika',
      pembimbingLapangan: '',
    }
  })

  const [user, setUser] = useState<Record<string, unknown> | null>(null)

  useEffect(() => {
    try {
      setUser(JSON.parse(localStorage.getItem('user') || '{}') as Record<string, unknown>)
    } catch {
      setUser(null)
    }
  }, [])
  useEffect(() => {
    if (!showExportModal) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowExportModal(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showExportModal])

  const userId = (user?.user_id as string) || (user?.username as string) || ''
  const userName = (user?.user_name as string) || userId


  const days = DAYS_IN_MONTH(year, month)
  const firstDay = FIRST_DAY(year, month)
  const totalCells = firstDay + days
  const rows = Math.ceil(totalCells / 7)

  const selectedActivities = useMemo(() => {
    if (selectedDay === null) return []
    const key = ISO(year, month, selectedDay)
    return activityMap[key] || []
  }, [selectedDay, year, month, activityMap])
  const weeks = useMemo(() => {
    const result: { label: string; start: number; end: number }[] = []
    const daysInMonth = DAYS_IN_MONTH(year, month)
    let weekStart = 1

    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d)
      const dayOfWeek = date.getDay()

      // End of week: Sunday or last day of month
      if (dayOfWeek === 0 || d === daysInMonth) {
        result.push({
          label: `Minggu ${result.length + 1} (${weekStart}-${d})`,
          start: weekStart,
          end: d,
        })
        weekStart = d + 1
      }
    }

    return result
  }, [year, month])

  const handleSearch = useCallback(async () => {
    setLoading(true)
    setSearched(true)
    setError(null)
    setSelectedDay(null)
    try {
      const token = localStorage.getItem('accessToken') || ''
      const result = await fetchCalendarFn({
        data: { year, month: month + 1, userId, token },
      })
      if (result.success) {
        setActivityMap(result.data)
      } else {
        setError('API returned an error. Please check your session and try again.')
      }
    } catch (err) {
      setActivityMap({})
      const msg = err instanceof Error ? err.message : String(err)
      if (msg.includes('401') || msg.includes('Unauthorized') || msg.includes('Invalid access token')) {
        setError('Session expired. Please log in again.')
      } else if (msg.includes('403') || msg.includes('Forbidden')) {
        setError('Access denied. You may not have permission to view this data.')
      } else if (msg.includes('500') || msg.includes('Internal Server Error')) {
        setError('API server error. Please try again later.')
      } else if (msg.includes('timeout') || msg.includes('Timeout') || msg.includes('abort')) {
        setError('API server not responding. The server may be temporarily unavailable.')
      } else if (msg.includes('fetch') || msg.includes('NetworkError') || msg.includes('Failed to fetch')) {
        setError('Unable to reach the API server. Please try again later.')
      } else {
        setError(msg || 'An unexpected error occurred. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }, [year, month, days, userId])

  function handleLogout() {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
    window.location.href = '/'
  }

  function prevMonth() {
    setMonth(m => m === 0 ? 11 : m - 1)
    if (month === 0) setYear(y => y - 1)
    setActivityMap({})
    setSearched(false)
    setError(null)
    setSelectedDay(null)
  }

  function nextMonth() {
    setMonth(m => m === 11 ? 0 : m + 1)
    if (month === 11) setYear(y => y + 1)
    setActivityMap({})
    setSearched(false)
    setError(null)
    setSelectedDay(null)
  }

  function handleExport() {
    setShowExportModal(true)
  }

  async function handleDownloadPdf() {
    if (!exportForm.nama.trim() || !exportForm.nim.trim()) {
      alert('Nama dan NIM wajib diisi.')
      return
    }
    setDownloading(true)
    try {
      localStorage.setItem('logbookExportForm', JSON.stringify(exportForm))
      await generateLogbookPdf(exportForm, activityMap, year, month, selectedWeeks.join(','))
      setShowExportModal(false)
    } catch (err) {
      alert('Gagal generate PDF: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg)]">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="page-wrap flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)]">
              <Pulse className="h-4.5 w-4.5 text-white" weight="bold" />
            </span>
            <span className="text-base font-bold tracking-tight text-[var(--ink)]">
              Intelix<span className="font-medium text-[var(--ink-soft)]">Trace</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-[var(--ink-muted)] sm:block">{userName}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] transition-all duration-200 hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            >
              <SignOut className="h-3.5 w-3.5" weight="bold" />
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex min-h-0 flex-1 flex-col">
        {/* Hero search */}
        {!searched && (
          <div className="flex flex-1 items-center justify-center px-4">
            <div className="w-full max-w-md space-y-6 rise-in">
              <div className="text-center">
                <CalendarDots className="mx-auto mb-3 h-10 w-10 text-[var(--accent)]" weight="bold" />
                <h1 className="mb-1 text-xl font-bold tracking-tight text-[var(--ink)]">
                  Logbook Generator
                </h1>
                <p className="text-sm text-[var(--ink-soft)]">
                  Select a month to view your activity calendar.
                </p>
              </div>
              <div className="flex items-end justify-center gap-3">
                <div>
                  <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">Month</label>
                  <select
                    value={month}
                    onChange={e => setMonth(Number(e.target.value))}
                    className="rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--ink)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[var(--input-focus)] focus:border-[var(--accent)]"
                  >
                    {MONTHS.map((name, i) => <option key={i} value={i}>{name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">Year</label>
                  <select
                    value={year}
                    onChange={e => setYear(Number(e.target.value))}
                    className="rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--ink)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[var(--input-focus)] focus:border-[var(--accent)]"
                  >
                    {Array.from({ length: 5 }, (_, i) => now.getFullYear() - 2 + i).map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleSearch}
                  className="flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--accent-dim)]"
                >
                  <MagnifyingGlass className="h-4 w-4" weight="bold" />
                  Search
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Calendar view */}
        {searched && (
          <div className="flex flex-1 flex-col overflow-hidden px-4 sm:px-8" style={{ height: '75dvh' }}>
            {/* Controls bar */}
            <div className="mb-4 flex flex-shrink-0 items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3">
              <div className="flex items-center gap-3">
                <button type="button" onClick={prevMonth} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--ink-soft)] transition-all duration-200 hover:border-[var(--border-strong)] hover:text-[var(--ink)]">
                  <CaretLeft className="h-4 w-4" weight="bold" />
                </button>
                <h2 className="min-w-[140px] text-center text-sm font-bold tracking-tight text-[var(--ink)]">{MONTHS[month]} {year}</h2>
                <button type="button" onClick={nextMonth} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--ink-soft)] transition-all duration-200 hover:border-[var(--border-strong)] hover:text-[var(--ink)]">
                  <CaretRight className="h-4 w-4" weight="bold" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={month}
                  onChange={e => { setMonth(Number(e.target.value)); setActivityMap({}); setSearched(false); setError(null); setSelectedDay(null) }}
                  className="rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-1.5 text-xs text-[var(--ink)] outline-none"
                >
                  {MONTHS.map((name, i) => <option key={i} value={i}>{name}</option>)}
                </select>
                <select
                  value={year}
                  onChange={e => { setYear(Number(e.target.value)); setActivityMap({}); setSearched(false); setError(null); setSelectedDay(null) }}
                  className="rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-1.5 text-xs text-[var(--ink)] outline-none"
                >
                  {Array.from({ length: 5 }, (_, i) => now.getFullYear() - 2 + i).map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleSearch}
                  disabled={loading}
                  className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white transition-all duration-200 hover:bg-[var(--accent-dim)] disabled:opacity-50"
                >
                  {loading ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <MagnifyingGlass className="h-3 w-3" weight="bold" />}
                  Search
                </button>
                {Object.keys(activityMap).length > 0 && (
                  <button
                    type="button"
                    onClick={handleExport}
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-xs font-medium text-[var(--ink-soft)] transition-all duration-200 hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                  >
                    <ArrowDown className="h-3 w-3" weight="bold" />
                    Export
                  </button>
                )}
              </div>
            </div>

            {/* Calendar container */}
            <div className="flex min-h-0 flex-1 gap-4">
            {/* Calendar - shrinks when panel open */}
            <div className={`flex min-h-0 flex-1 flex-col transition-all duration-300 ${selectedDay !== null ? 'w-[60%]' : 'w-full'}`}>

              {/* Error state */}
              {error && (
                <div className="mb-4 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 rise-in">
                  <Warning className="h-5 w-5 flex-shrink-0 text-red-500" weight="fill" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-red-700">{error}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSearch}
                    className="rounded-lg bg-red-100 px-3 py-1 text-xs font-semibold text-red-700 transition-all duration-200 hover:bg-red-200"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Calendar grid */}
              <div className="mx-auto flex min-h-0 w-full flex-1 flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                {loading ? (
                  <SkeletonCalendar rows={rows} />
                ) : !error ? (
                  <div className="flex min-h-0 flex-1 flex-col">
                    {/* Day headers */}
                    <div className="mb-2 grid grid-cols-7 gap-1">
                      {DAYS.map(d => (
                        <div key={d} className="py-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">{d}</div>
                      ))}
                    </div>
                    {/* Cells */}
                    <div className="grid min-h-0 flex-1 grid-cols-7 gap-1" style={{ gridTemplateRows: `repeat(${rows}, 1fr)` }}>
                      {Array.from({ length: firstDay }, (_, i) => <div key={`e-${i}`} />)}
                      {Array.from({ length: days }, (_, i) => {
                        const day = i + 1
                        const key = ISO(year, month, day)
                        const acts = activityMap[key] || []
                        const has = acts.length > 0
                        const isToday = day === now.getDate() && month === now.getMonth() && year === now.getFullYear()
                        const isSelected = day === selectedDay

                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => setSelectedDay(isSelected ? null : day)}
                            className={`group flex flex-col rounded-xl border p-2 text-left transition-all duration-200 ${
                              isSelected
                                ? 'border-[var(--accent)] bg-[var(--accent)]/8 ring-1 ring-[var(--accent)]/20'
                                : isToday
                                  ? 'border-[var(--accent)]/40 bg-[var(--accent-glow)]'
                                  : has
                                    ? 'border-[var(--border)] bg-[var(--surface-raised)] hover:border-[var(--border-strong)]'
                                    : 'border-transparent hover:bg-[var(--surface-raised)]'
                            }`}
                          >
                            <span className={`text-[11px] font-semibold ${isToday ? 'text-[var(--accent)]' : 'text-[var(--ink)]'}`}>{day}</span>
                            {has && (
                              <div className="mt-1 flex-1 overflow-hidden">
                                {acts.slice(0, 2).map(a => (
                                  <div key={a.act_id} className="mb-0.5 truncate rounded bg-[var(--accent)]/10 px-1.5 py-0.5 text-[9px] font-medium leading-tight text-[var(--accent-dim)]" title={a.act_detail}>
                                    {a.act_task}
                                  </div>
                                ))}
                                {acts.length > 2 && <span className="text-[8px] text-[var(--ink-muted)]">+{acts.length - 2}</span>}
                              </div>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Day detail side panel */}
            {selectedDay !== null && (
              <div className="flex w-[40%] min-w-[320px] flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 rise-in">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--ink)]">
                      {new Date(year, month, selectedDay).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                    </h3>
                    <p className="text-xs text-[var(--ink-muted)]">{selectedActivities.length} activit{selectedActivities.length === 1 ? 'y' : 'ies'} logged</p>
                  </div>
                  <button type="button" onClick={() => setSelectedDay(null)} className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--ink)]">
                    <X className="h-4 w-4" weight="bold" />
                  </button>
                </div>

                {selectedActivities.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-raised)]">
                    <p className="text-sm text-[var(--ink-muted)]">No activities logged.</p>
                  </div>
                ) : (
                  <div className="flex-1 space-y-2 overflow-y-auto">
                    {selectedActivities.map(act => (
                      <div key={act.act_id} className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3">
                        <div className="mb-1.5 flex items-center gap-2">
                          <span className="text-xs font-semibold text-[var(--ink)]">{act.act_project}</span>
                          <span className="rounded bg-[var(--accent)]/10 px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-dim)]">{act.act_task}</span>
                          {act.is_overtime && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">Overtime</span>}
                        </div>
                        <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--ink-soft)]">{act.act_detail}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
          </div>
        )}
      </main>
      {/* Export Modal */}
      {showExportModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setShowExportModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl"
            onClick={e => e.stopPropagation()}
          >
            <h2 className="mb-4 text-lg font-bold text-[var(--ink)]">Export Logbook</h2>
            <div className="space-y-3">
              {/* Nama */}
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                  Nama <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={exportForm.nama}
                  onChange={e => setExportForm(f => ({ ...f, nama: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--ink)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[var(--input-focus)] focus:border-[var(--accent)]"
                  placeholder="Masukkan nama lengkap"
                />
              </div>
              {/* NIM */}
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                  NIM <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={exportForm.nim}
                  onChange={e => setExportForm(f => ({ ...f, nim: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--ink)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[var(--input-focus)] focus:border-[var(--accent)]"
                  placeholder="Masukkan NIM"
                />
              </div>
              {/* Dosen Pembimbing */}
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                  Dosen Pembimbing <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={exportForm.dosenPembimbing}
                  onChange={e => setExportForm(f => ({ ...f, dosenPembimbing: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--ink)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[var(--input-focus)] focus:border-[var(--accent)]"
                  placeholder="Masukkan nama dosen pembimbing"
                />
              </div>
              {/* Program Studi */}
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">Program Studi</label>
                <select
                  value={exportForm.programStudi}
                  onChange={e => setExportForm(f => ({ ...f, programStudi: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--ink)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[var(--input-focus)] focus:border-[var(--accent)]"
                >
                  <option value="Sarjana Terapan Teknik Informatika">Sarjana Terapan Teknik Informatika</option>
                  <option value="Sarjana Terapan Sistem Informasi Bisnis">Sarjana Terapan Sistem Informasi Bisnis</option>
                </select>
              </div>
              {/* Pembimbing Lapangan */}
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                  Pembimbing Lapangan <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={exportForm.pembimbingLapangan}
                  onChange={e => setExportForm(f => ({ ...f, pembimbingLapangan: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--ink)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[var(--input-focus)] focus:border-[var(--accent)]"
                  placeholder="Masukkan nama pembimbing lapangan"
                />
              </div>
              {/* Mitra Industri (readonly) */}
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">Nama Mitra Industri</label>
                <input
                  type="text"
                  value="PT. Intelix Global Crossing"
                  readOnly
                  className="w-full cursor-not-allowed rounded-xl border border-[var(--input-border)] bg-[var(--surface-raised)] px-3 py-2.5 text-sm text-[var(--ink-muted)]"
                />
              </div>
              {/* Pilih Minggu */}
              {weeks.length > 0 && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">Pilih Minggu</label>
                  <div className="rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] p-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedWeeks.includes('all')}
                        onChange={e => {
                          if (e.target.checked) {
                            setSelectedWeeks(['all'])
                          } else {
                            setSelectedWeeks([])
                          }
                        }}
                        className="h-4 w-4 rounded border-[var(--input-border)] text-[var(--accent)] focus:ring-[var(--input-focus)]"
                      />
                      <span className="text-sm font-medium text-[var(--ink)]">Semua Minggu</span>
                    </label>
                    {!selectedWeeks.includes('all') && (
                      <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--input-border)] pt-2">
                        {weeks.map((w, i) => (
                          <label key={i} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedWeeks.includes(String(i + 1))}
                              onChange={e => {
                                if (e.target.checked) {
                                  setSelectedWeeks(prev => [...prev, String(i + 1)])
                                } else {
                                  setSelectedWeeks(prev => prev.filter(w => w !== String(i + 1)))
                                }
                              }}
                              className="h-4 w-4 rounded border-[var(--input-border)] text-[var(--accent)] focus:ring-[var(--input-focus)]"
                            />
                            <span className="text-sm text-[var(--ink)]">{w.label}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--ink-soft)] transition-all duration-200 hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloading}
                className="flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition-all duration-200 hover:bg-[var(--accent-dim)] disabled:opacity-50"
              >
                {downloading ? (
                  <>
                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Generating...
                  </>
                ) : (
                  'Download PDF'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SkeletonCalendar({ rows }: { rows: number }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col animate-pulse">
      <div className="mb-2 grid grid-cols-7 gap-1">
        {DAYS.map(d => <div key={d} className="py-1.5 text-center text-[10px] font-semibold text-[var(--ink-muted)]/40">{d}</div>)}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-7 gap-1" style={{ gridTemplateRows: `repeat(${rows}, 1fr)` }}>
        {Array.from({ length: rows * 7 }, (_, i) => (
          <div key={i} className="rounded-xl bg-[var(--surface-raised)] p-2">
            <div className="mb-1 h-2.5 w-4 rounded bg-[var(--border)]" />
            {i % 3 === 0 && <div className="h-2 w-full rounded bg-[var(--border)]/50" />}
            {i % 5 === 0 && <div className="mt-0.5 h-2 w-3/4 rounded bg-[var(--border)]/30" />}
          </div>
        ))}
      </div>
    </div>
  )
}
