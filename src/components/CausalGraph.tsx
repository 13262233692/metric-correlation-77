import { useEffect, useRef, useCallback } from 'react';
import ForceGraph2D, { ForceGraphMethods } from 'react-force-graph-2d';
import { useNavigate } from 'react-router-dom';
import type { CausalDiscoveryResult, CausalEdge } from '../../shared/types';

interface CausalGraphProps {
  data: CausalDiscoveryResult;
  height?: number;
}

export function CausalGraph({ data, height = 600 }: CausalGraphProps) {
  const graphRef = useRef<ForceGraphMethods | null>(null);
  const navigate = useNavigate();
  const selectedEdgeRef = useRef<CausalEdge | null>(null);

  const graphData = useCallback(() => {
    const nodeSet = new Set<string>();
    data.graph.edges.forEach(e => {
      nodeSet.add(e.source);
      nodeSet.add(e.target);
    });

    const nodes = data.graph.nodes
      .filter(n => nodeSet.has(n.id))
      .map(n => ({
        ...n,
        val: 8,
      }));

    const links = data.graph.edges.map(e => ({
      source: e.source,
      target: e.target,
      weight: e.weight,
      confidence: e.confidence,
      method: e.method,
      isDirected: e.isDirected,
    }));

    return { nodes, links };
  }, [data]);

  const handleNodeClick = useCallback((node: any) => {
    navigate(`/correlation?search=${encodeURIComponent(node.id)}`);
  }, [navigate]);

  const handleLinkClick = useCallback((link: any) => {
    const source = typeof link.source === 'object' ? link.source.id : link.source;
    const target = typeof link.target === 'object' ? link.target.id : link.target;
    navigate(`/metrics/${encodeURIComponent(source)}/${encodeURIComponent(target)}`);
  }, [navigate]);

  const linkDirectionalParticles = useCallback((link: any) => {
    const speed = link.confidence * 3;
    return link.isDirected ? speed : 0;
  }, []);

  const linkDirectionalParticleWidth = useCallback((link: any) => {
    return link.confidence * 3;
  }, []);

  const linkDirectionalParticleColor = useCallback((link: any) => {
    if (link.method === 'both') return '#F59E0B';
    if (link.method === 'time-lag') return '#8B5CF6';
    return '#06B6D4';
  }, []);

  const linkColor = useCallback((link: any) => {
    if (link.confidence >= 0.8) return '#8B5CF6';
    if (link.confidence >= 0.6) return '#06B6D4';
    if (link.confidence >= 0.5) return '#10B981';
    return '#64748B';
  }, []);

  const linkWidth = useCallback((link: any) => {
    return Math.max(1, link.confidence * 3);
  }, []);

  const nodeColor = useCallback((node: any) => {
    return node.color || '#64748B';
  }, []);

  const nodeVal = useCallback((node: any) => {
    const outDegree = data.graph.edges.filter(e => e.source === node.id).length;
    const inDegree = data.graph.edges.filter(e => e.target === node.id).length;
    return 5 + (outDegree + inDegree) * 2;
  }, [data]);

  useEffect(() => {
    if (graphRef.current) {
      graphRef.current.d3Force('charge')?.strength(-400);
      graphRef.current.d3Force('link')?.distance(150);
      graphRef.current.d3Force('link')?.strength(0.8);
      graphRef.current.d3ReheatSimulation();
    }
  }, [data]);

  const formatMethod = (method: string) => {
    switch (method) {
      case 'pc': return 'PC算法';
      case 'time-lag': return '时间滞后';
      case 'both': return '混合验证';
      default: return method;
    }
  };

  return (
    <div className="relative w-full rounded-xl overflow-hidden bg-slate-900/50 border border-slate-700">
      <ForceGraph2D
        ref={graphRef as any}
        graphData={graphData()}
        height={height}
        nodeLabel={(node: any) => {
          const outDegree = data.graph.edges.filter(e => e.source === node.id).length;
          const inDegree = data.graph.edges.filter(e => e.target === node.id).length;
          return `${node.name}\n出度: ${outDegree}, 入度: ${inDegree}`;
        }}
        nodeColor={nodeColor}
        nodeVal={nodeVal}
        linkColor={linkColor}
        linkWidth={linkWidth}
        linkDirectionalParticles={linkDirectionalParticles}
        linkDirectionalParticleWidth={linkDirectionalParticleWidth}
        linkDirectionalParticleColor={linkDirectionalParticleColor}
        onNodeClick={handleNodeClick}
        onLinkClick={handleLinkClick}
        enableNodeDrag={true}
        enableZoomInteraction={true}
        enablePanInteraction={true}
        cooldownTicks={150}
        d3AlphaDecay={0.02}
        d3VelocityDecay={0.3}
        linkLabel={(link: any) => {
          const source = typeof link.source === 'object' ? link.source.name : link.source;
          const target = typeof link.target === 'object' ? link.target.name : link.target;
          return `${source} → ${target}\n置信度: ${link.confidence.toFixed(4)}\n方法: ${formatMethod(link.method)}`;
        }}
        linkHoverPrecision={5}
      />

      <div className="absolute top-4 left-4 bg-slate-800/90 backdrop-blur-sm rounded-lg p-4 border border-slate-600">
        <p className="text-sm font-medium text-white mb-2">因果发现统计</p>
        <div className="text-xs text-slate-400 space-y-1">
          <div className="flex justify-between gap-4">
            <span>节点数:</span>
            <span className="text-cyan-400 font-mono">{data.graph.nodes.length}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span>有向边数:</span>
            <span className="text-purple-400 font-mono">{data.graph.edges.length}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span>独立性检验:</span>
            <span className="text-green-400 font-mono">{data.independenceTests}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span>计算耗时:</span>
            <span className="text-orange-400 font-mono">{data.processingTime}ms</span>
          </div>
        </div>
      </div>

      <div className="absolute top-4 right-4 bg-slate-800/90 backdrop-blur-sm rounded-lg p-4 border border-slate-600">
        <p className="text-sm text-slate-400 mb-2">当前算法: <span className="text-cyan-400 font-medium">
          {data.algorithm === 'pc' ? 'PC算法' : data.algorithm === 'time-lag' ? '时间滞后' : '混合模式'}
        </span></p>
        <p className="text-xs text-slate-500">置信度阈值: {data.confidenceThreshold}</p>
      </div>

      <div className="absolute bottom-4 right-4 bg-slate-800/90 backdrop-blur-sm rounded-lg p-4 border border-slate-600">
        <p className="text-xs text-slate-400 mb-2">图例</p>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-purple-500"></div>
            <span className="text-xs text-slate-300">高置信 (≥0.8)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-cyan-500"></div>
            <span className="text-xs text-slate-300">中置信 (≥0.6)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span className="text-xs text-slate-300">低置信 (≥0.5)</span>
          </div>
          <div className="border-t border-slate-700 pt-2 mt-2">
            <p className="text-xs text-slate-500 mb-1">粒子颜色</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-cyan-500"></div>
              <span className="text-xs text-slate-400">PC</span>
              <div className="w-2 h-2 rounded-full bg-purple-500 ml-2"></div>
              <span className="text-xs text-slate-400">滞后</span>
              <div className="w-2 h-2 rounded-full bg-orange-500 ml-2"></div>
              <span className="text-xs text-slate-400">混合</span>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-4 left-4 bg-slate-800/90 backdrop-blur-sm rounded-lg p-3 border border-slate-600">
        <p className="text-xs text-slate-400">
          <span className="text-cyan-400">→</span> 箭头方向表示因果方向<br/>
          <span className="text-slate-500">点击节点或边查看详情</span>
        </p>
      </div>
    </div>
  );
}
