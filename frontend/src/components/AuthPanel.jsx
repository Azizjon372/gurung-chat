import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID || '340692785375-vtoim4rq4c13afjrm6kdm5voqupg0rj0.apps.googleusercontent.com'

const INITIAL_SIGNUP = {
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  gender: '',
  password: '',
}

const inputClass =
  'h-12 rounded-2xl border-border/70 bg-background/80 pl-10 text-foreground shadow-sm transition-all duration-200 focus-visible:border-indigo-400 focus-visible:bg-background focus-visible:ring-4 focus-visible:ring-indigo-500/15 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-white/40 dark:focus-visible:border-cyan-400 dark:focus-visible:bg-white/10 dark:focus-visible:ring-cyan-500/25'

const errorInputClass =
  'border-destructive/70 focus-visible:border-destructive focus-visible:ring-destructive/15'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const STRONG_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{6,}$/

const PASSWORD_CHECKS = [
  { label: '6+ belgi', test: (v) => v.length >= 6 },
  { label: 'Katta harf', test: (v) => /[A-Z]/.test(v) },
  { label: 'Raqam', test: (v) => /\d/.test(v) },
  { label: 'Maxsus belgi', test: (v) => /[^A-Za-z0-9]/.test(v) },
]

function Field({ icon: Icon, htmlFor, label, error, children }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={htmlFor} className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase dark:text-white/60">
        {label}
      </Label>
      <div className="group relative">
        <Icon
          className={cn(
            'pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-indigo-500 dark:text-white/60',
            error && 'text-destructive group-focus-within:text-destructive',
          )}
        />
        {children}
      </div>
      {error && (
        <p className="flex items-center gap-1 text-[11px] font-medium text-destructive">
          <AlertCircle className="size-3" />
          {error}
        </p>
      )}
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.76-2.11-6.7-4.94H1.3v3.09A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.31a7.2 7.2 0 0 1 0-4.62V6.6H1.3a12 12 0 0 0 0 10.8l4-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.79l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.6l4 3.09c.94-2.83 3.58-4.94 6.7-4.94z"
      />
    </svg>
  )
}

function GoogleButton({ onClick, disabled }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      onClick={onClick}
      disabled={disabled}
      className="h-11 w-full rounded-xl border-border/70 bg-background/80 font-medium text-foreground shadow-none transition-all duration-200 hover:border-indigo-300 hover:bg-background active:scale-[0.98] dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-cyan-400/60 dark:hover:bg-white/10 [&_svg]:size-4"
    >
      <GoogleIcon />
      Google bilan davom etish
    </Button>
  )
}

function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="currentColor">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8-1.6 7.53c-.12.54-.44.68-.89.42l-2.46-1.81-1.19 1.14c-.13.13-.24.24-.49.24l.17-2.49 4.56-4.12c.2-.17-.04-.27-.3-.1l-5.64 3.55-2.43-.76c-.53-.17-.54-.53.11-.78l9.49-3.66c.44-.16.82.11.68.78z" />
    </svg>
  )
}

function TelegramButton({ onClick, disabled }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      onClick={onClick}
      disabled={disabled}
      className="h-11 w-full rounded-xl border-border/70 bg-background/80 font-medium text-foreground shadow-none transition-all duration-200 hover:border-indigo-300 hover:bg-background active:scale-[0.98] dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-cyan-400/60 dark:hover:bg-white/10 [&_svg]:size-4"
    >
      <TelegramIcon />
      Telegram bilan davom etish
    </Button>
  )
}

