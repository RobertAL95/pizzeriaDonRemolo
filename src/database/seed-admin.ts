import {pool} from './connection.js';
import {insertAdmin} from '../modules/auth/model.js';
import {hashPassword} from '../modules/auth/service.js';
try{const email=process.env.ADMIN_EMAIL??'',password=process.env.ADMIN_PASSWORD??'';if(!email.includes('@')||password.length<12||password.startsWith('replace-'))throw Error('Set ADMIN_EMAIL and a unique ADMIN_PASSWORD (12+ characters)');await insertAdmin(email.toLowerCase(),hashPassword(password));console.log('Admin ready');}finally{await pool.end();}
