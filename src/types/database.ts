export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string
          phone_number: string
          gender: string
          city: string
          district: string
          today_steps: number
          week_steps: number
          competition_week_id: string
          steps_updated_at: string | null
          steps_device_id: string | null
          push_token: string | null
          last_active_at: string | null
          created_at: string
          updated_at: string
          today_date: string
          trust_score: number
        }
        Insert: Record<string, unknown>
        Update: Record<string, unknown>
        Relationships: []
      }
      leaderboard_snapshot: {
        Row: {
          week_id: string
          user_id: string
          total_steps: number
          rank: number
          updated_at: string
        }
        Insert: Record<string, unknown>
        Update: Record<string, unknown>
        Relationships: []
      }
      leaderboard_history: {
        Row: {
          id: string
          user_id: string
          week_id: string
          total_steps: number
          rank: number
          reward_status: Database['public']['Enums']['reward_status']
          created_at: string
        }
        Insert: Record<string, unknown>
        Update: Record<string, unknown>
        Relationships: []
      }
      sessions: {
        Row: {
          id: string
          user_id: string
          start_time: string
          end_time: string | null
          duration: number | null
          total_steps: number | null
          created_at: string
        }
        Insert: Record<string, unknown>
        Update: Record<string, unknown>
        Relationships: []
      }
      daily_step_totals: {
        Row: {
          user_id: string
          day: string
          steps: number
          updated_at: string
        }
        Insert: Record<string, unknown>
        Update: Record<string, unknown>
        Relationships: []
      }
      goals: {
        Row: {
          id: string
          user_id: string
          goal_type: string
          goal_target: number
          is_active: boolean
          created_at: string
        }
        Insert: Record<string, unknown>
        Update: Record<string, unknown>
        Relationships: []
      }
      step_batches: {
        Row: {
          id: string
          user_id: string
          steps_delta: number
          created_at: string
        }
        Insert: Record<string, unknown>
        Update: Record<string, unknown>
        Relationships: []
      }
      anti_cheat_logs: {
        Row: {
          id: string
          user_id: string
          issue_type: string
          severity_score: number
          created_at: string
        }
        Insert: Record<string, unknown>
        Update: Record<string, unknown>
        Relationships: []
      }
      group_members: {
        Row: {
          id: string
          group_id: string
          user_id: string
          role: string
          status: string
          created_at: string
        }
        Insert: Record<string, unknown>
        Update: Record<string, unknown>
        Relationships: []
      }
      groups: {
        Row: {
          id: string
          name: string
          member_count: number
          created_at: string
        }
        Insert: Record<string, unknown>
        Update: Record<string, unknown>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      admin_dashboard_stats: { Args: Record<string, never>; Returns: Json }
      admin_city_leaderboard: {
        Args: { p_week_id?: string }
        Returns: { city: string; total_steps: number; active_users: number }[]
      }
      admin_district_leaderboard: {
        Args: { p_week_id?: string }
        Returns: { city: string; district: string; total_steps: number; active_users: number }[]
      }
      admin_daily_steps_chart: {
        Args: { p_days?: number }
        Returns: { day: string; total_steps: number; active_users: number }[]
      }
      admin_gender_split: {
        Args: { p_week_id?: string }
        Returns: { gender: string; active_users: number }[]
      }
      admin_steps_histogram: {
        Args: { p_week_id?: string }
        Returns: { bucket: string; user_count: number }[]
      }
      admin_sync_health: {
        Args: Record<string, never>
        Returns: {
          user_id: string
          full_name: string
          week_steps: number
          steps_updated_at: string | null
          hours_stale: number
        }[]
      }
      admin_update_reward_status: {
        Args: { p_history_id: string; p_status: Database['public']['Enums']['reward_status'] }
        Returns: undefined
      }
      admin_rebuild_snapshot: { Args: { p_week_id?: string }; Returns: undefined }
      admin_run_weekly_reset: { Args: Record<string, never>; Returns: Json }
      current_competition_week_id: { Args: Record<string, never>; Returns: string }
      is_admin: { Args: Record<string, never>; Returns: boolean }
    }
    Enums: {
      reward_status: 'pending' | 'processing' | 'paid' | 'failed'
    }
    CompositeTypes: Record<string, never>
  }
}
