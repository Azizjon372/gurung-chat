import { useState } from 'react'
import { Mail, Pencil, Phone, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const capitalize = (s = '') => s.charAt(0).toUpperCase() + s.slice(1)
const initials = (u) => `${u.firstName?.[0] ?? ''}${u.lastName?.[0] ?? ''}`.toUpperCase() || '?'

function Avatar({ user }) {
  const [failed, setFailed] = useState(false)
  if (user.avatar && !failed) {
    return (
      <img
        src={user.avatar}
        alt=""
        onError={() => setFailed(true)}
        className="size-12 shrink-0 rounded-full object-cover ring-1 ring-border"
      />
    )
  }
  return (
    <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
      {initials(user)}
    </div>
  )
}

export default function UserCard({ user, onEdit, onDelete }) {
  const skills = (user.skills ?? []).slice(0, 6)

  return (
    <Card className="group flex flex-col p-5 transition hover:shadow-md animate-in fade-in-0 slide-in-from-bottom-1">
      <CardContent className="flex flex-1 flex-col gap-3 p-0">
        <div className="flex items-start gap-3">
          <Avatar user={user} />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold leading-tight">
              {capitalize(user.firstName)} {capitalize(user.lastName)}
            </h3>
            <a
              href={`mailto:${user.email}`}
              className="flex items-center gap-1 truncate text-xs text-muted-foreground hover:text-foreground"
            >
              <Mail className="size-3 shrink-0" />
              <span className="truncate">{user.email}</span>
            </a>
          </div>
          <div className="flex gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
            <Button variant="ghost" size="icon" title="Tahrirlash" onClick={() => onEdit(user)}>
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="O'chirish"
              className="hover:text-destructive"
              onClick={() => onDelete(user)}
            >
              <Trash2 />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {user.gender === 'male' && <Badge variant="male">Erkak</Badge>}
          {user.gender === 'female' && <Badge variant="female">Ayol</Badge>}
          {user.role && <Badge variant="secondary">{user.role}</Badge>}
          {user.age && <Badge variant="outline">{user.age} yosh</Badge>}
        </div>

        {user.phoneNumber && (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Phone className="size-3.5" />
            {user.phoneNumber}
          </p>
        )}

        {user.about && <p className="line-clamp-2 text-xs text-muted-foreground">{user.about}</p>}

        {skills.length > 0 && (
          <div className={cn('mt-auto flex flex-wrap gap-1.5 border-t pt-3')}>
            {skills.map((s) => (
              <Badge key={s} variant="outline">{s}</Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
