import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, MessageCircle, Moon, Sparkles, Sun, Users, Zap } from 'lucide-react'
import {
  clearToken,
  fetchHealth,
  fetchProfile,
  getToken,
  cancelTelegramLogin,
  getTelegramLoginStatus,
  googleLogin,
  login,
  refreshAuthToken,
  startTelegramLogin,
  setToken,
  signup,
} from '@/lib/api'
import AdminPanel from '@/components/AdminPanel'
import AuthPanel from '@/components/AuthPanel'
import ChatApp from '@/components/ChatApp'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

const THEME_KEY = 'theme'

function takeGoogleResult() {
  const hash = window.location.hash.replace(/^#/, '')
  if (!hash) return null
  const params = new URLSearchParams(hash)
  const googleToken = params.get('google_token')
  const googleError = params.get('google_error')
  if (!googleToken && !googleError) return null
  window.history.replaceState(null, '', window.location.pathname + window.location.search)
  return { token: googleToken, error: googleError }
}

const INITIAL_GOOGLE = takeGoogleResult()

function useTheme() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY)
    return saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light')
  }, [dark])

  return [dark, () => setDark((d) => !d)]
}

function useToasts() {
  const [toasts, setToasts] = useState([])

  const push = useCallback((message, type = 'success') => {
    const id = crypto.randomUUID()
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500)
  }, [])

  return [toasts, push]
}

const FEATURES = [
  { icon: Users, text: "Barcha foydalanuvchilar ro'yxati" },
  { icon: Zap, text: 'Tez va jonli xabarlar' },
]

