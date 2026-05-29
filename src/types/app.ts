export type DashboardStats = {
  current_week_id: string
  total_users: number
  active_walkers: number
  total_week_steps: number
  avg_steps_active: number
  steps_synced_today: number
  last_snapshot_refresh: string | null
  snapshot_rows: number
  pending_rewards: number
  groups_count: number
  messages_today: number
  pending_join_requests: number
  legacy_step_batches: number
  dau: number
  wau: number
}

export type LeaderboardRow = {
  week_id: string
  user_id: string
  rank: number
  daily_rank: number | null
  total_steps: number
  updated_at: string
  profiles: {
    full_name: string
    city: string
    district: string
    today_steps: number
    today_date: string
    steps_updated_at: string | null
    steps_device_id: string | null
    phone_number: string
  } | null
}

export type ProfileRow = {
  id: string
  full_name: string
  phone_number: string
  gender: string
  city: string
  district: string
  today_steps: number
  week_steps: number
  competition_week_id: string
  last_active_at: string | null
  created_at: string
  steps_device_id: string | null
  push_token: string | null
  steps_updated_at: string | null
}
