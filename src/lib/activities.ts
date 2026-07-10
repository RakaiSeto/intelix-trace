import { createServerFn } from '@tanstack/react-start'

const API_UPSTREAM = 'https://intelixapp.ecentrix.net:8443/resmonapi'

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

interface CalendarResponse {
  success: boolean
  data: Record<string, Activity[]>
}

export const fetchCalendarFn = createServerFn({ method: 'POST' })
  .validator((payload: unknown) => {
    if (!payload || typeof payload !== 'object') throw new Error('Invalid payload')
    const obj = payload as Record<string, unknown>
    if (typeof obj.year !== 'number') throw new Error('year is required')
    if (typeof obj.month !== 'number') throw new Error('month is required')
    if (typeof obj.userId !== 'string') throw new Error('userId is required')
    if (typeof obj.token !== 'string') throw new Error('token is required')
    return {
      year: obj.year,
      month: obj.month,
      userId: obj.userId,
      token: obj.token,
    }
  })
  .handler(async ({ data }) => {
    const url = new URL(`${API_UPSTREAM}/activities/calendar`)
    url.searchParams.set('year', String(data.year))
    url.searchParams.set('month', String(data.month))
    url.searchParams.set('user_id', data.userId)

    console.log(`[fetchCalendarFn] year=${data.year} month=${data.month} userId=${data.userId} token=${data.token ? data.token.slice(0, 12) + '...' : 'EMPTY'}`)

    let res: Response
    try {
      res = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${data.token}`,
        },
      })
    } catch (err) {
      console.error('[fetchCalendarFn] fetch error:', err)
      throw new Error(`Network error: ${err instanceof Error ? err.message : 'unknown'}`)
    }

    if (!res.ok) {
      const body = await res.text().catch(() => '<unreadable>')
      console.error(`[fetchCalendarFn] upstream ${res.status}: ${body}`)
      throw new Error(`Upstream API error ${res.status}: ${body}`)
    }

    let json: CalendarResponse
    try {
      json = (await res.json()) as CalendarResponse
    } catch {
      const text = await res.text().catch(() => '<unreadable>')
      console.error(`[fetchCalendarFn] non-JSON response: ${text}`)
      throw new Error('Upstream returned non-JSON response')
    }

    console.log(`[fetchCalendarFn] success=${json.success} keys=${json.data ? Object.keys(json.data).length : 0}`)
    return json
  })
