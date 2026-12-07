import type {RequestHandler} from 'express';
import * as service from './service.js';
export const create:RequestHandler=async(req,res)=>{res.status(201).json(await service.createOrder(req.body));};
export const list:RequestHandler=async(req,res)=>{res.json(await service.listOrders(req.query.phone));};
export const status:RequestHandler=async(req,res)=>{res.json(await service.changeStatus(req.params.id,req.body));};
