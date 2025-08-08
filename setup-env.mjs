/**
 * Supabase Environment Setup Helper
 * Run with: node setup-env.mjs
 */
import { promises as fs } from 'fs';
import { createInterface } from 'readline';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const rl = createInterface({
  input: process.stdin,
  output: process.stdout
});

const ENV_FILE = '.env.local';

async function main() {
  console.log('\n🔧 Panze Studio - Supabase Environment Setup\n');
  
  // Check if .env.local already exists
  try {
    await fs.access(ENV_FILE);
    const answer = await question('⚠️ .env.local file already exists. Overwrite? (y/n): ');
    if (answer.toLowerCase() !== 'y') {
      console.log('Setup cancelled.');
      rl.close();
      return;
    }
  } catch (err) {
    // File doesn't exist, which is fine
  }
  
  console.log('\n📋 Please enter your Supabase project details:');
  console.log('(You can find these in your Supabase dashboard under Project Settings > API)\n');
  
  let supabaseUrl = await question('Supabase Project URL: ');
  const supabaseKey = await question('Supabase Anon Key: ');
  
  // Ensure URL has https:// prefix
  if (supabaseUrl && !supabaseUrl.startsWith('https://')) {
    supabaseUrl = `https://${supabaseUrl}`;
    console.log(`\nℹ️ Added https:// prefix to URL: ${supabaseUrl}`);
  }
  
  // Validate URL format
  try {
    new URL(supabaseUrl);
  } catch (e) {
    console.error('\n❌ Invalid URL format. Please enter a valid URL.');
    rl.close();
    return;
  }
  
  // Write to .env.local file
  const envContent = `VITE_SUPABASE_URL=${supabaseUrl}\nVITE_SUPABASE_ANON_KEY=${supabaseKey}\n`;
  
  try {
    await fs.writeFile(ENV_FILE, envContent);
    console.log(`\n✅ Successfully created ${ENV_FILE} file!`);
    
    // Test connection by pinging the domain
    const url = new URL(supabaseUrl);
    console.log(`\n🔍 Testing connection to ${url.hostname}...`);
    
    const pingProcess = process.platform === 'win32' 
      ? spawn('ping', ['-n', '1', url.hostname])
      : spawn('ping', ['-c', '1', url.hostname]);
    
    pingProcess.stdout.on('data', (data) => {
      console.log(data.toString());
    });
    
    pingProcess.on('close', (code) => {
      if (code === 0) {
        console.log(`\n✅ Successfully pinged ${url.hostname}`);
        console.log('\n🚀 You can now start your application with:');
        console.log('npm run dev');
      } else {
        console.error(`\n❌ Could not reach ${url.hostname}`);
        console.log('\n⚠️ Please check that:');
        console.log('1. Your Supabase URL is correct');
        console.log('2. Your internet connection is working');
        console.log('3. The Supabase project is active');
      }
      rl.close();
    });
  } catch (err) {
    console.error(`\n❌ Error creating ${ENV_FILE} file:`, err.message);
    rl.close();
  }
}

function question(query) {
  return new Promise((resolve) => {
    rl.question(query, (answer) => {
      resolve(answer);
    });
  });
}

main(); 

/**
 * SUPABASE SETUP INSTRUCTIONS
 * 
 * This file contains instructions on how to set up your Supabase project
 * to fix the NULL value issues in user profiles.
 * 
 * Follow these steps in the Supabase dashboard:
 * 
 * 1. Go to your Supabase project dashboard
 * 2. Navigate to the SQL Editor
 * 3. Create a new query
 * 4. Copy and paste the SQL code below
 * 5. Run the query
 * 
 * This will:
 * - Update your users table to set default empty strings
 * - Fix the trigger function to properly handle user metadata
 * - Migrate existing users to prevent NULL values
 */

const setupSQL = `
-- Update users table to set default empty strings
ALTER TABLE public.users 
  ALTER COLUMN full_name SET DEFAULT '',
  ALTER COLUMN avatar_url SET DEFAULT '',
  ALTER COLUMN phone SET DEFAULT '',
  ALTER COLUMN company SET DEFAULT '',
  ALTER COLUMN position SET DEFAULT '',
  ALTER COLUMN address SET DEFAULT '';

-- Update existing NULL values to empty strings
UPDATE public.users
SET 
  full_name = COALESCE(full_name, ''),
  avatar_url = COALESCE(avatar_url, ''),
  phone = COALESCE(phone, ''),
  company = COALESCE(company, ''),
  position = COALESCE(position, ''),
  address = COALESCE(address, '');

-- Update the trigger function to properly handle metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert new row into public.users
  -- with data from auth.users
  INSERT INTO public.users (
    id, 
    email, 
    full_name, 
    avatar_url, 
    phone, 
    company, 
    position, 
    address
  )
  VALUES (
    NEW.id, 
    NEW.email, 
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'company', ''),
    COALESCE(NEW.raw_user_meta_data->>'position', ''),
    COALESCE(NEW.raw_user_meta_data->>'address', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Make sure the trigger exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Ensure proper RLS policies exist
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Check if policies exist and create them if they don't
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM pg_policies 
    WHERE tablename = 'users' 
    AND policyname = 'Users can view their own profile'
  ) THEN
    CREATE POLICY "Users can view their own profile" 
      ON users 
      FOR SELECT 
      USING (auth.uid() = id);
  END IF;
  
  IF NOT EXISTS (
    SELECT FROM pg_policies 
    WHERE tablename = 'users' 
    AND policyname = 'Users can update their own profile'
  ) THEN
    CREATE POLICY "Users can update their own profile" 
      ON users 
      FOR UPDATE 
      USING (auth.uid() = id);
  END IF;
  
  IF NOT EXISTS (
    SELECT FROM pg_policies 
    WHERE tablename = 'users' 
    AND policyname = 'Users can insert their own profile'
  ) THEN
    CREATE POLICY "Users can insert their own profile" 
      ON users 
      FOR INSERT 
      WITH CHECK (auth.uid() = id);
  END IF;
END
$$;

-- Ensure updated_at column is automatically updated
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at if it doesn't exist
DROP TRIGGER IF EXISTS set_updated_at ON users;
CREATE TRIGGER set_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Grant necessary permissions
GRANT ALL ON public.users TO authenticated;
GRANT ALL ON public.users TO service_role;
`;

console.log("SQL Setup Script:");
console.log(setupSQL);

// Instructions for applying the SQL
console.log("\n\n=== INSTRUCTIONS ===");
console.log("1. Copy the SQL code above");
console.log("2. Go to your Supabase dashboard");
console.log("3. Navigate to SQL Editor");
console.log("4. Create a new query");
console.log("5. Paste the SQL code");
console.log("6. Run the query");
console.log("7. Test your application");
console.log("\nThis will fix the NULL value issues in your user profiles.");

export default setupSQL; 