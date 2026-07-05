import { createClient } from '@supabase/supabase-js';

const SB_URL = 'https://mmmhupmfeanexgseexbe.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1tbWh1cG1mZWFuZXhnc2VleGJlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MjQxMDExMiwiZXhwIjoyMDk3OTg2MTEyfQ.0zG0MBKB9RrmuMWGYMWNtNjYFKUSeJw4640mzpZ3dpw';

const supabase = createClient(SB_URL, SB_KEY, { auth: { autoRefreshToken: false, persistSession: false } });

async function run() {
  // Let's find a valid user ID from auth.users to simulate userId/firmOwnerId
  // Wait, let's list some users from auth.users first
  const { data: users, error: userErr } = await supabase.auth.admin.listUsers();
  if (userErr) {
    console.error('Error listing users:', userErr);
    return;
  }
  console.log('Available users:', users.users.map(u => ({ id: u.id, email: u.email, firm_owner_id: u.user_metadata?.firm_owner_id })));

  const testUser = users.users[0]; // let's use the first user
  if (!testUser) {
    console.error('No users found in auth.users!');
    return;
  }

  const userId = testUser.id;
  const firmOwnerId = testUser.user_metadata?.firm_owner_id || testUser.id;

  const payload = {
    id: Math.random().toString(36).substr(2, 9),
    name: 'bhagrav_test',
    gstin: '36QLPHE6405R1ZT',
    pan: 'QLPHE6405R',
    email: 'bhagrav@test.com',
    ownerPhone: '9876543210',
    services: ['itr', 'roc'],
    address: '123 Test St',
    turnover: '5.0',
    tallyStatus: 'disconnected',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const DUAL_WRITE_MAP = {
    clientOnboarding: {
      table: "clients",
      fields: (p, u) => ({
        id: p.id,
        owner_id: u.id,
        firm_name: p.name || p.client_name || p.firm_name,
        pan: p.pan,
        gstin: p.gstin,
        contact_name: p.contact_name || p.name || '',
        email: p.email,
        phone: p.ownerPhone || p.phone,
        address: p.address,
        services: p.services,
        status: p.status || "active",
      }),
    }
  };

  const dualWrite = DUAL_WRITE_MAP.clientOnboarding;
  const row = dualWrite.fields(payload, { id: userId, user_metadata: { firm_owner_id: firmOwnerId } });

  console.log('Inserting row:', JSON.stringify(row, null, 2));

  const { data, error } = await supabase.from(dualWrite.table).insert(row).select();
  if (error) {
    console.error('Dual-write failed with error:', error);
  } else {
    console.log('Dual-write succeeded:', data);
    // Cleanup
    await supabase.from(dualWrite.table).delete().eq('id', payload.id);
    console.log('Cleanup complete');
  }
}

run().catch(console.error);
