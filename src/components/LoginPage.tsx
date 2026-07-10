'use client'
import { useState } from 'react'
import { Pulse, ArrowRight, Eye, EyeClosed } from '@phosphor-icons/react'
import { loginFn } from '#/lib/auth'

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ username?: string; password?: string; server?: string }>({})
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const next: typeof errors = {}

    if (!username.trim()) next.username = 'Username is required.'
    if (!password) next.password = 'Password is required.'

    setErrors(next)
    if (Object.keys(next).length > 0) return

    setLoading(true)
    setErrors({})

    try {
      const result = await loginFn({ data: { username: username.trim(), password } })

      if (!result.success) {
        setErrors({ server: result.message || 'Login failed. Please check your credentials.' })
        setLoading(false)
        return
      }

      if (result.data) {
        localStorage.setItem('accessToken', result.data.accessToken)
        localStorage.setItem('refreshToken', result.data.refreshToken)
        localStorage.setItem('user', JSON.stringify(result.data.user))
      }

      window.location.href = '/dashboard'
    } catch {
      setErrors({ server: 'Network error. Please try again.' })
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1fr]">
      {/* Left: Form */}
      <div className="flex items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          {/* Brand */}
          <div className="mb-10 rise-in">
            <div className="mb-8 inline-flex items-center gap-2.5">
              <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)]">
                <Pulse className="h-5 w-5 text-white" weight="bold" />
              </span>
              <span className="text-base font-bold tracking-tight text-[var(--ink)]">
                Intelix<span className="font-medium text-[var(--ink-soft)]">Trace</span>
              </span>
            </div>

            <h1 className="mb-2 text-2xl font-bold tracking-tight text-[var(--ink)]">
              Welcome back
            </h1>
            <p className="text-sm text-[var(--ink-soft)]">
              Sign in with your attendance account.
            </p>
          </div>

          {/* Server error */}
          {errors.server && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 rise-in">
              {errors.server}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-5 rise-in stagger-1">
            {/* Username */}
            <div>
              <label htmlFor="username" className="mb-1.5 block text-sm font-medium text-[var(--ink)]">
                Username
              </label>
              <input
                id="username"
                type="text"
                autoComplete="username"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => { setUsername(e.target.value); setErrors((p) => ({ ...p, username: undefined, server: undefined })) }}
                className={`w-full rounded-xl border bg-[var(--input-bg)] px-4 py-2.5 text-sm text-[var(--ink)] outline-none transition-all duration-200 placeholder:text-[var(--ink-muted)] focus:ring-2 focus:ring-[var(--input-focus)] focus:border-[var(--accent)] ${
                  errors.username ? 'border-red-400' : 'border-[var(--input-border)]'
                }`}
              />
              {errors.username && (
                <p className="mt-1.5 text-xs text-red-500">{errors.username}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-[var(--ink)]">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setErrors((p) => ({ ...p, password: undefined, server: undefined })) }}
                  className={`w-full rounded-xl border bg-[var(--input-bg)] px-4 py-2.5 pr-10 text-sm text-[var(--ink)] outline-none transition-all duration-200 placeholder:text-[var(--ink-muted)] focus:ring-2 focus:ring-[var(--input-focus)] focus:border-[var(--accent)] ${
                    errors.password ? 'border-red-400' : 'border-[var(--input-border)]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] transition-colors duration-150 hover:text-[var(--ink)]"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeClosed className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-red-500">{errors.password}</p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-4 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[var(--ink)]/10 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
            >
              {loading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <>
                  Sign in
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" weight="bold" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Right: Visual */}
      <div className="relative hidden overflow-hidden bg-[var(--ink)] lg:flex lg:items-center lg:justify-center">
        <div className="pointer-events-none absolute -left-20 -top-20 h-[400px] w-[400px] rounded-full bg-[var(--accent)]/10 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-32 -right-20 h-[350px] w-[350px] rounded-full bg-emerald-500/8 blur-[80px]" />

        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        <div className="relative z-10 max-w-md px-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5">
            <span className="flex h-1.5 w-1.5 rounded-full bg-[var(--accent)]" style={{ animation: 'pulse-ring 2s ease-in-out infinite' }} />
            <span className="text-xs font-medium text-white/60">Connected to Ecentrix</span>
          </div>

          <h2 className="mb-4 text-3xl font-bold leading-tight tracking-tight text-white">
            Generate logbook
            <br />
            <span className="text-[var(--accent)]">from your attendance.</span>
          </h2>
          <p className="mb-8 text-sm leading-relaxed text-white/50">
            Automatically pull your check-in/check-out data and format it
            into a clean logbook. No more manual entries.
          </p>

          <div className="flex gap-8">
            <div>
              <p className="font-mono text-2xl font-bold text-white" style={{ fontVariantNumeric: 'tabular-nums' }}>Auto</p>
              <p className="mt-0.5 text-xs text-white/40">Logbook gen</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-white" style={{ fontVariantNumeric: 'tabular-nums' }}>PDF</p>
              <p className="mt-0.5 text-xs text-white/40">Export format</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-white" style={{ fontVariantNumeric: 'tabular-nums' }}>Real-time</p>
              <p className="mt-0.5 text-xs text-white/40">Sync status</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
