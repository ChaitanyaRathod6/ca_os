import { createClient } from '@supabase/supabase-js';

const SB_URL = 'https://mmmhupmfeanexgseexbe.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1tbWh1cG1mZWFuZXhnc2VleGJlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MjQxMDExMiwiZXhwIjoyMDk3OTg2MTEyfQ.0zG0MBKB9RrmuMWGYMWNtNjYFKUSeJw4640mzpZ3dpw';

const supabase = createClient(SB_URL, SB_KEY, { auth: { autoRefreshToken: false, persistSession: false } });

async function main() {
  console.log('=== 1. DOCUMENTS table row count ===');
  const { count: docCount, error: e1 } = await supabase.from('documents').select('*', { count: 'exact', head: true });
  if (e1) { console.error('Error (may be RLS):', e1.message); } else { console.log('Row count:', docCount); }

  console.log('\n=== 2. DOCUMENTS table — first 3 rows (all columns) ===');
  const { data: docRows, error: e2 } = await supabase.from('documents').select('*').limit(3);
  if (e2) {
    console.error('Error:', e2.message);
  } else if (!docRows || docRows.length === 0) {
    console.log('EMPTY — no rows in documents table');
  } else {
    docRows.forEach((row, i) => {
      console.log(`\nRow ${i + 1}:`, JSON.stringify(row, null, 2));
      console.log('  Column names:', Object.keys(row).join(', '));
    });
  }

  console.log('\n=== 3. DOCUMENT_CHASE_LOG table — first 3 rows ===');
  const { data: dclRows, error: e3 } = await supabase.from('document_chase_log').select('*').limit(3);
  if (e3) {
    console.error('Error:', e3.message);
  } else if (!dclRows || dclRows.length === 0) {
    console.log('EMPTY');
  } else {
    dclRows.forEach((row, i) => {
      console.log(`\nRow ${i + 1}:`, JSON.stringify(row, null, 2));
      console.log('  Column names:', Object.keys(row).join(', '));
    });
  }

  console.log('\n=== 4. What isSupabaseRow() would return for each table ===');
  if (docRows && docRows.length) {
    const first = docRows[0];
    console.log('documents row has requested_date?', 'requested_date' in first);
    console.log('documents row has client_id?', 'client_id' in first);
    console.log('documents row has name?', 'name' in first);
    console.log('documents row has status?', 'status' in first);
    console.log('documents row has firm_name?', 'firm_name' in first);
    console.log('isSupabaseRow ->', ('firm_name' in first) || ('client_id' in first) || ('due_date' in first) || ('notice_date' in first) || ('requested_date' in first));
  }

  if (dclRows && dclRows.length) {
    const first = dclRows[0];
    console.log('document_chase_log row has client_id?', 'client_id' in first);
    console.log('document_chase_log row has doc_type?', 'doc_type' in first);
    console.log('document_chase_log row has status?', 'status' in first);
  }

  // Clean up
  console.log('\nDone.');
}

main().catch(console.error);