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
      workspaces: {
        Row: {
          id: string
          name: string
          owner_id: string
          created_at: string
          is_active: boolean
        }
        Insert: {
          id?: string
          name: string
          owner_id: string
          created_at?: string
          is_active?: boolean
        }
        Update: {
          id?: string
          name?: string
          owner_id?: string
          created_at?: string
          is_active?: boolean
        }
        Relationships: []
      }
      users: {
        Row: {
          id: string
          email: string
          workspace_id: string
          role: 'admin' | 'agent'
          created_at: string
          full_name: string | null
          avatar_url: string | null
        }
        Insert: {
          id: string
          email: string
          workspace_id: string
          role?: 'admin' | 'agent'
          created_at?: string
          full_name?: string | null
          avatar_url?: string | null
        }
        Update: {
          id?: string
          email?: string
          workspace_id?: string
          role?: 'admin' | 'agent'
          created_at?: string
          full_name?: string | null
          avatar_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'users_workspace_id_fkey'
            columns: ['workspace_id']
            referencedRelation: 'workspaces'
            referencedColumns: ['id']
          }
        ]
      }
      channels: {
        Row: {
          id: string
          workspace_id: string
          type: 'whatsapp' | 'instagram'
          name: string
          credentials: Json
          status: 'active' | 'inactive' | 'connecting'
          created_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          type: 'whatsapp' | 'instagram'
          name: string
          credentials?: Json
          status?: 'active' | 'inactive' | 'connecting'
          created_at?: string
        }
        Update: {
          id?: string
          workspace_id?: string
          type?: 'whatsapp' | 'instagram'
          name?: string
          credentials?: Json
          status?: 'active' | 'inactive' | 'connecting'
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'channels_workspace_id_fkey'
            columns: ['workspace_id']
            referencedRelation: 'workspaces'
            referencedColumns: ['id']
          }
        ]
      }
      pipeline_stages: {
        Row: {
          id: string
          workspace_id: string
          name: string
          order: number
          color: string | null
          created_at: string
          type: string | null
        }
        Insert: {
          id?: string
          workspace_id: string
          name: string
          order: number
          color?: string | null
          created_at?: string
          type?: string | null
        }
        Update: {
          id?: string
          workspace_id?: string
          name?: string
          order?: number
          color?: string | null
          created_at?: string
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'pipeline_stages_workspace_id_fkey'
            columns: ['workspace_id']
            referencedRelation: 'workspaces'
            referencedColumns: ['id']
          }
        ]
      }
      contacts: {
        Row: {
          id: string
          workspace_id: string
          name: string
          phone: string | null
          instagram_username: string | null
          channel_origin: 'whatsapp' | 'instagram' | null
          pipeline_stage_id: string | null
          created_at: string
          external_id: string | null
          deal_value: number | null
          email: string | null
          product: string | null
          source: string | null
        }
        Insert: {
          id?: string
          workspace_id: string
          name: string
          phone?: string | null
          instagram_username?: string | null
          channel_origin?: 'whatsapp' | 'instagram' | null
          pipeline_stage_id?: string | null
          created_at?: string
          external_id?: string | null
          deal_value?: number | null
          email?: string | null
          product?: string | null
          source?: string | null
        }
        Update: {
          id?: string
          workspace_id?: string
          name?: string
          phone?: string | null
          instagram_username?: string | null
          channel_origin?: 'whatsapp' | 'instagram' | null
          pipeline_stage_id?: string | null
          created_at?: string
          external_id?: string | null
          deal_value?: number | null
          email?: string | null
          product?: string | null
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'contacts_workspace_id_fkey'
            columns: ['workspace_id']
            referencedRelation: 'workspaces'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'contacts_pipeline_stage_id_fkey'
            columns: ['pipeline_stage_id']
            referencedRelation: 'pipeline_stages'
            referencedColumns: ['id']
          }
        ]
      }
      conversations: {
        Row: {
          id: string
          contact_id: string
          workspace_id: string
          channel_id: string
          status: 'open' | 'closed'
          assigned_to: string | null
          created_at: string
          last_message_at: string | null
        }
        Insert: {
          id?: string
          contact_id: string
          workspace_id: string
          channel_id: string
          status?: 'open' | 'closed'
          assigned_to?: string | null
          created_at?: string
          last_message_at?: string | null
        }
        Update: {
          id?: string
          contact_id?: string
          workspace_id?: string
          channel_id?: string
          status?: 'open' | 'closed'
          assigned_to?: string | null
          created_at?: string
          last_message_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'conversations_workspace_id_fkey'
            columns: ['workspace_id']
            referencedRelation: 'workspaces'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'conversations_contact_id_fkey'
            columns: ['contact_id']
            referencedRelation: 'contacts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'conversations_channel_id_fkey'
            columns: ['channel_id']
            referencedRelation: 'channels'
            referencedColumns: ['id']
          }
        ]
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          role: 'user' | 'agent'
          content: string
          media_url: string | null
          media_type: string | null
          created_at: string
          external_id: string | null
        }
        Insert: {
          id?: string
          conversation_id: string
          role: 'user' | 'agent'
          content: string
          media_url?: string | null
          media_type?: string | null
          created_at?: string
          external_id?: string | null
        }
        Update: {
          id?: string
          conversation_id?: string
          role?: 'user' | 'agent'
          content?: string
          media_url?: string | null
          media_type?: string | null
          created_at?: string
          external_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'messages_conversation_id_fkey'
            columns: ['conversation_id']
            referencedRelation: 'conversations'
            referencedColumns: ['id']
          }
        ]
      }
      notes: {
        Row: {
          id: string
          contact_id: string
          workspace_id: string
          author_id: string
          content: string
          created_at: string
        }
        Insert: {
          id?: string
          contact_id: string
          workspace_id: string
          author_id: string
          content: string
          created_at?: string
        }
        Update: {
          id?: string
          contact_id?: string
          workspace_id?: string
          author_id?: string
          content?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'notes_contact_id_fkey'
            columns: ['contact_id']
            referencedRelation: 'contacts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'notes_workspace_id_fkey'
            columns: ['workspace_id']
            referencedRelation: 'workspaces'
            referencedColumns: ['id']
          }
        ]
      }
      activity_logs: {
        Row: {
          id: string
          workspace_id: string
          contact_id: string
          user_id: string | null
          type: string
          description: string
          metadata: Record<string, unknown> | null
          created_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          contact_id: string
          user_id?: string | null
          type: string
          description: string
          metadata?: Record<string, unknown> | null
          created_at?: string
        }
        Update: {
          id?: string
          workspace_id?: string
          contact_id?: string
          user_id?: string | null
          type?: string
          description?: string
          metadata?: Record<string, unknown> | null
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row']

export type Workspace = Tables<'workspaces'>
export type User = Tables<'users'>
export type Channel = Tables<'channels'>
export type PipelineStage = Tables<'pipeline_stages'>
export type Contact = Tables<'contacts'>
export type Conversation = Tables<'conversations'>
export type Message = Tables<'messages'>
export type Note = Tables<'notes'>
