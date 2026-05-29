import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { exportCsv, formatDateTime, formatNumber, weekDateRange } from '../lib/utils'
import type { Database } from '../types/database'
import { Badge, Button, Card, ErrorState, LoadingState, PageHeader } from '../components/ui'

type HistoryRow = {
  id: string
  week_id: string
  user_id: string
  rank: number
  total_steps: number
  reward_status: Database['public']['Enums']['reward_status']
  created_at: string
  profiles: { full_name: string; city: string } | null
}

const rewardTones = {
  pending: 'warning',
  processing: 'cyan',
  paid: 'success',
  failed: 'danger',
} as const

export function HistoryPage() {
  const queryClient = useQueryClient()
  const [weekFilter, setWeekFilter] = useState('')

  const historyQuery = useQuery({
    queryKey: ['leaderboard-history'],
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from('leaderboard_history')
        .select('id, week_id, user_id, rank, total_steps, reward_status, created_at')
        .order('week_id', { ascending: false })
        .order('rank', { ascending: true })
      if (error) throw error

      const userIds = [...new Set((rows ?? []).map((row) => row.user_id))]
      const { data: profiles } = userIds.length
        ? await supabase.from('profiles').select('id, full_name, city').in('id', userIds)
        : { data: [] }

      const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]))
      return (rows ?? []).map((row) => ({
        ...row,
        profiles: profileMap.get(row.user_id) ?? null,
      })) as HistoryRow[]
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string
      status: Database['public']['Enums']['reward_status']
    }) => {
      const { error } = await supabase.rpc('admin_update_reward_status', {
        p_history_id: id,
        p_status: status,
      })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['leaderboard-history'] }),
  })

  const weeks = useMemo(() => {
    const set = new Set<string>()
    for (const row of historyQuery.data ?? []) set.add(row.week_id)
    return Array.from(set).sort().reverse()
  }, [historyQuery.data])

  const filtered = useMemo(() => {
    return (historyQuery.data ?? []).filter((row) => !weekFilter || row.week_id === weekFilter)
  }, [historyQuery.data, weekFilter])

  if (historyQuery.isLoading) return <LoadingState />
  if (historyQuery.error) return <ErrorState message={historyQuery.error.message} />

  return (
    <div>
      <PageHeader
        title="Leaderboard History"
        subtitle="Archived competition weeks and reward payout status"
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              exportCsv(
                `leaderboard-history${weekFilter ? `-${weekFilter}` : ''}.csv`,
                filtered.map((row) => ({
                  week_id: row.week_id,
                  rank: row.rank,
                  user: row.profiles?.full_name,
                  total_steps: row.total_steps,
                  reward_status: row.reward_status,
                  archived_at: row.created_at,
                })),
              )
            }
          >
            Export CSV
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="border-b border-navy-700 p-4">
          <select
            value={weekFilter}
            onChange={(e) => setWeekFilter(e.target.value)}
            className="rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-white"
          >
            <option value="">All weeks</option>
            {weeks.map((week) => (
              <option key={week} value={week}>
                {week} ({weekDateRange(week)})
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No archived weeks yet. History appears after the weekly reset runs.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-navy-950 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Week</th>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Steps</th>
                  <th className="px-4 py-3">Reward</th>
                  <th className="px-4 py-3">Archived</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id} className="border-t border-navy-800">
                    <td className="px-4 py-3">
                      <div className="text-white">{row.week_id}</div>
                      <div className="text-xs text-slate-500">{weekDateRange(row.week_id)}</div>
                    </td>
                    <td className="px-4 py-3">#{row.rank}</td>
                    <td className="px-4 py-3">
                      <div>{row.profiles?.full_name || row.user_id}</div>
                      <div className="text-xs text-slate-500">{row.profiles?.city}</div>
                    </td>
                    <td className="px-4 py-3">{formatNumber(row.total_steps)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={rewardTones[row.reward_status]}>{row.reward_status}</Badge>
                    </td>
                    <td className="px-4 py-3">{formatDateTime(row.created_at)}</td>
                    <td className="px-4 py-3">
                      {row.rank <= 3 ? (
                        <select
                          value={row.reward_status}
                          onChange={(e) =>
                            updateMutation.mutate({
                              id: row.id,
                              status: e.target.value as Database['public']['Enums']['reward_status'],
                            })
                          }
                          className="rounded-lg border border-navy-700 bg-navy-950 px-2 py-1 text-xs text-white"
                        >
                          <option value="pending">pending</option>
                          <option value="processing">processing</option>
                          <option value="paid">paid</option>
                          <option value="failed">failed</option>
                        </select>
                      ) : (
                        <span className="text-xs text-slate-500">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
