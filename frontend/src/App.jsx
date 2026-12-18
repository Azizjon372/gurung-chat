import { useCallback, useEffect, useState } from 'react'
import { Check, MessageCircle, Moon, ShieldCheck, Sun, Users, Zap } from 'lucide-react'
import { clearToken, fetchHealth, fetchProfile, getToken, login, setToken, signup } from '@/lib/api'
import AuthPanel from '@/components/AuthPanel'
import ChatApp from '@/components/ChatApp'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

const THEME_KEY = 'theme'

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
  { icon: ShieldCheck, text: "Har bir kirish databasega saqlanadi" },
]

function LoginPage({ dark, onToggleTheme, onLogin, onSignup, loading, online }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-slate-100 px-4 py-6 dark:bg-[#0a0a12] sm:px-6">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -left-32 size-[28rem] rounded-full bg-indigo-400/40 blur-[110px] dark:bg-indigo-600/25 animate-[float_9s_ease-in-out_infinite]" />
        <div className="absolute top-1/4 -right-32 size-[26rem] rounded-full bg-fuchsia-400/35 blur-[110px] dark:bg-fuchsia-600/20 animate-[float_11s_ease-in-out_infinite_reverse]" />
        <div className="absolute -bottom-40 left-1/3 size-[24rem] rounded-full bg-sky-400/30 blur-[110px] dark:bg-sky-600/20 animate-[float_13s_ease-in-out_infinite]" />
        <div className="absolute inset-0 [background-image:radial-gradient(circle_at_1px_1px,rgb(15_23_42_/_0.07)_1px,transparent_0)] [background-size:22px_22px] dark:[background-image:radial-gradient(circle_at_1px_1px,rgb(255_255_255_/_0.06)_1px,transparent_0)]" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/25">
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
                online === null ? 'bg-muted-foreground' : online ? 'bg-emerald-500' : 'bg-destructive'
              }`}
            />
            {online === null ? 'tekshirilyapti…' : online ? 'server ulangan' : 'server ulanmadi'}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={onToggleTheme}
            title="Mavzuni almashtirish"
            className="rounded-full border-border/70 bg-white/70 backdrop-blur dark:bg-white/5"
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center py-8">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/70 bg-white/75 shadow-[0_40px_100px_-40px_rgb(30_27_75_/_0.45)] backdrop-blur-2xl lg:grid-cols-[1.05fr_1fr] dark:border-white/10 dark:bg-white/[0.04] dark:shadow-[0_40px_100px_-40px_rgb(0_0_0_/_0.8)]">
          <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-10 text-white lg:flex">
            <div className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-white/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-fuchsia-300/20 blur-3xl" />

            <div className="relative space-y-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium tracking-wide uppercase backdrop-blur">
                <Zap className="size-3.5" /> Jonli chat
              </span>
              <h1 className="text-4xl leading-[1.1] font-bold tracking-tight">
                Do'stlaringiz bilan
                <br />
                bir joyda gaplashing.
              </h1>
              <p className="max-w-sm text-sm text-white/80">
                Tizimga kiring, foydalanuvchilarni tanlang va xabarlarni bir zumda yuboring.
              </p>
            </div>

            <div className="relative mx-auto w-full max-w-xs space-y-2.5 py-8">
              <div className="w-fit rounded-2xl rounded-bl-sm bg-white/15 px-4 py-2.5 text-sm backdrop-blur">
                Salom! Qalaysan?
              </div>
              <div className="ml-auto w-fit rounded-2xl rounded-br-sm bg-white px-4 py-2.5 text-sm font-medium text-slate-900 shadow-lg">
                Yaxshi, rahmat 😊
              </div>
              <div className="w-fit rounded-2xl rounded-bl-sm bg-white/15 px-4 py-2.5 text-sm backdrop-blur">
                Gurung'da gaplashamizmi?
              </div>
            </div>

            <div className="relative space-y-3">
              <ul className="space-y-2">
                {FEATURES.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-3 text-sm text-white/90">
                    <span className="flex size-6 items-center justify-center rounded-full bg-white/15">
                      <Check className="size-3.5" />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
              <p className="flex items-center gap-2 text-[11px] text-white/60">
                <ShieldCheck className="size-3.5" />
                Xavfsiz JWT sessiya · MongoDB xotira
              </p>
            </div>
          </section>

          <section className="flex flex-col justify-center p-6 sm:p-10">
            <AuthPanel onLogin={onLogin} onSignup={onSignup} loading={loading} />
          </section>
        </div>
      </main>

      <footer className="relative z-10 pb-2 text-center text-[11px] text-muted-foreground">
        © {new Date().getFullYear()} Gurung Chat
      </footer>
    </div>
  )
}

export default function App() {
  const [dark, toggleTheme] = useTheme()
  const [toasts, toast] = useToasts()

  const [online, setOnline] = useState(null)
  const [token, setAuthToken] = useState(() => getToken())
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [authBusy, setAuthBusy] = useState(false)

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
        if (e.status === 401) {
          clearToken()
          setAuthToken(null)
          setProfile(null)
          toast('Sessiya tugagan, qaytadan kiring', 'error')
        } else {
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
    loadProfile(token)
  }, [token, loadProfile])

  const handleLogin = async (credentials) => {
    setAuthBusy(true)
    try {
      const data = await login(credentials)
      setToken(data.token)
      setAuthToken(data.token)
      toast('Tizimga muvaffaqiyatli kirdingiz')
    } catch (e) {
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

  const handleLogout = () => {
    clearToken()
    setAuthToken(null)
    setProfile(null)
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
          loading={authBusy}
          online={online}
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
        <ChatApp
          token={token}
          profile={profile}
          dark={dark}
          onToggleTheme={toggleTheme}
          onLogout={handleLogout}
          toast={toast}
          onProfileUpdate={setProfile}
        />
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
            className={`rounded-md border border-l-4 bg-card px-4 py-3 text-sm text-card-foreground shadow-lg ${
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
