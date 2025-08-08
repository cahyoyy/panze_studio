import { supabase } from '@/supabaseClient';

/**
 * Utility function to test Supabase connection
 * Logs detailed information to help troubleshoot connection issues
 */
export async function verifySupabaseConnection() {
  console.group('🔍 Supabase Connection Test');
  
  try {
    // Test connection by running a simple service status query instead of dummy table
    const startTime = performance.now();
    const { data, error } = await supabase.rpc('get_service_status').maybeSingle();
    const endTime = performance.now();
    
    if (error) {
      // Try a simpler approach - just check if we can access the auth API
      const { data: authData, error: authError } = await supabase.auth.getSession();
      
      if (authError) {
        console.error('❌ Failed to connect to Supabase:', authError.message);
        console.error('Error details:', authError);
        return false;
      } else {
        console.log('✅ Successfully connected to Supabase (verified via auth API)');
        console.log(`⏱️ Connection time: ${(endTime - startTime).toFixed(2)}ms`);
        return true;
      }
    } else {
      console.log('✅ Successfully connected to Supabase');
      console.log(`⏱️ Connection time: ${(endTime - startTime).toFixed(2)}ms`);
      return true;
    }
  } catch (err) {
    console.error('❌ Failed to connect to Supabase:', err);
    
    // Try to get more information about what went wrong
    try {
      // Mengakses URL dari environment variable daripada dari instance supabase
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
      if (supabaseUrl) {
        const url = new URL(supabaseUrl);
        
        // Check if the domain is resolvable
        console.log(`🌐 Testing domain resolution for: ${url.hostname}`);
        
        fetch(`https://${url.hostname}/`, { 
          method: 'HEAD',
          mode: 'no-cors'
        })
        .then(() => {
          console.log(`✅ Domain ${url.hostname} is reachable`);
        })
        .catch(e => {
          console.error(`❌ Domain ${url.hostname} is NOT reachable:`, e.message);
          console.log('⚠️ Please check your VITE_SUPABASE_URL in .env.local file');
        });
      } else {
        console.error('❌ VITE_SUPABASE_URL is not defined in environment variables');
      }
    } catch (parseErr) {
      console.error('❌ Invalid Supabase URL format:', parseErr);
    }
    
    return false;
  } finally {
    console.groupEnd();
  }
} 