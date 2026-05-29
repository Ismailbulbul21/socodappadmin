import { useAuth } from '../lib/auth'
import { PROJECT_REF } from '../lib/supabase'
import { Badge, Card, PageHeader } from '../components/ui'

export function SettingsPage() {
  const { user } = useAuth()

  return (
    <div>
      <PageHeader title="Settings" subtitle="Admin profile and environment" />
      <Card className="p-4">
        <dl className="space-y-4 text-sm">
          <div>
            <dt className="text-slate-500">Signed in as</dt>
            <dd className="mt-1 text-white">{user?.email}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Environment</dt>
            <dd className="mt-1">
              <Badge tone="cyan">{import.meta.env.VITE_APP_ENV || 'development'}</Badge>
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Supabase project ref</dt>
            <dd className="mt-1 font-mono text-cyan-brand">{PROJECT_REF}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Supabase URL</dt>
            <dd className="mt-1 font-mono text-xs text-slate-300">{import.meta.env.VITE_SUPABASE_URL}</dd>
          </div>
        </dl>
      </Card>
    </div>
  )
}
