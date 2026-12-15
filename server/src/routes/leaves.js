// ── LEAVE REQUEST API ─────────────────────────────────────────────────
import {Router} from 'express'; import {query} from '../db.js';
const router=Router();
router.get('/',async(req,res)=>{const r=await query(`SELECT l.*,u.name,u.email FROM leaves l JOIN users u ON u.id=l.user_id WHERE ($1='admin' OR l.user_id=$2) ORDER BY l.created_at DESC`,[req.user.role,req.user.id]);res.json(r.rows);});
router.post('/',async(req,res)=>{const {leave_type,start_date,end_date,reason}=req.body;if(!leave_type||!start_date||!end_date)return res.status(400).json({message:'Complete leave details required'});const r=await query('INSERT INTO leaves(user_id,leave_type,start_date,end_date,reason) VALUES($1,$2,$3,$4,$5) RETURNING *',[req.user.id,leave_type,start_date,end_date,reason]);res.status(201).json(r.rows[0]);});
router.patch('/:id/status',async(req,res)=>{const r=await query('UPDATE leaves SET status=$1 WHERE id=$2 RETURNING *',[req.body.status,req.params.id]);res.json(r.rows[0]);});
export default router;
