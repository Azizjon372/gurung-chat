import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'

const EMPTY = {
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  gender: '',
  age: '',
  role: '',
  avatar: '',
  skills: '',
  about: '',
}

function toForm(user) {
  if (!user) return EMPTY
  return {
    firstName: user.firstName ?? '',
    lastName: user.lastName ?? '',
    email: user.email ?? '',
    phoneNumber: user.phoneNumber ?? '',
    gender: user.gender ?? '',
    age: user.age ?? '',
    role: user.role ?? '',
    avatar: user.avatar && !user.avatar.includes('pixabay') ? user.avatar : '',
    skills: (user.skills ?? []).join(', '),
    about: user.about && user.about !== 'information about the user' ? user.about : '',
  }
}

function toPayload(form) {
  const payload = {
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    email: form.email.trim(),
    phoneNumber: form.phoneNumber.trim(),
    gender: form.gender,
    role: form.role.trim(),
    about: form.about.trim(),
    skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
  }
  if (form.age !== '') payload.age = Number(form.age)
  if (form.avatar.trim()) payload.avatar = form.avatar.trim()
  return payload
}

export default function UserForm({ user, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState(() => toForm(user))

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit(toPayload(form))
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="grid gap-1.5">
        <Label htmlFor="firstName">Ism *</Label>
        <Input id="firstName" required minLength={3} maxLength={20} value={form.firstName} onChange={set('firstName')} placeholder="Ism" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="lastName">Familiya *</Label>
        <Input id="lastName" required minLength={3} maxLength={20} value={form.lastName} onChange={set('lastName')} placeholder="Familiya" />
      </div>
      <div className="grid gap-1.5 sm:col-span-2">
        <Label htmlFor="email">Email *</Label>
        <Input id="email" type="email" required value={form.email} onChange={set('email')} placeholder="email@example.com" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="phoneNumber">Telefon *</Label>
        <Input id="phoneNumber" required value={form.phoneNumber} onChange={set('phoneNumber')} placeholder="+998 90 123 45 67" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="gender">Jins *</Label>
        <select
          id="gender"
          required
          value={form.gender}
          onChange={set('gender')}
          className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="" disabled>Tanlang</option>
          <option value="male">Erkak</option>
          <option value="female">Ayol</option>
        </select>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="age">Yosh</Label>
        <Input id="age" type="number" min={13} max={80} value={form.age} onChange={set('age')} placeholder="13–80" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="role">Rol</Label>
        <Input id="role" value={form.role} onChange={set('role')} placeholder="masalan: admin" />
      </div>
      <div className="grid gap-1.5 sm:col-span-2">
        <Label htmlFor="avatar">Avatar (URL)</Label>
        <Input id="avatar" type="url" value={form.avatar} onChange={set('avatar')} placeholder="https://… (ixtiyoriy)" />
      </div>
      <div className="grid gap-1.5 sm:col-span-2">
        <Label htmlFor="skills">Ko'nikmalar <span className="font-normal text-muted-foreground">(vergul bilan)</span></Label>
        <Input id="skills" value={form.skills} onChange={set('skills')} placeholder="JavaScript, React, Node" />
      </div>
      <div className="grid gap-1.5 sm:col-span-2">
        <Label htmlFor="about">Haqida</Label>
        <Textarea id="about" rows={2} value={form.about} onChange={set('about')} placeholder="Qisqa ma'lumot" />
      </div>

      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button type="button" variant="outline" onClick={onCancel}>Bekor qilish</Button>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saqlanmoqda…' : user ? "O'zgarishlarni saqlash" : 'Saqlash'}
        </Button>
      </div>
    </form>
  )
}
