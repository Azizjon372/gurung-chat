import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Ban,
  CheckCircle2,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  MessagesSquare,
  Moon,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react'
import { Avatar } from '@/components/Avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  blockAdminUser,
  fetchAdminStats,
  fetchAdminUsers,
  unblockAdminUser,
} from '@/lib/api'
import { cn } from '@/lib/utils'

const STAT_CARDS = [
  { key: 'totalUsers', label: 'Jami foydalanuvchilar', icon: Users, tone: 'from-indigo-500 to-violet-500' },
  { key: 'blockedUsers', label: 'Bloklanganlar', icon: UserX, tone: 'from-rose-500 to-red-500' },
  { key: 'newUsers7d', label: "7 kunda qo'shilganlar", icon: UserPlus, tone: 'from-emerald-500 to-teal-500' },
  { key: 'totalMessages', label: 'Jami xabarlar', icon: MessageCircle, tone: 'from-sky-500 to-cyan-500' },
  { key: 'totalConversations', label: 'Suhbatlar', icon: MessagesSquare, tone: 'from-fuchsia-500 to-pink-500' },
  { key: 'totalFollowRequests', label: "Obuna so'rovlari", icon: Users, tone: 'from-amber-500 to-orange-500' },
  { key: 'logins24h', label: "Oxirgi 24 soatdagi kirishlar", icon: ShieldCheck, tone: 'from-violet-500 to-indigo-500' },
  { key: 'totalLogins', label: 'Jami kirishlar', icon: CheckCircle2, tone: 'from-slate-500 to-slate-600' },
]

