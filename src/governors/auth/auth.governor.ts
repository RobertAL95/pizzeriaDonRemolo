import {govern} from '@nanostate/core';
export const authGovernor=govern('AuthGovernor',({state})=>{
 const token=state<string|null>('token',null);
 const session=state<string|null>('session',null);
 session.signal(0,'Publish administrative session',async({value,set})=>{await set(token,value,{silent:true});});
 return {token,session};
});
