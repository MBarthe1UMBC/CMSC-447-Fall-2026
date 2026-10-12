// test-insert.js
// Simple script that inserts a row into a Supabase table.
//
// Setup:
//   npm install @supabase/supabase-js dotenv
//   Create a .env file next to this script with:
//     SUPABASE_URL=https://your-project-ref.supabase.co
//     SUPABASE_KEY=your-anon-or-service-role-key
//
// Run:
//   node test-insert.js

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_KEY in your .env file.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function addTestData() {
  const { data, error } = await supabase
    .from('[Example Department] Office Database') // <-- change to your table name
    .insert([
	{ 'Office ID': 'O005', 'Office Name': 'special test office', Location: 'TBD' },
    ])
    .select(); // returns the inserted row(s)

  if (error) {
    console.error('Insert failed:', error.message);
    return;
  }

  console.log('Insert succeeded:', data);
}

addTestData();
