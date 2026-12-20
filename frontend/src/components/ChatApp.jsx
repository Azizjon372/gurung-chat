import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  Ban,
  Check,
  Clock,
  Copy,
  Loader2,
  LogOut,
  MessageCircle,
  MessagesSquare,
  MoreHorizontal,
  Moon,
  RefreshCw,
  Search,
  Send,
  Smile,
  Sparkles,
  Sun,
  Trash2,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react'
import {
  fetchFollowRequests,
  fetchLoginHistory,
  fetchMessages,
  fetchProfile,
  fetchTypingUsers,
  fetchUsers,
  fetchConversations,
  fetchConversationMessages,
  sendFollowRequest,
  sendMessage,
  sendConversationMessage,
  blockUser,
  deleteMessage,
  setTypingStatus,
  updateFollowRequest,
  unblockUser,
} from '@/lib/api'
import { Avatar } from '@/components/Avatar'
import ProfileDialog from '@/components/ProfileDialog'
import GroupDialog from '@/components/GroupDialog'
import ProfileEditorDialog from '@/components/ProfileEditorDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const capitalize = (s = '') => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '')

const fullName = (u) => `${capitalize(u?.firstName)} ${capitalize(u?.lastName)}`.trim()

const timeLabel = (iso) =>
  new Date(iso).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })

const dayLabel = (iso) => {
  const date = new Date(iso)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)

  const isSameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()

  if (isSameDay(date, today)) return 'Bugun'
  if (isSameDay(date, yesterday)) return 'Kecha'
  return date.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

