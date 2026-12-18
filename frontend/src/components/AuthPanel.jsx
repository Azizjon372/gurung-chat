import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, Lock, LogIn, Mail, Phone, User, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const INITIAL_SIGNUP = {
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  gender: '',
  password: '',
}

const inputClass =
  'h-11 rounded-xl border-border/70 bg-background/80 pl-10 shadow-none transition focus-visible:border-indigo-400 focus-visible:ring-4 focus-visible:ring-indigo-500/15'

const errorInputClass =
  'border-destructive/70 focus-visible:border-destructive focus-visible:ring-destructive/15'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const STRONG_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{6,}$/

function Field({ icon: Icon, htmlFor, label, error, children }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={htmlFor} className="text-xs font-medium tracking-wide text-muted-foreground">
        {label}
      </Label>
      <div className="relative">
        <Icon
          className={cn(
            'pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground',
            error && 'text-destructive',
          )}
        />
        {children}
      </div>
      {error && <p className="text-[11px] font-medium text-destructive">{error}</p>}
    </div>
  )
}

function PasswordToggle({ shown, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
      className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
    >
      {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
    </button>
  )
}

export default function AuthPanel({ onLogin, onSignup, loading }) {
  const [mode, setMode] = useState('login')
  const [showPassword, setShowPassword] = useState(false)
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [signupForm, setSignupForm] = useState(INITIAL_SIGNUP)
  const [errors, setErrors] = useState({})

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
    <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
      {errorCount === 1
        ? "Bitta maydon to'ldirilmagan yoki xato."
        : `${errorCount} ta maydon to'ldirilmagan yoki xato.`}
    </p>
  )

  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-center gap-1 rounded-2xl border border-border/70 bg-muted/60 p-1">
        <button
          type="button"
          onClick={() => switchMode('login')}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
            mode === 'login'
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <LogIn className="size-4" />
          Kirish
        </button>
        <button
          type="button"
          onClick={() => switchMode('signup')}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
            mode === 'signup'
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <UserPlus className="size-4" />
          Ro'yxatdan o'tish
        </button>
      </div>

      <div className="mt-7">
        <h2 className="text-2xl font-semibold tracking-tight">
          {mode === 'login' ? 'Xush kelibsiz' : 'Hisob yarating'}
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {mode === 'login'
            ? 'Email va parolingizni kiriting.'
            : "Bir daqiqada ro'yxatdan o'ting."}
        </p>
      </div>

      {mode === 'login' ? (
        <form onSubmit={handleLoginSubmit} noValidate className="mt-6 grid gap-4">
          {errorBanner}
          <Field icon={Mail} htmlFor="login-email" label="EMAIL" error={errors.email}>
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
          <Field icon={Lock} htmlFor="login-password" label="PAROL" error={errors.password}>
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
            className="mt-1 h-11 w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 hover:shadow-indigo-500/35 [&_svg]:size-4"
          >
            {loading ? 'Kirilmoqda…' : 'Kirish'}
            {!loading && <ArrowRight />}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            Hisobingiz yo'qmi?{' '}
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Ro'yxatdan o'ting
            </button>
          </p>
        </form>
      ) : (
        <form onSubmit={handleSignupSubmit} noValidate className="mt-6 grid gap-4 sm:grid-cols-2">
          {errorBanner && <div className="sm:col-span-2">{errorBanner}</div>}
          <Field icon={User} htmlFor="reg-firstName" label="ISM" error={errors.firstName}>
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
          <Field icon={User} htmlFor="reg-lastName" label="FAMILIYA" error={errors.lastName}>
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
            <Field icon={Mail} htmlFor="reg-email" label="EMAIL" error={errors.email}>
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
          <Field icon={Phone} htmlFor="reg-phone" label="TELEFON" error={errors.phoneNumber}>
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
            <Label htmlFor="reg-gender" className="text-xs font-medium tracking-wide text-muted-foreground">
              JINS
            </Label>
            <select
              id="reg-gender"
              value={signupForm.gender}
              onChange={setSignupField('gender')}
              aria-invalid={!!errors.gender}
              className={cn(
                'h-11 w-full rounded-xl border border-border/70 bg-background/80 px-3 text-sm shadow-none outline-none transition focus-visible:border-indigo-400 focus-visible:ring-4 focus-visible:ring-indigo-500/15',
                errors.gender && 'border-destructive/70',
              )}
            >
              <option value="" disabled>
                Tanlang
              </option>
              <option value="male">Erkak</option>
              <option value="female">Ayol</option>
            </select>
            {errors.gender && <p className="text-[11px] font-medium text-destructive">{errors.gender}</p>}
          </div>
          <div className="sm:col-span-2">
            <Field icon={Lock} htmlFor="reg-password" label="PAROL" error={errors.password}>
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
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Kamida 6 ta belgi: 1 katta harf, 1 kichik harf, 1 raqam va 1 maxsus belgi.
            </p>
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={loading}
            className="mt-1 h-11 w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 hover:shadow-indigo-500/35 sm:col-span-2 [&_svg]:size-4"
          >
            {loading ? 'Yaratilmoqda…' : "Ro'yxatdan o'tish"}
            {!loading && <ArrowRight />}
          </Button>
        </form>
      )}
    </div>
  )
}
