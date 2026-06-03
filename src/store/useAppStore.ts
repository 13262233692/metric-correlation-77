import { create } from 'zustand';
import type { Metric, CorrelationResult, GraphData } from '../../shared/types';

interface AppState {
  metrics: Metric[];
  correlationMatrix: CorrelationResult[];
  graphData: GraphData | null;
  selectedNodes: string[];
  correlationMethod: 'pearson' | 'mi';
  threshold: number;
  isLoading: boolean;
  error: string | null;
  
  setMetrics: (metrics: Metric[]) => void;
  setCorrelationMatrix: (matrix: CorrelationResult[]) => void;
  setGraphData: (data: GraphData | null) => void;
  setSelectedNodes: (nodes: string[]) => void;
  setCorrelationMethod: (method: 'pearson' | 'mi') => void;
  setThreshold: (threshold: number) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  resetSelection: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  metrics: [],
  correlationMatrix: [],
  graphData: null,
  selectedNodes: [],
  correlationMethod: 'pearson',
  threshold: 0.4,
  isLoading: false,
  error: null,

  setMetrics: (metrics) => set({ metrics }),
  setCorrelationMatrix: (correlationMatrix) => set({ correlationMatrix }),
  setGraphData: (graphData) => set({ graphData }),
  setSelectedNodes: (selectedNodes) => set({ selectedNodes }),
  setCorrelationMethod: (correlationMethod) => set({ correlationMethod }),
  setThreshold: (threshold) => set({ threshold }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  resetSelection: () => set({ selectedNodes: [] }),
}));