const dateTimeLabel = (iso) =>
  new Date(iso).toLocaleString('uz-UZ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

const EMOJIS = [
  '😀', '😁', '😂', '🤣', '😊', '😍', '🥰', '😎', '🤔', '🙃',
  '😉', '😢', '😭', '😡', '🥳', '🤗', '😴', '🤯', '👍', '👎',
  '👏', '🙏', '💪', '🤝', '❤️', '🔥', '✨', '🎉', '💯', '👌',
  '👋', '😅', '😇', '🤩', '😋', '🙌', '💬', '✅', '⭐', '🚀',
]

function HighlightedText({ text, query }) {
  const q = query.trim()
  if (!q) return text
  const lower = text.toLowerCase()
  const lowerQ = q.toLowerCase()
  const parts = []
  let start = 0
  let idx = lower.indexOf(lowerQ)
  while (idx !== -1) {
    if (idx > start) parts.push(text.slice(start, idx))
    parts.push(
      <mark key={idx} className="rounded bg-amber-300 px-0.5 text-slate-900">
        {text.slice(idx, idx + q.length)}
      </mark>,
    )
    start = idx + q.length
    idx = lower.indexOf(lowerQ, start)
  }
  if (start < text.length) parts.push(text.slice(start))
  return parts
}

function MessageBubble({ message, mine, senderName, query, onDeleteForMe, onDeleteForEveryone, onCopy }) {
  return (
    <div className={cn('group flex w-full items-end gap-1.5 animate-[bubble-in_0.22s_ease-out]', mine ? 'justify-end' : 'justify-start')}>
      {mine && (
        <MessageActions
          message={message}
          allowEveryone
          onCopy={onCopy}
          onDeleteForMe={onDeleteForMe}
          onDeleteForEveryone={onDeleteForEveryone}
        />
      )}
      <div
        className={cn(
          'relative max-w-[85%] px-3.5 py-2 text-sm shadow-sm sm:max-w-[70%]',
          mine
            ? 'rounded-2xl rounded-br-md bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-indigo-500/25'
            : 'rounded-2xl rounded-bl-md border border-border/70 bg-card text-card-foreground',
          senderName ? 'mt-2' : '',
        )}
      >
        {senderName && (
          <p className="mb-0.5 text-[11px] font-semibold text-indigo-500 dark:text-indigo-300">{senderName}</p>
        )}
        <p className={cn('whitespace-pre-wrap break-words', message.deletedForEveryone && 'italic opacity-70')}>
          {message.deletedForEveryone ? 'Bu xabar o\'chirildi' : <HighlightedText text={message.text} query={query} />}
        </p>
        <span
          className={cn(
            'mt-1 flex items-center justify-end gap-1 text-[10px]',
            mine ? 'text-white/75' : 'text-muted-foreground',
          )}
        >
          {timeLabel(message.createdAt)}
          {mine && <Check className="size-3" />}
        </span>
      </div>
      {!mine && (
        <MessageActions
          message={message}
          onCopy={onCopy}
          onDeleteForMe={onDeleteForMe}
          onDeleteForEveryone={onDeleteForEveryone}
        />
      )}
    </div>
  )
}

function MessageActions({ message, allowEveryone = false, onCopy, onDeleteForMe, onDeleteForEveryone }) {
  return (
    <details className="relative shrink-0 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
      <summary className="flex size-8 cursor-pointer list-none items-center justify-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground [&::-webkit-details-marker]:hidden" title="Xabar amallari">
        <MoreHorizontal className="size-4" />
      </summary>
      <div className="absolute top-8 right-0 z-20 w-48 rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-xl">
        {!message.deletedForEveryone && (
          <button type="button" onClick={(event) => { onCopy(message); event.currentTarget.closest('details').open = false }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-accent">
            <Copy className="size-3.5" /> Nusxalash
          </button>
        )}
        <button type="button" onClick={(event) => { onDeleteForMe(message); event.currentTarget.closest('details').open = false }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-accent">
          <Trash2 className="size-3.5" /> Faqat mendan o'chirish
        </button>
        {allowEveryone && !message.deletedForEveryone && (
          <button type="button" onClick={(event) => { onDeleteForEveryone(message); event.currentTarget.closest('details').open = false }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-destructive hover:bg-destructive/10">
            <Trash2 className="size-3.5" /> Hamma uchun o'chirish
          </button>
        )}
      </div>
    </details>
  )
}

function UserRow({ user, onOpenProfile }) {
  return (
    <div className="flex items-center gap-2 rounded-lg px-2 py-1.5">
      <button type="button" onClick={() => onOpenProfile(user)} title="Profilni ko'rish">
        <Avatar user={user} />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{fullName(user)}</p>
        <p className="truncate text-xs text-muted-foreground">
          {user.username ? `@${user.username}` : 'username tanlanmagan'}
        </p>
      </div>
    </div>
  )
}

export default function ChatApp({ token, profile, dark, onToggleTheme, onLogout, toast, onProfileUpdate }) {
  const [users, setUsers] = useState([])
  const [conversations, setConversations] = useState([])
  const [followRequests, setFollowRequests] = useState([])
  const [search, setSearch] = useState('')
  const [activeId, setActiveId] = useState(null)
  const [activeConversation, setActiveConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [typingUsers, setTypingUsers] = useState([])
  const [logins, setLogins] = useState([])
  const [text, setText] = useState('')
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [msgQuery, setMsgQuery] = useState('')
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [showScrollDown, setShowScrollDown] = useState(false)

  const [viewUserId, setViewUserId] = useState(null)
  const [profileDialogOpen, setProfileDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [requestsDialogOpen, setRequestsDialogOpen] = useState(false)
  const [groupsOpen, setGroupsOpen] = useState(false)
  const [followBusy, setFollowBusy] = useState(false)

  const bottomRef = useRef(null)
  const scrollRef = useRef(null)
  const inputRef = useRef(null)
  const emojiRef = useRef(null)
  const activeIdRef = useRef(null)
  const activeConversationRef = useRef(null)
  const usernamePromptedRef = useRef(false)
  const typingTimerRef = useRef(null)
  activeIdRef.current = activeId
  activeConversationRef.current = activeConversation?._id ?? null

  const meId = String(profile._id)

  useEffect(() => {
    if (!profile.username && !usernamePromptedRef.current) {
      usernamePromptedRef.current = true
      setEditDialogOpen(true)
    }
  }, [profile.username])

  const loadUsers = useCallback(async () => {
    try {
      const list = await fetchUsers(token)
      setUsers(list.filter((u) => u._id !== profile._id))
    } catch (e) {
      toast(`Foydalanuvchilarni yuklashda xato: ${e.message}`, 'error')
    } finally {
      setLoadingUsers(false)
    }
  }, [token, profile._id, toast])

  const loadConversations = useCallback(async () => {
    try {
      setConversations(await fetchConversations(token))
    } catch (e) {
      toast(`Guruhlarni yuklashda xato: ${e.message}`, 'error')
    }
  }, [token, toast])

  const loadFollowRequests = useCallback(async () => {
    try {
      setFollowRequests(await fetchFollowRequests(token, profile._id))
    } catch {
    }
  }, [token, profile._id])

  const refreshProfile = useCallback(async () => {
    try {
      const user = await fetchProfile(token)
      onProfileUpdate(user)
    } catch {
    }
  }, [token, onProfileUpdate])

  const loadMessages = useCallback(
    async (userId, quiet = false) => {
      if (!userId) return
      if (!quiet) setLoadingMessages(true)
      try {
        const list = await fetchMessages(token, userId)
        if (activeIdRef.current === userId) {
          setMessages((prev) => {
            const same =
              prev.length === list.length &&
              prev[prev.length - 1]?._id === list[list.length - 1]?._id &&
              prev[prev.length - 1]?.deletedForEveryone === list[list.length - 1]?.deletedForEveryone
            return same ? prev : list
          })
        }
      } catch (e) {
        if (!quiet) toast(`Xabarlarni yuklashda xato: ${e.message}`, 'error')
      } finally {
        if (!quiet) setLoadingMessages(false)
      }
    },
    [token, toast],
  )

  const loadConversationMessages = useCallback(async (conversationId, quiet = false) => {
    if (!conversationId) return
    if (!quiet) setLoadingMessages(true)
    try {
      const list = await fetchConversationMessages(token, conversationId)
      if (activeConversationRef.current === conversationId) setMessages(list)
    } catch (e) {
      if (!quiet) toast(`Guruh xabarlarini yuklashda xato: ${e.message}`, 'error')
    } finally {
      if (!quiet) setLoadingMessages(false)
    }
  }, [token, toast])

  useEffect(() => {
    loadUsers()
    loadConversations()
    loadFollowRequests()
    const timer = setInterval(() => {
      loadUsers()
      loadConversations()
      loadFollowRequests()
    }, 10000)
    const profileTimer = setInterval(refreshProfile, 15000)
    return () => {
      clearInterval(timer)
      clearInterval(profileTimer)
    }
  }, [loadUsers, loadConversations, loadFollowRequests, refreshProfile])

  useEffect(() => {
    fetchLoginHistory(token)
      .then(setLogins)
      .catch(() => setLogins([]))
  }, [token])

  useEffect(() => {
    if (!activeId && !activeConversation?._id) {
      setMessages([])
      setTypingUsers([])
      return
    }
    if (activeConversation?._id) {
      const conversationId = activeConversation._id
      loadConversationMessages(conversationId)
      const timer = setInterval(() => loadConversationMessages(conversationId, true), 2500)
      return () => clearInterval(timer)
    }
    loadMessages(activeId)
    const timer = setInterval(() => loadMessages(activeId, true), 3000)
    const typingTimer = setInterval(() => {
      fetchTypingUsers(token, activeId)
        .then(setTypingUsers)
        .catch(() => setTypingUsers([]))
    }, 1000)
    return () => {
      clearInterval(timer)
      clearInterval(typingTimer)
      clearTimeout(typingTimerRef.current)
      setTypingStatus(token, activeId, false).catch(() => {})
    }
  }, [activeId, activeConversation?._id, loadMessages, loadConversationMessages, token])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, activeId, activeConversation?._id])

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return users
    return users.filter((u) =>
      `${u.firstName} ${u.lastName} ${u.username ?? ''}`.toLowerCase().includes(q),
    )
  }, [users, search])

  const activeUser = users.find((u) => u._id === activeId) ?? null
  const blockedByMe = !activeConversation && (profile.blockedUsers ?? []).some((id) => String(id) === String(activeId))
  const blockedMe = !activeConversation && (activeUser?.blockedUsers ?? []).some((id) => String(id) === meId)
  const activeConversationOwner = String(activeConversation?.owner?._id ?? activeConversation?.owner ?? '')
  const canSendToActive = !activeConversation || activeConversation.type !== 'channel' || activeConversationOwner === meId

  const incomingPending = useMemo(
    () => followRequests.filter((r) => r.status === 'pending' && String(r.to) === meId),
    [followRequests, meId],
  )
  const outgoingPending = useMemo(
    () => followRequests.filter((r) => r.status === 'pending' && String(r.from) === meId),
    [followRequests, meId],
  )
  const userById = useMemo(() => new Map(users.map((u) => [u._id, u])), [users])
  const followingIds = useMemo(
    () => new Set((profile.following ?? []).map(String)),
    [profile.following],
  )

  const viewUser =
    viewUserId === profile._id
      ? profile
      : (users.find((u) => u._id === viewUserId) ?? null)

  const followState = useMemo(() => {
    if (!viewUser || viewUser._id === profile._id) return null
    if (followingIds.has(String(viewUser._id))) return { state: 'following' }
    const incoming = incomingPending.find((r) => String(r.from) === String(viewUser._id))
    if (incoming) return { state: 'pending-in', request: incoming }
    const outgoing = outgoingPending.find((r) => String(r.to) === String(viewUser._id))
    if (outgoing) return { state: 'pending-out' }
    return { state: 'none' }
  }, [viewUser, profile._id, followingIds, incomingPending, outgoingPending])

  const openProfile = (user) => {
    setViewUserId(user._id)
    setProfileDialogOpen(true)
  }

  const handleFollow = async (target) => {
    setFollowBusy(true)
    try {
      await sendFollowRequest(token, target._id)
      toast("Follow so'rovi yuborildi")
      await loadFollowRequests()
    } catch (e) {
      toast(`So'rov yuborilmadi: ${e.message}`, 'error')
    } finally {
      setFollowBusy(false)
    }
  }

  const handleRespond = async (request, status) => {
    if (!request) return
    setFollowBusy(true)
    try {
      await updateFollowRequest(token, request._id, status)
      toast(status === 'accepted' ? "So'rov qabul qilindi" : "So'rov rad etildi")
      await Promise.all([loadFollowRequests(), loadUsers(), refreshProfile()])
    } catch (e) {
      toast(`Xato: ${e.message}`, 'error')
    } finally {
      setFollowBusy(false)
    }
  }

  const handleSend = async (e) => {
    e?.preventDefault()
    const value = text.trim()
    if (!value || (!activeId && !activeConversation) || sending || blockedByMe || blockedMe) return

    clearTimeout(typingTimerRef.current)
    if (activeId) setTypingStatus(token, activeId, false).catch(() => {})

    setSending(true)
    try {
      const created = activeConversation
        ? await sendConversationMessage(token, activeConversation._id, value)
        : await sendMessage(token, { to: activeId, text: value })
      setText('')
      setEmojiOpen(false)
      setMessages((prev) => [...prev, created])
    } catch (err) {
      toast(`Xabar yuborilmadi: ${err.message}`, 'error')
    } finally {
      setSending(false)
    }
  }

  const handleDeleteMessage = async (message, scope) => {
    if (scope === 'everyone' && !window.confirm("Bu xabar suhbatdagi hamma uchun o'chirilsinmi?")) return
    try {
      await deleteMessage(token, message._id, scope)
      if (scope === 'me') {
        setMessages((items) => items.filter((item) => item._id !== message._id))
      } else {
        setMessages((items) => items.map((item) =>
          item._id === message._id ? { ...item, text: '', deletedForEveryone: true } : item,
        ))
      }
      toast(scope === 'me' ? "Xabar siz uchun o'chirildi" : "Xabar hamma uchun o'chirildi")
    } catch (e) {
      toast(`Xabar o'chirilmadi: ${e.message}`, 'error')
    }
  }

  const handleToggleBlock = async () => {
    if (!activeUser) return
    try {
      if (blockedByMe) {
        await unblockUser(token, activeUser._id)
        toast('Foydalanuvchi blokdan chiqarildi')
      } else {
        await blockUser(token, activeUser._id)
        toast('Foydalanuvchi bloklandi')
      }
      await Promise.all([loadUsers(), refreshProfile()])
    } catch (e) {
      toast(`Amal bajarilmadi: ${e.message}`, 'error')
    }
  }

  const handleTextChange = (value) => {
    setText(value)
    if (!activeId) return
    clearTimeout(typingTimerRef.current)
    if (!value.trim()) {
      setTypingStatus(token, activeId, false).catch(() => {})
      return
    }
    typingTimerRef.current = setTimeout(() => {
      setTypingStatus(token, activeId, true).catch(() => {})
    }, 500)
  }

  const openConversation = (conversation) => {
    setActiveId(null)
    setActiveConversation(conversation)
    setMessages([])
    setText('')
    setGroupsOpen(false)
    setSearchOpen(false)
    setMsgQuery('')
    setEmojiOpen(false)
  }

  const openDirectChat = (userId) => {
    setActiveConversation(null)
    setActiveId(userId)
    setMessages([])
    setText('')
    setSearchOpen(false)
    setMsgQuery('')
    setEmojiOpen(false)
  }

  const handleCopy = async (message) => {
    try {
      await navigator.clipboard.writeText(message.text)
      toast('Xabar nusxalandi')
    } catch {
      toast('Nusxalab bo\'lmadi', 'error')
    }
  }

  const insertEmoji = (emoji) => {
    const next = text + emoji
    setText(next)
    setEmojiOpen(false)
    if (activeId) {
      clearTimeout(typingTimerRef.current)
      typingTimerRef.current = setTimeout(() => {
        setTypingStatus(token, activeId, true).catch(() => {})
      }, 500)
    }
    inputRef.current?.focus()
  }

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    setShowScrollDown(false)
  }

  useEffect(() => {
    if (!emojiOpen) return
    const handler = (event) => {
      if (!emojiRef.current?.contains(event.target)) setEmojiOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [emojiOpen])

  const trimmedQuery = msgQuery.trim().toLowerCase()
  const visibleMessages = trimmedQuery
    ? messages.filter((m) => !m.deletedForEveryone && m.text?.toLowerCase().includes(trimmedQuery))
    : messages

  const lastLogin = logins[1] ?? logins[0] ?? null

  return (
    <div className="flex h-dvh overflow-hidden bg-gradient-to-br from-indigo-100/60 via-background to-fuchsia-100/50 dark:from-[#0b0b1a] dark:via-background dark:to-[#1a0b22]">
      <aside
        className={cn(
          'w-full shrink-0 flex-col border-r border-border/60 bg-card/70 backdrop-blur-xl md:flex md:w-80 lg:w-88',
          activeId || activeConversation ? 'hidden md:flex' : 'flex',
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-gradient-to-r from-indigo-500/10 via-violet-500/5 to-fuchsia-500/10 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/30">
              <MessageCircle className="size-5" />
            </div>
            <div>
              <p className="text-sm leading-tight font-bold tracking-tight">Gurung Chat</p>
              <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <span className="inline-block size-1.5 animate-pulse rounded-full bg-emerald-500" /> Suhbatlar
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setGroupsOpen(true)}
              title="Guruhlar va kanallar"
              className="rounded-full hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-300"
            >
              <MessagesSquare />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setRequestsDialogOpen(true)}
              title="Follow so'rovlari"
              className="relative"
            >
              <UserPlus />
              {incomingPending.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-semibold text-destructive-foreground">
                  {incomingPending.length}
                </span>
              )}
            </Button>
            <Button variant="ghost" size="icon" onClick={onToggleTheme} title="Mavzu">
              {dark ? <Sun /> : <Moon />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onLogout}
              title="Chiqish"
              className="hover:text-destructive"
            >
              <LogOut />
            </Button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openProfile(profile)}
          className="flex items-center gap-3 border-b border-border/60 px-4 py-3 text-left transition hover:bg-accent/60"
          title="Mening profilim"
        >
          <div className="relative">
            <Avatar user={profile} className="size-11 ring-2 ring-indigo-500/40 ring-offset-2 ring-offset-card" />
            <span className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-card bg-emerald-500" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{fullName(profile)}</p>
            <p className="truncate text-xs text-muted-foreground">
              {profile.username ? `@${profile.username}` : 'Username tanlanmagan'}
            </p>
          </div>
          <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
            Siz
          </span>
        </button>

        {!profile.username && (
          <div className="flex items-center justify-between gap-2 border-b bg-amber-500/10 px-4 py-2.5 text-xs">
            <span>O'zingiz uchun username tanlang</span>
            <Button size="sm" variant="outline" onClick={() => setEditDialogOpen(true)}>
              Tanlash
            </Button>
          </div>
        )}

        <div className="px-3 py-3">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Foydalanuvchi yoki username qidirish…"
              className="h-10 rounded-full border-border/70 bg-background/70 pl-9 shadow-sm focus-visible:ring-indigo-500/40"
            />
          </div>
        </div>

        <div className="flex items-center justify-between px-4 pb-2">
          <span className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            <Users className="size-3.5" /> Foydalanuvchilar ({users.length})
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            title="Yangilash"
            onClick={() => {
              loadUsers()
              loadFollowRequests()
            }}
          >
            <RefreshCw className="size-3.5" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-2">
          {conversations.length > 0 && (
            <div className="mb-3 space-y-1 border-b pb-3">
              <p className="px-2 pt-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                Guruhlar va kanallar ({conversations.length})
              </p>
              {conversations
                .filter((item) => item.name.toLowerCase().includes(search.trim().toLowerCase()))
                .map((conversation) => (
                  <button
                    key={conversation._id}
                    type="button"
                    onClick={() => openConversation(conversation)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-accent',
                      activeConversation?._id === conversation._id &&
                        'bg-gradient-to-r from-indigo-500/15 to-fuchsia-500/10 ring-1 ring-indigo-500/20',
                    )}
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/15 to-fuchsia-500/15 text-indigo-600 dark:text-indigo-300">
                      {conversation.type === 'channel' ? <MessagesSquare className="size-4" /> : <Users className="size-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{conversation.name}</span>
                      <span className="block text-[11px] text-muted-foreground">
                        {conversation.type === 'channel' ? 'Kanal' : 'Guruh'} · {conversation.members?.length ?? 0} a'zo
                      </span>
                    </span>
                  </button>
                ))}
            </div>
          )}
          {loadingUsers ? (
            <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Yuklanmoqda…
            </div>
          ) : filteredUsers.length === 0 ? (
            <p className="px-3 py-10 text-center text-xs text-muted-foreground">
              Foydalanuvchi topilmadi.
            </p>
          ) : (
            <ul className="space-y-1">
              {filteredUsers.map((user) => (
                <li
                  key={user._id}
                  className={cn(
                    'flex items-center gap-1 rounded-xl transition hover:bg-accent',
                    activeId === user._id &&
                      'bg-gradient-to-r from-indigo-500/15 to-fuchsia-500/10 ring-1 ring-indigo-500/20',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => openProfile(user)}
                    className="p-1.5"
                    title="Profilni ko'rish"
                  >
                    <Avatar user={user} className="size-10" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openDirectChat(user._id)}
                    className="flex min-w-0 flex-1 items-center gap-2 py-2 pr-2.5 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{fullName(user)}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {user.username ? `@${user.username}` : 'username tanlanmagan'}
                      </p>
                    </div>
                    {user.role && <Badge variant="secondary">{user.role}</Badge>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-border/60 bg-gradient-to-r from-indigo-500/5 to-fuchsia-500/5 px-4 py-3 text-[11px] text-muted-foreground">
          <p className="flex items-center gap-1.5">
            <Clock className="size-3.5 shrink-0 text-indigo-500" />
            <span className="truncate">
              {lastLogin ? `Oxirgi kirish: ${dateTimeLabel(lastLogin.loginAt)}` : 'Kirish tarixi yuklanmoqda…'}
            </span>
          </p>
          <p className="mt-1 flex items-center gap-1.5">
            <Sparkles className="size-3.5 shrink-0 text-fuchsia-500" /> Jami kirishlar: {logins.length}
          </p>
        </div>
      </aside>

      <section
        className={cn(
          'relative min-w-0 flex-1 flex-col',
          activeId || activeConversation ? 'flex' : 'hidden md:flex',
        )}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(99_102_241_/_0.08)_1px,transparent_0)] [background-size:22px_22px] dark:bg-[radial-gradient(circle_at_1px_1px,rgb(255_255_255_/_0.05)_1px,transparent_0)]" />
        {activeUser || activeConversation ? (
          <>
            <header className="relative z-10 flex items-center gap-3 border-b border-border/60 bg-card/60 px-4 py-3 shadow-sm backdrop-blur-xl">
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => {
                  setActiveId(null)
                  setActiveConversation(null)
                }}
              >
                <ArrowLeft />
              </Button>
              {activeConversation ? (
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
                    {activeConversation.type === 'channel' ? <MessagesSquare /> : <Users />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{activeConversation.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {activeConversation.type === 'channel' ? 'Kanal' : 'Guruh'} · {activeConversation.members?.length ?? 0} a'zo
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => openProfile(activeUser)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    title="Profilni ko'rish"
                  >
                    <Avatar user={activeUser} className="size-10 ring-2 ring-indigo-500/30 ring-offset-2 ring-offset-card" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{fullName(activeUser)}</p>
                      {typingUsers.length > 0 ? (
                        <p className="flex items-center gap-1.5 text-xs font-medium text-indigo-500 dark:text-indigo-300">
                          <span className="flex gap-0.5">
                            <span className="size-1 animate-bounce rounded-full bg-current [animation-delay:-0.2s]" />
                            <span className="size-1 animate-bounce rounded-full bg-current [animation-delay:-0.1s]" />
                            <span className="size-1 animate-bounce rounded-full bg-current" />
                          </span>
                          yozyapti...
                        </p>
                      ) : (
                        <p className="truncate text-xs text-muted-foreground">
                          {activeUser.username ? `@${activeUser.username}` : 'username tanlanmagan'}
                          {activeUser.phoneNumber ? ` · ${activeUser.phoneNumber}` : ''}
                        </p>
                      )}
                    </div>
                  </button>
                  {activeUser.gender === 'male' && <Badge variant="male">Erkak</Badge>}
                  {activeUser.gender === 'female' && <Badge variant="female">Ayol</Badge>}
                  {activeUser.role && <Badge variant="secondary">{activeUser.role}</Badge>}
                  <Button
                    variant={blockedByMe ? 'secondary' : 'outline'}
                    size="icon"
                    className="shrink-0"
                    onClick={handleToggleBlock}
                    title={blockedByMe ? 'Blokdan chiqarish' : 'Foydalanuvchini bloklash'}
                    aria-label={blockedByMe ? 'Blokdan chiqarish' : 'Foydalanuvchini bloklash'}
                  >
                    <Ban className={blockedByMe ? 'text-destructive' : ''} />
                  </Button>
                </>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 rounded-full hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-300"
                onClick={() => {
                  setSearchOpen((open) => !open)
                  if (searchOpen) setMsgQuery('')
                }}
                title="Suhbat ichida qidirish"
                aria-label="Suhbat ichida qidirish"
              >
                {searchOpen ? <X /> : <Search />}
              </Button>
            </header>

            {searchOpen && (
              <div className="relative z-10 flex items-center gap-2 border-b border-border/60 bg-card/60 px-4 py-2 backdrop-blur">
                <Search className="size-4 shrink-0 text-indigo-500" />
                <Input
                  value={msgQuery}
                  onChange={(e) => setMsgQuery(e.target.value)}
                  placeholder="Bu suhbatdan xabar qidirish…"
                  className="h-9 rounded-full border-border/70 bg-background/70 focus-visible:ring-indigo-500/40"
                  autoFocus
                />
                {msgQuery.trim() && (
                  <span className="shrink-0 rounded-full bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
                    {visibleMessages.length} ta
                  </span>
                )}
              </div>
            )}

            <div
              ref={scrollRef}
              onScroll={(e) => {
                const el = e.currentTarget
                setShowScrollDown(el.scrollHeight - el.scrollTop - el.clientHeight > 140)
              }}
              className="relative z-10 flex-1 space-y-2 overflow-y-auto px-3 py-4 sm:px-6"
            >
              {loadingMessages ? (
                <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Xabarlar yuklanmoqda…
                </div>
              ) : visibleMessages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-muted-foreground">
                  <div className="flex size-16 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-500/15 to-fuchsia-500/15 text-indigo-500 dark:text-indigo-300">
                    {trimmedQuery ? <Search className="size-7" /> : <MessageCircle className="size-7" />}
                  </div>
                  <p className="text-sm">
                    {trimmedQuery
                      ? `"${msgQuery.trim()}" bo'yicha xabar topilmadi.`
                      : "Hali xabar yo'q. Birinchi xabarni yozing."}
                  </p>
                </div>
              ) : (
                visibleMessages.map((message, index) => {
                  const prev = visibleMessages[index - 1]
                  const showDay =
                    !prev ||
                    new Date(prev.createdAt).toDateString() !==
                      new Date(message.createdAt).toDateString()
                  const senderId = String(message.from?._id ?? message.from)
                  const mine = senderId === meId
                  const sameSender =
                    prev &&
                    String(prev.from?._id ?? prev.from) === senderId &&
                    !showDay &&
                    new Date(message.createdAt).getTime() - new Date(prev.createdAt).getTime() < 5 * 60 * 1000
                  const showSenderName = activeConversation && !mine && !sameSender
                  return (
                    <div key={message._id} className={cn(showDay ? 'space-y-2 pt-2' : 'space-y-1')}>
                      {showDay && (
                        <div className="flex justify-center pb-1">
                          <span className="rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-0.5 text-[10px] font-medium text-indigo-600 shadow-sm dark:text-indigo-300">
                            {dayLabel(message.createdAt)}
                          </span>
                        </div>
                      )}
                      <MessageBubble
                        message={message}
                        mine={mine}
                        senderName={showSenderName ? fullName(message.from) : null}
                        query={msgQuery}
                        onCopy={handleCopy}
                        onDeleteForMe={(item) => handleDeleteMessage(item, 'me')}
                        onDeleteForEveryone={(item) => handleDeleteMessage(item, 'everyone')}
                      />
                    </div>
                  )
                })
              )}
              <div ref={bottomRef} />
            </div>

            {showScrollDown && (
              <button
                type="button"
                onClick={scrollToBottom}
                className="absolute right-5 bottom-24 z-20 flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/30 transition hover:scale-105"
                title="Eng pastga tushish"
                aria-label="Eng pastga tushish"
              >
                <ArrowDown className="size-4" />
              </button>
            )}

            <div className="relative z-10 border-t border-border/60 bg-card/70 p-3 backdrop-blur-xl">
              {(blockedByMe || blockedMe || !canSendToActive) ? (
                <div className="mb-2 rounded-xl bg-muted px-3 py-2 text-center text-xs text-muted-foreground">
                  {!canSendToActive
                    ? 'Bu kanalga faqat egasi xabar yoza oladi.'
                    : blockedByMe
                      ? 'Siz bu foydalanuvchini bloklagansiz. Xabar yuborish uchun blokdan chiqaring.'
                      : 'Bu foydalanuvchi sizni bloklagan.'}
                </div>
              ) : null}
              <form onSubmit={handleSend} className="flex items-end gap-2">
                <div className="flex flex-1 items-center gap-1 rounded-2xl border border-border/70 bg-background/80 px-2 shadow-sm transition focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500/25">
                  <div ref={emojiRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setEmojiOpen((open) => !open)}
                      disabled={!canSendToActive || blockedByMe || blockedMe}
                      className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-indigo-500/10 hover:text-indigo-600 disabled:opacity-50 dark:hover:text-indigo-300"
                      title="Emoji tanlash"
                      aria-label="Emoji tanlash"
                    >
                      <Smile className="size-5" />
                    </button>
                    {emojiOpen && (
                      <div className="absolute bottom-12 left-0 z-30 w-72 rounded-2xl border bg-popover p-2.5 shadow-2xl">
                        <p className="px-1 pb-2 text-[11px] font-medium text-muted-foreground">Emoji tanlang</p>
                        <div className="grid grid-cols-8 gap-0.5">
                          {EMOJIS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => insertEmoji(emoji)}
                              className="flex size-8 items-center justify-center rounded-lg text-lg transition hover:scale-110 hover:bg-accent"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <Input
                    ref={inputRef}
                    value={text}
                    onChange={(e) => handleTextChange(e.target.value)}
                    placeholder={!canSendToActive || blockedByMe || blockedMe
                      ? 'Xabar yuborish mumkin emas'
                      : activeConversation
                        ? `${activeConversation.name} guruhiga xabar yozing…`
                        : `${fullName(activeUser)} ga xabar yozing…`}
                    className="h-11 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
                    disabled={!canSendToActive || blockedByMe || blockedMe}
                    autoFocus
                  />
                </div>
                <Button
                  type="submit"
                  size="icon"
                  className="size-11 shrink-0 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/30 transition hover:brightness-110"
                  disabled={sending || !text.trim() || !canSendToActive || blockedByMe || blockedMe}
                  title="Yuborish"
                  aria-label="Yuborish"
                >
                  {sending ? <Loader2 className="animate-spin" /> : <Send />}
                </Button>
              </form>
            </div>
          </>
        ) : (
          <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-5 p-8 text-center">
            <div className="flex size-20 items-center justify-center rounded-[1.75rem] bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-xl shadow-indigo-500/30">
              <MessageCircle className="size-9" />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">Suhbatni tanlang</p>
              <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                Chapdan foydalanuvchi yoki guruhni tanlang va xabar yozishni boshlang.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-left text-xs sm:grid-cols-3">
              <div className="rounded-2xl border bg-card/70 px-4 py-3 shadow-sm backdrop-blur">
                <Users className="mb-1 size-4 text-indigo-500" />
                <p className="font-semibold">{users.length} foydalanuvchi</p>
                <p className="text-muted-foreground">Suhbat boshlang</p>
              </div>
              <div className="rounded-2xl border bg-card/70 px-4 py-3 shadow-sm backdrop-blur">
                <MessagesSquare className="mb-1 size-4 text-fuchsia-500" />
                <p className="font-semibold">{conversations.length} guruh</p>
                <p className="text-muted-foreground">Jamoa suhbatlari</p>
              </div>
              <div className="rounded-2xl border bg-card/70 px-4 py-3 shadow-sm backdrop-blur">
                <Sparkles className="mb-1 size-4 text-violet-500" />
                <p className="font-semibold">Yangi imkoniyatlar</p>
                <p className="text-muted-foreground">Emoji, qidiruv, nusxa</p>
              </div>
            </div>
          </div>
        )}
      </section>

      <ProfileDialog
        open={profileDialogOpen && !!viewUser}
        onOpenChange={setProfileDialogOpen}
        user={viewUser}
        isSelf={viewUser?._id === profile._id}
        follow={followState}
        onFollow={handleFollow}
        onAccept={(req) => handleRespond(req, 'accepted')}
        onReject={(req) => handleRespond(req, 'rejected')}
        onMessage={() => {
          if (!viewUser) return
          openDirectChat(viewUser._id)
          setProfileDialogOpen(false)
        }}
        onEdit={() => {
          setProfileDialogOpen(false)
          setEditDialogOpen(true)
        }}
        busy={followBusy}
      />

      <ProfileEditorDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        profile={profile}
        token={token}
        onSaved={(user) => onProfileUpdate(user)}
        toast={toast}
      />

      <GroupDialog
        open={groupsOpen}
        onOpenChange={setGroupsOpen}
        token={token}
        profile={profile}
        users={users}
        toast={toast}
        onOpenChat={(conversation) => {
          openConversation(conversation)
          loadConversations()
        }}
      />

      <Dialog open={requestsDialogOpen} onOpenChange={setRequestsDialogOpen}>
        <DialogContent className="max-w-lg gap-0 overflow-hidden rounded-2xl p-0">
          <DialogHeader className="border-b bg-gradient-to-br from-primary/10 via-background to-fuchsia-500/10 px-6 py-5 pr-12">
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
                <UserPlus className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <DialogTitle className="text-lg">Follow so'rovlari</DialogTitle>
                <DialogDescription className="mt-1">
                  Do'stlik so'rovlarini shu yerdan boshqaring.
                </DialogDescription>
              </div>
              <Badge variant="secondary" className="shrink-0 px-2.5 py-1">
                {incomingPending.length} yangi
              </Badge>
            </div>
          </DialogHeader>

          <div className="max-h-[min(65vh,520px)] space-y-6 overflow-y-auto p-5 sm:p-6">
            <section>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Kelgan so'rovlar</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">Sizni kuzatmoqchi bo'lganlar</p>
                </div>
                <Badge variant="outline">{incomingPending.length}</Badge>
              </div>
              {incomingPending.length === 0 ? (
                <div className="flex items-center gap-3 rounded-xl border border-dashed bg-muted/20 px-4 py-4">
                  <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <UserPlus className="size-4" />
                  </div>
                  <p className="text-sm text-muted-foreground">Hozircha yangi so'rovlar yo'q.</p>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {incomingPending.map((req) => {
                    const sender = userById.get(String(req.from))
                    if (!sender) return null
                    return (
                      <li
                        key={req._id}
                        className="flex items-center gap-2 rounded-xl border bg-card p-2.5 shadow-sm transition-colors hover:bg-accent/40 sm:gap-3 sm:p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <UserRow user={sender} onOpenProfile={(u) => {
                            setRequestsDialogOpen(false)
                            openProfile(u)
                          }} />
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="size-9 shrink-0 px-0 text-muted-foreground hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                          title="Rad etish"
                          aria-label="Rad etish"
                          disabled={followBusy}
                          onClick={() => handleRespond(req, 'rejected')}
                        >
                          <UserX />
                        </Button>
                        <Button
                          size="sm"
                          className="size-9 shrink-0 px-0"
                          title="Qabul qilish"
                          aria-label="Qabul qilish"
                          disabled={followBusy}
                          onClick={() => handleRespond(req, 'accepted')}
                        >
                          <Check />
                        </Button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>

            <section>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Yuborilgan so'rovlar</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">Javobini kutayotgan so'rovlaringiz</p>
                </div>
                <Badge variant="outline">{outgoingPending.length}</Badge>
              </div>
              {outgoingPending.length === 0 ? (
                <div className="rounded-xl border border-dashed bg-muted/20 px-4 py-4 text-sm text-muted-foreground">
                  Kutilayotgan so'rovlar yo'q.
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {outgoingPending.map((req) => {
                    const receiver = userById.get(String(req.to))
                    if (!receiver) return null
                    return (
                      <li key={req._id} className="rounded-xl border bg-card p-2.5 shadow-sm sm:p-3">
                        <UserRow
                          user={receiver}
                          onOpenProfile={(u) => {
                            setRequestsDialogOpen(false)
                            openProfile(u)
                          }}
                        />
                        <p className="mt-1.5 flex items-center gap-1.5 px-2 text-xs text-muted-foreground">
                          <Clock className="size-3.5" /> Javob kutilmoqda
                        </p>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
