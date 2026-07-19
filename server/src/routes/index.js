import { Router } from 'express';
import healthRoutes from './health.routes.js';
import chatRoutes from './chat.routes.js';

const router = Router();

// Mount feature routers here. Future routers (e.g. leads) get added alongside
// these, keeping all API routing in a single place.
router.use('/health', healthRoutes);
router.use('/chat', chatRoutes);

export default router;
