// ============================================================
// LOGIN PASSWORD TEST
// ============================================================

import bcrypt from 'bcryptjs';
import { query, pool } from './src/db.js';

// ------------------------------------------------------------
// 1. Fetch the Admin Account
// ------------------------------------------------------------

const result = await query(
  "SELECT password_hash FROM users WHERE email = 'admin@attendance.local'"
);

// ------------------------------------------------------------
// 2. Verify the Password
// ------------------------------------------------------------

console.log('Admin records found:', result.rows.length);

if (result.rows.length > 0) {
  const passwordMatch = await bcrypt.compare(
    'Admin@123',
    result.rows[0].password_hash
  );

  console.log('Admin password match:', passwordMatch);
}

// ------------------------------------------------------------
// 3. Close Database Connection
// ------------------------------------------------------------

await pool.end();