function LoginPage({
  dark,
  onToggleTheme,
  onLogin,
  onSignup,
  onGoogleLogin,
  onGoogleError,
  onTelegramLogin,
  telegramLink,
  onCancelTelegram,
  loading,
  online,
  notice,
}) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-slate-100 px-4 py-6 dark:bg-[#05060f] sm:px-6">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -left-32 size-[28rem] animate-[float_9s_ease-in-out_infinite] rounded-full bg-indigo-400/40 blur-[110px] dark:bg-cyan-500/35 dark:blur-[120px]" />
        <div className="absolute top-1/4 -right-32 size-[26rem] animate-[float_11s_ease-in-out_infinite_reverse] rounded-full bg-fuchsia-400/35 blur-[110px] dark:bg-fuchsia-500/35 dark:blur-[120px]" />
        <div className="absolute -bottom-40 left-1/3 size-[24rem] animate-[float_13s_ease-in-out_infinite] rounded-full bg-sky-400/30 blur-[110px] dark:bg-violet-600/30 dark:blur-[120px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(15_23_42_/_0.07)_1px,transparent_0)] [background-size:22px_22px] dark:bg-[radial-gradient(circle_at_1px_1px,rgb(255_255_255_/_0.06)_1px,transparent_0)]" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-5xl animate-fade-up items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/30 ring-4 ring-white/50 dark:ring-white/5">
            <MessageCircle className="size-5" />
          </div>
          <div>
            <p className="text-sm leading-tight font-semibold">Gurung Chat</p>
            <p className="text-[11px] text-muted-foreground">Muloqot platformasi</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-border/70 bg-white/70 px-3 py-1 text-xs text-muted-foreground backdrop-blur dark:bg-white/5 sm:flex">
            <span
              className={`inline-block size-1.5 rounded-full ${
                online === null
                  ? 'bg-muted-foreground'
                  : online
                    ? 'animate-pulse bg-emerald-500'
                    : 'bg-destructive'
              }`}
            />
            {online === null ? 'tekshirilyapti…' : online ? 'server ulangan' : 'server ulanmadi'}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={onToggleTheme}
            title="Mavzuni almashtirish"
            className="rounded-full border-border/70 bg-white/70 backdrop-blur transition hover:scale-105 dark:bg-white/5"
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center py-8">
        <div className="w-full max-w-5xl animate-fade-up rounded-[2rem] bg-gradient-to-br from-white/80 via-white/40 to-indigo-200/60 p-px shadow-[0_40px_100px_-40px_rgb(30_27_75_/_0.45)] dark:from-cyan-400/60 dark:via-fuchsia-500/50 dark:to-violet-600/60 dark:shadow-[0_0_100px_-20px_rgb(34_211_238_/_0.5)]">
          <div className="grid overflow-hidden rounded-[calc(2rem-1px)] bg-white/80 backdrop-blur-2xl lg:grid-cols-[1.05fr_1fr] dark:bg-[#0a0a18]/90">
            <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-violet-700 to-fuchsia-700 p-10 text-white dark:from-violet-900 dark:via-fuchsia-900 dark:to-cyan-900 lg:flex">
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,transparent_20%,rgb(255_255_255_/_0.12)_45%,transparent_70%)] bg-[length:250%_100%] animate-[shine_6s_linear_infinite]" />
              <div className="pointer-events-none absolute -top-24 -right-24 size-80 animate-pulse rounded-full bg-white/10 blur-3xl [animation-duration:5s]" />
              <div className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-fuchsia-300/25 blur-3xl" />
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(255_255_255_/_0.12)_1px,transparent_0)] [background-size:20px_20px]" />

              <div className="relative space-y-5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[11px] font-medium tracking-wide uppercase backdrop-blur">
                  <Sparkles className="size-3.5" /> Jonli chat
                </span>
                <h1 className="text-4xl leading-[1.1] font-bold tracking-tight">
                  Do'stlaringiz bilan
                  <br />
                  <span className="bg-gradient-to-r from-white via-indigo-100 to-fuchsia-200 bg-clip-text text-transparent">
                    bir joyda gaplashing.
                  </span>
                </h1>
                <p className="max-w-sm text-sm text-white/80">
                  Tizimga kiring, foydalanuvchilarni tanlang va xabarlarni bir zumda yuboring.
                </p>
              </div>

              <div className="relative mx-auto w-full max-w-xs space-y-2.5 py-8">
                <div className="w-fit animate-[fade-up_0.6s_ease-out_both] rounded-2xl rounded-bl-sm border border-white/10 bg-white/15 px-4 py-2.5 text-sm shadow-lg backdrop-blur">
                  Salom! Qalaysan?
                </div>
                <div className="ml-auto w-fit animate-[fade-up_0.6s_ease-out_0.15s_both] rounded-2xl rounded-br-sm bg-white px-4 py-2.5 text-sm font-medium text-slate-900 shadow-xl">
                  Yaxshi, rahmat 😊
                </div>
                <div className="flex w-fit animate-[fade-up_0.6s_ease-out_0.3s_both] items-center gap-2 rounded-2xl rounded-bl-sm border border-white/10 bg-white/15 px-4 py-3 backdrop-blur">
                  <span className="flex gap-1">
                    <span className="size-1.5 animate-bounce rounded-full bg-white/80 [animation-delay:0ms]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-white/80 [animation-delay:150ms]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-white/80 [animation-delay:300ms]" />
                  </span>
                  <span className="text-xs text-white/70">yozmoqda…</span>
                </div>
              </div>

              <div className="relative space-y-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <ul className="space-y-2.5">
                  {FEATURES.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex items-center gap-3 text-sm text-white/90">
                      <span className="flex size-7 items-center justify-center rounded-full bg-white/15 text-white shadow-inner">
                        <Icon className="size-3.5" />
                      </span>
                      {text}
                    </li>
                  ))}
                </ul>
                <p className="flex items-center gap-2 border-t border-white/15 pt-3 text-[11px] text-white/65">
                  <Check className="size-3.5" />
                  Xavfsiz JWT sessiya · MongoDB xotira
                </p>
              </div>
            </section>

            <section className="flex flex-col justify-center p-6 sm:p-10">
              <div className="mb-6 flex items-center gap-2 text-xs text-muted-foreground lg:hidden">
                <div className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-md">
                  <MessageCircle className="size-4" />
                </div>
                <span className="font-semibold text-foreground">Gurung Chat</span>
              </div>
              {notice && (
                <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
                  {notice}
                </div>
              )}
              <AuthPanel
                onLogin={onLogin}
                onSignup={onSignup}
                onGoogleLogin={onGoogleLogin}
                onGoogleError={onGoogleError}
                onTelegramLogin={onTelegramLogin}
                telegramLink={telegramLink}
                onCancelTelegram={onCancelTelegram}
                loading={loading}
              />
            </section>
          </div>
        </div>
      </main>

      <footer className="relative z-10 pb-2 text-center text-[11px] text-muted-foreground">
        © {new Date().getFullYear()} Gurung Chat · Xavfsiz va tez muloqot
      </footer>
    </div>
  )
}

