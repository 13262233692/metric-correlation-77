import { useEffect, useState } from 'react';
import { Search, RefreshCw, GitBranch, ArrowRight } from 'lucide-react';
import { CorrelationGraph } from '../components/CorrelationGraph';
import { CausalGraph } from '../components/CausalGraph';
import { getCorrelationGraph, getCausalGraph } from '../lib/api';
import { useAppStore } from '../store/useAppStore';
import type { GraphData, CausalDiscoveryResult } from '../../shared/types';

type ViewMode = 'correlation' | 'causal';
type CausalAlgorithm = 'pc' | 'time-lag' | 'hybrid';

export function CorrelationAnalysis() {
  const {
    correlationMethod,
    setCorrelationMethod,
    threshold,
    setThreshold,
    setGraphData,
    resetSelection,
  } = useAppStore();
  
  const [viewMode, setViewMode] = useState<ViewMode>('correlation');
  const [graphData, setGraphDataState] = useState<GraphData | null>(null);
  const [causalData, setCausalData] = useState<CausalDiscoveryResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [causalAlgorithm, setCausalAlgorithm] = useState<CausalAlgorithm>('hybrid');
  const [causalAlpha, setCausalAlpha] = useState(0.05);
  const [causalMaxLag, setCausalMaxLag] = useState(30);
  const [causalConfidence, setCausalConfidence] = useState(0.5);

  useEffect(() => {
    if (viewMode === 'correlation') {
      loadCorrelationGraph();
    } else {
      loadCausalGraph();
    }
  }, [viewMode, correlationMethod, threshold, causalAlgorithm, causalAlpha, causalMaxLag, causalConfidence]);

  async function loadCorrelationGraph() {
    setIsLoading(true);
    try {
      const data = await getCorrelationGraph(correlationMethod, threshold, 80);
      setGraphData(data);
      setGraphDataState(data);
    } catch (error) {
      console.error('Failed to load graph data:', error);
    } finally {
      setIsLoading(false);
    }
  }

  async function loadCausalGraph() {
    setIsLoading(true);
    try {
      const data = await getCausalGraph(causalAlgorithm, causalAlpha, causalMaxLag, causalConfidence, 50);
      setCausalData(data);
    } catch (error) {
      console.error('Failed to load causal graph data:', error);
    } finally {
      setIsLoading(false);
    }
  }

  const refreshData = () => {
    if (viewMode === 'correlation') {
      loadCorrelationGraph();
    } else {
      loadCausalGraph();
    }
  };

  const filteredGraphData = graphData && searchQuery
    ? {
        nodes: graphData.nodes.filter(n => 
          n.name.toLowerCase().includes(searchQuery.toLowerCase())
        ),
        links: graphData.links.filter(l => 
          typeof l.source === 'string' && typeof l.target === 'string' &&
          l.source.toLowerCase().includes(searchQuery.toLowerCase()) ||
          l.target.toLowerCase().includes(searchQuery.toLowerCase())
        ),
      }
    : graphData;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">关联与因果分析</h1>
          <p className="text-slate-400">探索指标间的关联关系和潜在的因果结构</p>
        </div>
        <button
          onClick={refreshData}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-all"
        >
          <RefreshCw className="w-4 h-4" />
          刷新
        </button>
      </div>

      <div className="flex gap-2 bg-slate-900/50 p-1.5 rounded-xl border border-slate-700/50 w-fit">
        <button
          onClick={() => setViewMode('correlation')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all ${
            viewMode === 'correlation'
              ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/25'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <GitBranch className="w-4 h-4" />
          关联图
        </button>
        <button
          onClick={() => setViewMode('causal')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all ${
            viewMode === 'causal'
              ? 'bg-purple-500 text-white shadow-lg shadow-purple-500/25'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <ArrowRight className="w-4 h-4" />
          因果推断
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 space-y-6">
          {viewMode === 'correlation' && (
            <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
              <h3 className="text-lg font-semibold text-white mb-4">关联分析设置</h3>
              
              <div className="space-y-5">
                <div>
                  <label className="block text-sm text-slate-400 mb-2">关联算法</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => { setCorrelationMethod('pearson'); resetSelection(); }}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                        correlationMethod === 'pearson'
                          ? 'bg-cyan-500 text-white'
                          : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                      }`}
                    >
                      Pearson
                    </button>
                    <button
                      onClick={() => { setCorrelationMethod('mi'); resetSelection(); }}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                        correlationMethod === 'mi'
                          ? 'bg-purple-500 text-white'
                          : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                      }`}
                    >
                      互信息
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-slate-400 mb-2">
                    关联阈值: {threshold.toFixed(2)}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={threshold}
                    onChange={(e) => setThreshold(parseFloat(e.target.value))}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-1">
                    <span>0</span>
                    <span>0.5</span>
                    <span>1.0</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-slate-400 mb-2">搜索指标</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="输入指标名称..."
                      className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {viewMode === 'causal' && (
            <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
              <h3 className="text-lg font-semibold text-white mb-4">因果推断设置</h3>
              
              <div className="space-y-5">
                <div>
                  <label className="block text-sm text-slate-400 mb-2">因果发现算法</label>
                  <div className="space-y-2">
                    {(['pc', 'time-lag', 'hybrid'] as const).map((alg) => (
                      <button
                        key={alg}
                        onClick={() => setCausalAlgorithm(alg)}
                        className={`w-full py-2 px-3 rounded-lg text-sm font-medium transition-all text-left ${
                          causalAlgorithm === alg
                            ? 'bg-purple-500 text-white'
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                        }`}
                      >
                        {alg === 'pc' && 'PC算法 (基于条件独立性)'}
                        {alg === 'time-lag' && '时间滞后法'}
                        {alg === 'hybrid' && '混合模式 (推荐)'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-slate-400 mb-2">
                    显著性水平 α: {causalAlpha}
                  </label>
                  <input
                    type="range"
                    min="0.01"
                    max="0.2"
                    step="0.01"
                    value={causalAlpha}
                    onChange={(e) => setCausalAlpha(parseFloat(e.target.value))}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-1">
                    <span>0.01</span>
                    <span>0.1</span>
                    <span>0.2</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-slate-400 mb-2">
                    最大滞后步长: {causalMaxLag}
                  </label>
                  <input
                    type="range"
                    min="5"
                    max="120"
                    step="5"
                    value={causalMaxLag}
                    onChange={(e) => setCausalMaxLag(parseInt(e.target.value))}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-1">
                    <span>5</span>
                    <span>60</span>
                    <span>120</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-slate-400 mb-2">
                    置信度阈值: {causalConfidence.toFixed(2)}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={causalConfidence}
                    onChange={(e) => setCausalConfidence(parseFloat(e.target.value))}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-1">
                    <span>0</span>
                    <span>0.5</span>
                    <span>1.0</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">操作提示</h3>
            <div className="space-y-3 text-sm text-slate-400">
              <div className="flex items-start gap-2">
                <span className="text-cyan-400">•</span>
                <span>点击节点或边可跳转至详情页</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-cyan-400">•</span>
                <span>拖拽节点可以调整位置</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-cyan-400">•</span>
                <span>鼠标滚轮可以缩放视图</span>
              </div>
              {viewMode === 'causal' && (
                <div className="flex items-start gap-2">
                  <span className="text-purple-400">•</span>
                  <span>箭头方向表示推断的因果方向</span>
                </div>
              )}
            </div>
          </div>

          {viewMode === 'causal' && (
            <div className="bg-gradient-to-br from-purple-900/30 to-cyan-900/30 backdrop-blur-sm rounded-2xl border border-purple-700/30 p-6">
              <h3 className="text-sm font-semibold text-purple-300 mb-3">关于因果推断</h3>
              <div className="text-xs text-slate-400 space-y-2">
                <p><span className="text-cyan-400 font-medium">PC算法：</span>基于条件独立性测试，通过逐步移除边来学习因果结构。</p>
                <p><span className="text-purple-400 font-medium">时间滞后：</span>利用时间序列的先后关系推断因果方向。</p>
                <p><span className="text-orange-400 font-medium">混合模式：</span>结合两者优势，仅当两种方法都确认方向时才保留有向边。</p>
                <p className="text-slate-500 mt-2">⚠️ 因果推断结果仅为统计推测，需结合领域知识验证。</p>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 h-[700px] flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500 mx-auto mb-4"></div>
                <p className="text-slate-400">
                  {viewMode === 'correlation' ? '正在生成关联网络图...' : '正在进行因果推断分析...'}
                </p>
              </div>
            </div>
          ) : viewMode === 'correlation' && filteredGraphData && filteredGraphData.nodes.length > 0 ? (
            <CorrelationGraph data={filteredGraphData} height={700} />
          ) : viewMode === 'causal' && causalData && causalData.graph.edges.length > 0 ? (
            <CausalGraph data={causalData} height={700} />
          ) : (
            <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 h-[700px] flex items-center justify-center">
              <p className="text-slate-400">
                {viewMode === 'correlation' 
                  ? '没有找到符合条件的指标关联' 
                  : '未发现显著的因果关系，请尝试降低置信度阈值或更换算法'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
