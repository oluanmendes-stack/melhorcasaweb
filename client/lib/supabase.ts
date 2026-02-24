import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase configuration. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY environment variables.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          username: string;
          password: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          username: string;
          password: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          username?: string;
          password?: string;
          updated_at?: string;
        };
      };
      liked_properties: {
        Row: {
          id: string;
          user_id: string;
          property_data: Record<string, any>;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          property_data: Record<string, any>;
          created_at?: string;
        };
        Update: {
          property_data?: Record<string, any>;
        };
      };
      disliked_properties: {
        Row: {
          id: string;
          user_id: string;
          property_data: Record<string, any>;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          property_data: Record<string, any>;
          created_at?: string;
        };
        Update: {
          property_data?: Record<string, any>;
        };
      };
      invites: {
        Row: {
          id: string;
          to_user_id: string;
          from_user_id: string;
          from_username: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          to_user_id: string;
          from_user_id: string;
          from_username: string;
          created_at?: string;
        };
      };
      roommates: {
        Row: {
          id: string;
          user_a_id: string;
          user_b_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_a_id: string;
          user_b_id: string;
          created_at?: string;
        };
      };
      matches: {
        Row: {
          id: string;
          user_a_id: string;
          user_b_id: string;
          property_data: Record<string, any>;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_a_id: string;
          user_b_id: string;
          property_data: Record<string, any>;
          created_at?: string;
        };
      };
    };
  };
};