export default function App() {
  const [dark, toggleTheme] = useTheme()
  const [toasts, toast] = useToasts()

  const [online, setOnline] = useState(null)
  const [token, setAuthToken] = useState(() => INITIAL_GOOGLE?.token || getToken())
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [authBusy, setAuthBusy] = useState(false)
  const [authNotice, setAuthNotice] = useState('')
  const [telegramLink, setTelegramLink] = useState('')
  const [telegramChallengeId, setTelegramChallengeId] = useState('')
  const telegramPollRef = useRef(null)
  const telegramRetryRef = useRef(0)

  const checkHealth = useCallback(async () => {
    try {
      await fetchHealth()
      setOnline(true)
    } catch {
      setOnline(false)
    }
  }, [])

  const loadProfile = useCallback(
    async (activeToken) => {
      if (!activeToken) {
        setProfile(null)
        return
      }
      setLoading(true)
      try {
        const user = await fetchProfile(activeToken)
        setProfile(user)
      } catch (e) {
        if (e.status === 403) {
          clearToken()
          setAuthToken(null)
          setProfile(null)
          setAuthNotice(e.message)
        } else if (e.status !== 401) {
          toast(`Profilni yuklashda xato: ${e.message}`, 'error')
        }
      } finally {
        setLoading(false)
      }
    },
    [toast],
  )

  useEffect(() => {
    checkHealth()
    const timer = setInterval(checkHealth, 15000)
    return () => clearInterval(timer)
  }, [checkHealth])

  useEffect(() => {
    if (!INITIAL_GOOGLE) return
    if (INITIAL_GOOGLE.token) {
      setToken(INITIAL_GOOGLE.token)
      toast('Google orqali muvaffaqiyatli kirdingiz')
    } else if (INITIAL_GOOGLE.error) {
      toast(INITIAL_GOOGLE.error, 'error')
    }
  }, [toast])

  useEffect(() => {
    loadProfile(token)
  }, [token, loadProfile])

  useEffect(() => {
    const onUnauthorized = () => {
      if (!getToken()) return
      clearToken()
      setAuthToken(null)
      setProfile(null)
      toast('Sessiya muddati tugadi. Qaytadan kiring.', 'error')
    }

    window.addEventListener('auth:unauthorized', onUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized)
  }, [toast])

  useEffect(() => {
    if (!token) return
    let cancelled = false

    const refresh = async () => {
      try {
        const freshToken = await refreshAuthToken(token)
        if (!cancelled && freshToken) {
          setToken(freshToken)
          setAuthToken(freshToken)
        }
      } catch {
        // 401 xatosi auth:unauthorized hodisasi orqali ishlanadi
      }
    }

    const timer = setInterval(refresh, 20 * 60 * 1000)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') refresh()
    }

    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [token])

  const handleLogin = async (credentials) => {
    setAuthBusy(true)
    try {
      const data = await login(credentials)
      setAuthNotice('')
      setToken(data.token)
      setAuthToken(data.token)
      toast('Tizimga muvaffaqiyatli kirdingiz')
    } catch (e) {
      if (e.status === 403) setAuthNotice(e.message)
      toast(e.message, 'error')
    } finally {
      setAuthBusy(false)
    }
  }

  const handleSignup = async (payload) => {
    setAuthBusy(true)
    try {
      await signup(payload)
      toast("Ro'yxatdan o'tish muvaffaqiyatli! Endi tizimga kiring.")
      return true
    } catch (e) {
      toast(e.message, 'error')
      return false
    } finally {
      setAuthBusy(false)
    }
  }

  const handleGoogleLogin = async (accessToken) => {
    setAuthBusy(true)
    try {
      const data = await googleLogin(accessToken)
      setAuthNotice('')
      setToken(data.token)
      setAuthToken(data.token)
      toast('Google orqali muvaffaqiyatli kirdingiz')
    } catch (e) {
      if (e.status === 403) setAuthNotice(e.message)
      toast(e.message, 'error')
    } finally {
      setAuthBusy(false)
    }
  }

  const handleTelegramLogin = async () => {
    if (!authBusy) telegramRetryRef.current = 0
    // Reserve a tab synchronously during the click so popup blockers allow it.
    // NOTE: do not pass "noopener" here, otherwise window.open returns null and
    // the reserved tab stays blank (about:blank).
    const popup = window.open("", "_blank")
    setAuthBusy(true)
    setTelegramLink("")
    try {
      const data = await startTelegramLogin()
      if (data?.botUrl) {
        setTelegramLink(data.botUrl)
        if (popup && !popup.closed) {
          try {
            popup.opener = null
          } catch {
            // ignore
          }
          try {
            popup.location.replace(data.botUrl)
          } catch {
            try {
              popup.location.href = data.botUrl
            } catch {
              // ignore
            }
          }
          try {
            popup.focus()
          } catch {
            // ignore
          }
        } else {
          window.open(data.botUrl, "_blank", "noopener,noreferrer")
        }
      }
      const challengeId = data?.challengeId
      if (!challengeId) throw new Error("Challenge yaratilmadi")
      setTelegramChallengeId(challengeId)
      let interval; interval = setInterval(async () => {
        try {
          const status = await getTelegramLoginStatus(challengeId)
          if (status?.status === "approved" && status?.token) {
            clearInterval(interval); telegramPollRef.current = null
            setTelegramLink("")
            setTelegramChallengeId("")
            setToken(status.token)
            setAuthToken(status.token)
            toast("Telegram orqali muvaffaqiyatli kirdingiz")
            setAuthBusy(false)
          } else if (status?.status === "expired") {
            clearInterval(interval); telegramPollRef.current = null
            setTelegramLink("")
            setTelegramChallengeId("")
            if (telegramRetryRef.current < 2) {
              telegramRetryRef.current += 1
              toast("Muddat tugadi, qaytadan urinilmoqda...")
              setTimeout(() => {
                handleTelegramLogin()
              }, 400)
            } else {
              toast("Telegram kirish muddati tugadi", "error")
              setAuthBusy(false)
            }
          } else if (status?.status === "cancelled") {
            clearInterval(interval); telegramPollRef.current = null
            setTelegramLink("")
            setTelegramChallengeId("")
            toast("So'rov bekor qilindi")
            setAuthBusy(false)
          } else if (status?.status === "blocked") {
            clearInterval(interval); telegramPollRef.current = null
            setTelegramLink("")
            setTelegramChallengeId("")
            toast(status?.message || "Hisobingizda shubhali harakatlar aniqlandi. Hisobingiz bloklangan.", "error")
            setAuthBusy(false)
          }
        } catch {
          // ignore
        }
      }, 2000)
      telegramPollRef.current = interval
    } catch (e) {
      toast(e.message, "error")
      setAuthBusy(false)
    }
  }

  const handleCancelTelegram = async () => {
    if (telegramPollRef.current) {
      clearInterval(telegramPollRef.current)
      telegramPollRef.current = null
    }
    const id = telegramChallengeId
    setTelegramLink('')
    setTelegramChallengeId('')
    setAuthBusy(false)
    if (id) {
      try {
        await cancelTelegramLogin(id)
      } catch {
        // ignore
      }
    }
    toast("So'rov bekor qilindi")
  }

  const handleLogout = () => {
    clearToken()
    setAuthToken(null)
    setProfile(null)
    setAuthNotice('')
    toast('Tizimdan chiqdingiz')
  }

  return (
    <>
      {!token ? (
        <LoginPage
          dark={dark}
          onToggleTheme={toggleTheme}
          onLogin={handleLogin}
          onSignup={handleSignup}
          onGoogleLogin={handleGoogleLogin}
          onGoogleError={(message) => toast(message, 'error')}
          onTelegramLogin={handleTelegramLogin}
          telegramLink={telegramLink}
          onCancelTelegram={handleCancelTelegram}
          loading={authBusy}
          online={online}
          notice={authNotice}
        />
      ) : loading && !profile ? (
        <div className="flex h-dvh items-center justify-center bg-background p-4">
          <Card className="w-full max-w-sm animate-pulse p-6">
            <div className="flex items-center gap-4">
              <div className="size-12 rounded-full bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/2 rounded bg-muted" />
                <div className="h-3 w-1/3 rounded bg-muted" />
              </div>
            </div>
            <div className="mt-6 space-y-2">
              <div className="h-3 w-full rounded bg-muted" />
              <div className="h-3 w-2/3 rounded bg-muted" />
            </div>
          </Card>
        </div>
      ) : profile ? (
        profile.isAdmin ? (
          <AdminPanel
            token={token}
            profile={profile}
            dark={dark}
            onToggleTheme={toggleTheme}
            onLogout={handleLogout}
            toast={toast}
          />
        ) : (
          <ChatApp
            token={token}
            profile={profile}
            dark={dark}
            onToggleTheme={toggleTheme}
            onLogout={handleLogout}
            toast={toast}
            onProfileUpdate={setProfile}
          />
        )
      ) : (
        <div className="flex h-dvh flex-col items-center justify-center gap-3 bg-background p-4 text-center">
          <p className="text-sm text-muted-foreground">Profil ma'lumotlarini yuklab bo'lmadi.</p>
          <Button variant="outline" onClick={() => loadProfile(token)}>
            Qayta urinish
          </Button>
        </div>
      )}

      <div className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-full max-w-xs flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`animate-fade-up rounded-md border border-l-4 bg-card px-4 py-3 text-sm text-card-foreground shadow-lg ${
              t.type === 'error' ? 'border-l-destructive' : 'border-l-emerald-500'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </>
  )
}
