import { Router } from 'express';
import authRoutes from './authRoutes';
import userRoutes from './userRoutes';
import cardRoutes from './cardRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/user', userRoutes);
router.use('/card', cardRoutes);

export default router;
