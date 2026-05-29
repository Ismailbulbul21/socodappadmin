import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { exportCsv, formatDateTime, formatNumber } from '../lib/utils'
import { Button, Card, ErrorState, LoadingState, PageHeader } from '../components/ui'

type SessionRow = {
  id: string
  user_id: string
  start_time: string
  end_time: string | null
  duration: number | null
  total_steps: number | null
  created_at: string
  profiles: { full_name: string } | null
}

export function SessionsPage() {
  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const sessionsQuery = useQuery({
    queryKey: ['sessions'],
    queryFn: async () => {
      const { data: sessions, error } = await supabase
        .from('sessions')
        .select('id, user_id, start_time, end_time, duration, total_steps, created_at')
        .order('created_at', { ascending: false })
        .limit(500)
      if (error) throw error

      const userIds = [...new Set((sessions ?? []).map((session) => session.user_id))]
      const { data: profiles } = userIds.length
        ? await supabase.from('profiles').select('id, full_name').in('id', userIds)
        : { data: [] }

      const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]))
      return (sessions ?? []).map((session) => ({
        ...session,
        profiles: profileMap.get(session.user_id) ?? null,
      })) as SessionRow[]
    },
  })

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (sessionsQuery.data ?? []).filter((session) => {
      if (fromDate && session.start_time.slice(0, 10) < fromDate) return false
      if (toDate && session.start_time.slice(0, 10) > toDate) return false
      if (!q) return true
      return [session.profiles?.full_name, session.user_id].some((value) =>
        String(value ?? '').toLowerCase().includes(q),
      )
    })
  }, [sessionsQuery.data, search, fromDate, toDate])

  const summary = useMemo(() => {
    const byDay = new Map<string, { count: number; steps: number }>()
    for (const session of filtered) {
      const day = session.start_time.slice(0, 10)
      const current = byDay.get(day) ?? { count: 0, steps: 0 }
      current.count += 1
      current.steps += session.total_steps ?? 0
      byDay.set(day, current)
    }
    const avgSteps =
      filtered.length === 0
        ? 0
        : Math.round(filtered.reduce((sum, s) => sum + (s.total_steps ?? 0), 0) / filtered.length)
    return { byDay: Array.from(byDay.entries()).slice(0, 7), avgSteps, total: filtered.length }
  }, [filtered])

  if (sessionsQuery.isLoading) return <LoadingState />
  if (sessionsQuery.error) return <ErrorState message={sessionsQuery.error.message} />

  return (
    <div>
      <PageHeader
        title="Walk Sessions"
        subtitle={`${filtered.length} sessions shown · avg ${formatNumber(summary.avgSteps)} steps/session`}
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              exportCsv(
                'sessions.csv',
                filtered.map((session) => ({
                  user: session.profiles?.full_name,
                  user_id: session.user_id,
                  start: session.start_time,
                  end: session.end_time,
                  duration: session.duration,
                  total_steps: session.total_steps,
                  created: session.created_at,
                })),
              )
            }
          >
            Export CSV
          </Button>
        }
      />

      <div className="mb-4 grid gap-4 md:grid-cols-3">
        {summary.byDay.map(([day, stats]) => (
          <Card key={day} className="p-4">
            <div className="text-xs uppercase text-slate-500">{day}</div>
            <div className="mt-2 text-lg font-semibold text-white">{stats.count} sessions</div>
            <div className="text-sm text-slate-400">{formatNumber(stats.steps)} steps</div>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap gap-3 border-b border-navy-700 p-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user"
            className="rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-white"
          />
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-white"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-white"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-navy-950 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Start</th>
                <th className="px-4 py-3">End</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Steps</th>
                <th className="px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((session) => (
                <tr key={session.id} className="border-t border-navy-800">
                  <td className="px-4 py-3">{session.profiles?.full_name || session.user_id}</td>
                  <td className="px-4 py-3">{formatDateTime(session.start_time)}</td>
                  <td className="px-4 py-3">{formatDateTime(session.end_time)}</td>
                  <td className="px-4 py-3">{session.duration ? `${Math.round(session.duration / 1000 / 60)}m` : '—'}</td>
                  <td className="px-4 py-3">{formatNumber(session.total_steps ?? 0)}</td>
                  <td className="px-4 py-3">{formatDateTime(session.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
