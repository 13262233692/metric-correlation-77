import { Request, Response } from 'express';
import { computeCorrelationMatrix, computeGraphData, computePairCorrelation, triggerCompute, computeCausalGraph } from '../services/correlation.service';

export async function getCorrelationMatrix(req: Request, res: Response) {
  try {
    const { method, threshold, enableLagAnalysis } = req.query;
    
    const methodValue = (method as 'pearson' | 'mi' | 'both') || 'both';
    const thresholdValue = threshold ? parseFloat(threshold as string) : 0.3;
    const enableLag = enableLagAnalysis !== 'false';
    
    const data = await computeCorrelationMatrix(methodValue, thresholdValue, enableLag);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to compute correlation matrix' });
  }
}

export async function getCorrelationGraph(req: Request, res: Response) {
  try {
    const { method, threshold, topN } = req.query;
    
    const methodValue = (method as 'pearson' | 'mi') || 'pearson';
    const thresholdValue = threshold ? parseFloat(threshold as string) : 0.4;
    const topNValue = topN ? parseInt(topN as string) : 100;
    
    const data = await computeGraphData(methodValue, thresholdValue, topNValue);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to compute graph data' });
  }
}

export async function getPairCorrelation(req: Request, res: Response) {
  try {
    const { metricA, metricB } = req.params;
    const { start, end, maxLag } = req.query;
    
    const data = await computePairCorrelation(
      metricA,
      metricB,
      start ? parseInt(start as string) : undefined,
      end ? parseInt(end as string) : undefined,
      maxLag ? parseInt(maxLag as string) : 60
    );
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to compute pair correlation' });
  }
}

export async function postCompute(req: Request, res: Response) {
  try {
    const { force } = req.body;
    console.log('Triggering computation, force:', force);
    const result = await triggerCompute(force === true);
    console.log('Computation completed successfully');
    res.json(result);
  } catch (error) {
    console.error('Error in postCompute:', error);
    res.status(500).json({ error: 'Failed to trigger computation', details: String(error) });
  }
}

export async function getCausalGraph(req: Request, res: Response) {
  try {
    const { algorithm, alpha, maxLag, confidenceThreshold, topN } = req.query;
    
    const algorithmValue = (algorithm as 'pc' | 'time-lag' | 'hybrid') || 'hybrid';
    const alphaValue = alpha ? parseFloat(alpha as string) : 0.05;
    const maxLagValue = maxLag ? parseInt(maxLag as string) : 30;
    const confidenceThresholdValue = confidenceThreshold ? parseFloat(confidenceThreshold as string) : 0.5;
    const topNValue = topN ? parseInt(topN as string) : 50;
    
    console.log('Computing causal graph with params:', {
      algorithm: algorithmValue,
      alpha: alphaValue,
      maxLag: maxLagValue,
      confidenceThreshold: confidenceThresholdValue,
      topN: topNValue,
    });
    
    const data = await computeCausalGraph(
      algorithmValue,
      alphaValue,
      maxLagValue,
      confidenceThresholdValue,
      topNValue
    );
    
    console.log('Causal graph computed successfully, edges:', data.graph.edges.length);
    res.json(data);
  } catch (error) {
    console.error('Error computing causal graph:', error);
    res.status(500).json({ error: 'Failed to compute causal graph', details: String(error) });
  }
}
