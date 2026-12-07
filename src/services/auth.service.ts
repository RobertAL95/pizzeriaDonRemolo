import {request} from '@/network/http';
export async function login(email:string,password:string){
 const result=await request<{token:string;expiresIn:number}>('/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
 if(typeof result.token!=='string'||!result.token)throw Error('Sesión inválida');
 return result;
}
