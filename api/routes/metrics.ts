import { Router } from 'express';
import { getMetrics, getMetricData, postSyncMetrics } from '../src/controllers/metrics.controller';

const router = Router();

router.get('/', getMetrics);
router.get('/:name/data', getMetricData);
router.post('/sync', postSyncMetrics);

export default router;
