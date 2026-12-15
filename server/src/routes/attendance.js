import { Router } from 'express';
import { query } from '../db.js';
import ExcelJS from 'exceljs';

const router = Router();
// MONTHLY ATTENDANCE REPORT (HR/ADMIN)
router.get('/monthly-report', async (req, res) => {
  try {
    const { month, user_id } = req.query;

    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({ message: 'Valid month is required (YYYY-MM)' });
    }

    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const params = [month];

    let sql = `
      SELECT
        u.name,
        TO_CHAR(a.check_in, 'HH12:MI AM') AS check_in,
        TO_CHAR(a.check_out, 'HH12:MI AM') AS check_out,
        CASE
          WHEN a.check_in IS NOT NULL AND a.check_out IS NOT NULL
          THEN
            FLOOR(EXTRACT(EPOCH FROM (a.check_out - a.check_in)) / 3600)::TEXT
            || 'h ' ||
            FLOOR(MOD(EXTRACT(EPOCH FROM (a.check_out - a.check_in)) / 60, 60))::TEXT
            || 'm'
          ELSE '--'
        END AS total_hours
      FROM attendance a
      JOIN users u ON u.id = a.user_id
      WHERE TO_CHAR(a.work_date, 'YYYY-MM') = $1
    `;

    if (user_id) {
      params.push(user_id);
      sql += ` AND a.user_id = $2`;
    }

    sql += ` ORDER BY u.name ASC, a.work_date ASC`;

    const r = await query(sql, params);

    res.json(r.rows);
  } catch (err) {
    console.error('Monthly attendance report error:', err);
    res.status(500).json({ message: 'Failed to generate monthly report' });
  }
});

// DOWNLOAD MONTHLY ATTENDANCE REPORT (EXCEL)
router.get('/monthly-report/download', async (req, res) => {
  try {
    const { month, user_id } = req.query;

    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({
        message: 'Valid month is required (YYYY-MM)'
      });
    }

    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const params = [month];

    let sql = `
      SELECT
        u.name,
        a.check_in,
        a.check_out
      FROM attendance a
      JOIN users u ON u.id = a.user_id
      WHERE TO_CHAR(a.work_date, 'YYYY-MM') = $1
    `;

    if (user_id) {
      params.push(user_id);
      sql += ` AND a.user_id = $2`;
    }

    sql += ` ORDER BY u.name ASC, a.work_date ASC`;

    const result = await query(sql, params);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Attendance Report');

    sheet.columns = [
      { header: 'Name', key: 'name', width: 30 },
      { header: 'Check-in', key: 'check_in', width: 20 },
      { header: 'Check-out', key: 'check_out', width: 20 },
      { header: 'Total Hours', key: 'total_hours', width: 20 }
    ];

    result.rows.forEach(row => {
      let totalHours = '--';

      if (row.check_in && row.check_out) {
        const duration =
          (new Date(row.check_out) - new Date(row.check_in)) / 1000;

        if (duration >= 0) {
          const hours = Math.floor(duration / 3600);
          const minutes = Math.floor((duration % 3600) / 60);

          totalHours = `${hours}h ${minutes}m`;
        }
      }

      sheet.addRow({
        name: row.name,
        check_in: row.check_in
          ? new Date(row.check_in).toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit'
            })
          : '--',
        check_out: row.check_out
          ? new Date(row.check_out).toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit'
            })
          : '--',
        total_hours: totalHours
      });
    });

    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE6F4F7' }
    };

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );

    const filename = user_id
      ? `attendance-${month}-employee.xlsx`
      : `attendance-${month}-all-employees.xlsx`;

    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"`
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error('Attendance Excel download error:', err);
    res.status(500).json({
      message: 'Failed to download attendance report'
    });
  }
});

// GET attendance records
router.get('/', async (req, res) => {
  try {
    const r = await query(
     `SELECT
   a.id,
   a.user_id,
   TO_CHAR(a.work_date, 'YYYY-MM-DD') AS work_date,
   a.check_in,
   a.check_out,
   a.status,
   u.name,
   u.email,
   u.department
 FROM attendance a
 JOIN users u ON u.id = a.user_id
 WHERE ($1 = 'admin' OR a.user_id = $2)
 ORDER BY a.work_date DESC
 LIMIT 300`,
      [req.user.role, req.user.id]
    );

    res.json(r.rows);
  } catch (err) {
    console.error('Get attendance error:', err);
    res.status(500).json({ message: 'Failed to fetch attendance' });
  }
});

// CHECK-IN
router.post('/check-in', async (req, res) => {
  try {
    const r = await query(
      `INSERT INTO attendance (user_id, work_date, check_in, status)
       VALUES ($1, CURRENT_DATE, NOW(), 'Present')
       ON CONFLICT (user_id, work_date)
       DO UPDATE SET
         check_in = COALESCE(attendance.check_in, NOW()),
         status = 'Present'
       RETURNING *`,
      [req.user.id]
    );

    if (r.rows[0].check_in) {
      return res.json(r.rows[0]);
    }
  } catch (err) {
    console.error('Check-in error:', err);
    res.status(500).json({ message: 'Check-in failed' });
  }
});

// CHECK-OUT
router.post('/check-out', async (req, res) => {
  try {
    const r = await query(
      `UPDATE attendance
       SET check_out = NOW()
       WHERE user_id = $1
         AND work_date = CURRENT_DATE
         AND check_in IS NOT NULL
         AND check_out IS NULL
       RETURNING *`,
      [req.user.id]
    );

    if (!r.rowCount) {
      return res.status(400).json({
        message: 'You must check in first or have already checked out'
      });
    }

    res.json(r.rows[0]);
  } catch (err) {
    console.error('Check-out error:', err);
    res.status(500).json({ message: 'Check-out failed' });
  }
});

export default router;