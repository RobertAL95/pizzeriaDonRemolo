import {Router} from 'express';
import {requireAdmin} from '../auth/controller.js';
import * as c from './controller.js';
export const orderRoutes=Router();
orderRoutes.post('/',(_req,res)=>{res.status(403).json({error:'El pedido requiere un pago confirmado'});});
orderRoutes.get('/',requireAdmin,c.list);
orderRoutes.patch('/:id/status',requireAdmin,c.status);
