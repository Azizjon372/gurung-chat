import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

export function Avatar({ user, className }) {
  const [failed, setFailed] = useState(false)
  const src = user?.avatar

  useEffect(() => {
    setFailed(false)
  }, [src])

  const initials =
    `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase() || '?'

  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        onError={() => setFailed(true)}
        className={cn('size-10 shrink-0 rounded-full object-cover ring-1 ring-border', className)}
      />
    )
  }

  return (
    <div
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-xs font-semibold text-white',
        className,
      )}
    >
      {initials}
    </div>
  )
}
