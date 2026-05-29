import { supabase } from './supabase'
import { buildDailyRankMap, somaliaTodayId } from './utils'
import type { LeaderboardRow } from '../types/app'

type ProfileForLeaderboard = {
  id: string
  full_name: string
  phone_number: string
  city: string
  district: string
  today_steps: number
  today_date: string
  week_steps: number
  competition_week_id: string
  steps_updated_at: string | null
  steps_device_id: string | null
}

export async function fetchLeaderboardRows(weekId: string, today = somaliaTodayId()) {
  const [{ data: snapshots, error: snapshotError }, { data: profiles, error: profileError }] =
    await Promise.all([
      supabase
        .from('leaderboard_snapshot')
        .select('week_id, user_id, rank, total_steps, updated_at')
        .eq('week_id', weekId)
        .order('rank', { ascending: true }),
      supabase
        .from('profiles')
        .select(
          'id, full_name, phone_number, city, district, today_steps, today_date, week_steps, competition_week_id, steps_updated_at, steps_device_id',
        )
        .order('full_name', { ascending: true }),
    ])

  if (snapshotError) throw snapshotError
  if (profileError) throw profileError

  const snapshotMap = new Map((snapshots ?? []).map((row) => [row.user_id, row]))
  const dailyRankMap = buildDailyRankMap(profiles ?? [], today)

  return (profiles ?? []).map((profile) => {
    const snapshot = snapshotMap.get(profile.id)
    const inCurrentWeek = profile.competition_week_id === weekId

    return {
      week_id: weekId,
      user_id: profile.id,
      rank: snapshot?.rank ?? 0,
      daily_rank: dailyRankMap.get(profile.id) ?? null,
      total_steps: snapshot?.total_steps ?? (inCurrentWeek ? profile.week_steps : 0),
      updated_at: snapshot?.updated_at ?? profile.steps_updated_at ?? '',
      profiles: profile as ProfileForLeaderboard,
    }
  }) as LeaderboardRow[]
}

export function leaderboardRowToCsv(row: LeaderboardRow) {
  return {
    weekly_rank: row.rank > 0 ? row.rank : '',
    daily_rank: row.daily_rank ?? '',
    name: row.profiles?.full_name,
    phone: row.profiles?.phone_number,
    city: row.profiles?.city,
    district: row.profiles?.district,
    weekly_steps: row.total_steps,
    today_steps: row.profiles?.today_steps ?? 0,
    last_sync: row.profiles?.steps_updated_at,
    device: row.profiles?.steps_device_id,
    user_id: row.user_id,
  }
}
