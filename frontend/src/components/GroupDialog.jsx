import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Crown,
  Loader2,
  Megaphone,
  MessageCircle,
  Plus,
  UserMinus,
  UserPlus,
  Users,
  Check,
} from 'lucide-react'
import {
  addConversationMembers,
  createConversation,
  fetchConversations,
  removeConversationMember,
} from '@/lib/api'
import { Avatar } from '@/components/Avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const capitalize = (s = '') => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '')
const fullName = (u) => `${capitalize(u?.firstName)} ${capitalize(u?.lastName)}`.trim()
const typeLabel = (type) => (type === 'channel' ? 'Kanal' : 'Guruh')

function MemberPicker({ users, selected, onToggle, emptyText }) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return users
    return users.filter((u) => `${u.firstName} ${u.lastName} ${u.username ?? ''}`.toLowerCase().includes(q))
  }, [users, query])

  if (users.length === 0) {
    return <p className="rounded-xl border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">{emptyText}</p>
  }

  return (
    <div className="rounded-xl border bg-background/60">
      <div className="border-b p-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Foydalanuvchi qidirish…"
          className="h-8 text-xs"
        />
      </div>
      <ul className="max-h-40 overflow-y-auto p-1.5">
        {filtered.length === 0 ? (
          <li className="px-2 py-3 text-center text-xs text-muted-foreground">Topilmadi</li>
        ) : (
          filtered.map((user) => {
            const active = selected.has(user._id)
            return (
              <li key={user._id}>
                <button
                  type="button"
                  onClick={() => onToggle(user._id)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition hover:bg-accent',
                    active && 'bg-accent',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-4 shrink-0 items-center justify-center rounded border',
                      active ? 'border-indigo-500 bg-indigo-500 text-white' : 'border-border',
                    )}
                  >
                    {active && <Check className="size-3" />}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{fullName(user)}</span>
                  {user.username && <span className="text-muted-foreground">@{user.username}</span>}
                </button>
              </li>
            )
          })
        )}
      </ul>
    </div>
  )
}

