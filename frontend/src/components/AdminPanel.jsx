import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Ban,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  MessagesSquare,
  Moon,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react'
import { Avatar } from '@/components/Avatar'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  blockAdminUser,
  fetchAdminStats,
  fetchAdminUsers,
  unblockAdminUser,
} from '@/lib/api'
import { cn } from '@/lib/utils'

const STAT_CARDS = [
  { key: 'totalUsers', label: 'Jami foydalanuvchilar', icon: Users, tone: 'from-indigo-500 to-violet-500', hint: 'Barcha ro\u2019yxatdan o\u2019tganlar' },
  { key: 'blockedUsers', label: 'Bloklanganlar', icon: UserX, tone: 'from-rose-500 to-red-500', hint: 'Kirish cheklangan' },
  { key: 'newUsers7d', label: "7 kunda qo'shilganlar", icon: UserPlus, tone: 'from-emerald-500 to-teal-500', hint: 'Yangi a\u2019zolar' },
  { key: 'totalMessages', label: 'Jami xabarlar', icon: MessageCircle, tone: 'from-sky-500 to-cyan-500', hint: 'Barcha suhbatlar' },
  { key: 'totalConversations', label: 'Suhbatlar', icon: MessagesSquare, tone: 'from-fuchsia-500 to-pink-500', hint: 'Guruh va kanallar' },
  { key: 'totalFollowRequests', label: "Obuna so'rovlari", icon: Users, tone: 'from-amber-500 to-orange-500', hint: "Do'stlik so'rovlari" },
  { key: 'logins24h', label: "Oxirgi 24 soatdagi kirishlar", icon: ShieldCheck, tone: 'from-violet-500 to-indigo-500', hint: 'Faol sessiyalar' },
  { key: 'totalLogins', label: 'Jami kirishlar', icon: CheckCircle2, tone: 'from-slate-500 to-slate-700', hint: 'Umumiy kirishlar' },
]

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Boshqaruv paneli', icon: LayoutDashboard },
  { id: 'users', label: 'Foydalanuvchilar', icon: Users },
  { id: 'analytics', label: 'Tahlil', icon: BarChart3 },
  { id: 'settings', label: 'Sozlamalar', icon: Settings },
]

const PAGE_SIZE = 8

