import { useEffect, useRef, useCallback } from 'react';
import ForceGraph2D, { ForceGraphMethods } from 'react-force-graph-2d';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import type { GraphData } from '../../shared/types';

interface CorrelationGraphProps {
  data: GraphData;
  height?: number;
}

export function CorrelationGraph({ data, height = 600 }: CorrelationGraphProps) {
  const graphRef = useRef<ForceGraphMethods | null>(null);
  const navigate = useNavigate();
  const { selectedNodes, setSelectedNodes, correlationMethod } = useAppStore();

  const handleNodeClick = useCallback((node: any) => {
    if (selectedNodes.includes(node.id)) {
      if (selectedNodes.length === 2) {
        const otherNode = selectedNodes.find(n => n !== node.id);
        if (otherNode) {
          navigate(`/metrics/${encodeURIComponent(otherNode)}/${encodeURIComponent(node.id)}`);
        }
      }
      setSelectedNodes(selectedNodes.filter(n => n !== node.id));
    } else {
      const newSelected = selectedNodes.length >= 2 
        ? [node.id] 
        : [...selectedNodes, node.id];
      setSelectedNodes(newSelected);
      
      if (newSelected.length === 2) {
        setTimeout(() => {
          navigate(`/metrics/${encodeURIComponent(newSelected[0])}/${encodeURIComponent(newSelected[1])}`);
        }, 500);
      }
    }
  }, [selectedNodes, setSelectedNodes, navigate]);

  const handleBackgroundClick = useCallback(() => {
    setSelectedNodes([]);
  }, [setSelectedNodes]);

  useEffect(() => {
    if (graphRef.current) {
      graphRef.current.d3Force('charge')?.strength(-300);
      graphRef.current.d3Force('link')?.distance(100);
      graphRef.current.d3ReheatSimulation();
    }
  }, [data]);

  const nodeColor = useCallback((node: any) => {
    if (selectedNodes.includes(node.id)) {
      return '#FBBF24';
    }
    return node.color || '#64748B';
  }, [selectedNodes]);

  const nodeVal = useCallback((node: any) => {
    if (selectedNodes.includes(node.id)) {
      return 12;
    }
    return node.val || 5;
  }, [selectedNodes]);

  const linkColor = useCallback((link: any) => {
    const value = correlationMethod === 'pearson' 
      ? Math.abs(link.pearson) 
      : link.mutualInformation;
    
    if (value >= 0.7) return '#8B5CF6';
    if (value >= 0.5) return '#06B6D4';
    if (value >= 0.3) return '#10B981';
    return '#4B5563';
  }, [correlationMethod]);

  const linkWidth = useCallback((link: any) => {
    const value = correlationMethod === 'pearson' 
      ? Math.abs(link.pearson) 
      : link.mutualInformation;
    return Math.max(0.5, value * 4);
  }, [correlationMethod]);

  return (
    <div className="relative w-full rounded-xl overflow-hidden bg-slate-900/50 border border-slate-700">
      <ForceGraph2D
        ref={graphRef as any}
        graphData={data}
        height={height}
        nodeLabel={(node: any) => node.name}
        nodeColor={nodeColor}
        nodeVal={nodeVal}
        linkColor={linkColor}
        linkWidth={linkWidth}
        linkDirectionalParticles={0}
        onNodeClick={handleNodeClick}
        onBackgroundClick={handleBackgroundClick}
        enableNodeDrag={true}
        enableZoomInteraction={true}
        enablePanInteraction={true}
        cooldownTicks={100}
        d3AlphaDecay={0.02}
        d3VelocityDecay={0.3}
      />
      
      {selectedNodes.length > 0 && (
        <div className="absolute top-4 left-4 bg-slate-800/90 backdrop-blur-sm rounded-lg p-3 border border-slate-600">
          <p className="text-sm text-slate-300 mb-2">已选择 {selectedNodes.length} 个节点</p>
          <div className="text-xs text-slate-400 space-y-1">
            {selectedNodes.map(node => (
              <div key={node} className="text-cyan-400 truncate max-w-xs">• {node}</div>
            ))}
          </div>
          {selectedNodes.length === 2 && (
            <p className="text-xs text-yellow-400 mt-2">正在跳转详情页...</p>
          )}
        </div>
      )}
      
      <div className="absolute bottom-4 right-4 bg-slate-800/90 backdrop-blur-sm rounded-lg p-3 border border-slate-600">
        <p className="text-xs text-slate-400 mb-2">图例</p>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-purple-500"></div>
            <span className="text-xs text-slate-300">强关联 (≥0.7)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-cyan-500"></div>
            <span className="text-xs text-slate-300">中关联 (≥0.5)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span className="text-xs text-slate-300">弱关联 (≥0.3)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
