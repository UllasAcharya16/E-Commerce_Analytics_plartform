'use client';

import { useState } from 'react';
import { GitBranch, Database, FileText, BarChart3, Brain, ArrowRight, Shield } from 'lucide-react';

const NODES = {
  customers: {
    id: 'customers',
    name: 'customers',
    type: 'BigQuery Table',
    classification: 'Confidential',
    description: 'E-commerce customer registration profiles and regional locations.',
    owner: 'Data Engineering Team',
    x: 80,
    y: 80,
    parents: [],
    children: ['orders']
  },
  products: {
    id: 'products',
    name: 'products',
    type: 'BigQuery Table',
    classification: 'Internal',
    description: 'Master list of items for sale, category lines, unit pricing, and stock.',
    owner: 'Product Team',
    x: 80,
    y: 280,
    parents: [],
    children: ['orders']
  },
  orders: {
    id: 'orders',
    name: 'orders (Joined)',
    type: 'Processed Table',
    classification: 'Internal',
    description: 'Transactional records linking customers, products, pricing, and purchase dates.',
    owner: 'Data Engineering Team',
    x: 320,
    y: 180,
    parents: ['customers', 'products'],
    children: ['revenue_summary']
  },
  revenue_summary: {
    id: 'revenue_summary',
    name: 'revenue_summary',
    type: 'Materialized View',
    classification: 'Internal',
    description: 'Aggregated monthly revenues and order totals per product category.',
    owner: 'Data Engineering Team',
    x: 560,
    y: 180,
    parents: ['orders'],
    children: ['revenue_dashboard', 'sales_prediction']
  },
  revenue_dashboard: {
    id: 'revenue_dashboard',
    name: 'Looker Dashboard',
    type: 'BI Report',
    classification: 'Internal',
    description: 'Executive Looker Studio report compiling monthly sales trends and product margins.',
    owner: 'BI Team',
    x: 800,
    y: 80,
    parents: ['revenue_summary'],
    children: []
  },
  sales_prediction: {
    id: 'sales_prediction',
    name: 'Sales Prediction Model',
    type: 'BigQuery ML',
    classification: 'Internal',
    description: 'Linear Regression model forecasting product demand and sales trends.',
    owner: 'Data Science Team',
    x: 800,
    y: 280,
    parents: ['revenue_summary'],
    children: []
  }
};

const EDGES = [
  { source: 'customers', target: 'orders' },
  { source: 'products', target: 'orders' },
  { source: 'orders', target: 'revenue_summary' },
  { source: 'revenue_summary', target: 'revenue_dashboard' },
  { source: 'revenue_summary', target: 'sales_prediction' }
];

