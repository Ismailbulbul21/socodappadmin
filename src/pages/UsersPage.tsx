import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { exportCsv, formatDateTime, formatNumber, maskPhone } from '../lib/utils'
import type { ProfileRow } from '../types/app'
import { Badge, Button, Card, ErrorState, LoadingState, PageHeader } from '../components/ui'

export function UsersPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const pageSize = 25

  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select(
          'id, full_name, phone_number, gender, city, district, today_steps, week_steps, competition_week_id, last_active_at, created_at, steps_device_id, push_token, steps_updated_at',
        )
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as ProfileRow[]
    },
  })

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (usersQuery.data ?? []).filter((user) => {
      if (!q) return true
      return [user.full_name, user.phone_number, user.city, user.id]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    })
  }, [usersQuery.data, search])

  const pageRows = filtered.slice(page * pageSize, page * pageSize + pageSize)
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))

  if (usersQuery.isLoading) return <LoadingState />
  if (usersQuery.error) return <ErrorState message={usersQuery.error.message} />

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle={`${filtered.length} registered profiles`}
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              exportCsv(
                'users.csv',
                filtered.map((user) => ({
                  name: user.full_name,
                  phone: user.phone_number,
                  gender: user.gender,
                  city: user.city,
                  district: user.district,
                  today_steps: user.today_steps,
                  week_steps: user.week_steps,
                  competition_week_id: user.competition_week_id,
                  last_active: user.last_active_at,
                  created: user.created_at,
                  push_token: user.push_token ? 'yes' : 'no',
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
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(0)
            }}
            placeholder="Search name, phone, city, user id"
            className="w-full max-w-md rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-brand"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-navy-950 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Gender</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Today</th>
                <th className="px-4 py-3">Week</th>
                <th className="px-4 py-3">Last sync</th>
                <th className="px-4 py-3">Push</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((user) => (
                <tr key={user.id} className="border-t border-navy-800 hover:bg-navy-950/60">
                  <td className="px-4 py-3 text-white">{user.full_name || '—'}</td>
                  <td className="px-4 py-3">{maskPhone(user.phone_number)}</td>
                  <td className="px-4 py-3">{user.gender || '—'}</td>
                  <td className="px-4 py-3">
                    {user.city}
                    {user.district ? ` · ${user.district}` : ''}
                  </td>
                  <td className="px-4 py-3">{formatNumber(user.today_steps)}</td>
                  <td className="px-4 py-3">{formatNumber(user.week_steps)}</td>
                  <td className="px-4 py-3">{formatDateTime(user.steps_updated_at)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={user.push_token ? 'success' : 'default'}>
                      {user.push_token ? 'yes' : 'no'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/users/${user.id}`} className="text-indigo-brand hover:text-cyan-brand">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-navy-700 px-4 py-3 text-sm text-slate-400">
          <span>
            Page {page + 1} of {totalPages}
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
