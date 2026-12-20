import { Check, Clock, MessageCircle, Pencil, Phone, UserCheck, UserPlus, UserX } from 'lucide-react'
import { Avatar } from '@/components/Avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const capitalize = (s = '') => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '')

const fullName = (u) => `${capitalize(u?.firstName)} ${capitalize(u?.lastName)}`.trim()

export default function ProfileDialog({
  open,
  onOpenChange,
  user,
  isSelf,
  follow,
  onFollow,
  onAccept,
  onReject,
  onMessage,
  onEdit,
  busy,
}) {
  if (!user) return null

  const followers = user.followers?.length ?? 0
  const following = user.following?.length ?? 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0">
        <div className="h-24 bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500" />
        <div className="px-6 pb-6">
          <div className="-mt-10 mb-3 flex items-end justify-between">
            <Avatar user={user} className="size-20 text-xl ring-4 ring-background" />
            <div className="flex gap-2">
              {!isSelf && onMessage && (
                <Button variant="outline" size="sm" onClick={onMessage}>
                  <MessageCircle />
                  Xabar
                </Button>
              )}
              {isSelf && onEdit && (
                <Button variant="outline" size="sm" onClick={onEdit}>
                  <Pencil />
                  Tahrirlash
                </Button>
              )}
            </div>
          </div>

          <DialogHeader>
            <DialogTitle className="text-lg">{fullName(user)}</DialogTitle>
            <DialogDescription>
              {user.username ? `@${user.username}` : 'Username tanlanmagan'}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {user.gender === 'male' && <Badge variant="male">Erkak</Badge>}
            {user.gender === 'female' && <Badge variant="female">Ayol</Badge>}
            {user.role && <Badge variant="secondary">{user.role}</Badge>}
          </div>

          {user.about && <p className="mt-3 text-sm text-muted-foreground">{user.about}</p>}

          <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg border bg-muted/40 p-3 text-center">
            <div>
              <p className="text-lg font-semibold">{followers}</p>
              <p className="text-xs text-muted-foreground">Kuzatuvchilar</p>
            </div>
            <div>
              <p className="text-lg font-semibold">{following}</p>
              <p className="text-xs text-muted-foreground">Kuzatilayotganlar</p>
            </div>
          </div>

          {user.phoneNumber && (
            <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <Phone className="size-3.5" />
              {user.phoneNumber}
            </p>
          )}

          {!isSelf && follow && (
            <DialogFooter className="mt-5">
              {follow.state === 'following' && (
                <Button variant="outline" disabled className="w-full">
                  <UserCheck />
                  Kuzatilmoqda
                </Button>
              )}
              {follow.state === 'pending-out' && (
                <Button variant="outline" disabled className="w-full">
                  <Clock />
                  So'rov yuborilgan
                </Button>
              )}
              {follow.state === 'pending-in' && (
                <>
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => onReject(follow.request)}
                  >
                    <UserX />
                    Rad etish
                  </Button>
                  <Button disabled={busy} onClick={() => onAccept(follow.request)}>
                    <Check />
                    Qabul qilish
                  </Button>
                </>
              )}
              {follow.state === 'none' && (
                <Button disabled={busy} onClick={() => onFollow(user)} className="w-full">
                  <UserPlus />
                  Follow so'rash
                </Button>
              )}
            </DialogFooter>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
