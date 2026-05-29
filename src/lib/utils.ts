import { addDays, format, parseISO } from 'date-fns'
import { toZonedTime } from 'date-fns-tz'

const TZ = 'Africa/Mogadishu'

export function formatNumber(value: number | null | undefined) {
  return (value ?? 0).toLocaleString()
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '—'
  return format(new Date(value), 'MMM d, yyyy HH:mm')
}

export function formatDate(value: string | null | undefined) {
  if (!value) return '—'
  return format(new Date(value.includes('T') ? value : `${value}T00:00:00`), 'MMM d, yyyy')
}

export function maskPhone(phone: string | null | undefined) {
  if (!phone) return '—'
  if (phone.length <= 4) return phone
  return `${phone.slice(0, 3)}•••${phone.slice(-2)}`
}

export function truncateId(id: string, length = 8) {
  return id.length <= length ? id : `${id.slice(0, length)}…`
}

export function weekDateRange(weekId: string) {
  const start = parseISO(weekId)
  const end = addDays(start, 6)
  return `${format(start, 'MMM d')} – ${format(end, 'MMM d, yyyy')} EAT`
}

export function competitionCountdown() {
  const now = toZonedTime(new Date(), TZ)
  const day = now.getDay()
  const daysUntilFriday = (5 - day + 7) % 7
  const target = new Date(now)
  target.setDate(now.getDate() + daysUntilFriday)
  target.setHours(23, 59, 59, 999)
  const diff = target.getTime() - now.getTime()
  const hours = Math.floor(diff / 3_600_000)
  const minutes = Math.floor((diff % 3_600_000) / 60_000)
  return { hours, minutes, label: `${hours}h ${minutes}m until Friday 23:59 EAT` }
}

export function exportCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const escape = (value: unknown) => {
    const text = String(value ?? '')
    return `"${text.replace(/"/g, '""')}"`
  }
  const csv = [headers.join(','), ...rows.map((row) => headers.map((h) => escape(row[h])).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function isStaleSync(stepsUpdatedAt: string | null, weekSteps: number) {
  if (weekSteps <= 0) return false
  if (!stepsUpdatedAt) return true
  return Date.now() - new Date(stepsUpdatedAt).getTime() > 24 * 60 * 60 * 1000
}

export function somaliaTodayId() {
  return format(toZonedTime(new Date(), TZ), 'yyyy-MM-dd')
}

export function buildDailyRankMap(
  profiles: Array<{ id: string; today_steps: number; today_date: string }>,
  today = somaliaTodayId(),
) {
  const map = new Map<string, number>()
  profiles
    .filter((profile) => profile.today_date === today && profile.today_steps > 0)
    .sort((a, b) => b.today_steps - a.today_steps)
    .forEach((profile, index) => map.set(profile.id, index + 1))
  return map
}

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}
