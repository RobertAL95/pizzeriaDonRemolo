import type {RequestHandler} from 'express';
import * as service from './service.js';
export const catalog:RequestHandler=async(_req,res)=>{res.json(await service.getCatalog());};
export const stock:RequestHandler=async(_req,res)=>{res.json(await service.getStock());};
export const category:RequestHandler=async(req,res)=>{res.status(201).json(await service.createCategory(req.body));};
export const product:RequestHandler=async(req,res)=>{res.status(201).json(await service.createProduct(req.body));};
export const replenish:RequestHandler=async(req,res)=>{res.json(await service.replenish(req.body));};
export const business:RequestHandler=async(req,res)=>{res.json(await service.saveBusiness(req.body));};
