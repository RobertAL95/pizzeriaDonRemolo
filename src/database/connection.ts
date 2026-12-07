import 'dotenv/config';
import pg from 'pg';
if(!process.env.DATABASE_URL) throw Error('DATABASE_URL is required');
export const pool = new pg.Pool({connectionString:process.env.DATABASE_URL,max:5,idleTimeoutMillis:10000,connectionTimeoutMillis:10000});
pool.on('error',error=>console.error('Database pool error:',error.message));
export async function transaction<T>(work:(client:pg.PoolClient)=>Promise<T>):Promise<T>{
  const client=await pool.connect();
  try{await client.query('BEGIN');const result=await work(client);await client.query('COMMIT');return result;}
  catch(error){await client.query('ROLLBACK');throw error;}
  finally{client.release();}
}
