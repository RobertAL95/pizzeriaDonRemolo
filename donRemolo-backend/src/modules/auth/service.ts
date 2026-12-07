import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
import {SignJWT,jwtVerify} from 'jose';
import {findAdmin} from './model.js';
import {HttpError} from '../../shared/errors.js';
const secret=process.env.JWT_SECRET??'';
if(secret.length<32||secret.startsWith('replace-'))throw Error('Configure JWT_SECRET with at least 32 random characters');
const key=new TextEncoder().encode(secret);
export function hashPassword(password:string){const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(password,salt,64).toString('hex');}
const dummy=hashPassword(randomBytes(32).toString('hex'));
export async function login(email:string,password:string){
 const admin=await findAdmin(email.toLowerCase());
 const [salt,hex]=(admin?.password_hash??dummy).split(':');
 const match=timingSafeEqual(scryptSync(password,salt,64),Buffer.from(hex,'hex'));
 if(!admin||!match)throw new HttpError(401,'Credenciales inválidas');
 return new SignJWT({role:'admin'}).setProtectedHeader({alg:'HS256'}).setSubject(admin.id).setIssuer('donremolo').setAudience('admin').setIssuedAt().setExpirationTime('2h').sign(key);
}
export async function verify(token:string){const {payload}=await jwtVerify(token,key,{algorithms:['HS256'],issuer:'donremolo',audience:'admin'});if(payload.role!=='admin')throw Error('Invalid role');return payload;}
