import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchLeaderboardRows, leaderboardRowToCsv } from '../lib/leaderboard'
import { supabase } from '../lib/supabase'
import {
  exportCsv,
  formatDateTime,
  formatNumber,
  isStaleSync,
  somaliaTodayId,
  truncateId,
  weekDateRange,
} from '../lib/utils'
import type { DashboardStats } from '../types/app'
import { Badge, Button, Card, ErrorState, LoadingState, PageHeader, StatCard } from '../components/ui'

type SortMode = 'weekly' | 'daily' | 'name'

function RankBadge({
  rank,
  label,
  tone = 'cyan',
}: {
  rank: number | null
  label: string
  tone?: 'cyan' | 'indigo'
}) {
  if (rank == null || rank === 0) {
    return (
      <div className="rounded-lg bg-navy-950 px-2 py-1 text-center">
        <div className="text-[10px] uppercase tracking-wide text-slate-500">{label}</div>
        <div className="text-sm text-slate-600">—</div>
      </div>
    )
  }

  return (
    <div className="rounded-lg bg-navy-950 px-2 py-1 text-center">
      <div className="text-[10px] uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`text-sm font-semibold ${tone === 'cyan' ? 'text-cyan-brand' : 'text-indigo-brand'}`}>
        #{rank}
      </div>
    </div>
  )
}

function displayPhone(phone: string | null | undefined) {
  const value = phone?.trim()
  return value || '—'
}

