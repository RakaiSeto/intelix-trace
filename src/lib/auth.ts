import { createServerFn } from '@tanstack/react-start'

const API_UPSTREAM = 'https://intelixapp.ecentrix.net:8443/resmonapi'

interface LoginPayload {
  username: string
  password: string
}

interface UpstreamResponse {
  success: boolean
  message: string
  data?: {
    accessToken: string
    refreshToken: string
    user: Record<string, unknown>
  }
}

export const loginFn = createServerFn({ method: 'POST' })
  .validator((payload: unknown) => {
    if (!payload || typeof payload !== 'object') throw new Error('Invalid payload')
    const obj = payload as Record<string, unknown>
    if (typeof obj.username !== 'string' || !obj.username.trim()) throw new Error('Username is required')
    if (typeof obj.password !== 'string' || !obj.password) throw new Error('Password is required')
    return { username: obj.username.trim(), password: obj.password } satisfies LoginPayload
  })
  .handler(async ({ data }) => {
    const res = await fetch(`${API_UPSTREAM}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })

    const json = (await res.json()) as UpstreamResponse

    return json
  })
