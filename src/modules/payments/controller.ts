import type {RequestHandler} from 'express';
import * as service from './service.js';
export const start:RequestHandler=async(req,res)=>{res.status(201).json(await service.start(req.body));};
export const status:RequestHandler=async(req,res)=>{res.set('Cache-Control','no-store').json(await service.status(req.params.id));};
export const cancel:RequestHandler=async(req,res)=>{res.json(await service.status(req.params.id,true));};
export const webhook:RequestHandler=async(req,res)=>{await service.webhook(req.body,req.get('stripe-signature')??'');res.json({received:true});};
