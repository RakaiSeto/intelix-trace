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

interface ActivitiesResponse {
  success: boolean
  data: Activity[]
}

export const fetchActivitiesFn = createServerFn({ method: 'POST' })
  .validator((payload: unknown) => {
    if (!payload || typeof payload !== 'object') throw new Error('Invalid payload')
    const obj = payload as Record<string, unknown>
    if (typeof obj.startDate !== 'string') throw new Error('startDate is required')
    if (typeof obj.endDate !== 'string') throw new Error('endDate is required')
    if (typeof obj.userId !== 'string') throw new Error('userId is required')
    if (typeof obj.token !== 'string') throw new Error('token is required')
    return {
      startDate: obj.startDate,
      endDate: obj.endDate,
      userId: obj.userId,
      token: obj.token,
    }
  })
  .handler(async ({ data }) => {
    const url = new URL(`${API_UPSTREAM}/activities`)
    url.searchParams.set('start_date', data.startDate)
    url.searchParams.set('end_date', data.endDate)
    url.searchParams.set('user_id', data.userId)

    const res = await fetch(url.toString(), {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${data.token}`,
      },
    })

    const json = (await res.json()) as ActivitiesResponse
    return json
  })
