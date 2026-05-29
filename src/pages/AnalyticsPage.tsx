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
import { supabase } from '../lib/supabase'
import { formatNumber } from '../lib/utils'
import { Card, ErrorState, LoadingState, PageHeader } from '../components/ui'

export function AnalyticsPage() {
  const histogramQuery = useQuery({
    queryKey: ['analytics-histogram'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_steps_histogram')
      if (error) throw error
      return data ?? []
    },
  })

  const citiesQuery = useQuery({
    queryKey: ['analytics-cities'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_city_leaderboard')
      if (error) throw error
      return data ?? []
    },
  })

  const districtsQuery = useQuery({
    queryKey: ['analytics-districts'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_district_leaderboard')
      if (error) throw error
      return data ?? []
    },
  })

  const syncHealthQuery = useQuery({
    queryKey: ['analytics-sync-health'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_sync_health')
      if (error) throw error
      return data ?? []
    },
  })

  const statsQuery = useQuery({
    queryKey: ['analytics-stats'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_dashboard_stats')
      if (error) throw error
      return data as { dau: number; wau: number }
    },
  })

  if (histogramQuery.isLoading) return <LoadingState />

  return (
    <div>
      <PageHeader
        title="Daily Activity & Analytics"
        subtitle="Aggregates from profiles and daily_step_totals"
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Card className="p-4">
          <div className="text-xs uppercase text-slate-500">DAU</div>
          <div className="mt-2 text-3xl font-semibold text-white">
            {statsQuery.data ? formatNumber(statsQuery.data.dau) : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500">Users with steps &gt; 0 today</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs uppercase text-slate-500">WAU</div>
          <div className="mt-2 text-3xl font-semibold text-white">
            {statsQuery.data ? formatNumber(statsQuery.data.wau) : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500">Users with steps &gt; 0 this week</div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-4 text-sm font-medium text-slate-300">Weekly steps histogram</h2>
          <div className="h-64">
            {histogramQuery.error ? (
              <ErrorState message={histogramQuery.error.message} />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={histogramQuery.data ?? []}>
                  <CartesianGrid stroke="#1a2040" vertical={false} />
                  <XAxis dataKey="bucket" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: '#0b0e24', border: '1px solid #1a2040' }} />
                  <Bar dataKey="user_count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <h2 className="border-b border-navy-700 p-4 text-sm font-medium text-slate-300">City leaderboard</h2>
          <div className="max-h-80 overflow-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-navy-950 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2">City</th>
                  <th className="px-4 py-2">Steps</th>
                  <th className="px-4 py-2">Active</th>
                </tr>
              </thead>
              <tbody>
                {(citiesQuery.data ?? []).map((row) => (
                  <tr key={row.city} className="border-t border-navy-800">
                    <td className="px-4 py-2">{row.city}</td>
                    <td className="px-4 py-2">{formatNumber(row.total_steps)}</td>
                    <td className="px-4 py-2">{row.active_users}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="overflow-hidden xl:col-span-2">
          <h2 className="border-b border-navy-700 p-4 text-sm font-medium text-slate-300">District leaderboard</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-navy-950 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2">City</th>
                  <th className="px-4 py-2">District</th>
                  <th className="px-4 py-2">Steps</th>
                  <th className="px-4 py-2">Active</th>
                </tr>
              </thead>
              <tbody>
                {(districtsQuery.data ?? []).slice(0, 50).map((row) => (
                  <tr key={`${row.city}-${row.district}`} className="border-t border-navy-800">
                    <td className="px-4 py-2">{row.city}</td>
                    <td className="px-4 py-2">{row.district}</td>
                    <td className="px-4 py-2">{formatNumber(row.total_steps)}</td>
                    <td className="px-4 py-2">{row.active_users}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="overflow-hidden xl:col-span-2">
          <h2 className="border-b border-navy-700 p-4 text-sm font-medium text-slate-300">
            Sync health — walked but stale sync (&gt;24h)
          </h2>
          {(syncHealthQuery.data ?? []).length === 0 ? (
            <div className="p-6 text-sm text-slate-400">No stale walkers detected.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-navy-950 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2">User</th>
                    <th className="px-4 py-2">Week steps</th>
                    <th className="px-4 py-2">Last sync</th>
                    <th className="px-4 py-2">Hours stale</th>
                  </tr>
                </thead>
                <tbody>
                  {(syncHealthQuery.data ?? []).map((row) => (
                    <tr key={row.user_id} className="border-t border-navy-800">
                      <td className="px-4 py-2">{row.full_name}</td>
                      <td className="px-4 py-2">{formatNumber(row.week_steps)}</td>
                      <td className="px-4 py-2">{row.steps_updated_at ?? 'Never'}</td>
                      <td className="px-4 py-2 text-amber-300">{row.hours_stale ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
