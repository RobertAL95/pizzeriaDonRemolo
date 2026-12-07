import {pool} from '../../database/connection.js';
export async function findAdmin(email:string){const {rows}=await pool.query<{id:string;email:string;password_hash:string}>('SELECT id,email,password_hash FROM admins WHERE email=$1',[email]);return rows[0];}
export async function insertAdmin(email:string,hash:string){await pool.query('INSERT INTO admins(email,password_hash) VALUES($1,$2) ON CONFLICT(email) DO NOTHING',[email,hash]);}
