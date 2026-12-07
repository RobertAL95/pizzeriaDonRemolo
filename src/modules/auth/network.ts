import {Router} from 'express';
import rateLimit from 'express-rate-limit';
import {signIn,requireAdmin,session} from './controller.js';
export const authRoutes=Router();
authRoutes.post('/login',rateLimit({windowMs:15*60*1000,limit:10,standardHeaders:true,legacyHeaders:false}),signIn);
authRoutes.get('/session',requireAdmin,session);