function PasswordToggle({ shown, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
      className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground dark:text-white/60"
    >
      {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
    </button>
  )
}

function PasswordStrength({ value }) {
  const passed = PASSWORD_CHECKS.filter((c) => c.test(value)).length
  const colors = ['bg-slate-300 dark:bg-slate-600', 'bg-rose-500', 'bg-amber-500', 'bg-sky-500', 'bg-emerald-500']
  const labels = ['', 'Juda zaif', 'Zaif', 'Yaxshi', 'Kuchli']

  return (
    <div className="space-y-2 rounded-xl border border-border/60 bg-muted/40 p-3 dark:border-white/10 dark:bg-white/5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-muted-foreground dark:text-white/60">Parol kuchi</span>
        <span className="font-semibold text-foreground">{value ? labels[passed] : '—'}</span>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              'h-1.5 rounded-full transition-all duration-300',
              i < passed ? colors[passed] : 'bg-border',
            )}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground dark:text-white/60">
        {PASSWORD_CHECKS.map((c) => {
          const ok = c.test(value)
          return (
            <li key={c.label} className={cn('flex items-center gap-1 transition-colors', ok && 'text-emerald-600 dark:text-emerald-400')}>
              <Check className={cn('size-3', !ok && 'opacity-40')} />
              {c.label}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default function AuthPanel({
  onLogin,
  onSignup,
  onGoogleLogin,
  onGoogleError,
  onTelegramLogin,
  telegramLink,
  onCancelTelegram,
  loading,
}) {
  const [mode, setMode] = useState('login')
  const [googleReady, setGoogleReady] = useState(() => Boolean(window.google?.accounts?.oauth2))
  const [showPassword, setShowPassword] = useState(false)
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [signupForm, setSignupForm] = useState(INITIAL_SIGNUP)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (window.google?.accounts?.oauth2) return

    const existing = document.querySelector('script[data-google-gis]')
    if (existing) {
      existing.addEventListener('load', () => setGoogleReady(true), { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.dataset.googleGis = 'true'
    script.addEventListener('load', () => setGoogleReady(true), { once: true })
    document.head.appendChild(script)
  }, [])

  const handleGoogleClick = () => {
    if (!window.google?.accounts?.oauth2) {
      onGoogleError?.("Google tugmasi hali yuklanmadi. Birozdan so'ng urinib ko'ring.")
      return
    }

    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: 'openid email profile',
      callback: (response) => {
        if (response?.access_token) {
          onGoogleLogin?.(response.access_token)
        } else if (response?.error && response.error !== 'popup_closed') {
          onGoogleError?.("Google orqali kirish amalga oshmadi")
        }
      },
      error_callback: (err) => {
        if (err?.type !== 'popup_closed') {
          onGoogleError?.("Google bilan ulanishda xato yuz berdi")
        }
      },
    })
    client.requestAccessToken({ prompt: 'select_account' })
  }

  const handleLoginSubmit = (e) => {
    e.preventDefault()

    const next = {}
    if (!loginForm.email.trim()) next.email = 'Email kiritilmadi.'
    else if (!EMAIL_RE.test(loginForm.email.trim())) next.email = "Email formati noto'g'ri."
    if (!loginForm.password) next.password = 'Parol kiritilmadi.'

    setErrors(next)
    if (Object.keys(next).length > 0) return

    onLogin({
      email: loginForm.email.trim(),
      password: loginForm.password,
    })
  }

  const handleSignupSubmit = async (e) => {
    e.preventDefault()

    const next = {}
    if (!signupForm.firstName.trim()) next.firstName = 'Ism kiritilmadi.'
    else if (signupForm.firstName.trim().length < 3) next.firstName = "Ism kamida 3 harf bo'lishi kerak."
    if (!signupForm.lastName.trim()) next.lastName = 'Familiya kiritilmadi.'
    else if (signupForm.lastName.trim().length < 3) next.lastName = "Familiya kamida 3 harf bo'lishi kerak."
    if (!signupForm.email.trim()) next.email = 'Email kiritilmadi.'
    else if (!EMAIL_RE.test(signupForm.email.trim())) next.email = "Email formati noto'g'ri."
    if (!signupForm.phoneNumber.trim()) next.phoneNumber = 'Telefon raqami kiritilmadi.'
    if (!signupForm.gender) next.gender = 'Jinsni tanlang.'
    if (!signupForm.password) next.password = 'Parol kiritilmadi.'
    else if (!STRONG_RE.test(signupForm.password))
      next.password = "Parol kamida 6 belgi: 1 katta harf, 1 kichik harf, 1 raqam va 1 maxsus belgi."

    setErrors(next)
    if (Object.keys(next).length > 0) return

    const ok = await onSignup({
      firstName: signupForm.firstName.trim(),
      lastName: signupForm.lastName.trim(),
      email: signupForm.email.trim(),
      phoneNumber: signupForm.phoneNumber.trim(),
      gender: signupForm.gender,
      password: signupForm.password,
    })
    if (ok) {
      setLoginForm({ email: signupForm.email.trim(), password: '' })
      setSignupForm(INITIAL_SIGNUP)
      setShowPassword(false)
      setErrors({})
      setMode('login')
    }
  }

  const setSignupField = (key) => (e) =>
    setSignupForm((prev) => ({ ...prev, [key]: e.target.value }))

  const switchMode = (next) => {
    setMode(next)
    setShowPassword(false)
    setErrors({})
  }

  const errorCount = Object.keys(errors).length
  const errorBanner = errorCount > 0 && (
    <p className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
      <AlertCircle className="size-3.5 shrink-0" />
      {errorCount === 1
        ? "Bitta maydon to'ldirilmagan yoki xato."
        : `${errorCount} ta maydon to'ldirilmagan yoki xato.`}
    </p>
  )

  return (
    <div className="w-full animate-fade-up">
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/40 ring-4 ring-indigo-500/15">
          <MessageCircle className="size-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground dark:text-white">Gurung Chat</h1>
        <p className="text-sm text-muted-foreground dark:text-white/60">Muloqot platformasiga xush kelibsiz</p>
      </div>
      <div className="relative mb-7 flex rounded-2xl border border-border/70 bg-muted/60 p-1 dark:border-white/10 dark:bg-white/5">
        <span
          className={cn(
            'absolute inset-y-1 w-1/2 rounded-xl bg-background shadow-sm transition-transform duration-300 ease-out dark:bg-white/10',
            mode === 'login' ? 'translate-x-0' : 'translate-x-full',
          )}
          aria-hidden
        />
        <button
          type="button"
          onClick={() => switchMode('login')}
          className={cn(
            'relative z-10 flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
            mode === 'login' ? 'text-foreground dark:text-white' : 'text-muted-foreground hover:text-foreground dark:text-white/50 dark:hover:text-white',
          )}
        >
          <LogIn className="size-4" />
          Kirish
        </button>
        <button
          type="button"
          onClick={() => switchMode('signup')}
          className={cn(
            'relative z-10 flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
            mode === 'signup' ? 'text-foreground dark:text-white' : 'text-muted-foreground hover:text-foreground dark:text-white/50 dark:hover:text-white',
          )}
        >
          <UserPlus className="size-4" />
          Ro'yxatdan o'tish
        </button>
      </div>

      <div key={mode} className="animate-fade-up">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground dark:text-white">
          {mode === 'login' ? 'Xush kelibsiz' : 'Hisob yarating'}
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground dark:text-white/60">
          {mode === 'login' ? 'Email va parolingizni kiriting.' : "Bir daqiqada ro'yxatdan o'ting."}
        </p>
      </div>

      {mode === 'login' ? (
        <form
          onSubmit={handleLoginSubmit}
          noValidate
          className="mt-6 grid gap-4"
        >
          {errorBanner}
          <Field icon={Mail} htmlFor="login-email" label="Email" error={errors.email}>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={loginForm.email}
              onChange={(e) => setLoginForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="email@example.com"
              aria-invalid={!!errors.email}
              className={cn(inputClass, errors.email && errorInputClass)}
            />
          </Field>

          <Field icon={Lock} htmlFor="login-password" label="Parol" error={errors.password}>
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={loginForm.password}
              onChange={(e) => setLoginForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="Parolingiz"
              aria-invalid={!!errors.password}
              className={cn(inputClass, 'pr-10', errors.password && errorInputClass)}
            />
            <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((s) => !s)} />
          </Field>

          <Button
            type="submit"
            size="lg"
            disabled={loading}
            className="group mt-1 h-11 w-full rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 bg-[length:200%_100%] text-white shadow-lg shadow-indigo-500/25 transition-all duration-300 hover:bg-[position:100%_0] hover:shadow-xl hover:shadow-indigo-500/40 active:scale-[0.98] dark:from-cyan-500 dark:via-violet-600 dark:to-fuchsia-600 dark:shadow-cyan-500/30 dark:hover:shadow-fuchsia-500/40 [&_svg]:size-4"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" />
                Kirilmoqda…
              </>
            ) : (
              <>
                Kirish
                <ArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
              </>
            )}
          </Button>

          <div className="flex items-center gap-3 text-[11px] text-muted-foreground dark:text-white/60">
            <span className="h-px flex-1 bg-border" />
            yoki
            <span className="h-px flex-1 bg-border" />
          </div>

          <GoogleButton onClick={handleGoogleClick} disabled={loading} />
          <TelegramButton onClick={() => onTelegramLogin?.()} disabled={loading} />
          {loading && telegramLink && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => onCancelTelegram?.()}
              className="h-11 w-full rounded-xl border-destructive/40 bg-background/80 font-medium text-destructive shadow-none transition-all duration-200 hover:bg-destructive/10 active:scale-[0.98]"
            >
              Bekor qilish
            </Button>
          )}

          <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground dark:border-white/10 dark:bg-white/5 dark:text-white/60">
            <ShieldCheck className="size-3.5 shrink-0 text-indigo-500" />
            Ma'lumotlaringiz shifrlangan sessiya orqali xavfsiz saqlanadi.
          </div>

          <p className="text-center text-xs text-muted-foreground dark:text-white/60">
            Hisobingiz yo'qmi?{' '}
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Ro'yxatdan o'ting
            </button>
          </p>
        </form>
      ) : (
        <form onSubmit={handleSignupSubmit} noValidate className="mt-6 grid gap-4 sm:grid-cols-2">
          {errorBanner && <div className="sm:col-span-2">{errorBanner}</div>}
          <Field icon={User} htmlFor="reg-firstName" label="Ism" error={errors.firstName}>
            <Input
              id="reg-firstName"
              maxLength={20}
              value={signupForm.firstName}
              onChange={setSignupField('firstName')}
              placeholder="Ism"
              aria-invalid={!!errors.firstName}
              className={cn(inputClass, errors.firstName && errorInputClass)}
            />
          </Field>
          <Field icon={User} htmlFor="reg-lastName" label="Familiya" error={errors.lastName}>
            <Input
              id="reg-lastName"
              maxLength={20}
              value={signupForm.lastName}
              onChange={setSignupField('lastName')}
              placeholder="Familiya"
              aria-invalid={!!errors.lastName}
              className={cn(inputClass, errors.lastName && errorInputClass)}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field icon={Mail} htmlFor="reg-email" label="Email" error={errors.email}>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={signupForm.email}
                onChange={setSignupField('email')}
                placeholder="email@example.com"
                aria-invalid={!!errors.email}
                className={cn(inputClass, errors.email && errorInputClass)}
              />
            </Field>
          </div>
          <Field icon={Phone} htmlFor="reg-phone" label="Telefon" error={errors.phoneNumber}>
            <Input
              id="reg-phone"
              value={signupForm.phoneNumber}
              onChange={setSignupField('phoneNumber')}
              placeholder="+998901234567"
              aria-invalid={!!errors.phoneNumber}
              className={cn(inputClass, errors.phoneNumber && errorInputClass)}
            />
          </Field>
          <div className="grid gap-1.5">
            <Label htmlFor="reg-gender" className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase dark:text-white/60">
              Jins
            </Label>
            <select
              id="reg-gender"
              value={signupForm.gender}
              onChange={setSignupField('gender')}
              aria-invalid={!!errors.gender}
              className={cn(
                'h-12 w-full rounded-2xl border border-border/70 bg-background/80 px-3 text-sm shadow-sm outline-none transition-all duration-200 focus-visible:border-indigo-400 focus-visible:ring-4 focus-visible:ring-indigo-500/15',
                errors.gender && 'border-destructive/70',
              )}
            >
              <option value="" disabled>
                Tanlang
              </option>
              <option value="male">Erkak</option>
              <option value="female">Ayol</option>
            </select>
            {errors.gender && (
              <p className="flex items-center gap-1 text-[11px] font-medium text-destructive">
                <AlertCircle className="size-3" />
                {errors.gender}
              </p>
            )}
          </div>
          <div className="sm:col-span-2">
            <Field icon={Lock} htmlFor="reg-password" label="Parol" error={errors.password}>
              <Input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={signupForm.password}
                onChange={setSignupField('password')}
                placeholder="Kuchli parol"
                aria-invalid={!!errors.password}
                className={cn(inputClass, 'pr-10', errors.password && errorInputClass)}
              />
              <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((s) => !s)} />
            </Field>
            <div className="mt-2">
              <PasswordStrength value={signupForm.password} />
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={loading}
            className="group mt-1 h-11 w-full rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 bg-[length:200%_100%] text-white shadow-lg shadow-indigo-500/25 transition-all duration-300 hover:bg-[position:100%_0] hover:shadow-xl hover:shadow-indigo-500/40 active:scale-[0.98] sm:col-span-2 [&_svg]:size-4"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" />
                Yaratilmoqda…
              </>
            ) : (
              <>
                Ro'yxatdan o'tish
                <ArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
              </>
            )}
          </Button>

          <div className="flex items-center gap-3 text-[11px] text-muted-foreground dark:text-white/60 sm:col-span-2">
            <span className="h-px flex-1 bg-border" />
            yoki
            <span className="h-px flex-1 bg-border" />
          </div>

          <div className="sm:col-span-2">
            <GoogleButton onClick={handleGoogleClick} disabled={loading} />
          <TelegramButton onClick={() => onTelegramLogin?.()} disabled={loading} />
          {loading && telegramLink && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => onCancelTelegram?.()}
              className="h-11 w-full rounded-xl border-destructive/40 bg-background/80 font-medium text-destructive shadow-none transition-all duration-200 hover:bg-destructive/10 active:scale-[0.98]"
            >
              Bekor qilish
            </Button>
          )}
          </div>
        </form>
      )}
    </div>
  )
}
