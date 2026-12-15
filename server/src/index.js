// ─────────────────────────────────────────────
// EXPRESS SERVER & API ROUTES
// ─────────────────────────────────────────────

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import { authenticate, requireRole } from './middleware/auth.js';

import auth from './routes/auth.js';
import users from './routes/users.js';
import attendance from './routes/attendance.js';
import leaves from './routes/leaves.js';
import corrections from './routes/corrections.js';
import payroll from './routes/payroll.js';
import audit from './routes/audit.js';

dotenv.config();

const app = express();

// ─────────────────────────────────────────────
// MIDDLEWARE
// ─────────────────────────────────────────────

app.use(cors());
app.use(express.json());

// ─────────────────────────────────────────────
// HEALTH CHECK
// ─────────────────────────────────────────────

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// ─────────────────────────────────────────────
// AUTH ROUTES
// ─────────────────────────────────────────────

app.use('/api/auth', auth);

// ─────────────────────────────────────────────
// PROTECTED API ROUTES
// ─────────────────────────────────────────────

app.use('/api/users', authenticate, requireRole('admin'), users);
app.use('/api/attendance', authenticate, attendance);
app.use('/api/leaves', authenticate, leaves);
app.use('/api/corrections', authenticate, corrections);
app.use('/api/payroll', authenticate, payroll);
app.use('/api/audit', authenticate, requireRole('admin'), audit);

// ─────────────────────────────────────────────
// ERROR HANDLER
// ─────────────────────────────────────────────

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Unexpected server error' });
});

// ─────────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────────

const port = process.env.PORT || 5000;

app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
});