export default function LineageGraph() {
  const [selectedNode, setSelectedNode] = useState('orders');
  const [hoveredNode, setHoveredNode] = useState(null);

  const activeNodeId = hoveredNode || selectedNode;
  const activeNode = NODES[activeNodeId];

  // Helper to compute curve path between nodes
  const getBezierPath = (x1, y1, x2, y2) => {
    const controlOffset = 80;
    return `M ${x1} ${y1} C ${x1 + controlOffset} ${y1}, ${x2 - controlOffset} ${y2}, ${x2} ${y2}`;
  };

  // Helper to check if an edge is highlighted
  const isEdgeHighlighted = (source, target) => {
    if (!activeNodeId) return false;
    
    // Upstream highlight
    if (activeNodeId === target) {
      if (activeNode.parents.includes(source)) return 'upstream';
      // Recursive check for customer/product inputs when highlighting revenue_summary
      if (target === 'revenue_summary' && source === 'orders') return 'upstream';
      if (target === 'revenue_summary' && ['customers', 'products'].includes(source)) return 'upstream';
    }

    // Downstream highlight
    if (activeNodeId === source) {
      if (activeNode.children.includes(target)) return 'downstream';
    }

    // Secondary downstream highlight
    if (activeNodeId === 'orders' && source === 'revenue_summary') return 'downstream';
    if (activeNodeId === 'customers' && source === 'orders') return 'downstream';
    if (activeNodeId === 'products' && source === 'orders') return 'downstream';
    if (['customers', 'products', 'orders'].includes(activeNodeId) && ['revenue_summary', 'revenue_dashboard', 'sales_prediction'].includes(target)) return 'downstream';

    return false;
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
      {/* SVG Canvas Board */}
      <div className="xl:col-span-3 glass-card rounded-2xl p-6 border border-zinc-800 relative min-h-[400px] overflow-x-auto">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-6 flex items-center space-x-1.5">
          <GitBranch className="w-4 h-4 text-indigo-400" />
          <span>Interactive Metadata Lineage Pipeline</span>
        </h3>

        {/* Lineage Graph Canvas */}
        <div className="relative w-[920px] h-[360px] mx-auto">
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            {/* Draw Path Lines */}
            {EDGES.map((edge) => {
              const srcNode = NODES[edge.source];
              const tgtNode = NODES[edge.target];
              const highlight = isEdgeHighlighted(edge.source, edge.target);

              return (
                <path
                  key={`${edge.source}-${edge.target}`}
                  d={getBezierPath(srcNode.x + 80, srcNode.y + 24, tgtNode.x - 20, tgtNode.y + 24)}
                  fill="transparent"
                  stroke={
                    highlight === 'upstream'
                      ? '#f59e0b' // amber
                      : highlight === 'downstream'
                      ? '#10b981' // emerald
                      : '#27272a' // zinc-800
                  }
                  strokeWidth={highlight ? 3 : 1.5}
                  className="transition-all duration-300"
                />
              );
            })}
          </svg>

          {/* Render Nodes */}
          {Object.values(NODES).map((node) => {
            const isSelected = selectedNode === node.id;
            const isHovered = hoveredNode === node.id;
            
            // Determine Node Icon
            let Icon = Database;
            if (node.type.includes('View')) Icon = FileText;
            if (node.type.includes('BI')) Icon = BarChart3;
            if (node.type.includes('ML')) Icon = Brain;

            return (
              <div
                key={node.id}
                style={{ left: `${node.x}px`, top: `${node.y}px` }}
                onMouseEnter={() => setHoveredNode(node.id)}
                onMouseLeave={() => setHoveredNode(null)}
                onClick={() => setSelectedNode(node.id)}
                className={`absolute w-48 p-3.5 rounded-xl border cursor-pointer select-none transition-all duration-200 z-10 ${
                  isHovered || isSelected
                    ? 'bg-zinc-900 border-indigo-500 shadow-lg shadow-indigo-500/10'
                    : 'bg-zinc-950/80 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <div className={`p-1.5 rounded-lg ${
                    isSelected ? 'bg-indigo-600 text-white' : 'bg-zinc-900 text-zinc-400'
                  }`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-white truncate">{node.name}</h4>
                    <span className="text-[9px] text-zinc-500 font-semibold uppercase">{node.type}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Details inspector sidebar */}
      <div className="glass-card rounded-2xl p-6 border border-zinc-800 space-y-6 h-fit">
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider pb-3 border-b border-zinc-850">
            Node Inspector
          </h3>
          {activeNode ? (
            <div className="space-y-4 mt-4">
              {/* Title name */}
              <div>
                <h4 className="text-md font-bold text-white">{activeNode.name}</h4>
                <div className="flex items-center space-x-2 mt-1.5">
                  <span className="text-[10px] bg-zinc-900 border border-zinc-850 px-2 py-0.5 rounded font-bold uppercase text-zinc-400">
                    {activeNode.type}
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                    activeNode.classification === 'Public'
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : activeNode.classification === 'Internal'
                      ? 'bg-blue-500/10 text-blue-400'
                      : activeNode.classification === 'Confidential'
                      ? 'bg-amber-500/10 text-amber-400'
                      : 'bg-rose-500/10 text-rose-500'
                  }`}>
                    {activeNode.classification}
                  </span>
                </div>
              </div>

              {/* Description */}
              <p className="text-zinc-400 text-xs leading-relaxed">{activeNode.description}</p>

              {/* Data Stewardship */}
              <div className="space-y-2 pt-2 border-t border-zinc-850 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Steward Owner:</span>
                  <span className="text-zinc-300 font-semibold">{activeNode.owner}</span>
                </div>
              </div>

              {/* Parents / Children links */}
              <div className="space-y-3 pt-3 border-t border-zinc-850 text-xs">
                <div>
                  <span className="text-zinc-500 font-bold block mb-1">Upstream Inputs (Parents)</span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeNode.parents.map(p => (
                      <span key={p} className="bg-zinc-950 border border-zinc-850 px-2 py-0.5 rounded text-[10px] text-zinc-400 font-mono">
                        {p}
                      </span>
                    ))}
                    {activeNode.parents.length === 0 && (
                      <span className="text-zinc-500 italic text-[11px]">No upstream dependencies (Raw source)</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="text-zinc-500 font-bold block mb-1">Downstream Consumers (Children)</span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeNode.children.map(c => (
                      <span key={c} className="bg-zinc-950 border border-zinc-850 px-2 py-0.5 rounded text-[10px] text-zinc-400 font-mono">
                        {c}
                      </span>
                    ))}
                    {activeNode.children.length === 0 && (
                      <span className="text-zinc-500 italic text-[11px]">No downstream outputs (Consumer terminal)</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-zinc-500 text-xs italic mt-4">Hover/Select a lineage node to inspect dataflows.</p>
          )}
        </div>
      </div>
    </div>
  );
}
