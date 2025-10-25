import { Router } from 'express';
import authRoutes from './authRoutes';
import userRoutes from './userRoutes';
import cardRoutes from './cardRoutes';
import planRoutes from './planRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/user', userRoutes);
router.use('/card', cardRoutes);
router.use('/plan', planRoutes);

export default router;
