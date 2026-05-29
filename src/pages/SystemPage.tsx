import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { formatDateTime, formatNumber } from '../lib/utils'
import type { DashboardStats } from '../types/app'
import { Badge, Button, Card, ErrorState, LoadingState, PageHeader } from '../components/ui'

export function SystemPage() {
  const queryClient = useQueryClient()

  const statsQuery = useQuery({
    queryKey: ['system-stats'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_dashboard_stats')
      if (error) throw error
      return data as DashboardStats
    },
    refetchInterval: 30_000,
  })

  const rebuildMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('admin_rebuild_snapshot')
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries(),
  })

  const resetMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('admin_run_weekly_reset')
      if (error) throw error
      return data
    },
    onSuccess: () => queryClient.invalidateQueries(),
  })

  if (statsQuery.isLoading) return <LoadingState />
  if (statsQuery.error) return <ErrorState message={statsQuery.error.message} />

  const stats = statsQuery.data!

  return (
    <div>
      <PageHeader
        title="System & Cron Health"
        subtitle="Read-only competition pipeline status"
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-4 text-sm font-medium text-slate-300">Competition week</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Current week id</dt>
              <dd className="font-mono text-cyan-brand">{stats.current_week_id}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Snapshot rows</dt>
              <dd>{formatNumber(stats.snapshot_rows)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Profiles with week steps</dt>
              <dd>{formatNumber(stats.active_walkers)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Last snapshot refresh</dt>
              <dd>{formatDateTime(stats.last_snapshot_refresh)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Legacy step_batches</dt>
              <dd>{formatNumber(stats.legacy_step_batches)}</dd>
            </div>
          </dl>
        </Card>

        <Card className="p-4">
          <h2 className="mb-4 text-sm font-medium text-slate-300">Scheduled jobs</h2>
          <div className="space-y-3 text-sm">
            <div className="rounded-lg bg-navy-950 px-3 py-3">
              <div className="flex items-center justify-between">
                <span className="text-white">leaderboard_tick</span>
                <Badge tone="success">active</Badge>
              </div>
              <div className="mt-1 text-slate-500">Every 10 seconds · tick_leaderboard_snapshot()</div>
            </div>
            <div className="rounded-lg bg-navy-950 px-3 py-3">
              <div className="flex items-center justify-between">
                <span className="text-white">weekly-competition-reset</span>
                <Badge tone="success">active</Badge>
              </div>
              <div className="mt-1 text-slate-500">Friday 21:00 UTC · run_weekly_reset()</div>
            </div>
            <div className="rounded-lg bg-navy-950 px-3 py-3 text-slate-400">
              Mobile app uses <code className="text-cyan-brand">sync_my_steps</code>.{' '}
              <code className="text-slate-500">submit_step_batch</code> is deprecated.
            </div>
          </div>
        </Card>
      </div>

      <Card className="mt-6 border-red-500/30 p-4">
        <h2 className="text-sm font-medium text-red-200">Super-admin actions</h2>
        <p className="mt-2 text-sm text-slate-400">
          These operations affect live competition data. Confirm carefully before running.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            variant="danger"
            disabled={rebuildMutation.isPending}
            onClick={() => {
              if (window.confirm('Rebuild the live leaderboard snapshot now?')) {
                rebuildMutation.mutate()
              }
            }}
          >
            Rebuild leaderboard snapshot
          </Button>
          <Button
            variant="danger"
            disabled={resetMutation.isPending}
            onClick={() => {
              if (
                window.confirm(
                  'EMERGENCY: Run weekly reset now? This archives the current week, creates reward rows for top 3, and resets all user week steps.',
                )
              ) {
                resetMutation.mutate()
              }
            }}
          >
            Run weekly reset
          </Button>
        </div>
        {rebuildMutation.isSuccess ? (
          <p className="mt-3 text-sm text-emerald-300">Snapshot rebuild completed.</p>
        ) : null}
        {resetMutation.isSuccess ? (
          <p className="mt-3 text-sm text-emerald-300">
            Weekly reset completed: {JSON.stringify(resetMutation.data)}
          </p>
        ) : null}
        {rebuildMutation.error ? (
          <p className="mt-3 text-sm text-red-300">{rebuildMutation.error.message}</p>
        ) : null}
        {resetMutation.error ? (
          <p className="mt-3 text-sm text-red-300">{resetMutation.error.message}</p>
        ) : null}
      </Card>
    </div>
  )
}