export function LeaderboardPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [sortMode, setSortMode] = useState<SortMode>('weekly')
  const [page, setPage] = useState(0)
  const pageSize = 25
  const today = somaliaTodayId()

  const statsQuery = useQuery({
    queryKey: ['leaderboard-stats'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_dashboard_stats')
      if (error) throw error
      return data as DashboardStats
    },
    refetchInterval: 30_000,
  })

  const weekQuery = useQuery({
    queryKey: ['current-week'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('current_competition_week_id')
      if (error) throw error
      return data as string
    },
  })

  const leaderboardQuery = useQuery({
    queryKey: ['leaderboard', weekQuery.data, today],
    enabled: Boolean(weekQuery.data),
    queryFn: () => fetchLeaderboardRows(weekQuery.data!, today),
    refetchInterval: 30_000,
  })

  const rebuildMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('admin_rebuild_snapshot', { p_week_id: weekQuery.data })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['leaderboard'] }),
  })

  const cities = useMemo(() => {
    const set = new Set<string>()
    for (const row of leaderboardQuery.data ?? []) {
      if (row.profiles?.city) set.add(row.profiles.city)
    }
    return Array.from(set).sort()
  }, [leaderboardQuery.data])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const rows = (leaderboardQuery.data ?? []).filter((row) => {
      const p = row.profiles
      if (cityFilter && p?.city !== cityFilter) return false
      if (!q) return true
      return [p?.full_name, p?.phone_number, p?.city, p?.district, row.user_id]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    })

    return rows.sort((a, b) => {
      if (sortMode === 'name') {
        return (a.profiles?.full_name ?? '').localeCompare(b.profiles?.full_name ?? '')
      }

      if (sortMode === 'daily') {
        const dailyA = a.daily_rank ?? Number.MAX_SAFE_INTEGER
        const dailyB = b.daily_rank ?? Number.MAX_SAFE_INTEGER
        if (dailyA !== dailyB) return dailyA - dailyB
        return (b.profiles?.today_steps ?? 0) - (a.profiles?.today_steps ?? 0)
      }

      if (a.rank === 0 && b.rank === 0) {
        return (a.profiles?.full_name ?? '').localeCompare(b.profiles?.full_name ?? '')
      }
      if (a.rank === 0) return 1
      if (b.rank === 0) return -1
      return a.rank - b.rank
    })
  }, [leaderboardQuery.data, search, cityFilter, sortMode])

  const weeklyRankedCount = useMemo(
    () => (leaderboardQuery.data ?? []).filter((row) => row.rank > 0).length,
    [leaderboardQuery.data],
  )

  const dailyRankedCount = useMemo(
    () => (leaderboardQuery.data ?? []).filter((row) => row.daily_rank != null).length,
    [leaderboardQuery.data],
  )

  const top3Weekly = useMemo(
    () =>
      [...(leaderboardQuery.data ?? [])]
        .filter((row) => row.rank > 0)
        .sort((a, b) => a.rank - b.rank)
        .slice(0, 3),
    [leaderboardQuery.data],
  )

  const top3Daily = useMemo(
    () =>
      [...(leaderboardQuery.data ?? [])]
        .filter((row) => row.daily_rank != null)
        .sort((a, b) => (a.daily_rank ?? 0) - (b.daily_rank ?? 0))
        .slice(0, 3),
    [leaderboardQuery.data],
  )

  const pageRows = filtered.slice(page * pageSize, page * pageSize + pageSize)
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))

  if (weekQuery.isLoading || leaderboardQuery.isLoading) return <LoadingState />
  if (leaderboardQuery.error) return <ErrorState message={leaderboardQuery.error.message} />

  const stats = statsQuery.data

  return (
    <div>
      <PageHeader
        title="Live Leaderboard"
        subtitle={`Week ${weekQuery.data} · ${weekDateRange(weekQuery.data!)} · ${filtered.length} users · refreshes every 30s`}
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() =>
                exportCsv(
                  `leaderboard-${weekQuery.data}.csv`,
                  filtered.map((row) => leaderboardRowToCsv(row)),
                )
              }
            >
              Export CSV
            </Button>
            <Button
              variant="secondary"
              disabled={rebuildMutation.isPending}
              onClick={() => {
                if (window.confirm('Rebuild leaderboard snapshot for the current week?')) {
                  rebuildMutation.mutate()
                }
              }}
            >
              Rebuild snapshot
            </Button>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total users"
          value={stats ? formatNumber(stats.total_users) : formatNumber(filtered.length)}
          hint="All registered profiles"
        />
        <StatCard
          label="Weekly ranked"
          value={formatNumber(weeklyRankedCount)}
          hint={`${formatNumber(stats?.active_walkers ?? weeklyRankedCount)} active this week`}
        />
        <StatCard
          label="Daily ranked"
          value={formatNumber(dailyRankedCount)}
          hint={`${formatNumber(stats?.dau ?? dailyRankedCount)} walked today`}
        />
        <StatCard
          label="Somalia today"
          value={today}
          hint={`${formatNumber(stats?.steps_synced_today ?? 0)} steps synced`}
        />
      </div>

      <div className="mb-6 grid gap-4 xl:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 text-sm font-medium text-slate-300">Top 3 — Weekly</h2>
          <div className="space-y-3">
            {top3Weekly.map((row) => (
              <div key={`week-${row.user_id}`} className="flex items-center gap-3 rounded-lg bg-navy-950 px-3 py-3">
                <RankBadge rank={row.rank} label="Week" tone="cyan" />
                <RankBadge rank={row.daily_rank} label="Day" tone="indigo" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-white">{row.profiles?.full_name || 'Unknown'}</div>
                  <div className="text-xs text-slate-500">{displayPhone(row.profiles?.phone_number)}</div>
                  <div className="text-xs text-slate-500">
                    {formatNumber(row.total_steps)} week · {formatNumber(row.profiles?.today_steps ?? 0)} today
                  </div>
                </div>
              </div>
            ))}
            {!top3Weekly.length ? <div className="text-sm text-slate-500">No weekly ranks yet</div> : null}
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 text-sm font-medium text-slate-300">Top 3 — Daily</h2>
          <div className="space-y-3">
            {top3Daily.map((row) => (
              <div key={`day-${row.user_id}`} className="flex items-center gap-3 rounded-lg bg-navy-950 px-3 py-3">
                <RankBadge rank={row.daily_rank} label="Day" tone="indigo" />
                <RankBadge rank={row.rank > 0 ? row.rank : null} label="Week" tone="cyan" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-white">{row.profiles?.full_name || 'Unknown'}</div>
                  <div className="text-xs text-slate-500">{displayPhone(row.profiles?.phone_number)}</div>
                  <div className="text-xs text-slate-500">
                    {formatNumber(row.profiles?.today_steps ?? 0)} today · {formatNumber(row.total_steps)} week
                  </div>
                </div>
              </div>
            ))}
            {!top3Daily.length ? <div className="text-sm text-slate-500">No walkers today yet</div> : null}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap gap-3 border-b border-navy-700 p-4">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(0)
            }}
            placeholder="Search name, phone, city, user id"
            className="min-w-[220px] flex-1 rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-brand"
          />
          <select
            value={cityFilter}
            onChange={(e) => {
              setCityFilter(e.target.value)
              setPage(0)
            }}
            className="rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-white"
          >
            <option value="">All cities</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          <select
            value={sortMode}
            onChange={(e) => {
              setSortMode(e.target.value as SortMode)
              setPage(0)
            }}
            className="rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-white"
          >
            <option value="weekly">Sort by weekly rank</option>
            <option value="daily">Sort by daily rank</option>
            <option value="name">Sort by name</option>
          </select>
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
                <th className="px-4 py-3">Last sync</th>
                <th className="px-4 py-3">Device</th>
                <th className="px-4 py-3">User ID</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((row) => {
                const stale = isStaleSync(row.profiles?.steps_updated_at ?? null, row.total_steps)
                return (
                  <tr key={row.user_id} className="border-t border-navy-800 hover:bg-navy-950/60">
                    <td className="px-4 py-3">
                      {row.rank > 0 ? (
                        <span className="font-semibold text-cyan-brand">#{row.rank}</span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {row.daily_rank != null ? (
                        <span className="font-semibold text-indigo-brand">#{row.daily_rank}</span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/users/${row.user_id}`} className="text-white hover:text-cyan-brand">
                        {row.profiles?.full_name || '—'}
                      </Link>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-slate-200">
                      <button
                        type="button"
                        className="hover:text-cyan-brand"
                        onClick={() => navigator.clipboard.writeText(row.profiles?.phone_number ?? '')}
                        title="Copy phone"
                      >
                        {displayPhone(row.profiles?.phone_number)}
                      </button>
                    </td>
                    <td className="px-4 py-3">{row.profiles?.city || '—'}</td>
                    <td className="px-4 py-3">{row.profiles?.district || '—'}</td>
                    <td className="px-4 py-3">{formatNumber(row.total_steps)}</td>
                    <td className="px-4 py-3">{formatNumber(row.profiles?.today_steps ?? 0)}</td>
                    <td className="px-4 py-3">
                      <span className={stale ? 'text-amber-300' : ''}>
                        {formatDateTime(row.profiles?.steps_updated_at)}
                      </span>
                      {stale ? (
                        <span className="ml-2">
                          <Badge tone="warning">Stale</Badge>
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {truncateId(row.profiles?.steps_device_id ?? '—', 12)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        className="font-mono text-xs text-indigo-brand hover:text-cyan-brand"
                        onClick={() => navigator.clipboard.writeText(row.user_id)}
                      >
                        {truncateId(row.user_id, 12)}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-navy-700 px-4 py-3 text-sm text-slate-400">
          <span>
            Showing {pageRows.length} of {filtered.length} users · Page {page + 1} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button
              variant="secondary"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
