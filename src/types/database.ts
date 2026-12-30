// Matches the output of `supabase gen types typescript` for supabase/migrations.
// Regenerate once the Supabase CLI is linked: npm run db:types

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  __InternalSupabase: { PostgrestVersion: "13" }
  public: {
    Tables: {
      businesses: {
        Row: {
          id: string
          owner_id: string
          name: string
          phone: string | null
          logo_url: string | null
          currency: string
          language: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          owner_id?: string
          name: string
          phone?: string | null
          logo_url?: string | null
          currency?: string
          language?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          name?: string
          phone?: string | null
          logo_url?: string | null
          currency?: string
          language?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      workers: {
        Row: {
          id: string
          business_id: string
          full_name: string
          phone: string | null
          category: string
          wage_type: string
          wage_rate: number
          overtime_rate: number
          joining_date: string | null
          address: string | null
          photo_url: string | null
          notes: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          business_id: string
          full_name: string
          phone?: string | null
          category?: string
          wage_type?: string
          wage_rate: number
          overtime_rate?: number
          joining_date?: string | null
          address?: string | null
          photo_url?: string | null
          notes?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          business_id?: string
          full_name?: string
          phone?: string | null
          category?: string
          wage_type?: string
          wage_rate?: number
          overtime_rate?: number
          joining_date?: string | null
          address?: string | null
          photo_url?: string | null
          notes?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workers_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          id: string
          business_id: string
          name: string
          location: string | null
          client_name: string | null
          start_date: string | null
          end_date: string | null
          status: string
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          business_id: string
          name: string
          location?: string | null
          client_name?: string | null
          start_date?: string | null
          end_date?: string | null
          status?: string
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          business_id?: string
          name?: string
          location?: string | null
          client_name?: string | null
          start_date?: string | null
          end_date?: string | null
          status?: string
          notes?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      project_workers: {
        Row: {
          id: string
          business_id: string
          project_id: string
          worker_id: string
          assigned_at: string
          is_active: boolean
        }
        Insert: {
          id?: string
          business_id: string
          project_id: string
          worker_id: string
          assigned_at?: string
          is_active?: boolean
        }
        Update: {
          id?: string
          business_id?: string
          project_id?: string
          worker_id?: string
          assigned_at?: string
          is_active?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "project_workers_project_id_business_id_fkey"
            columns: ["project_id", "business_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "business_id"]
          },
          {
            foreignKeyName: "project_workers_worker_id_business_id_fkey"
            columns: ["worker_id", "business_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id", "business_id"]
          },
        ]
      }
      attendance: {
        Row: {
          id: string
          business_id: string
          worker_id: string
          project_id: string | null
          attendance_date: string
          status: string
          day_fraction: number
          applied_wage_rate: number
          overtime_hours: number
          applied_overtime_rate: number
          regular_amount: number | null
          overtime_amount: number | null
          total_amount: number | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          business_id: string
          worker_id: string
          project_id?: string | null
          attendance_date: string
          status: string
          day_fraction: number
          applied_wage_rate?: number
          overtime_hours?: number
          applied_overtime_rate?: number
          regular_amount?: never
          overtime_amount?: never
          total_amount?: never
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          business_id?: string
          worker_id?: string
          project_id?: string | null
          attendance_date?: string
          status?: string
          day_fraction?: number
          applied_wage_rate?: number
          overtime_hours?: number
          applied_overtime_rate?: number
          regular_amount?: never
          overtime_amount?: never
          total_amount?: never
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_project_id_business_id_fkey"
            columns: ["project_id", "business_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "business_id"]
          },
          {
            foreignKeyName: "attendance_worker_id_business_id_fkey"
            columns: ["worker_id", "business_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id", "business_id"]
          },
        ]
      }
      payments: {
        Row: {
          id: string
          business_id: string
          worker_id: string
          settlement_id: string | null
          payment_date: string
          amount: number
          payment_type: string
          payment_method: string
          transaction_reference: string | null
          notes: string | null
          cancelled_at: string | null
          cancellation_reason: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          business_id: string
          worker_id: string
          settlement_id?: string | null
          payment_date?: string
          amount: number
          payment_type: string
          payment_method?: string
          transaction_reference?: string | null
          notes?: string | null
          cancelled_at?: string | null
          cancellation_reason?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          business_id?: string
          worker_id?: string
          settlement_id?: string | null
          payment_date?: string
          amount?: number
          payment_type?: string
          payment_method?: string
          transaction_reference?: string | null
          notes?: string | null
          cancelled_at?: string | null
          cancellation_reason?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_settlement_id_business_id_worker_id_fkey"
            columns: ["settlement_id", "business_id", "worker_id"]
            isOneToOne: false
            referencedRelation: "settlements"
            referencedColumns: ["id", "business_id", "worker_id"]
          },
          {
            foreignKeyName: "payments_worker_id_business_id_fkey"
            columns: ["worker_id", "business_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id", "business_id"]
          },
        ]
      }
      settlements: {
        Row: {
          id: string
          business_id: string
          worker_id: string
          period_start: string
          period_end: string
          regular_amount: number
          overtime_amount: number
          gross_amount: number
          prior_balance: number
          amount_due: number
          status: string
          receipt_number: string
          created_at: string
        }
        Insert: {
          id?: string
          business_id: string
          worker_id: string
          period_start: string
          period_end: string
          regular_amount?: number
          overtime_amount?: number
          gross_amount?: number
          prior_balance?: number
          amount_due?: number
          status?: string
          receipt_number: string
          created_at?: string
        }
        Update: {
          id?: string
          business_id?: string
          worker_id?: string
          period_start?: string
          period_end?: string
          regular_amount?: number
          overtime_amount?: number
          gross_amount?: number
          prior_balance?: number
          amount_due?: number
          status?: string
          receipt_number?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "settlements_worker_id_business_id_fkey"
            columns: ["worker_id", "business_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id", "business_id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          id: string
          business_id: string
          actor_id: string | null
          table_name: string
          record_id: string
          action: string
          old_data: Json | null
          new_data: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          business_id: string
          actor_id?: string | null
          table_name: string
          record_id: string
          action: string
          old_data?: Json | null
          new_data?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          business_id?: string
          actor_id?: string | null
          table_name?: string
          record_id?: string
          action?: string
          old_data?: Json | null
          new_data?: Json | null
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

type PublicTables = Database["public"]["Tables"]
export type Tables<T extends keyof PublicTables> = PublicTables[T]["Row"]
export type TablesInsert<T extends keyof PublicTables> = PublicTables[T]["Insert"]
export type TablesUpdate<T extends keyof PublicTables> = PublicTables[T]["Update"]
