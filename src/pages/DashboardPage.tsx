import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { fetchLeaderboardRows } from '../lib/leaderboard'
import { supabase } from '../lib/supabase'
import {
  competitionCountdown,
  formatDateTime,
  formatNumber,
  somaliaTodayId,
  weekDateRange,
} from '../lib/utils'
import type { DashboardStats } from '../types/app'
import { Button, Card, ErrorState, LoadingState, PageHeader, StatCard } from '../components/ui'

export function DashboardPage() {
  const statsQuery = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_dashboard_stats')
      if (error) throw error
      return data as DashboardStats
    },
    refetchInterval: 30_000,
  })

  const chartQuery = useQuery({
    queryKey: ['dashboard-chart', 7],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_daily_steps_chart', { p_days: 7 })
      if (error) throw error
      return data ?? []
    },
  })

  const citiesQuery = useQuery({
    queryKey: ['dashboard-cities'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_city_leaderboard')
      if (error) throw error
      return (data ?? []).slice(0, 10)
    },
  })

  const genderQuery = useQuery({
    queryKey: ['dashboard-gender'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_gender_split')
      if (error) throw error
      return data ?? []
    },
  })

  const leaderboardPreviewQuery = useQuery({
    queryKey: ['dashboard-leaderboard-preview', statsQuery.data?.current_week_id],
    enabled: Boolean(statsQuery.data?.current_week_id),
    queryFn: async () => {
      const weekId = statsQuery.data!.current_week_id
      const rows = await fetchLeaderboardRows(weekId, somaliaTodayId())
      return rows
        .filter((row) => row.rank > 0)
        .sort((a, b) => a.rank - b.rank)
        .slice(0, 15)
    },
    refetchInterval: 30_000,
  })

  if (statsQuery.isLoading) return <LoadingState />
  if (statsQuery.error) return <ErrorState message={statsQuery.error.message} />

  const stats = statsQuery.data!
  const countdown = competitionCountdown()

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={`Week ${stats.current_week_id} · ${weekDateRange(stats.current_week_id)} · ${countdown.label}`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered users" value={formatNumber(stats.total_users)} />
        <StatCard label="Active walkers" value={formatNumber(stats.active_walkers)} hint={`WAU ${stats.wau}`} />
        <StatCard label="Total week steps" value={formatNumber(stats.total_week_steps)} />
        <StatCard label="Avg steps / active" value={formatNumber(stats.avg_steps_active)} />
        <StatCard label="Steps synced today" value={formatNumber(stats.steps_synced_today)} hint={`DAU ${stats.dau}`} />
        <StatCard label="Snapshot rows" value={formatNumber(stats.snapshot_rows)} hint={formatDateTime(stats.last_snapshot_refresh)} />
        <StatCard label="Pending rewards" value={formatNumber(stats.pending_rewards)} />
        <StatCard label="Groups / pending joins" value={`${stats.groups_count} / ${stats.pending_join_requests}`} hint={`${stats.messages_today} messages today`} />
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-navy-700 px-4 py-3">
          <div>
            <h2 className="text-sm font-medium text-slate-300">Leaderboard snapshot</h2>
            <p className="text-xs text-slate-500">
              {formatNumber(stats.total_users)} total users · {formatNumber(stats.snapshot_rows)} weekly ranked ·{' '}
              {formatNumber(stats.dau)} walked today
            </p>
          </div>
          <Link to="/leaderboard">
            <Button variant="secondary">Open full leaderboard</Button>
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-navy-950 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Week rank</th>
                <th className="px-4 py-3">Day rank</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">District</th>
                <th className="px-4 py-3">Weekly steps</th>
                <th className="px-4 py-3">Today steps</th>
              </tr>
            </thead>
            <tbody>
              {(leaderboardPreviewQuery.data ?? []).map((row) => (
                <tr key={row.user_id} className="border-t border-navy-800">
                  <td className="px-4 py-3 font-semibold text-cyan-brand">#{row.rank}</td>
                  <td className="px-4 py-3">
                    {row.daily_rank != null ? (
                      <span className="font-semibold text-indigo-brand">#{row.daily_rank}</span>
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-white">{row.profiles?.full_name || '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-200">
                    {row.profiles?.phone_number?.trim() || '—'}
                  </td>
                  <td className="px-4 py-3">{row.profiles?.city || '—'}</td>
                  <td className="px-4 py-3">{row.profiles?.district || '—'}</td>
                  <td className="px-4 py-3">{formatNumber(row.total_steps)}</td>
                  <td className="px-4 py-3">{formatNumber(row.profiles?.today_steps ?? 0)}</td>
                </tr>
              ))}
              {!leaderboardPreviewQuery.data?.length ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                    No ranked walkers yet this week
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-4 text-sm font-medium text-slate-300">Steps per day (7 days)</h2>
          <div className="h-64">
            {chartQuery.isLoading ? (
              <LoadingState />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartQuery.data ?? []}>
                  <CartesianGrid stroke="#1a2040" vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: '#0b0e24', border: '1px solid #1a2040' }} />
                  <Bar dataKey="total_steps" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="mb-4 text-sm font-medium text-slate-300">Top cities this week</h2>
          <div className="space-y-2">
            {(citiesQuery.data ?? []).map((row) => (
              <div key={row.city} className="flex items-center justify-between rounded-lg bg-navy-950 px-3 py-2">
                <span className="text-sm text-white">{row.city}</span>
                <span className="text-sm text-cyan-brand">{formatNumber(row.total_steps)} steps</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4 xl:col-span-2">
          <h2 className="mb-4 text-sm font-medium text-slate-300">Active users by gender</h2>
          <div className="flex flex-wrap gap-3">
            {(genderQuery.data ?? []).map((row) => (
              <div key={row.gender} className="rounded-lg border border-navy-700 px-4 py-3">
                <div className="text-xs uppercase text-slate-500">{row.gender}</div>
                <div className="text-lg font-semibold text-white">{row.active_users}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
