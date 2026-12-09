import {Router} from 'express';
import rateLimit from 'express-rate-limit';
import * as c from './controller.js';
export const paymentRoutes=Router();
paymentRoutes.post('/checkout',rateLimit({windowMs:60000,limit:10}),c.start);
paymentRoutes.get('/:id',rateLimit({windowMs:60000,limit:60}),c.status);
paymentRoutes.post('/:id/cancel',rateLimit({windowMs:60000,limit:10}),c.cancel);
