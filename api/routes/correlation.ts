import { Router } from 'express';
import { getCorrelationMatrix, getCorrelationGraph, getPairCorrelation, postCompute, getCausalGraph } from '../src/controllers/correlation.controller';

const router = Router();

router.get('/matrix', getCorrelationMatrix);
router.get('/graph', getCorrelationGraph);
router.get('/causal-graph', getCausalGraph);
router.get('/:metricA/:metricB', getPairCorrelation);
router.post('/compute', postCompute);

export default router;
