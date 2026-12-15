
import { Router } from 'express';
import { query } from '../db.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const router = Router();

// ── PRIVATE FILE STORAGE ──────────────────────────────────────────────
const uploadDir = path.resolve(process.cwd(), 'uploads', 'payslips');

fs.mkdirSync(uploadDir, { recursive: true });

const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png'];
const allowedMimeTypes = [
  'application/pdf',
  'image/jpeg',
  'image/png'
];

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase());
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();

    if (
      allowedExtensions.includes(ext) &&
      allowedMimeTypes.includes(file.mimetype)
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, JPG, JPEG and PNG files are allowed.'));
    }
  }
});

// ── LIST PAYSLIPS ────────────────────────────────────────────────────
// Admin sees all payslips. Employees see only their own.
router.get('/', async (req, res, next) => {
  try {
    let result;

    if (req.user.role === 'admin') {
      result = await query(`
        SELECT p.id, p.user_id, p.pay_month, p.file_name,
               p.uploaded_at, u.name, u.email
        FROM payslips p
        JOIN users u ON u.id = p.user_id
        ORDER BY p.pay_month DESC, u.name ASC
      `);
    } else {
      result = await query(`
        SELECT id, user_id, pay_month, file_name, uploaded_at
        FROM payslips
        WHERE user_id = $1
        ORDER BY pay_month DESC
      `, [req.user.id]);
    }

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

// ── UPLOAD / REPLACE PAYSLIP (ADMIN ONLY) ──────────────────────────
router.post('/', (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'HR access required.' });
  }

  upload.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        message: err.message || 'File upload failed.'
      });
    }

    try {
      if (!req.file) {
        return res.status(400).json({ message: 'Please select a file.' });
      }

      const { user_id, pay_month } = req.body;

      if (!user_id || !pay_month) {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({
          message: 'Employee and pay month are required.'
        });
      }

      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(pay_month)) {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({
          message: 'Pay month must be in YYYY-MM format.'
        });
      }

      const employee = await query(
        `SELECT id FROM users WHERE id = $1 AND role = 'employee'`,
        [user_id]
      );

      if (!employee.rows.length) {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({
          message: 'Invalid employee.'
        });
      }

      const existing = await query(
        `SELECT file_path FROM payslips
         WHERE user_id = $1 AND pay_month = $2`,
        [user_id, pay_month]
      );

      const result = await query(`
        INSERT INTO payslips
          (user_id, pay_month, file_name, file_path, uploaded_by)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (user_id, pay_month)
        DO UPDATE SET
          file_name = EXCLUDED.file_name,
          file_path = EXCLUDED.file_path,
          uploaded_by = EXCLUDED.uploaded_by,
          uploaded_at = NOW()
        RETURNING id, user_id, pay_month, file_name, uploaded_at
      `, [
        user_id,
        pay_month,
        req.file.originalname,
        req.file.path,
        req.user.id
      ]);

      // Remove previous file after database update
      if (existing.rows.length) {
        const oldPath = existing.rows[0].file_path;

        if (oldPath && oldPath !== req.file.path && fs.existsSync(oldPath)) {
          fs.unlink(oldPath, () => {});
        }
      }

      res.status(201).json({
        message: 'Payslip uploaded successfully.',
        payslip: result.rows[0]
      });
    } catch (error) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlink(req.file.path, () => {});
      }
      next(error);
    }
  });
});

// ── DOWNLOAD / VIEW PAYSLIP ─────────────────────────────────────────
router.get('/:id/download', async (req, res, next) => {
  try {
    const result = await query(
      `SELECT * FROM payslips WHERE id = $1`,
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: 'Payslip not found.' });
    }

    const payslip = result.rows[0];

    // Employees may access only their own files
    if (
      req.user.role !== 'admin' &&
      Number(payslip.user_id) !== Number(req.user.id)
    ) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    if (!fs.existsSync(payslip.file_path)) {
      return res.status(404).json({ message: 'Payslip file not found.' });
    }

    res.download(payslip.file_path, payslip.file_name);
  } catch (err) {
    next(err);
  }
});

// ── DELETE PAYSLIP (ADMIN ONLY) ─────────────────────────────────────
router.delete('/:id', async (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'HR access required.' });
  }

  try {
    const result = await query(
      `DELETE FROM payslips
       WHERE id = $1
       RETURNING file_path`,
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: 'Payslip not found.' });
    }

    const filePath = result.rows[0].file_path;

    if (filePath && fs.existsSync(filePath)) {
      fs.unlink(filePath, () => {});
    }

    res.json({ message: 'Payslip deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
