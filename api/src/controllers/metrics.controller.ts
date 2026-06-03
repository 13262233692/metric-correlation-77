import { Request, Response } from 'express';
import { fetchMetrics, fetchMetricData, syncMetrics } from '../services/prometheus.service';

export async function getMetrics(req: Request, res: Response) {
  try {
    const { search, type } = req.query;
    
    let metrics = await fetchMetrics();
    
    if (typeof search === 'string' && search) {
      metrics = metrics.filter(m => 
        m.name.toLowerCase().includes(search.toLowerCase())
      );
    }
    
    if (typeof type === 'string' && type) {
      metrics = metrics.filter(m => m.type === type);
    }
    
    res.json(metrics);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch metrics' });
  }
}

export async function getMetricData(req: Request, res: Response) {
  try {
    const { name } = req.params;
    const { start, end, step } = req.query;
    
    const data = await fetchMetricData(
      name,
      start ? parseInt(start as string) : undefined,
      end ? parseInt(end as string) : undefined,
      step ? parseInt(step as string) : undefined
    );
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch metric data' });
  }
}

export async function postSyncMetrics(req: Request, res: Response) {
  try {
    const { force } = req.body;
    const result = await syncMetrics(force === true);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to sync metrics' });
  }
}
