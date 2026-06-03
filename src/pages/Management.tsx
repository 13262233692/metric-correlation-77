import { useState, useEffect } from 'react';
import { Database, RefreshCw, Server, CheckCircle, XCircle, Play } from 'lucide-react';
import { getPrometheusConfig, updatePrometheusConfig, syncMetrics, triggerCompute, getMetrics } from '../lib/api';
import type { Metric } from '../../shared/types';

export function Management() {
  const [config, setConfig] = useState({ url: 'http://localhost:9090', status: 'disconnected' as 'connected' | 'disconnected' });
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isComputing, setIsComputing] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');

  useEffect(() => {
    loadConfig();
    loadMetrics();
  }, []);

  async function loadConfig() {
    try {
      const result = await getPrometheusConfig();
      setConfig(result);
    } catch (error) {
      console.error('Failed to load config:', error);
    }
  }

  async function loadMetrics() {
    try {
      const result = await getMetrics();
      setMetrics(result);
    } catch (error) {
      console.error('Failed to load metrics:', error);
    }
  }

  async function handleSaveConfig() {
    setSaveStatus('saving');
    try {
      const result = await updatePrometheusConfig({ url: config.url });
      setSaveStatus(result.success ? 'success' : 'error');
      setConfig(prev => ({ ...prev, status: result.connected ? 'connected' : 'disconnected' }));
    } catch (error) {
      setSaveStatus('error');
    }
    setTimeout(() => setSaveStatus('idle'), 2000);
  }

  async function handleSync() {
    setIsSyncing(true);
    try {
      await syncMetrics(true);
      await loadMetrics();
    } catch (error) {
      console.error('Failed to sync:', error);
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleCompute() {
    setIsComputing(true);
    try {
      await triggerCompute(true);
    } catch (error) {
      console.error('Failed to compute:', error);
    } finally {
      setIsComputing(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">数据管理</h1>
        <p className="text-slate-400">配置Prometheus连接和管理指标数据</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 rounded-xl bg-cyan-500/20">
              <Server className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">Prometheus 配置</h2>
              <p className="text-sm text-slate-400">配置Prometheus服务器连接</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm text-slate-400 mb-2">服务器地址</label>
              <input
                type="text"
                value={config.url}
                onChange={(e) => setConfig(prev => ({ ...prev, url: e.target.value }))}
                placeholder="http://localhost:9090"
                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all"
              />
            </div>

            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-400">连接状态:</span>
              {config.status === 'connected' ? (
                <span className="flex items-center gap-1 text-green-400 text-sm">
                  <CheckCircle className="w-4 h-4" />
                  已连接
                </span>
              ) : (
                <span className="flex items-center gap-1 text-orange-400 text-sm">
                  <XCircle className="w-4 h-4" />
                  Mock模式
                </span>
              )}
            </div>

            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
              <p className="text-xs text-slate-400">
                <span className="text-yellow-400">提示:</span> 如果没有真实的Prometheus服务器，系统将使用模拟数据进行演示。
              </p>
            </div>

            <button
              onClick={handleSaveConfig}
              disabled={saveStatus === 'saving'}
              className={`w-full py-3 rounded-xl font-medium transition-all ${
                saveStatus === 'success'
                  ? 'bg-green-500 text-white'
                  : saveStatus === 'error'
                  ? 'bg-red-500 text-white'
                  : 'bg-cyan-500 hover:bg-cyan-600 text-white'
              }`}
            >
              {saveStatus === 'saving' ? '保存中...' : saveStatus === 'success' ? '✓ 已保存' : saveStatus === 'error' ? '保存失败' : '保存配置'}
            </button>
          </div>
        </div>

        <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 rounded-xl bg-purple-500/20">
              <Play className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">操作面板</h2>
              <p className="text-sm text-slate-400">手动触发数据同步和计算</p>
            </div>
          </div>

          <div className="space-y-4">
            <button
              onClick={handleSync}
              disabled={isSyncing}
              className="w-full flex items-center justify-center gap-3 py-4 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl text-white font-medium transition-all disabled:opacity-50"
            >
              {isSyncing ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <RefreshCw className="w-5 h-5" />
              )}
              {isSyncing ? '同步中...' : '同步指标数据'}
            </button>

            <button
              onClick={handleCompute}
              disabled={isComputing}
              className="w-full flex items-center justify-center gap-3 py-4 bg-gradient-to-r from-cyan-500 to-purple-500 hover:from-cyan-600 hover:to-purple-600 rounded-xl text-white font-medium transition-all disabled:opacity-50"
            >
              {isComputing ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <Database className="w-5 h-5" />
              )}
              {isComputing ? '计算中...' : '重新计算关联矩阵'}
            </button>

            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="bg-slate-800/50 rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-white">{metrics.length}</p>
                <p className="text-xs text-slate-400">指标总数</p>
              </div>
              <div className="bg-slate-800/50 rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-white">{Math.floor(metrics.length * (metrics.length - 1) / 2)}</p>
                <p className="text-xs text-slate-400">关联对数量</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-green-500/20">
              <Database className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">指标列表</h2>
              <p className="text-sm text-slate-400">当前系统中的所有监控指标</p>
            </div>
          </div>
          <span className="text-sm text-slate-400">共 {metrics.length} 个指标</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-700">
                <th className="text-left py-3 px-4 text-sm font-medium text-slate-400">指标名称</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-slate-400">类型</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-slate-400">说明</th>
              </tr>
            </thead>
            <tbody>
              {metrics.slice(0, 15).map((metric, index) => (
                <tr
                  key={metric.name}
                  className={`border-b border-slate-700/50 hover:bg-slate-800/30 transition-colors ${
                    index % 2 === 0 ? 'bg-slate-800/20' : ''
                  }`}
                >
                  <td className="py-3 px-4">
                    <span className="font-mono text-sm text-cyan-400">{metric.name}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-1 bg-slate-700/50 rounded text-xs text-slate-300">
                      {metric.type}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-sm text-slate-400">{metric.help || '-'}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {metrics.length > 15 && (
          <p className="text-center text-sm text-slate-500 mt-4">
            还有 {metrics.length - 15} 个指标未显示...
          </p>
        )}
      </div>
    </div>
  );
}
