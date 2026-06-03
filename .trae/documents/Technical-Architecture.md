## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        A["React 前端应用"]
        B["关联图组件 (Force-graph)"]
        C["图表组件 (ECharts)"]
        D["状态管理 (Zustand)"]
    end
    
    subgraph "后端API层"
        E["Express API 服务"]
        F["Prometheus 数据提取模块"]
        G["关联计算引擎"]
    end
    
    subgraph "数据层"
        H["Prometheus 服务器"]
        I["本地缓存 (Node Cache)"]
    end
    
    A --> E
    B --> D
    C --> D
    E --> F
    E --> G
    F --> H
    F --> I
    G --> I
```

## 2. 技术描述

### 2.1 技术栈选型
- **前端框架**：React@18 + TypeScript + Vite
- **样式方案**：TailwindCSS@3
- **状态管理**：Zustand
- **网络图可视化**：react-force-graph-2d
- **图表库**：ECharts@5
- **图标库**：lucide-react
- **后端框架**：Express@4 + TypeScript
- **数据缓存**：node-cache
- **数值计算**：ml.js (Pearson) + 自定义互信息实现
- **HTTP客户端**：axios

### 2.2 核心依赖说明
- **react-force-graph-2d**：高性能力导向网络图组件，支持大数据量渲染
- **ECharts**：功能完善的图表库，支持散点图、时间序列、热力图等
- **ml.js**：机器学习库，提供Pearson相关系数计算
- **node-cache**：内存缓存，存储计算结果避免重复计算

## 3. 路由定义

| 路由 | 页面 | 用途 |
|-------|------|---------|
| / | 仪表板首页 | 指标概览和关联热力图 |
| /correlation | 关联分析 | 网络图可视化和筛选 |
| /metrics/:metricA/:metricB | 指标详情 | 散点图对比和时间序列分析 |
| /management | 数据管理 | Prometheus配置和指标管理 |

## 4. API 定义

### 4.1 TypeScript 类型定义

```typescript
// 指标数据点
interface MetricDataPoint {
  timestamp: number;
  value: number;
}

// 指标元信息
interface Metric {
  name: string;
  help: string;
  type: 'counter' | 'gauge' | 'histogram' | 'summary';
  labels: Record<string, string>;
  lastUpdated: number;
}

// 关联计算结果
interface CorrelationResult {
  metricA: string;
  metricB: string;
  pearson: number;
  mutualInformation: number;
  pValue?: number;
  sampleCount: number;
}

// 网络图节点
interface GraphNode {
  id: string;
  name: string;
  type: string;
  val: number;
  color: string;
}

// 网络图边
interface GraphEdge {
  source: string;
  target: string;
  pearson: number;
  mutualInformation: number;
  value: number;
}

// 网络图数据
interface GraphData {
  nodes: GraphNode[];
  links: GraphEdge[];
}
```

### 4.2 API 接口

| 方法 | 路径 | 描述 | 请求参数 | 响应 |
|------|------|------|----------|------|
| GET | /api/metrics | 获取指标列表 | `{ search?: string, type?: string }` | `Metric[]` |
| GET | /api/metrics/:name/data | 获取单个指标数据 | `{ start?: number, end?: number, step?: number }` | `MetricDataPoint[]` |
| GET | /api/correlation/matrix | 获取关联矩阵 | `{ method?: 'pearson' \| 'mi' \| 'both', threshold?: number }` | `CorrelationResult[]` |
| GET | /api/correlation/graph | 获取网络图数据 | `{ method?: 'pearson' \| 'mi', threshold?: number, topN?: number }` | `GraphData` |
| GET | /api/correlation/:metricA/:metricB | 获取两个指标的详细关联 | `{ start?: number, end?: number }` | `{ pearson: number, mutualInformation: number, dataA: MetricDataPoint[], dataB: MetricDataPoint[] }` |
| POST | /api/config/prometheus | 配置Prometheus连接 | `{ url: string, username?: string, password?: string }` | `{ success: boolean }` |
| GET | /api/config/prometheus | 获取Prometheus配置 | - | `{ url: string, status: 'connected' \| 'disconnected' }` |
| POST | /api/sync | 同步指标数据 | `{ force?: boolean }` | `{ success: boolean, metricsCount: number }` |
| POST | /api/compute | 触发关联计算 | `{ force?: boolean }` | `{ success: boolean, pairsCount: number }` |

## 5. 服务器架构图

```mermaid
graph LR
    A["API Controller Layer"] --> B["Service Layer"]
    B --> C["Data Access Layer"]
    C --> D["Cache Layer (node-cache)"]
    C --> E["Prometheus Client"]
    E --> F["Prometheus Server"]
    
    subgraph "Controller"
        A1["MetricsController"]
        A2["CorrelationController"]
        A3["ConfigController"]
    end
    
    subgraph "Service"
        B1["PrometheusService"]
        B2["CorrelationService"]
        B3["CacheService"]
    end
```

### 5.1 目录结构

```
api/
├── src/
│   ├── controllers/
│   │   ├── metrics.controller.ts
│   │   ├── correlation.controller.ts
│   │   └── config.controller.ts
│   ├── services/
│   │   ├── prometheus.service.ts
│   │   ├── correlation.service.ts
│   │   └── cache.service.ts
│   ├── types/
│   │   └── index.ts
│   ├── utils/
│   │   ├── pearson.ts
│   │   ├── mutualInfo.ts
│   │   └── prometheus.ts
│   ├── config/
│   │   └── index.ts
│   ├── middleware/
│   └── index.ts
└── package.json
```

## 6. 数据模型

### 6.1 缓存数据结构

```typescript
// 缓存键定义
enum CacheKeys {
  METRICS_LIST = 'metrics:list',
  METRIC_DATA = 'metric:data:',
  CORRELATION_MATRIX = 'correlation:matrix',
  CORRELATION_GRAPH = 'correlation:graph',
  PROMETHEUS_CONFIG = 'config:prometheus',
}

// 缓存配置
interface CacheConfig {
  stdTTL: number;      // 默认过期时间（秒）
  checkperiod: number; // 清理检查周期
  maxKeys: number;     // 最大键数量
}
```

### 6.2 Prometheus 查询配置

```typescript
interface PrometheusConfig {
  url: string;
  username?: string;
  password?: string;
  scrapeInterval: number;    // 采集间隔（秒）
  defaultTimeRange: number;  // 默认查询时间范围（秒）
  defaultStep: number;       // 默认采样步长（秒）
  timeout: number;           // 请求超时（毫秒）
}
```
