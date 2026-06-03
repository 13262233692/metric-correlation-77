import { Request, Response } from 'express';
import { saveConfig, getPrometheusConfig, testConnection } from '../services/prometheus.service';
import type { PrometheusConfig } from '../../../shared/types';

export async function getPrometheus(req: Request, res: Response) {
  try {
    const config = getPrometheusConfig();
    const isConnected = await testConnection(config);
    
    res.json({
      url: config.url,
      status: isConnected ? 'connected' : 'disconnected',
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get Prometheus config' });
  }
}

export async function postPrometheus(req: Request, res: Response) {
  try {
    const config = req.body as Partial<PrometheusConfig>;
    
    const currentConfig = getPrometheusConfig();
    const newConfig: PrometheusConfig = {
      ...currentConfig,
      ...config,
    };
    
    const isConnected = await testConnection(newConfig);
    saveConfig(newConfig);
    
    res.json({
      success: true,
      connected: isConnected,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save Prometheus config' });
  }
}
