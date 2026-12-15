// ── EMPLOYEE DIRECTORY API ────────────────────────────────────────────
import {Router} from 'express'; import bcrypt from 'bcryptjs'; import {query} from '../db.js';
const router=Router();
router.get('/',async(req,res)=>{const r=await query('SELECT id,name,email,role,department,designation,created_at FROM users ORDER BY id');res.json(r.rows);});
router.post('/',async(req,res)=>{const {name,email,password,department,designation,role='employee'}=req.body; if(!name||!email||!password)return res.status(400).json({message:'Name, email and password are required'});const hash=await bcrypt.hash(password,10);try{const r=await query('INSERT INTO users(name,email,password_hash,role,department,designation) VALUES($1,$2,$3,$4,$5,$6) RETURNING id,name,email,role,department,designation',[name,email,hash,role,department||'General',designation||'Employee']);res.status(201).json(r.rows[0]);}catch(e){res.status(400).json({message:'Could not create employee. Email may already exist.'});}});
router.put('/:id',async(req,res)=>{const {name,department,designation}=req.body;const r=await query('UPDATE users SET name=$1,department=$2,designation=$3 WHERE id=$4 RETURNING id,name,email,role,department,designation',[name,department,designation,req.params.id]);res.json(r.rows[0]);});
router.delete('/:id',async(req,res)=>{if(Number(req.params.id)===req.user.id)return res.status(400).json({message:'Cannot remove your own account'});await query('DELETE FROM users WHERE id=$1',[req.params.id]);res.json({message:'Employee removed'});});
export default router;
