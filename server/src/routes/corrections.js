
import { Router } from 'express';
import { query } from '../db.js';

const router = Router();

// Convert time strings like "10 am", "6:30 PM" into PostgreSQL time format
function normalizeTime(value) {
  if (!value) throw new Error('Missing time');

  const cleaned = value.trim().toUpperCase();

  const match = cleaned.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/);

  if (!match) {
    throw new Error(`Invalid time format: ${value}`);
  }

  let hour = parseInt(match[1], 10);
  const minute = parseInt(match[2] || '00', 10);
  const period = match[3];

  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) {
    throw new Error(`Invalid time: ${value}`);
  }

  if (period === 'PM' && hour !== 12) hour += 12;
  if (period === 'AM' && hour === 12) hour = 0;

  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`;
}

// GET corrections
router.get('/', async (req, res) => {
  try {
    const r = await query(
  `SELECT 
     c.id,
     c.user_id,
     TO_CHAR(c.work_date, 'YYYY-MM-DD') AS work_date,
     c.requested_check_in,
     c.requested_check_out,
     c.reason,
     c.status,
     c.created_at,
     u.name
   FROM corrections c
   JOIN users u ON u.id = c.user_id
   WHERE ($1 = 'admin' OR c.user_id = $2)
   ORDER BY c.created_at DESC`,
  [req.user.role, req.user.id]
);

    res.json(r.rows);
  } catch (err) {
    console.error('Get corrections error:', err);
    res.status(500).json({ message: 'Failed to fetch corrections' });
  }
});

// SUBMIT correction request
router.post('/', async (req, res) => {
  try {
    console.log('Correction POST received:', req.body, 'User:', req.user);

    const {
      work_date,
      requested_check_in,
      requested_check_out,
      reason
    } = req.body;

    if (!work_date || !requested_check_in || !requested_check_out || !reason) {
      return res.status(400).json({
        message: 'All correction fields are required'
      });
    }

    const r = await query(
      `INSERT INTO corrections
       (user_id, work_date, requested_check_in, requested_check_out, reason)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        req.user.id,
        work_date,
        requested_check_in,
        requested_check_out,
        reason
      ]
    );

    res.status(201).json(r.rows[0]);
  } catch (err) {
    console.error('Submit correction error:', err);
    res.status(500).json({ message: 'Failed to submit correction' });
  }
});

// APPROVE / REJECT correction

router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const correctionId = req.params.id;

    if (!['Approved', 'Rejected', 'Pending'].includes(status)) {
      return res.status(400).json({ message: 'Invalid correction status' });
    }

    // Fetch the correction and its stored time values
    const correctionResult = await query(
      `SELECT * FROM corrections WHERE id = $1`,
      [correctionId]
    );

    if (!correctionResult.rowCount) {
      return res.status(404).json({ message: 'Correction not found' });
    }

    const correction = correctionResult.rows[0];

    if (status === 'Approved') {
      const checkIn = normalizeTime(correction.requested_check_in);
      const checkOut = normalizeTime(correction.requested_check_out);

      await query(
        `WITH approved AS (
           UPDATE corrections
           SET status = $1
           WHERE id = $2
           RETURNING *
         )
         INSERT INTO attendance
           (user_id, work_date, check_in, check_out, status)
         SELECT
           user_id,
           work_date,
           (work_date + $3::time)::timestamptz,
           (work_date + $4::time)::timestamptz,
           'Present'
         FROM approved
         ON CONFLICT (user_id, work_date)
         DO UPDATE SET
           check_in = EXCLUDED.check_in,
           check_out = EXCLUDED.check_out,
           status = 'Present'`,
        [status, correctionId, checkIn, checkOut]
      );

      return res.json({
        ...correction,
        status: 'Approved'
      });
    }

    const r = await query(
      `UPDATE corrections
       SET status = $1
       WHERE id = $2
       RETURNING *`,
      [status, correctionId]
    );

    res.json(r.rows[0]);
  } catch (err) {
    console.error('Update correction status error:', err);
    res.status(500).json({
      message: 'Failed to update correction status'
    });
  }
});
export default router;