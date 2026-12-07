import {Router} from 'express';
import {authRoutes} from './modules/auth/network.js';
import {inventoryRoutes} from './modules/inventory/network.js';
import {orderRoutes} from './modules/orders/network.js';
export const routes=Router();
routes.use('/auth',authRoutes);
routes.use('/inventory',inventoryRoutes);
routes.use('/orders',orderRoutes);
