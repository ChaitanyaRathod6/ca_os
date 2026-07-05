import { createClient } from '@supabase/supabase-js';

const SB_URL = 'https://mmmhupmfeanexgseexbe.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1tbWh1cG1mZWFuZXhnc2VleGJlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MjQxMDExMiwiZXhwIjoyMDk3OTg2MTEyfQ.0zG0MBKB9RrmuMWGYMWNtNjYFKUSeJw4640mzpZ3dpw';

const supabase = createClient(SB_URL, SB_KEY, { auth: { autoRefreshToken: false, persistSession: false } });

async function query(sql) {
  console.log(`Executing: ${sql}`);
  const { data, error } = await supabase.rpc('__execute_sql', { query: sql });
  if (error) {
    console.error('Error:', error);
    // try the other one
    const { data: data2, error: error2 } = await supabase.rpc('exec_sql', { query: sql });
    if (error2) {
      console.error('exec_sql Error:', error2);
      return null;
    }
    return data2;
  }
  return data;
}

async function main() {
  console.log('=== Fetching Clients ===');
  const { data: clients, error: clientErr } = await supabase.from('clients').select('*').limit(5);
  if (clientErr) {
    console.error('Error fetching clients:', clientErr);
  } else {
    console.log('Clients count:', clients?.length);
    console.log('Sample clients:', JSON.stringify(clients, null, 2));
  }

  console.log('\n=== Fetching Audit Log ===');
  const { data: logs, error: logErr } = await supabase.from('audit_log').select('*').limit(5);
  if (logErr) {
    console.error('Error fetching audit log:', logErr);
  } else {
    console.log('Audit log count:', logs?.length);
    console.log('Sample audit logs:', JSON.stringify(logs, null, 2));
  }
}

main().catch(console.error);