function formatDate(value) {
  if (!value) return '\u2014'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '\u2014'
  return date.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function formatDateTime(value) {
  if (!value) return '\u2014'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '\u2014'
  return date.toLocaleString('uz-UZ', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export default function AdminPanel({ token, profile, dark, onToggleTheme, onLogout, toast }) {
  const [section, setSection] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [loadingStats, setLoadingStats] = useState(true)
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [busyId, setBusyId] = useState(null)

  // users tab state
  const [statusFilter, setStatusFilter] = useState('all') // all | active | blocked | admin
  const [sortKey, setSortKey] = useState('createdAt') // createdAt | name | email
  const [sortDir, setSortDir] = useState('desc')
  const [page, setPage] = useState(1)
  const [selectedUser, setSelectedUser] = useState(null)
  const [detailOpen, setDetailOpen] = useState(false)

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

  useEffect(() => {
    setPage(1)
  }, [search, statusFilter, sortKey, sortDir])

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
      if (selectedUser?._id === user._id) {
        setSelectedUser((prev) => (prev ? { ...prev, isBlocked: !prev.isBlocked } : prev))
      }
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

  const filteredSortedUsers = useMemo(() => {
    let list = users
    if (statusFilter === 'active') list = list.filter((u) => !u.isBlocked && !u.isAdmin)
    else if (statusFilter === 'blocked') list = list.filter((u) => u.isBlocked)
    else if (statusFilter === 'admin') list = list.filter((u) => u.isAdmin)

    const dir = sortDir === 'asc' ? 1 : -1
    const sorted = [...list].sort((a, b) => {
      if (sortKey === 'name') {
        const an = `${a.firstName} ${a.lastName}`.toLowerCase()
        const bn = `${b.firstName} ${b.lastName}`.toLowerCase()
        return an < bn ? -dir : an > bn ? dir : 0
      }
      if (sortKey === 'email') {
        const ae = (a.email || '').toLowerCase()
        const be = (b.email || '').toLowerCase()
        return ae < be ? -dir : ae > be ? dir : 0
      }
      const ad = new Date(a.createdAt || 0).getTime()
      const bd = new Date(b.createdAt || 0).getTime()
      return (ad - bd) * dir
    })
    return sorted
  }, [users, statusFilter, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filteredSortedUsers.length / PAGE_SIZE))
  const pageUsers = filteredSortedUsers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const blockedCount = useMemo(() => users.filter((u) => u.isBlocked).length, [users])
  const adminCount = useMemo(() => users.filter((u) => u.isAdmin).length, [users])
  const activeCount = useMemo(() => users.filter((u) => !u.isBlocked).length, [users])

  const exportCsv = () => {
    const rows = [
      ['Ism', 'Familiya', 'Email', 'Username', 'Admin', 'Bloklangan', 'Google', 'Ro\u2019yxatdan o\u2019tgan'],
      ...filteredSortedUsers.map((u) => [
        u.firstName || '',
        u.lastName || '',
        u.email || '',
        u.username || '',
        u.isAdmin ? 'Ha' : 'Yo\u2019q',
        u.isBlocked ? 'Ha' : 'Yo\u2019q',
        u.hasGoogle ? 'Ha' : 'Yo\u2019q',
        formatDate(u.createdAt),
      ]),
    ]
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `gurung-users-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast("CSV fayl yuklab olindi")
  }

  const openDetail = (user) => {
    setSelectedUser(user)
    setDetailOpen(true)
  }

  const Sidebar = (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-border/40 bg-card/90 backdrop-blur-2xl transition-transform md:static md:translate-x-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
      )}
    >
      <div className="relative overflow-hidden border-b border-border/60 px-5 py-5">
        <div className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full bg-indigo-500/30 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-xl shadow-indigo-500/40">
            <ShieldCheck className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight">Gurung Chat</p>
            <p className="text-[11px] text-indigo-600/80 dark:text-indigo-300/80">Admin boshqaruv</p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="ml-auto rounded-full p-1.5 text-muted-foreground hover:bg-black/5 dark:hover:bg-white/5 md:hidden"
            aria-label="Yopish"
          >
            <X className="size-4" />
          </button>
        </div>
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
              'group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition',
              section === id
                ? 'bg-gradient-to-r from-indigo-500/25 via-violet-500/15 to-fuchsia-500/10 text-white ring-1 ring-indigo-400/30 shadow-lg shadow-indigo-500/10'
                : 'text-muted-foreground hover:bg-black/5 dark:hover:bg-white/5 hover:text-foreground',
            )}
          >
            <Icon className={cn('size-4 transition', section === id && 'text-indigo-600 dark:text-indigo-300')} />
            {label}
            {section === id && (
              <span className="ml-auto size-1.5 rounded-full bg-indigo-400 shadow-[0_0_8px_rgb(129_140_248)]" />
            )}
          </button>
        ))}
      </nav>

      <div className="space-y-3 border-t border-border/60 p-4">
        <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-black/5 dark:bg-white/5 p-3 backdrop-blur">
          <Avatar user={profile} className="size-9 ring-2 ring-indigo-500/40" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold">{profile?.firstName} {profile?.lastName}</p>
            <p className="truncate text-[10px] text-muted-foreground">{profile?.email}</p>
          </div>
          <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[9px] font-semibold text-indigo-600 dark:text-indigo-300">
            Admin
          </span>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={onToggleTheme}
            title="Mavzuni almashtirish"
            className="flex-1 rounded-xl border-border/60 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10"
          >
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
          <Button
            variant="outline"
            onClick={onLogout}
            className="flex-1 rounded-xl border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20"
          >
            <LogOut className="size-4" />
            Chiqish
          </Button>
        </div>
      </div>
    </aside>
  )

  const renderDashboard = () => (
    <div className="space-y-6">
      {/* hero */}
      <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-indigo-600/20 via-violet-600/10 to-fuchsia-600/20 p-6 backdrop-blur-xl sm:p-8">
        <div className="pointer-events-none absolute -top-20 -right-20 size-60 rounded-full bg-fuchsia-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-indigo-500/30 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-indigo-600 dark:text-indigo-300 uppercase">Xush kelibsiz</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Salom, {profile?.firstName}!
            </h2>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Gurung Chat boshqaruv paneli. Quyida umumiy ko\u2019rsatkichlar va so\u2019nggi faoliyat.
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleRefresh} className="rounded-xl bg-gradient-to-r from-indigo-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/30 hover:brightness-110">
              <RefreshCw className={cn(loadingUsers && 'animate-spin')} />
              Yangilash
            </Button>
          </div>
        </div>
      </div>

      {/* stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {STAT_CARDS.map(({ key, label, icon: Icon, tone, hint }) => (
          <div
            key={key}
            className="group relative overflow-hidden rounded-2xl border border-border/60 bg-black/5 dark:bg-white/5 p-4 backdrop-blur-xl transition hover:border-indigo-400/30 hover:shadow-xl hover:shadow-indigo-500/10"
          >
            <div className="flex items-start justify-between">
              <div className={cn('flex size-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg', tone)}>
                <Icon className="size-4" />
              </div>
              <Activity className="size-3.5 text-muted-foreground/40" />
            </div>
            <p className="mt-4 text-3xl font-bold tracking-tight">
              {loadingStats && !stats ? '\u2026' : (stats?.[key] ?? 0).toLocaleString()}
            </p>
            <p className="mt-0.5 text-xs font-medium text-foreground/90">{label}</p>
            <p className="mt-0.5 text-[10px] text-muted-foreground">{hint}</p>
            <div className={cn('pointer-events-none absolute -right-8 -bottom-8 size-24 rounded-full bg-gradient-to-br opacity-20 blur-2xl transition group-hover:opacity-30', tone)} />
          </div>
        ))}
      </div>

      {/* charts + recent */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* bar chart: key metrics */}
        <div className="rounded-2xl border border-border/60 bg-black/5 dark:bg-white/5 p-5 backdrop-blur-xl lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Asosiy ko\u2019rsatkichlar</h3>
              <p className="text-xs text-muted-foreground">Umumiy statistika (nisbiy)</p>
            </div>
            <BarChart3 className="size-4 text-indigo-600 dark:text-indigo-300" />
          </div>
          <div className="mt-5 space-y-3">
            {[
              { label: 'Foydalanuvchilar', value: stats?.totalUsers ?? 0, tone: 'from-indigo-500 to-violet-500' },
              { label: 'Xabarlar', value: stats?.totalMessages ?? 0, tone: 'from-sky-500 to-cyan-500' },
              { label: 'Suhbatlar', value: stats?.totalConversations ?? 0, tone: 'from-fuchsia-500 to-pink-500' },
              { label: 'Kirishlar', value: stats?.totalLogins ?? 0, tone: 'from-amber-500 to-orange-500' },
              { label: 'Obunalar', value: stats?.totalFollowRequests ?? 0, tone: 'from-emerald-500 to-teal-500' },
            ].map((row) => {
              const max = Math.max(stats?.totalMessages ?? 1, stats?.totalUsers ?? 1, 1)
              const pct = Math.min(100, Math.round((row.value / max) * 100))
              return (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{row.label}</span>
                    <span className="font-semibold">{row.value.toLocaleString()}</span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/5">
                    <div
                      className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-700', row.tone)}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* donut-ish: users status */}
        <div className="rounded-2xl border border-border/60 bg-black/5 dark:bg-white/5 p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Foydalanuvchilar holati</h3>
              <p className="text-xs text-muted-foreground">Jami: {users.length}</p>
            </div>
            <Users className="size-4 text-indigo-600 dark:text-indigo-300" />
          </div>
          <div className="mt-5 flex flex-col items-center gap-4">
            <div className="relative flex size-32 items-center justify-center">
              <svg viewBox="0 0 36 36" className="size-32 -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3.5" />
                {(() => {
                  const total = Math.max(users.length, 1)
                  const blocked = blockedCount
                  const active = Math.max(total - blocked, 0)
                  const activePct = (active / total) * 100
                  const blockedPct = (blocked / total) * 100
                  return (
                    <>
                      <circle
                        cx="18" cy="18" r="15.9" fill="none"
                        stroke="url(#gradActive)" strokeWidth="3.5"
                        strokeDasharray={`${activePct} ${100 - activePct}`}
                        strokeLinecap="round"
                      />
                      <circle
                        cx="18" cy="18" r="15.9" fill="none"
                        stroke="rgb(244 63 94)" strokeWidth="3.5"
                        strokeDasharray={`${blockedPct} ${100 - blockedPct}`}
                        strokeDashoffset={-activePct}
                        strokeLinecap="round"
                      />
                    </>
                  )
                })()}
                <defs>
                  <linearGradient id="gradActive" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#a855f7" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute text-center">
                <p className="text-xl font-bold">{users.length}</p>
                <p className="text-[9px] text-muted-foreground uppercase">Jami</p>
              </div>
            </div>
            <div className="w-full space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span className="size-2 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" />
                  Faol
                </span>
                <span className="font-semibold">{activeCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span className="size-2 rounded-full bg-rose-500" />
                  Bloklangan
                </span>
                <span className="font-semibold">{blockedCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span className="size-2 rounded-full bg-amber-500" />
                  Adminlar
                </span>
                <span className="font-semibold">{adminCount}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* recent users */}
      <div className="rounded-2xl border border-border/60 bg-black/5 dark:bg-white/5 p-5 backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">So\u2019nggi foydalanuvchilar</h3>
            <p className="text-xs text-muted-foreground">Ro\u2019yxatdan o\u2019tgan oxirgi 6 ta</p>
          </div>
          <button
            type="button"
            onClick={() => setSection('users')}
            className="text-xs font-medium text-indigo-600 dark:text-indigo-300 hover:underline"
          >
            Barchasi \u2192
          </button>
        </div>
        <ul className="mt-4 divide-y divide-white/5">
          {users.slice(0, 6).map((user) => (
            <li key={user._id} className="flex items-center gap-3 py-3">
              <Avatar user={user} className={cn('size-9 ring-1 ring-white/10', user.isBlocked && 'opacity-50 grayscale')} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {user.firstName} {user.lastName}
                  {user.isAdmin && (
                    <span className="ml-2 rounded-full bg-indigo-500/20 px-2 py-0.5 text-[9px] font-semibold text-indigo-600 dark:text-indigo-300">
                      Admin
                    </span>
                  )}
                </p>
                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-muted-foreground">{formatDate(user.createdAt)}</p>
                {user.isBlocked && (
                  <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[9px] font-semibold text-rose-600 dark:text-rose-300">
                    Bloklangan
                  </span>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => openDetail(user)}
                className="rounded-xl hover:bg-black/10 dark:hover:bg-white/10"
                title="Batafsil"
              >
                <SlidersHorizontal className="size-4" />
              </Button>
            </li>
          ))}
          {users.length === 0 && (
            <li className="py-8 text-center text-xs text-muted-foreground">Foydalanuvchi topilmadi.</li>
          )}
        </ul>
      </div>
    </div>
  )

  const renderUsers = () => (
    <div className="space-y-4">
      {/* toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-black/5 dark:bg-white/5 p-4 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ism, email yoki username..."
              className="h-10 rounded-xl border-border/60 bg-black/5 dark:bg-white/5 pl-9 shadow-none focus-visible:ring-indigo-500/40"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-black/10 dark:hover:bg-white/10"
                aria-label="Tozalash"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'Barchasi' },
              { id: 'active', label: 'Faol' },
              { id: 'blocked', label: 'Bloklangan' },
              { id: 'admin', label: 'Adminlar' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-medium transition',
                  statusFilter === f.id
                    ? 'border-indigo-400/40 bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
                    : 'border-border/60 bg-black/5 dark:bg-white/5 text-muted-foreground hover:bg-black/10 dark:hover:bg-white/10 hover:text-foreground',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Filter className="size-3.5" />
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value)}
              className="rounded-lg border border-border/60 bg-black/5 dark:bg-white/5 px-2 py-1.5 text-xs text-foreground outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              <option value="createdAt">Sana</option>
              <option value="name">Ism</option>
              <option value="email">Email</option>
            </select>
            <button
              type="button"
              onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              className="rounded-lg border border-border/60 bg-black/5 dark:bg-white/5 p-1.5 text-muted-foreground hover:bg-black/10 dark:hover:bg-white/10 hover:text-foreground"
              title={sortDir === 'asc' ? "O'sish" : "Kamayish"}
            >
              {sortDir === 'asc' ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />}
            </button>
          </div>
          <Button
            variant="outline"
            onClick={exportCsv}
            className="rounded-xl border-border/60 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10"
            title="CSV yuklab olish"
          >
            <Download className="size-4" />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </div>
      </div>

      {/* table */}
      <div className="overflow-hidden rounded-2xl border border-border/60 bg-black/5 dark:bg-white/5 backdrop-blur-xl">
        {loadingUsers && users.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">Yuklanmoqda\u2026</p>
        ) : filteredSortedUsers.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">Foydalanuvchi topilmadi.</p>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="bg-black/5 dark:bg-white/5 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">Foydalanuvchi</th>
                    <th className="px-4 py-3 text-left font-medium">Email</th>
                    <th className="px-4 py-3 text-left font-medium">Username</th>
                    <th className="px-4 py-3 text-left font-medium">Holat</th>
                    <th className="px-4 py-3 text-left font-medium">Ro\u2019yxatdan o\u2019tgan</th>
                    <th className="px-4 py-3 text-right font-medium">Amal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {pageUsers.map((user) => (
                    <tr key={user._id} className="transition hover:bg-black/5 dark:hover:bg-white/5">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar user={user} className={cn('size-9 ring-1 ring-white/10', user.isBlocked && 'opacity-50 grayscale')} />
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
                      <td className="px-4 py-3 text-muted-foreground">{user.username ? `@${user.username}` : '\u2014'}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {user.isAdmin && (
                            <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                              Admin
                            </span>
                          )}
                          {user.isBlocked ? (
                            <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-300">
                              Bloklangan
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                              Faol
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{formatDate(user.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openDetail(user)}
                            className="rounded-xl hover:bg-black/10 dark:hover:bg-white/10"
                            title="Batafsil"
                          >
                            <SlidersHorizontal className="size-4" />
                          </Button>
                          {!user.isAdmin && (
                            <Button
                              variant="outline"
                              disabled={busyId === user._id}
                              onClick={() => toggleBlock(user)}
                              className={cn(
                                'rounded-xl border-border/60',
                                user.isBlocked
                                  ? 'text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/15'
                                  : 'text-rose-600 dark:text-rose-300 hover:bg-rose-500/15',
                              )}
                            >
                              {user.isBlocked ? <CheckCircle2 className="size-4" /> : <Ban className="size-4" />}
                              {busyId === user._id
                                ? '...'
                                : user.isBlocked
                                  ? 'Chiqarish'
                                  : 'Bloklash'}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* mobile cards */}
            <ul className="divide-y divide-white/5 md:hidden">
              {pageUsers.map((user) => (
                <li key={user._id} className="flex flex-col gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <Avatar user={user} className={cn('size-10 ring-1 ring-white/10', user.isBlocked && 'opacity-50 grayscale')} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                        <span className="truncate">{user.firstName} {user.lastName}</span>
                        {user.isAdmin && (
                          <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                            Admin
                          </span>
                        )}
                        {user.isBlocked && (
                          <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-300">
                            Bloklangan
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{user.email}{user.username ? ` \u00b7 @${user.username}` : ''}</p>
                      <p className="text-[11px] text-muted-foreground">Ro\u2019yxatdan: {formatDate(user.createdAt)}{user.hasGoogle ? ' \u00b7 Google' : ''}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1 rounded-xl border-border/60 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10"
                      onClick={() => openDetail(user)}
                    >
                      <SlidersHorizontal className="size-4" /> Batafsil
                    </Button>
                    {!user.isAdmin && (
                      <Button
                        variant="outline"
                        disabled={busyId === user._id}
                        onClick={() => toggleBlock(user)}
                        className={cn(
                          'flex-1 rounded-xl border-border/60',
                          user.isBlocked
                            ? 'text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/15'
                            : 'text-rose-600 dark:text-rose-300 hover:bg-rose-500/15',
                        )}
                      >
                        {user.isBlocked ? <CheckCircle2 className="size-4" /> : <Ban className="size-4" />}
                        {busyId === user._id ? '...' : user.isBlocked ? 'Chiqarish' : 'Bloklash'}
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            {/* pagination */}
            <div className="flex items-center justify-between border-t border-border/60 px-4 py-3 text-xs text-muted-foreground">
              <span>
                {filteredSortedUsers.length} tadan {(page - 1) * PAGE_SIZE + 1}\u2013{Math.min(page * PAGE_SIZE, filteredSortedUsers.length)} ko\u2019rsatilgan
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="size-8 rounded-lg border-border/60 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10"
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <span className="px-2 font-medium text-foreground">
                  {page} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="size-8 rounded-lg border-border/60 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10"
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )

  const renderAnalytics = () => (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border/60 bg-black/5 dark:bg-white/5 p-5 backdrop-blur-xl">
        <h3 className="text-sm font-semibold">Tahlil</h3>
        <p className="text-xs text-muted-foreground">Umumiy ko\u2019rsatkichlar asosida</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {[
            { label: 'Foydalanuvchi o\u2019sishi (7 kun)', value: stats?.newUsers7d ?? 0, tone: 'from-emerald-500 to-teal-500', max: Math.max(stats?.totalUsers ?? 1, 1) },
            { label: 'Kirishlar (24 soat)', value: stats?.logins24h ?? 0, tone: 'from-violet-500 to-indigo-500', max: Math.max(stats?.totalLogins ?? 1, 1) },
            { label: 'Bloklash nisbati', value: stats?.blockedUsers ?? 0, tone: 'from-rose-500 to-red-500', max: Math.max(stats?.totalUsers ?? 1, 1) },
            { label: 'Xabarlar / foydalanuvchi', value: stats?.totalUsers ? Math.round((stats?.totalMessages ?? 0) / stats.totalUsers) : 0, tone: 'from-sky-500 to-cyan-500', max: 50 },
          ].map((row) => {
            const pct = Math.min(100, Math.round((row.value / row.max) * 100))
            return (
              <div key={row.label} className="rounded-xl border border-border/60 bg-black/5 dark:bg-white/5 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{row.label}</span>
                  <span className="font-semibold">{row.value}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/5 dark:bg-white/5">
                  <div className={cn('h-full rounded-full bg-gradient-to-r transition-all', row.tone)} style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="rounded-2xl border border-border/60 bg-black/5 dark:bg-white/5 p-5 backdrop-blur-xl">
        <h3 className="text-sm font-semibold">Eslatma</h3>
        <p className="mt-2 text-xs text-muted-foreground">
          Batafsil tahlil uchun backendga qo\u2019shimcha endpointlar kerak. Hozirgi ko\u2019rsatkichlar mavjud statistika asosida hisoblanadi.
        </p>
      </div>
    </div>
  )

  const renderSettings = () => (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border/60 bg-black/5 dark:bg-white/5 p-5 backdrop-blur-xl">
        <h3 className="text-sm font-semibold">Profil</h3>
        <div className="mt-4 flex items-center gap-4">
          <Avatar user={profile} className="size-14 ring-2 ring-indigo-500/40" />
          <div className="min-w-0">
            <p className="text-base font-semibold">{profile?.firstName} {profile?.lastName}</p>
            <p className="text-xs text-muted-foreground">{profile?.email}</p>
            <p className="text-xs text-muted-foreground">{profile?.username ? `@${profile.username}` : 'Username tanlanmagan'}</p>
          </div>
        </div>
      </div>
      <div className="rounded-2xl border border-border/60 bg-black/5 dark:bg-white/5 p-5 backdrop-blur-xl">
        <h3 className="text-sm font-semibold">Ilova sozlamalari</h3>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Button
            variant="outline"
            onClick={onToggleTheme}
            className="rounded-xl border-border/60 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10"
          >
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            {dark ? 'Yorug\u2019 rejim' : 'Qorong\u2019i rejim'}
          </Button>
          <Button
            variant="outline"
            onClick={onLogout}
            className="rounded-xl border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20"
          >
            <LogOut className="size-4" />
            Tizimdan chiqish
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* background glows */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 -left-32 size-[30rem] rounded-full bg-indigo-600/20 blur-[120px]" />
        <div className="absolute top-1/3 -right-32 size-[28rem] rounded-full bg-fuchsia-600/20 blur-[120px]" />
        <div className="absolute -bottom-40 left-1/3 size-[26rem] rounded-full bg-violet-600/15 blur-[120px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(255_255_255_/_0.04)_1px,transparent_0)] [background-size:24px_24px]" />
      </div>

      {sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
          aria-label="Yopish"
        />
      )}

      {Sidebar}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* top bar */}
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border/60 bg-[#0d0d18]/70 px-4 py-3 backdrop-blur-xl sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl p-2 text-muted-foreground hover:bg-black/5 dark:hover:bg-white/5 md:hidden"
            aria-label="Menyu"
          >
            <LayoutDashboard className="size-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
              {NAV_ITEMS.find((n) => n.id === section)?.label}
            </h1>
            <p className="truncate text-[11px] text-muted-foreground">
              {section === 'dashboard' && 'Umumiy ko\u2019rsatkichlar va so\u2019nggi faoliyat'}
              {section === 'users' && `${filteredSortedUsers.length} ta foydalanuvchi`}
              {section === 'analytics' && 'Statistika tahlili'}
              {section === 'settings' && 'Profil va ilova sozlamalari'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={handleRefresh}
              title="Yangilash"
              className="rounded-xl border-border/60 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10"
            >
              <RefreshCw className={cn(loadingUsers && 'animate-spin')} />
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
          {section === 'dashboard' && renderDashboard()}
          {section === 'users' && renderUsers()}
          {section === 'analytics' && renderAnalytics()}
          {section === 'settings' && renderSettings()}
        </main>
      </div>

      {/* user detail dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-md gap-0 overflow-hidden rounded-2xl border-border/60 bg-card/95 p-0 backdrop-blur-2xl">
          <DialogHeader className="border-b border-border/60 bg-gradient-to-br from-indigo-500/15 via-transparent to-fuchsia-500/10 px-6 py-5 pr-12">
            <div className="flex items-center gap-3">
              <Avatar user={selectedUser} className={cn('size-12 ring-2 ring-indigo-500/40', selectedUser?.isBlocked && 'opacity-50 grayscale')} />
              <div className="min-w-0 flex-1">
                <DialogTitle className="truncate text-lg">
                  {selectedUser?.firstName} {selectedUser?.lastName}
                </DialogTitle>
                <DialogDescription className="mt-0.5 truncate">
                  {selectedUser?.email}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="space-y-3 p-5 text-sm">
            {selectedUser && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border/60 bg-black/5 dark:bg-white/5 p-3">
                    <p className="text-[10px] uppercase text-muted-foreground">Username</p>
                    <p className="mt-1 font-medium">{selectedUser.username ? `@${selectedUser.username}` : '\u2014'}</p>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-black/5 dark:bg-white/5 p-3">
                    <p className="text-[10px] uppercase text-muted-foreground">Holat</p>
                    <p className="mt-1 font-medium">
                      {selectedUser.isBlocked ? 'Bloklangan' : selectedUser.isAdmin ? 'Admin' : 'Faol'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-black/5 dark:bg-white/5 p-3">
                    <p className="text-[10px] uppercase text-muted-foreground">Kirish usuli</p>
                    <p className="mt-1 font-medium">{selectedUser.hasGoogle ? 'Google' : 'Email'}</p>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-black/5 dark:bg-white/5 p-3">
                    <p className="text-[10px] uppercase text-muted-foreground">Ro\u2019yxatdan o\u2019tgan</p>
                    <p className="mt-1 font-medium">{formatDateTime(selectedUser.createdAt)}</p>
                  </div>
                </div>
                {!selectedUser.isAdmin && (
                  <Button
                    variant="outline"
                    disabled={busyId === selectedUser._id}
                    onClick={() => toggleBlock(selectedUser)}
                    className={cn(
                      'w-full rounded-xl border-border/60',
                      selectedUser.isBlocked
                        ? 'text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/15'
                        : 'text-rose-600 dark:text-rose-300 hover:bg-rose-500/15',
                    )}
                  >
                    {selectedUser.isBlocked ? <CheckCircle2 className="size-4" /> : <Ban className="size-4" />}
                    {busyId === selectedUser._id
                      ? 'Bajarilmoqda\u2026'
                      : selectedUser.isBlocked
                        ? 'Blokdan chiqarish'
                        : 'Bloklash'}
                  </Button>
                )}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}