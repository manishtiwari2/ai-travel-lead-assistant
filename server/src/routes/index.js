import { Router } from 'express';
import healthRoutes from './health.routes.js';

const router = Router();

// Mount feature routers here. Future routers (e.g. chat, leads) get added
// alongside this one, keeping all API routing in a single place.
router.use('/health', healthRoutes);

export default router;
