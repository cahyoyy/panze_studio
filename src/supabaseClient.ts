// src/supabaseClient.ts
import { createClient, SupabaseClient } from '@supabase/supabase-js'

// Get the environment variables from Vite
let supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Ensure URL has https:// prefix
if (supabaseUrl && !supabaseUrl.startsWith('https://')) {
  supabaseUrl = `https://${supabaseUrl}`;
  console.log('Added https:// prefix to Supabase URL:', supabaseUrl);
}

// Enhanced validation with better error messages
if (!supabaseUrl) {
  console.error("❌ VITE_SUPABASE_URL not found in environment variables.");
  throw new Error("VITE_SUPABASE_URL not found. Make sure to create a .env.local file with VITE_SUPABASE_URL=https://your-project-id.supabase.co");
}

if (!supabaseKey) {
  console.error("❌ VITE_SUPABASE_ANON_KEY not found in environment variables.");
  throw new Error("VITE_SUPABASE_ANON_KEY not found. Make sure to create a .env.local file with your anon key from the Supabase dashboard.");
}

console.log('🔌 Initializing Supabase client with URL:', supabaseUrl);

// Initialize the Supabase client
export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  }
});