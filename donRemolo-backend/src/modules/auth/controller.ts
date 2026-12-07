import type {RequestHandler} from 'express';
import {z} from 'zod';
import {login,verify} from './service.js';
export const signIn:RequestHandler=async(req,res)=>{const body=z.object({email:z.string().email().max(254),password:z.string().min(1).max(128)}).parse(req.body);res.json({token:await login(body.email,body.password),expiresIn:7200});};
export const requireAdmin:RequestHandler=async(req,res,next)=>{try{const header=req.headers.authorization;if(!header?.startsWith('Bearer '))throw Error();await verify(header.slice(7));next();}catch{res.status(401).json({error:'Autenticación requerida'});}};
export const session:RequestHandler=(_req,res)=>{res.json({authenticated:true});};
