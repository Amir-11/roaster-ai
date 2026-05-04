export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      decisions: {
        Row: {
          condition: string | null
          created_at: string
          decision_label: string
          diagnosis: string | null
          domain: string
          fatal_flaw: string | null
          full_transcript: Json
          id: string
          mode: string
          one_thing_to_change: string | null
          outcome: string | null
          sharpness_score: number
          user_id: string
          verdict: Database["public"]["Enums"]["verdict_type"]
          verdict_reason: string | null
          weak_points: Json
        }
        Insert: {
          condition?: string | null
          created_at?: string
          decision_label: string
          diagnosis?: string | null
          domain?: string
          fatal_flaw?: string | null
          full_transcript?: Json
          id?: string
          mode?: string
          one_thing_to_change?: string | null
          outcome?: string | null
          sharpness_score?: number
          user_id: string
          verdict: Database["public"]["Enums"]["verdict_type"]
          verdict_reason?: string | null
          weak_points?: Json
        }
        Update: {
          condition?: string | null
          created_at?: string
          decision_label?: string
          diagnosis?: string | null
          domain?: string
          fatal_flaw?: string | null
          full_transcript?: Json
          id?: string
          mode?: string
          one_thing_to_change?: string | null
          outcome?: string | null
          sharpness_score?: number
          user_id?: string
          verdict?: Database["public"]["Enums"]["verdict_type"]
          verdict_reason?: string | null
          weak_points?: Json
        }
        Relationships: []
      }
      profiles: {
        Row: {
          about_me: string | null
          avatar_url: string | null
          avg_sharpness: number
          created_at: string
          default_domain: string
          display_name: string | null
          email: string | null
          id: string
          language: string
          monthly_postmortems: number
          monthly_reset_at: string
          monthly_roasts: number
          strict_mode: boolean
          tier: Database["public"]["Enums"]["user_tier"]
          tone: string
          total_roasts: number
          updated_at: string
        }
        Insert: {
          about_me?: string | null
          avatar_url?: string | null
          avg_sharpness?: number
          created_at?: string
          default_domain?: string
          display_name?: string | null
          email?: string | null
          id: string
          language?: string
          monthly_postmortems?: number
          monthly_reset_at?: string
          monthly_roasts?: number
          strict_mode?: boolean
          tier?: Database["public"]["Enums"]["user_tier"]
          tone?: string
          total_roasts?: number
          updated_at?: string
        }
        Update: {
          about_me?: string | null
          avatar_url?: string | null
          avg_sharpness?: number
          created_at?: string
          default_domain?: string
          display_name?: string | null
          email?: string | null
          id?: string
          language?: string
          monthly_postmortems?: number
          monthly_reset_at?: string
          monthly_roasts?: number
          strict_mode?: boolean
          tier?: Database["public"]["Enums"]["user_tier"]
          tone?: string
          total_roasts?: number
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      total_decisions_count: { Args: never; Returns: number }
    }
    Enums: {
      user_tier: "free" | "pro"
      verdict_type: "GO" | "NO-GO"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      user_tier: ["free", "pro"],
      verdict_type: ["GO", "NO-GO"],
    },
  },
} as const
