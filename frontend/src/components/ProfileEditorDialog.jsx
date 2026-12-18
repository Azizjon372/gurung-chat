import { useEffect, useRef, useState } from 'react'
import { Camera } from 'lucide-react'
import { updateProfile } from '@/lib/api'
import { Avatar } from '@/components/Avatar'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Label, Textarea } from '@/components/ui/input'

const USERNAME_RE = /^[a-z0-9_.]{3,20}$/

export default function ProfileEditorDialog({ open, onOpenChange, profile, token, onSaved, toast }) {
  const [username, setUsername] = useState('')
  const [about, setAbout] = useState('')
  const [avatar, setAvatar] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const fileRef = useRef(null)

  useEffect(() => {
    if (!open) return
    setUsername(profile?.username ?? '')
    setAbout(profile?.about && profile.about !== 'information about the user' ? profile.about : '')
    setAvatar(profile?.avatar ?? '')
    setError('')
  }, [open, profile])

  const handleFile = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Faqat rasm fayl tanlang')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Rasm hajmi 2 MB dan oshmasin')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setAvatar(String(reader.result))
      setError('')
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const clean = username.trim().toLowerCase()
    if (!clean) {
      setError('Username kiritilishi kerak')
      return
    }
    if (!USERNAME_RE.test(clean)) {
      setError("Username 3-20 belgi: faqat harf, raqam, _ va . bo'lishi mumkin")
      return
    }

    setSaving(true)
    setError('')
    try {
      const payload = { username: clean, about: about.trim() }
      if (avatar && !avatar.includes('pixabay')) payload.avatar = avatar

      const user = await updateProfile(token, payload)
      onSaved(user)
      toast('Profil saqlandi')
      onOpenChange(false)
    } catch (err) {
      setError(err.message)
      toast(`Saqlanmadi: ${err.message}`, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{profile?.username ? 'Profilni tahrirlash' : 'Username tanlang'}</DialogTitle>
          <DialogDescription>
            Profilingiz uchun username, rasm va qisqa ma'lumot kiriting.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar
                user={{ ...profile, avatar }}
                className="size-16 text-lg"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                title="Rasm tanlash"
                className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition hover:bg-primary/90"
              >
                <Camera className="size-3.5" />
              </button>
            </div>
            <div>
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                Rasm yuklash
              </Button>
              <p className="mt-1 text-[11px] text-muted-foreground">PNG, JPG (2 MB gacha)</p>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFile}
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="profile-username">Username *</Label>
            <Input
              id="profile-username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="masalan: aziz_2026"
              maxLength={20}
              required
              autoFocus
            />
            <p className="text-[11px] text-muted-foreground">
              3-20 belgi: harf, raqam, _ va . Belgilar. Username takrorlanmasligi kerak.
            </p>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="profile-about">Haqida</Label>
            <Textarea
              id="profile-about"
              rows={2}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="Qisqa ma'lumot"
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Yopish
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saqlanmoqda…' : 'Saqlash'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
