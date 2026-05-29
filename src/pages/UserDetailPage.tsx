import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { supabase } from '../lib/supabase'
import { formatDate, formatDateTime, formatNumber, maskPhone } from '../lib/utils'
import { Badge, Card, ErrorState, LoadingState, PageHeader } from '../components/ui'

export function UserDetailPage() {
  const { userId } = useParams<{ userId: string }>()

  const profileQuery = useQuery({
    queryKey: ['user', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', userId!).single()
      if (error) throw error
      return data
    },
  })

  const rankQuery = useQuery({
    queryKey: ['user-rank', userId, profileQuery.data?.competition_week_id],
    enabled: Boolean(userId && profileQuery.data?.competition_week_id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('leaderboard_snapshot')
        .select('rank, total_steps')
        .eq('user_id', userId!)
        .eq('week_id', profileQuery.data!.competition_week_id)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })

  const dailyQuery = useQuery({
    queryKey: ['user-daily', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('daily_step_totals')
        .select('day, steps')
        .eq('user_id', userId!)
        .order('day', { ascending: false })
        .limit(30)
      if (error) throw error
      return (data ?? []).reverse()
    },
  })

  const goalsQuery = useQuery({
    queryKey: ['user-goals', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase.from('goals').select('*').eq('user_id', userId!)
      if (error) throw error
      return data ?? []
    },
  })

  const sessionsQuery = useQuery({
    queryKey: ['user-sessions', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sessions')
        .select('*')
        .eq('user_id', userId!)
        .order('created_at', { ascending: false })
        .limit(10)
      if (error) throw error
      return data ?? []
    },
  })

  const groupsQuery = useQuery({
    queryKey: ['user-groups', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data: members, error } = await supabase
        .from('group_members')
        .select('group_id, role, status, created_at')
        .eq('user_id', userId!)
      if (error) throw error

      const groupIds = [...new Set((members ?? []).map((member) => member.group_id))]
      const { data: groups } = groupIds.length
        ? await supabase.from('groups').select('id, name, member_count').in('id', groupIds)
        : { data: [] }

      const groupMap = new Map((groups ?? []).map((group) => [group.id, group]))
      return (members ?? []).map((member) => ({
        ...member,
        group: groupMap.get(member.group_id) ?? null,
      }))
    },
  })

  const batchesQuery = useQuery({
    queryKey: ['user-batches', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('step_batches')
        .select('id, steps_delta, created_at')
        .eq('user_id', userId!)
        .order('created_at', { ascending: false })
        .limit(10)
      if (error) throw error
      return data ?? []
    },
  })

  const antiCheatQuery = useQuery({
    queryKey: ['user-anticheat', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('anti_cheat_logs')
        .select('issue_type, severity_score, created_at')
        .eq('user_id', userId!)
        .order('created_at', { ascending: false })
        .limit(10)
      if (error) throw error
      return data ?? []
    },
  })

  if (profileQuery.isLoading) return <LoadingState />
  if (profileQuery.error || !profileQuery.data) {
    return <ErrorState message={profileQuery.error?.message ?? 'User not found'} />
  }

  const profile = profileQuery.data

  return (
    <div>
      <PageHeader
        title={profile.full_name || 'User detail'}
        subtitle={profile.id}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <h2 className="mb-4 text-sm font-medium text-slate-300">Profile</h2>
          <dl className="grid gap-3 sm:grid-cols-2 text-sm">
            <div><dt className="text-slate-500">Phone</dt><dd>{maskPhone(profile.phone_number)}</dd></div>
            <div><dt className="text-slate-500">Gender</dt><dd>{profile.gender || '—'}</dd></div>
            <div><dt className="text-slate-500">City</dt><dd>{profile.city || '—'}</dd></div>
            <div><dt className="text-slate-500">District</dt><dd>{profile.district || '—'}</dd></div>
            <div><dt className="text-slate-500">Today steps</dt><dd>{formatNumber(profile.today_steps)}</dd></div>
            <div><dt className="text-slate-500">Week steps</dt><dd>{formatNumber(profile.week_steps)}</dd></div>
            <div><dt className="text-slate-500">Competition week</dt><dd>{profile.competition_week_id}</dd></div>
            <div><dt className="text-slate-500">Last sync</dt><dd>{formatDateTime(profile.steps_updated_at)}</dd></div>
            <div><dt className="text-slate-500">Last active</dt><dd>{formatDateTime(profile.last_active_at)}</dd></div>
            <div><dt className="text-slate-500">Created</dt><dd>{formatDateTime(profile.created_at)}</dd></div>
            <div><dt className="text-slate-500">Device</dt><dd className="font-mono text-xs">{profile.steps_device_id || '—'}</dd></div>
            <div><dt className="text-slate-500">Push token</dt><dd>{profile.push_token ? <Badge tone="success">yes</Badge> : 'no'}</dd></div>
          </dl>
        </Card>

        <Card className="p-4">
          <h2 className="mb-4 text-sm font-medium text-slate-300">Current rank</h2>
          {rankQuery.data ? (
            <>
              <div className="text-3xl font-semibold text-cyan-brand">#{rankQuery.data.rank}</div>
              <div className="mt-2 text-sm text-slate-400">{formatNumber(rankQuery.data.total_steps)} weekly steps</div>
            </>
          ) : (
            <div className="text-sm text-slate-400">Not ranked this week</div>
          )}
        </Card>
      </div>

      <Card className="mt-6 p-4">
        <h2 className="mb-4 text-sm font-medium text-slate-300">Daily steps (last 30 days)</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dailyQuery.data ?? []}>
              <CartesianGrid stroke="#1a2040" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <Tooltip contentStyle={{ background: '#0b0e24', border: '1px solid #1a2040' }} />
              <Line type="monotone" dataKey="steps" stroke="#6366f1" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 text-sm font-medium text-slate-300">Goals</h2>
          <div className="space-y-2 text-sm">
            {(goalsQuery.data ?? []).map((goal) => (
              <div key={goal.id} className="rounded-lg bg-navy-950 px-3 py-2">
                {goal.goal_type} · target {formatNumber(goal.goal_target)} · {goal.is_active ? 'active' : 'inactive'}
              </div>
            ))}
            {!goalsQuery.data?.length ? <div className="text-slate-500">No goals</div> : null}
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 text-sm font-medium text-slate-300">Recent sessions</h2>
          <div className="space-y-2 text-sm">
            {(sessionsQuery.data ?? []).map((session) => (
              <div key={session.id} className="rounded-lg bg-navy-950 px-3 py-2">
                {formatDateTime(session.start_time)} · {formatNumber(session.total_steps ?? 0)} steps
              </div>
            ))}
            {!sessionsQuery.data?.length ? <div className="text-slate-500">No sessions</div> : null}
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 text-sm font-medium text-slate-300">Group memberships</h2>
          <div className="space-y-2 text-sm">
            {(groupsQuery.data ?? []).map((member) => (
              <div key={`${member.group_id}-${member.created_at}`} className="rounded-lg bg-navy-950 px-3 py-2">
                {member.group?.name ?? 'Group'} · {member.role} · {member.status}
              </div>
            ))}
            {!groupsQuery.data?.length ? <div className="text-slate-500">No groups</div> : null}
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 text-sm font-medium text-slate-300">Legacy batches / anti-cheat</h2>
          <div className="space-y-2 text-sm">
            {(batchesQuery.data ?? []).slice(0, 5).map((batch) => (
              <div key={batch.id} className="rounded-lg bg-navy-950 px-3 py-2">
                Batch {formatDate(batch.created_at)} · {formatNumber(batch.steps_delta)} steps
              </div>
            ))}
            {(antiCheatQuery.data ?? []).map((log, index) => (
              <div key={`${log.issue_type}-${index}`} className="rounded-lg bg-red-500/10 px-3 py-2 text-red-200">
                {log.issue_type} · severity {log.severity_score} · {formatDateTime(log.created_at)}
              </div>
            ))}
            {!batchesQuery.data?.length && !antiCheatQuery.data?.length ? (
              <div className="text-slate-500">No legacy records</div>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  )
}
