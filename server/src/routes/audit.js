// ── AUDIT LOG API ────────────────────────────────────────────────────
import {Router} from 'express'; import {query} from '../db.js';
const router=Router();router.get('/',async(req,res)=>{const r=await query('SELECT a.*,u.name actor_name FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.created_at DESC LIMIT 200');res.json(r.rows);});export default router;
