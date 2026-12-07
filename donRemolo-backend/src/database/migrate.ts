import {readFile} from 'node:fs/promises';
import {pool,transaction} from './connection.js';
try{await transaction(async client=>{await client.query(await readFile(new URL('../../src/database/schema.sql',import.meta.url),'utf8'));});console.log('Schema ready');}finally{await pool.end();}
