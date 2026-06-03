import { Router } from 'express';
import { getPrometheus, postPrometheus } from '../src/controllers/config.controller';

const router = Router();

router.get('/prometheus', getPrometheus);
router.post('/prometheus', postPrometheus);

export default router;