export default function GroupDialog({ open, onOpenChange, token, profile, users, toast, onOpenChat }) {
  const [conversations, setConversations] = useState([])
  const [loading, setLoading] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [type, setType] = useState('group')
  const [createSelected, setCreateSelected] = useState(new Set())
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [expandedId, setExpandedId] = useState(null)
  const [addModeId, setAddModeId] = useState(null)
  const [addSelected, setAddSelected] = useState(new Set())

  const meId = String(profile._id)

  const loadConversations = useCallback(async () => {
    setLoading(true)
    try {
      setConversations(await fetchConversations(token))
    } catch (e) {
      toast(`Guruhlarni yuklashda xato: ${e.message}`, 'error')
    } finally {
      setLoading(false)
    }
  }, [token, toast])

  useEffect(() => {
    if (open) loadConversations()
  }, [open, loadConversations])

  const toggleIn = (setter) => (id) =>
    setter((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const resetCreate = () => {
    setCreateOpen(false)
    setName('')
    setType('group')
    setCreateSelected(new Set())
    setFormError('')
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!name.trim()) {
      setFormError('Guruh yoki kanal nomini kiriting.')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const created = await createConversation(token, {
        name: name.trim(),
        type,
        memberIds: [...createSelected],
      })
      toast(`${typeLabel(type)} yaratildi`)
      resetCreate()
      setExpandedId(created?._id ?? null)
      await loadConversations()
      if (created) onOpenChat?.(created)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleAddMembers = async (conversation) => {
    if (addSelected.size === 0) {
      toast("Qo'shiladigan foydalanuvchilarni tanlang", 'error')
      return
    }
    setBusy(true)
    try {
      await addConversationMembers(token, conversation._id, [...addSelected])
      toast("Foydalanuvchilar qo'shildi")
      setAddModeId(null)
      setAddSelected(new Set())
      await loadConversations()
    } catch (err) {
      toast(`Qo'shilmadi: ${err.message}`, 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleRemoveMember = async (conversation, memberId) => {
    const leaving = String(memberId) === meId
    if (leaving && !window.confirm(`"${conversation.name}" dan chiqmoqchimisiz?`)) return
    setBusy(true)
    try {
      await removeConversationMember(token, conversation._id, memberId)
      toast(leaving ? 'Guruhdan chiqdingiz' : "Foydalanuvchi chiqarildi")
      await loadConversations()
    } catch (err) {
      toast(`Chiqarilmadi: ${err.message}`, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl gap-0 overflow-hidden rounded-2xl p-0">
        <DialogHeader className="border-b bg-gradient-to-br from-primary/10 via-background to-indigo-500/10 px-6 py-5 pr-12">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
              <Users className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <DialogTitle className="text-lg">Guruhlar va kanallar</DialogTitle>
              <DialogDescription className="mt-1">
                Guruh yoki kanal oching, a'zolarni qo'shing va chiqarib tashlang.
              </DialogDescription>
            </div>
            <Badge variant="secondary" className="shrink-0 px-2.5 py-1">
              {conversations.length} ta
            </Badge>
          </div>
        </DialogHeader>

        <div className="max-h-[min(70vh,620px)] space-y-4 overflow-y-auto p-5 sm:p-6">
          {!createOpen ? (
            <Button className="h-10 w-full" onClick={() => setCreateOpen(true)}>
              <Plus /> Yangi guruh yoki kanal
            </Button>
          ) : (
            <form onSubmit={handleCreate} className="space-y-3 rounded-2xl border bg-card p-4 shadow-sm">
              <div className="grid gap-1.5">
                <label htmlFor="conv-name" className="text-xs font-medium text-muted-foreground">
                  NOM
                </label>
                <Input
                  id="conv-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masalan: 4-oy jamoasi"
                  maxLength={60}
                />
              </div>

              <div className="grid gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">TURI</span>
                <div className="grid grid-cols-2 gap-1 rounded-xl border bg-muted/60 p-1">
                  <button
                    type="button"
                    onClick={() => setType('group')}
                    className={cn(
                      'flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition',
                      type === 'group' ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Users className="size-4" /> Guruh
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('channel')}
                    className={cn(
                      'flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition',
                      type === 'channel' ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Megaphone className="size-4" /> Kanal
                  </button>
                </div>
              </div>

              <div className="grid gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  A'ZOLAR ({createSelected.size})
                </span>
                <MemberPicker
                  users={users}
                  selected={createSelected}
                  onToggle={toggleIn(setCreateSelected)}
                  emptyText="Boshqa foydalanuvchilar yo'q."
                />
              </div>

              {formError && (
                <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">{formError}</p>
              )}

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={resetCreate} disabled={busy}>
                  Bekor qilish
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy ? <Loader2 className="animate-spin" /> : <Plus />} Yaratish
                </Button>
              </div>
            </form>
          )}

          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              <Users className="size-3.5" /> Mening guruh va kanallarim
            </h3>

            {loading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Yuklanmoqda…
              </div>
            ) : conversations.length === 0 ? (
              <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                Hozircha guruh yoki kanal yo'q.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {conversations.map((conversation) => {
                  const members = conversation.members ?? []
                  const isOwner = String(conversation.owner?._id ?? conversation.owner) === meId
                  const expanded = expandedId === conversation._id
                  const memberIds = new Set(members.map((m) => String(m._id)))
                  const candidates = users.filter((u) => !memberIds.has(String(u._id)))

                  return (
                    <li key={conversation._id} className="rounded-2xl border bg-card shadow-sm">
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedId(expanded ? null : conversation._id)
                          setAddModeId(null)
                          setAddSelected(new Set())
                        }}
                        className="flex w-full items-center gap-3 p-3 text-left transition hover:bg-accent/40"
                      >
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
                          {conversation.type === 'channel' ? (
                            <Megaphone className="size-5" />
                          ) : (
                            <Users className="size-5" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{conversation.name}</span>
                          <span className="block text-xs text-muted-foreground">
                            {typeLabel(conversation.type)} · {members.length} a'zo
                            {isOwner ? ' · egasi siz' : ''}
                          </span>
                        </span>
                        <span className="flex -space-x-1.5">
                          {members.slice(0, 3).map((member) => (
                            <Avatar key={member._id} user={member} className="size-6 ring-2 ring-card" />
                          ))}
                        </span>
                        <span className="text-xs text-muted-foreground">{expanded ? 'Yopish' : "A'zolar"}</span>
                      </button>

                      <div className="px-3 pb-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full"
                          onClick={() => onOpenChat?.(conversation)}
                        >
                          <MessageCircle className="size-4" /> Chatni ochish
                        </Button>
                      </div>

                      {expanded && (
                        <div className="space-y-3 border-t px-3 py-3">
                          <ul className="space-y-1">
                            {members.map((member) => {
                              const isMe = String(member._id) === meId
                              const isConversationOwner =
                                String(conversation.owner?._id ?? conversation.owner) === String(member._id)
                              const canRemove = isOwner && !isConversationOwner
                              const canLeave = !isOwner && isMe

                              return (
                                <li
                                  key={member._id}
                                  className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 hover:bg-accent/50"
                                >
                                  <Avatar user={member} className="size-7" />
                                  <span className="min-w-0 flex-1 truncate text-sm">
                                    {fullName(member)}
                                    {isMe && <span className="text-muted-foreground"> (siz)</span>}
                                  </span>
                                  {isConversationOwner && (
                                    <Badge variant="outline" className="gap-1">
                                      <Crown className="size-3" /> Egasi
                                    </Badge>
                                  )}
                                  {canRemove && (
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="size-7 text-muted-foreground hover:text-destructive"
                                      title="Chiqarib tashlash"
                                      aria-label="Chiqarib tashlash"
                                      disabled={busy}
                                      onClick={() => handleRemoveMember(conversation, member._id)}
                                    >
                                      <UserMinus className="size-4" />
                                    </Button>
                                  )}
                                  {canLeave && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-7 text-xs"
                                      disabled={busy}
                                      onClick={() => handleRemoveMember(conversation, member._id)}
                                    >
                                      Chiqish
                                    </Button>
                                  )}
                                </li>
                              )
                            })}
                          </ul>

                          {isOwner && (
                            <div className="space-y-2 rounded-xl border border-dashed p-2.5">
                              {addModeId === conversation._id ? (
                                <>
                                  <MemberPicker
                                    users={candidates}
                                    selected={addSelected}
                                    onToggle={toggleIn(setAddSelected)}
                                    emptyText="Qo'shiladigan foydalanuvchi yo'q."
                                  />
                                  <div className="flex justify-end gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      disabled={busy}
                                      onClick={() => {
                                        setAddModeId(null)
                                        setAddSelected(new Set())
                                      }}
                                    >
                                      Bekor qilish
                                    </Button>
                                    <Button
                                      size="sm"
                                      disabled={busy || addSelected.size === 0}
                                      onClick={() => handleAddMembers(conversation)}
                                    >
                                      {busy ? <Loader2 className="animate-spin" /> : <UserPlus />}
                                      Qo'shish ({addSelected.size})
                                    </Button>
                                  </div>
                                </>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="w-full"
                                  onClick={() => {
                                    setAddModeId(conversation._id)
                                    setAddSelected(new Set())
                                  }}
                                >
                                  <UserPlus /> A'zo qo'shish
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