const NAV_ITEMS = [
  { id: 'overview', label: 'Boshqaruv paneli', icon: LayoutDashboard },
  { id: 'users', label: 'Foydalanuvchilar', icon: Users },
]

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export default function AdminPanel({ token, profile, dark, onToggleTheme, onLogout, toast }) {
  const [section, setSection] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [loadingStats, setLoadingStats] = useState(true)
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [busyId, setBusyId] = useState(null)

  const loadStats = useCallback(async () => {
    setLoadingStats(true)
    try {
      const data = await fetchAdminStats(token)
      setStats(data)
    } catch (e) {
      toast(`Statistikani yuklashda xato: ${e.message}`, 'error')
    } finally {
      setLoadingStats(false)
    }
  }, [token, toast])

  const loadUsers = useCallback(
    async (query) => {
      setLoadingUsers(true)
      try {
        const data = await fetchAdminUsers(token, query)
        setUsers(data)
      } catch (e) {
        toast(`Foydalanuvchilarni yuklashda xato: ${e.message}`, 'error')
      } finally {
        setLoadingUsers(false)
      }
    },
    [token, toast],
  )

  useEffect(() => {
    loadStats()
  }, [loadStats])

  useEffect(() => {
    const timer = setTimeout(() => loadUsers(search), 300)
    return () => clearTimeout(timer)
  }, [search, loadUsers])

  const toggleBlock = async (user) => {
    setBusyId(user._id)
    try {
      if (user.isBlocked) {
        await unblockAdminUser(token, user._id)
        toast(`${user.firstName} ${user.lastName} blokdan chiqarildi`)
      } else {
        await blockAdminUser(token, user._id)
        toast(`${user.firstName} ${user.lastName} bloklandi`)
      }
      await Promise.all([loadUsers(search), loadStats()])
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  const handleRefresh = () => {
    loadStats()
    loadUsers(search)
  }

  const blockedCount = useMemo(() => users.filter((u) => u.isBlocked).length, [users])

  const Sidebar = (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border/60 bg-card/95 backdrop-blur-xl transition-transform md:static md:translate-x-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
      )}
    >
      <div className="flex items-center gap-2.5 border-b border-border/60 px-4 py-4">
        <div className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/30">
          <ShieldCheck className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">Gurung Chat</p>
          <p className="text-[11px] text-muted-foreground">Admin panel</p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="ml-auto rounded-full p-1.5 text-muted-foreground hover:bg-accent md:hidden"
          aria-label="Yopish"
        >
          <X className="size-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setSection(id)
              setSidebarOpen(false)
            }}
            className={cn(
              'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
              section === id
                ? 'bg-gradient-to-r from-indigo-500/15 to-fuchsia-500/10 text-indigo-600 ring-1 ring-indigo-500/20 dark:text-indigo-300'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground',
            )}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </nav>

      <div className="space-y-2 border-t border-border/60 p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-accent/40 px-3 py-2.5">
          <Avatar user={profile} className="size-8" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold">
              {profile?.firstName} {profile?.lastName}
            </p>
            <p className="truncate text-[10px] text-muted-foreground">{profile?.email}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={onToggleTheme}
            title="Mavzuni almashtirish"
            className="flex-1 rounded-xl"
          >
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
          <Button
            variant="outline"
            onClick={onLogout}
            className="flex-1 rounded-xl text-destructive hover:bg-destructive/10"
          >
            <LogOut className="size-4" />
            Chiqish
          </Button>
        </div>
      </div>
    </aside>
  )

  return (
    <div className="flex min-h-dvh bg-slate-100 dark:bg-[#0a0a12]">
      {/* mobile overlay */}
      {sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm md:hidden"
          aria-label="Yopish"
        />
      )}

      {Sidebar}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* top bar */}
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border/60 bg-white/80 px-4 py-3 backdrop-blur-xl dark:bg-[#0d0d18]/85 sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl p-2 text-muted-foreground hover:bg-accent md:hidden"
            aria-label="Menyu"
          >
            <LayoutDashboard className="size-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
              {section === 'overview' ? 'Boshqaruv paneli' : 'Foydalanuvchilar'}
            </h1>
            <p className="truncate text-[11px] text-muted-foreground">
              {section === 'overview'
                ? 'Gurung Chat umumiy ko\u2019rsatkichlari'
                : `${users.length} ta foydalanuvchi ko\u2019rsatilgan`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={handleRefresh}
              title="Yangilash"
              className="rounded-xl"
            >
              <RefreshCw className={cn(loadingUsers && 'animate-spin')} />
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
          {section === 'overview' && (
            <div className="space-y-6">
              {/* stat cards */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {STAT_CARDS.map(({ key, label, icon: Icon, tone }) => (
                  <div
                    key={key}
                    className="group relative overflow-hidden rounded-2xl border border-border/60 bg-white/80 p-4 shadow-sm backdrop-blur transition hover:shadow-md dark:bg-white/5"
                  >
                    <div
                      className={cn(
                        'flex size-9 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md transition group-hover:scale-105',
                        tone,
                      )}
                    >
                      <Icon className="size-4" />
                    </div>
                    <p className="mt-3 text-2xl font-semibold tracking-tight">
                      {loadingStats && !stats ? '\u2026' : (stats?.[key] ?? 0)}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
                    <div
                      className={cn(
                        'pointer-events-none absolute -right-6 -top-6 size-20 rounded-full bg-gradient-to-br opacity-10 blur-2xl',
                        tone,
                      )}
                    />
                  </div>
                ))}
              </div>

              {/* quick summary */}
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-border/60 bg-white/80 p-5 shadow-sm backdrop-blur dark:bg-white/5">
                  <h2 className="text-sm font-semibold">Tezkor ko\u2019rsatkichlar</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Joriy foydalanuvchilar orasida</p>
                  <div className="mt-4 space-y-3">
                    {[
                      { label: 'Jami foydalanuvchilar', value: stats?.totalUsers ?? 0, tone: 'bg-indigo-500' },
                      { label: 'Bloklanganlar', value: stats?.blockedUsers ?? 0, tone: 'bg-rose-500' },
                      { label: "7 kunda qo'shilganlar", value: stats?.newUsers7d ?? 0, tone: 'bg-emerald-500' },
                    ].map((row) => {
                      const total = Math.max(stats?.totalUsers ?? 1, 1)
                      const pct = Math.min(100, Math.round((row.value / total) * 100))
                      return (
                        <div key={row.label}>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">{row.label}</span>
                            <span className="font-semibold">{row.value}</span>
                          </div>
                          <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                            <div className={cn('h-full rounded-full transition-all', row.tone)} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="rounded-2xl border border-border/60 bg-white/80 p-5 shadow-sm backdrop-blur dark:bg-white/5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold">So\u2019nggi foydalanuvchilar</h2>
                    <button
                      type="button"
                      onClick={() => setSection('users')}
                      className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-300"
                    >
                      Barchasi
                    </button>
                  </div>
                  <ul className="mt-3 divide-y divide-border/60">
                    {users.slice(0, 5).map((user) => (
                      <li key={user._id} className="flex items-center gap-3 py-2.5">
                        <Avatar user={user} className={cn('size-8', user.isBlocked && 'opacity-50 grayscale')} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold">
                            {user.firstName} {user.lastName}
                            {user.isAdmin && (
                              <span className="ml-1.5 rounded-full bg-indigo-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-indigo-600 dark:text-indigo-300">
                                Admin
                              </span>
                            )}
                          </p>
                          <p className="truncate text-[10px] text-muted-foreground">{user.email}</p>
                        </div>
                        <span className="text-[10px] text-muted-foreground">{formatDate(user.createdAt)}</span>
                      </li>
                    ))}
                    {users.length === 0 && (
                      <li className="py-6 text-center text-xs text-muted-foreground">Foydalanuvchi topilmadi.</li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {section === 'users' && (
            <section className="overflow-hidden rounded-2xl border border-border/60 bg-white/80 shadow-sm backdrop-blur dark:bg-white/5">
              <div className="flex flex-col gap-3 border-b border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold">Foydalanuvchilar</h2>
                  <p className="text-xs text-muted-foreground">
                    {users.length} ta foydalanuvchi ko\u2019rsatilgan
                    {blockedCount > 0 && ` · ${blockedCount} ta bloklangan`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Ism, email yoki username..."
                      className="h-10 w-full rounded-xl border-border/70 bg-background/80 pl-9 shadow-none sm:w-64"
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-accent"
                        aria-label="Tozalash"
                      >
                        <X className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {loadingUsers && users.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">Yuklanmoqda\u2026</p>
              ) : users.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">Foydalanuvchi topilmadi.</p>
              ) : (
                <>
                  {/* desktop table */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/40 text-xs text-muted-foreground">
                        <tr>
                          <th className="px-4 py-3 text-left font-medium">Foydalanuvchi</th>
                          <th className="px-4 py-3 text-left font-medium">Email</th>
                          <th className="px-4 py-3 text-left font-medium">Username</th>
                          <th className="px-4 py-3 text-left font-medium">Holat</th>
                          <th className="px-4 py-3 text-left font-medium">Ro\u2019yxatdan o\u2019tgan</th>
                          <th className="px-4 py-3 text-right font-medium">Amal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {users.map((user) => (
                          <tr key={user._id} className="transition hover:bg-accent/40">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <Avatar
                                  user={user}
                                  className={cn('size-9', user.isBlocked && 'opacity-50 grayscale')}
                                />
                                <div className="min-w-0">
                                  <p className="truncate font-medium">
                                    {user.firstName} {user.lastName}
                                  </p>
                                  <p className="truncate text-[11px] text-muted-foreground">
                                    {user.hasGoogle ? 'Google' : 'Email'}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">{user.email}</td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {user.username ? `@${user.username}` : '\u2014'}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-1.5">
                                {user.isAdmin && (
                                  <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                                    Admin
                                  </span>
                                )}
                                {user.isBlocked ? (
                                  <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-300">
                                    Bloklangan
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                                    Faol
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">{formatDate(user.createdAt)}</td>
                            <td className="px-4 py-3 text-right">
                              {!user.isAdmin && (
                                <Button
                                  variant="outline"
                                  disabled={busyId === user._id}
                                  onClick={() => toggleBlock(user)}
                                  className={cn(
                                    'rounded-xl',
                                    user.isBlocked
                                      ? 'border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-300'
                                      : 'border-rose-500/40 text-rose-600 hover:bg-rose-500/10 dark:text-rose-300',
                                  )}
                                >
                                  {user.isBlocked ? <CheckCircle2 className="size-4" /> : <Ban className="size-4" />}
                                  {busyId === user._id
                                    ? 'Bajarilmoqda\u2026'
                                    : user.isBlocked
                                      ? 'Blokdan chiqarish'
                                      : 'Bloklash'}
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* mobile cards */}
                  <ul className="divide-y divide-border/60 md:hidden">
                    {users.map((user) => (
                      <li key={user._id} className="flex flex-col gap-3 p-4">
                        <div className="flex items-center gap-3">
                          <Avatar
                            user={user}
                            className={cn('size-10', user.isBlocked && 'opacity-50 grayscale')}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                              <span className="truncate">
                                {user.firstName} {user.lastName}
                              </span>
                              {user.isAdmin && (
                                <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                                  Admin
                                </span>
                              )}
                              {user.isBlocked && (
                                <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-300">
                                  Bloklangan
                                </span>
                              )}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {user.email}
                              {user.username ? ` \u00b7 @${user.username}` : ''}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              Ro\u2019yxatdan o\u2019tgan: {formatDate(user.createdAt)}
                              {user.hasGoogle ? ' \u00b7 Google' : ''}
                            </p>
                          </div>
                        </div>
                        {!user.isAdmin && (
                          <Button
                            variant="outline"
                            disabled={busyId === user._id}
                            onClick={() => toggleBlock(user)}
                            className={cn(
                              'w-full rounded-xl',
                              user.isBlocked
                                ? 'border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-300'
                                : 'border-rose-500/40 text-rose-600 hover:bg-rose-500/10 dark:text-rose-300',
                            )}
                          >
                            {user.isBlocked ? <CheckCircle2 /> : <Ban />}
                            {busyId === user._id
                              ? 'Bajarilmoqda\u2026'
                              : user.isBlocked
                                ? 'Blokdan chiqarish'
                                : 'Bloklash'}
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  )
}