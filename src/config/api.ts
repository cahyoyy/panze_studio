import { supabase } from "@/supabaseClient";

export const API_CONFIG = {
  getHeaders: () => {
    const token = localStorage.getItem('sb-token');
    return {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    };
  }
};

export const getApiUrl = (endpoint: string) => {
  // This function would normally construct a full API URL
  // But since we're using Supabase directly, we'll just return the endpoint
  return endpoint;
};

// Helper function to get data from Supabase
export async function fetchFromSupabase(table: string, options: any = {}) {
  let query = supabase.from(table).select(options.select || '*');
  
  if (options.where) {
    for (const [column, value] of Object.entries(options.where)) {
      query = query.eq(column, value);
    }
  }
  
  if (options.order) {
    query = query.order(options.order.column, { ascending: options.order.ascending });
  }
  
  if (options.limit) {
    query = query.limit(options.limit);
  }
  
  const { data, error } = await query;
  
  if (error) {
    throw new Error(`Error fetching from ${table}: ${error.message}`);
  }
  
  return data;
} 