import { createClient } from '@supabase/supabase-js';

const SB_URL = 'https://mmmhupmfeanexgseexbe.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1tbWh1cG1mZWFuZXhnc2VleGJlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MjQxMDExMiwiZXhwIjoyMDk3OTg2MTEyfQ.0zG0MBKB9RrmuMWGYMWNtNjYFKUSeJw4640mzpZ3dpw';

const supabase = createClient(SB_URL, SB_KEY, { auth: { autoRefreshToken: false, persistSession: false } });

async function main() {
  // Check clients table id column type and a few IDs
  console.log('=== CLIENTS — first 5 rows (id, firm_name) ===');
  const { data: clients } = await supabase.from('clients').select('id,firm_name').limit(5);
  if (clients) clients.forEach(c => console.log(`  id=${c.id} (type=${typeof c.id}), name="${c.firm_name}"`));

  // Check documents FK resolve manually
  console.log('\n=== DOCUMENTS — first 3 rows with FK resolve ===');
  const { data: docs } = await supabase.from('documents').select('id,client_id,name,status').limit(3);
  if (docs && clients) {
    const map = {};
    clients.forEach(c => { map[c.id] = c.firm_name || ''; });
    docs.forEach(d => {
      const resolved = map[d.client_id] || 'NOT FOUND';
      console.log(`  doc: ${d.id.slice(0,8)}... | client_id=${d.client_id?.slice(0,8) || 'NULL'}... | resolved="${resolved}" | name="${d.name}" | status="${d.status}"`);
      if (resolved === 'NOT FOUND') console.log('    *** FK RESOLVE FAILED - client_id not found in clients table! ***');
    });
  }

  // Also check: are there more client IDs than the 5 we fetched?
  const { data: fullClients } = await supabase.from('clients').select('id,firm_name');
  if (fullClients) {
    const ids = new Set(fullClients.map(c => c.id));
    const { data: allDocs } = await supabase.from('documents').select('client_id');
    const missing = new Set();
    allDocs.forEach(d => { if (d.client_id && !ids.has(d.client_id)) missing.add(d.client_id); });
    if (missing.size > 0) {
      console.log(`\n*** WARNING: ${missing.size} client_ids in documents have NO matching client! ***`);
      console.log('  Missing IDs:', [...missing].slice(0, 5).map(id => id.slice(0,16) + '...'));
    } else {
      console.log('\nAll document client_ids have matching clients. FK resolve should work.');
    }
  }

  console.log('\nDone.');
}

main().catch(console.error);