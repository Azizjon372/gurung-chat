import { useCallback, useEffect, useState } from 'react'
import {
  Ban,
  CheckCircle2,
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

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export default function AdminPanel({ token, profile, dark, onToggleTheme, onLogout, toast }) {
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

  return (
    <div className="min-h-dvh bg-slate-100 dark:bg-[#0a0a12]">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-white/80 backdrop-blur-xl dark:bg-[#0d0d18]/85">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/30">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <p className="flex items-center gap-2 text-sm leading-tight font-semibold">
                Gurung Chat
                <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-indigo-600 uppercase dark:text-indigo-300">
                  Admin panel
                </span>
              </p>
              <p className="text-[11px] text-muted-foreground">{profile?.email || 'Boshqaruv'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={onToggleTheme}
              title="Mavzuni almashtirish"
              className="rounded-full border-border/70 bg-white/70 backdrop-blur dark:bg-white/5"
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
            <Button
              variant="outline"
              onClick={onLogout}
              className="rounded-full border-border/70 bg-white/70 backdrop-blur dark:bg-white/5"
            >
              <LogOut />
              Chiqish
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <section>
          <h1 className="text-xl font-semibold tracking-tight">Statistika</h1>
          <p className="mt-1 text-sm text-muted-foreground">Gurung Chat umumiy ko'rsatkichlari</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {STAT_CARDS.map(({ key, label, icon: Icon, tone }) => (
              <div
                key={key}
                className="rounded-2xl border border-border/60 bg-white/80 p-4 shadow-sm backdrop-blur dark:bg-white/5"
              >
                <div className={cn('flex size-9 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md', tone)}>
                  <Icon className="size-4" />
                </div>
                <p className="mt-3 text-2xl font-semibold tracking-tight">
                  {loadingStats && !stats ? '…' : (stats?.[key] ?? 0)}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-border/60 bg-white/80 shadow-sm backdrop-blur dark:bg-white/5">
          <div className="flex flex-col gap-3 border-b border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold">Foydalanuvchilar</h2>
              <p className="text-xs text-muted-foreground">
                {users.length} ta foydalanuvchi ko'rsatilgan
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Ism, email yoki username..."
                  className="h-10 w-64 rounded-xl border-border/70 bg-background/80 pl-9 shadow-none"
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={() => {
                  loadStats()
                  loadUsers(search)
                }}
                title="Yangilash"
                className="rounded-xl border-border/70 bg-background/80"
              >
                <RefreshCw className={cn(loadingUsers && 'animate-spin')} />
              </Button>
            </div>
          </div>

          {loadingUsers && users.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">Yuklanmoqda…</p>
          ) : users.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">Foydalanuvchi topilmadi.</p>
          ) : (
            <ul className="divide-y divide-border/60">
              {users.map((user) => (
                <li
                  key={user._id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      user={user}
                      className={cn('size-10', user.isBlocked && 'opacity-50 grayscale')}
                    />
                    <div className="min-w-0">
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
                        {user.username ? ` · @${user.username}` : ''}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Ro'yxatdan o'tgan: {formatDate(user.createdAt)}
                        {user.hasGoogle ? ' · Google' : ''}
                      </p>
                    </div>
                  </div>
                  {!user.isAdmin && (
                    <Button
                      variant="outline"
                      disabled={busyId === user._id}
                      onClick={() => toggleBlock(user)}
                      className={cn(
                        'shrink-0 rounded-xl',
                        user.isBlocked
                          ? 'border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-300'
                          : 'border-rose-500/40 text-rose-600 hover:bg-rose-500/10 dark:text-rose-300',
                      )}
                    >
                      {user.isBlocked ? <CheckCircle2 /> : <Ban />}
                      {busyId === user._id
                        ? 'Bajarilmoqda…'
                        : user.isBlocked
                          ? 'Blokdan chiqarish'
                          : 'Bloklash'}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}
