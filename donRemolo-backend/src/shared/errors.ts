import type {ErrorRequestHandler} from 'express';
import {ZodError} from 'zod';
export class HttpError extends Error{constructor(public status:number,message:string){super(message);}}
export const errorHandler:ErrorRequestHandler=(error,_req,res,_next)=>{
  if(error instanceof ZodError){res.status(400).json({error:'Datos inválidos',issues:error.issues});return;}
  if(error instanceof HttpError){res.status(error.status).json({error:error.message});return;}
  if(error?.code==='23505'){res.status(409).json({error:'Registro duplicado'});return;}
  if(error?.code==='23503'||error?.code==='23514'){res.status(400).json({error:'Datos relacionados inválidos'});return;}
  console.error('Request error:',error?.code??error?.name??'unknown');res.status(500).json({error:'Error interno'});
};
