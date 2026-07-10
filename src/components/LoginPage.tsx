'use client'

import { useState } from 'react'
import { Pulse, ArrowRight, Eye, EyeClosed, GithubLogo, GoogleLogo } from '@phosphor-icons/react'

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [loading, setLoading] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const next: typeof errors = {}

    if (!email) next.email = 'Email is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Enter a valid email address.'

    if (!password) next.password = 'Password is required.'
    else if (password.length < 8) next.password = 'Password must be at least 8 characters.'

    setErrors(next)
    if (Object.keys(next).length > 0) return

    setLoading(true)
    // Simulate request
    setTimeout(() => setLoading(false), 1500)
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
              Sign in to your account to continue.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-5 rise-in stagger-1">
            {/* Email */}
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-[var(--ink)]">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setErrors((p) => ({ ...p, email: undefined })) }}
                className={`w-full rounded-xl border bg-[var(--input-bg)] px-4 py-2.5 text-sm text-[var(--ink)] outline-none transition-all duration-200 placeholder:text-[var(--ink-muted)] focus:ring-2 focus:ring-[var(--input-focus)] focus:border-[var(--accent)] ${
                  errors.email ? 'border-red-400' : 'border-[var(--input-border)]'
                }`}
              />
              {errors.email && (
                <p className="mt-1.5 text-xs text-red-500">{errors.email}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-medium text-[var(--ink)]">
                  Password
                </label>
                <a href="#" className="text-xs font-medium text-[var(--accent-dim)] hover:text-[var(--accent)]">
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setErrors((p) => ({ ...p, password: undefined })) }}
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

          {/* Divider */}
          <div className="my-6 flex items-center gap-3 rise-in stagger-2">
            <div className="h-px flex-1 bg-[var(--border)]" />
            <span className="text-xs font-medium text-[var(--ink-muted)]">or continue with</span>
            <div className="h-px flex-1 bg-[var(--border)]" />
          </div>

          {/* Social */}
          <div className="grid grid-cols-2 gap-3 rise-in stagger-3">
            <button
              type="button"
              className="flex items-center justify-center gap-2 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-md"
            >
              <GoogleLogo className="h-4 w-4" weight="bold" />
              Google
            </button>
            <button
              type="button"
              className="flex items-center justify-center gap-2 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-md"
            >
              <GithubLogo className="h-4 w-4" weight="fill" />
              GitHub
            </button>
          </div>

          {/* Sign up link */}
          <p className="mt-8 text-center text-sm text-[var(--ink-soft)] rise-in stagger-4">
            Don&apos;t have an account?{' '}
            <a href="#" className="font-semibold text-[var(--accent-dim)] hover:text-[var(--accent)]">
              Create one
            </a>
          </p>
        </div>
      </div>

      {/* Right: Visual */}
      <div className="relative hidden overflow-hidden bg-[var(--ink)] lg:flex lg:items-center lg:justify-center">
        {/* Gradient orbs */}
        <div className="pointer-events-none absolute -left-20 -top-20 h-[400px] w-[400px] rounded-full bg-[var(--accent)]/10 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-32 -right-20 h-[350px] w-[350px] rounded-full bg-emerald-500/8 blur-[80px]" />

        {/* Grid pattern */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        {/* Content */}
        <div className="relative z-10 max-w-md px-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5">
            <span className="flex h-1.5 w-1.5 rounded-full bg-[var(--accent)]" style={{ animation: 'pulse-ring 2s ease-in-out infinite' }} />
            <span className="text-xs font-medium text-white/60">All systems operational</span>
          </div>

          <h2 className="mb-4 text-3xl font-bold leading-tight tracking-tight text-white">
            Trace every request.
            <br />
            <span className="text-[var(--accent)]">Resolve before impact.</span>
          </h2>
          <p className="mb-8 text-sm leading-relaxed text-white/50">
            Full-stack observability that follows a single trace across
            microservices, databases, and edge functions. Sub-millisecond
            overhead. Zero blind spots.
          </p>

          {/* Stats */}
          <div className="flex gap-8">
            <div>
              <p className="font-mono text-2xl font-bold text-white" style={{ fontVariantNumeric: 'tabular-nums' }}>99.97%</p>
              <p className="mt-0.5 text-xs text-white/40">Uptime SLA</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-white" style={{ fontVariantNumeric: 'tabular-nums' }}>&lt;8ms</p>
              <p className="mt-0.5 text-xs text-white/40">Overhead</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-white" style={{ fontVariantNumeric: 'tabular-nums' }}>2.4M</p>
              <p className="mt-0.5 text-xs text-white/40">Spans / sec</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
