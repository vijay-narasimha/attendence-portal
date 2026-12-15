// ============================================================
// DEMO ACCOUNT SEED
// ============================================================

import bcrypt from 'bcryptjs';
import { query, pool } from './db.js';

// ------------------------------------------------------------
// 1. Generate Password Hashes
// ------------------------------------------------------------

const adminHash = await bcrypt.hash('Admin@123', 10);
const employeeHash = await bcrypt.hash('Employee@123', 10);

// ------------------------------------------------------------
// 2. Create / Reset Admin Account
// ------------------------------------------------------------

await query(
  `INSERT INTO users
   (name, email, password_hash, role, department, designation)
   VALUES ($1, $2, $3, $4, $5, $6)
   ON CONFLICT(email)
   DO UPDATE SET password_hash = EXCLUDED.password_hash`,
  [
    'HR Administrator',
    'hr@pravishree.com',
    adminHash,
    'admin',
    'Human Resources',
    'HR Administrator'
  ]
);

// ------------------------------------------------------------
// 3. Create / Reset Employee Account
// ------------------------------------------------------------

await query(
  `INSERT INTO users
   (name, email, password_hash, role, department, designation)
   VALUES ($1, $2, $3, $4, $5, $6)
   ON CONFLICT(email)
   DO UPDATE SET password_hash = EXCLUDED.password_hash`,
  [
    'Demo Employee',
    'employee@attendance.local',
    employeeHash,
    'employee',
    'Engineering',
    'Software Engineer'
  ]
);

// ------------------------------------------------------------
// 4. Completion
// ------------------------------------------------------------

console.log('Demo accounts created / passwords reset successfully.');

await pool.end();