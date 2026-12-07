import {Router} from 'express';
import rateLimit from 'express-rate-limit';
import {requireAdmin} from '../auth/controller.js';
import * as c from './controller.js';
export const orderRoutes=Router();
orderRoutes.post('/',rateLimit({windowMs:60000,limit:10,standardHeaders:true,legacyHeaders:false}),c.create);
orderRoutes.get('/',requireAdmin,c.list);
orderRoutes.patch('/:id/status',requireAdmin,c.status);
