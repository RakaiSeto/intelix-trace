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

    const res = await fetch(url.toString(), {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${data.token}`,
      },
    })

    const json = (await res.json()) as CalendarResponse
    return json
  })
