
import React, { useState, useContext } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, BarChart, Bar, Cell } from 'recharts';
import { TrendingUp, PieChart, Landmark, Users, Vote, ExternalLink, Loader2, Sparkles, ShieldCheck, DollarSign, BarChart4, Briefcase, Zap, Activity, Sword, Medal, Award, FileText, Target, Scale, History, TrendingDown, ShieldAlert, Binary, AlertTriangle, Fingerprint, Eye } from 'lucide-react';
import { getRiskProfileAudit } from '../services/gemini';
import { AppContext } from '../context';
import type { Asset } from '../types';

const formatUsd = (value: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);

const InvestorDashboard: React.FC = () => {
  const context = useContext(AppContext);
  const assets: Asset[] = context?.state.assets ?? [];
  const [memo, setMemo] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasAuditConsent, setHasAuditConsent] = useState(false);
  const [activeMetric, setActiveMetric] = useState<string | null>(null);

  const activeAssets = assets.filter((asset) => asset.balance > 0);
  const totalValueUsd = activeAssets.reduce((total, asset) => total + asset.valueUsd, 0);
  const topAssets = [...activeAssets].sort((a, b) => b.valueUsd - a.valueUsd).slice(0, 5);
  const largestShare = totalValueUsd > 0 ? (topAssets[0]?.valueUsd ?? 0) / totalValueUsd * 100 : 0;
  const stableShare = totalValueUsd > 0
    ? activeAssets.filter((asset) => /usd|stable/i.test(`${asset.symbol} ${asset.name}`)).reduce((total, asset) => total + asset.valueUsd, 0) / totalValueUsd * 100
    : 0;
  const layers = new Set(activeAssets.map((asset) => asset.layer)).size;

  const metrics = [
    { id: 'positions', label: 'Active Positions', value: activeAssets.length.toString(), status: activeAssets.length > 0 ? 'Loaded' : 'Empty', progress: Math.min(100, activeAssets.length * 10), color: 'text-green-500' },
    { id: 'layers', label: 'Layers Represented', value: layers.toString(), status: layers > 0 ? 'Observed' : 'Empty', progress: Math.min(100, layers * 10), color: 'text-blue-500' },
    { id: 'concentration', label: 'Largest Position', value: `${largestShare.toFixed(1)}%`, status: largestShare > 50 ? 'Concentrated' : 'Diversified', progress: largestShare, color: largestShare > 50 ? 'text-yellow-500' : 'text-green-500' },
    { id: 'stable', label: 'Stablecoin Share', value: `${stableShare.toFixed(1)}%`, status: stableShare > 0 ? 'Observed' : 'None', progress: stableShare, color: 'text-emerald-500' },
  ];

  const runInstitutionalAudit = async () => {
    if (!hasAuditConsent) {
      setMemo('External risk audit requires explicit consent. Enable it above before sending portfolio metadata to the configured AI provider.');
      return;
    }
    if (activeAssets.length === 0) {
      setMemo('No wallet assets are available for a risk audit.');
      return;
    }
    setIsLoading(true);
    try {
      const result = await getRiskProfileAudit(activeAssets);
      setMemo(result || "Risk profile unavailable.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-10 animate-in fade-in duration-500 pb-24">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
             <Briefcase className="text-accent-earth" />
             <h2 className="text-3xl font-black tracking-tighter text-brand-deep uppercase italic">Research & Risk Enclave</h2>
          </div>
          <p className="text-brand-earth text-sm">Quantifying protocol-native moats and risk-adjusted valuation.</p>
        </div>
        <div className="flex items-center gap-4">
           <div className="bg-off-white border border-border px-6 py-4 rounded-[2rem] text-right group hover:border-orange-500/30 transition-all shadow-2xl">
              <p className="text-[10px] font-black uppercase text-brand-earth tracking-widest mb-1">Portfolio Value (Live)</p>
              <div className="flex items-center gap-2">
                 <span className="text-2xl font-mono font-bold text-accent-earth">{totalValueUsd > 0 ? formatUsd(totalValueUsd) : '—'}</span>
                 <TrendingUp size={16} className="text-green-500" />
              </div>
           </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-10">
          
          {/* Risk Matrix Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             {metrics.map((metric) => (
                <div
                  key={metric.id}
                  onClick={() => setActiveMetric(metric.id)}
                  className={`p-8 bg-off-white/40 border rounded-[2.5rem] transition-all cursor-pointer group relative overflow-hidden ${
                    activeMetric === metric.id ? 'border-orange-500/50 bg-orange-500/5' : 'border-border hover:border-brand-earth'
                  }`}
                >
                   <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform">
                      {metric.id === 'positions' ? <Briefcase size={80} /> : metric.id === 'layers' ? <Briefcase size={80} /> : metric.id === 'concentration' ? <Activity size={80} /> : <ShieldCheck size={80} />}
                   </div>
                   <div className="relative z-10 space-y-4">
                      <div className="flex justify-between items-start">
                         <h4 className="text-[10px] font-black uppercase text-brand-earth tracking-widest">{metric.label}</h4>
                         <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white border border-border ${metric.color}`}>
                            {metric.status}
                         </span>
                      </div>
                      <div className="flex items-baseline gap-2">
                         <span className="text-4xl font-mono font-bold text-brand-deep">{metric.value}</span>
                      </div>
                      <div className="w-full h-1 bg-white rounded-full overflow-hidden">
                         <div className={`h-full transition-all duration-1000 ${metric.color.replace('text-', 'bg-')}`} style={{ width: `${Math.max(0, Math.min(100, metric.progress))}%` }} />
                      </div>
                   </div>
                </div>
             ))}
          </div>

          {/* CRO Research Terminal */}
          <div className="bg-off-white/40 border border-border rounded-[3rem] p-1 shadow-2xl overflow-hidden">
             <div className="bg-white rounded-[2.8rem] flex flex-col min-h-[600px]">
                <div className="p-8 border-b border-border bg-off-white/20 flex items-center justify-between">
                   <div className="flex items-center gap-3">
                      <FileText size={20} className="text-accent-earth" />
                      <h3 className="text-xs font-black uppercase tracking-widest text-brand-earth font-mono italic">CRO_STRATEGIC_AUDIT_2024</h3>
                   </div>
                   <div className="flex items-center gap-4">
                      <button
                         onClick={runInstitutionalAudit}
                         disabled={!hasAuditConsent || isLoading}
                         className="text-[10px] font-black uppercase text-accent-earth hover:text-orange-400 transition-all flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                         <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
                         Refine Analysis
                      </button>
                   </div>
                </div>
                
                <label className="flex items-start gap-3 px-8 py-4 border-b border-border bg-orange-500/5 text-xs text-brand-earth">
                   <input
                      type="checkbox"
                      checked={hasAuditConsent}
                      onChange={(event) => setHasAuditConsent(event.target.checked)}
                      className="mt-0.5"
                   />
                   <span>
                      <strong>Allow external AI audit.</strong> Sends asset names, symbols, layers, and USD values to the configured AI provider. Addresses, keys, and transactions are redacted by the AI security layer. Off by default; no request is sent until you enable this and press Refine Analysis.
                   </span>
                </label>

                <div className="flex-1 p-10 font-serif text-sm text-brand-deep leading-relaxed overflow-y-auto custom-scrollbar relative">
                   {isLoading ? (
                      <div className="flex flex-col items-center justify-center h-full gap-6 py-20">
                         <Loader2 className="animate-spin text-accent-earth" size={48} />
                         <p className="text-sm font-black uppercase tracking-[0.3em] text-brand-earth">Deconstructing Protocol Risks...</p>
                      </div>
                   ) : memo ? (
                      <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                         <div className="bg-accent-earth/10 border border-orange-500/20 p-6 rounded-3xl mb-8 flex items-center gap-4">
                            <ShieldAlert className="text-accent-earth shrink-0" size={24} />
                            <p className="text-xs italic text-orange-200">
                               <strong>Note:</strong> This analysis is generated from the wallet&apos;s live asset list. Verify before relying on it for a transaction.
                            </p>
                         </div>
                         <div className="whitespace-pre-wrap selection:bg-orange-500/40 leading-[1.8] drop-shadow-sm">{memo}</div>
                      </div>
                   ) : null}
                </div>
             </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-8">
           {/* Treasury Health */}
           <div className="bg-white border border-border rounded-[2.5rem] p-8 space-y-8 shadow-xl">
              <h4 className="text-xs font-black uppercase text-brand-earth tracking-widest flex items-center gap-2">
                 <Landmark size={16} className="text-accent-earth" /> Treasury Exposure
              </h4>
              <div className="space-y-4">
                 {topAssets.length === 0 ? (
                    <p className="text-xs text-brand-earth">No wallet assets loaded. Connect or import a wallet to view exposure.</p>
                 ) : topAssets.map((asset) => (
                    <div key={asset.id} className="flex justify-between items-center p-5 bg-off-white/50 rounded-2xl border border-border group hover:border-orange-500/20 transition-all">
                       <div>
                          <p className="text-[10px] font-black uppercase text-brand-earth">{asset.name}</p>
                          <p className="text-sm font-bold text-brand-deep">{asset.balance.toLocaleString()} {asset.symbol}</p>
                       </div>
                       <div className="text-right">
                          <p className="text-xs font-mono font-bold text-brand-earth">{formatUsd(asset.valueUsd)}</p>
                          <p className={`text-[10px] font-black ${(asset.change ?? 0) >= 0 ? 'text-green-500' : 'text-brand-earth'}`}>{(asset.change ?? 0) >= 0 ? '+' : ''}{(asset.change ?? 0).toFixed(2)}%</p>
                       </div>
                    </div>
                 ))}
              </div>
           </div>

           {/* Institutional Bull Case */}
           <div className="bg-accent-earth border border-orange-500 rounded-[2.5rem] p-8 text-white relative overflow-hidden group shadow-2xl shadow-orange-600/30">
              <div className="absolute top-0 right-0 p-8 opacity-20 group-hover:scale-110 transition-transform">
                 <Medal size={120} />
              </div>
              <div className="relative z-10">
                 <h4 className="text-xl font-black italic uppercase tracking-tighter mb-4">Investment Thesis</h4>
                 <p className="text-xs font-medium leading-relaxed italic opacity-90 mb-8">
                    "Conxius captures the 'Bitcoin Multi-Layer' renaissance. By integrating NTT natively, it creates an exit-liquidity moat that CEXs cannot match without sacrificing their custodial margins."
                 </p>
                 <button className="w-full bg-white text-orange-600 font-black py-4 rounded-2xl text-[10px] uppercase tracking-widest hover:bg-white transition-all shadow-xl">
                    Download Full PDF Report
                 </button>
              </div>
           </div>

           {/* Exit Strategy Monitor */}
           <div className="bg-white border border-border rounded-[2.5rem] p-8 space-y-6">
              <h4 className="font-bold text-sm text-brand-earth flex items-center gap-2">
                 <Target size={18} className="text-blue-500" />
                 Market Depth Vectors
              </h4>
              <div className="space-y-4 pt-4">
                 <div className="flex justify-between items-center border-b border-border pb-3">
                    <span className="text-[10px] font-black uppercase text-brand-earth">Largest Position</span>
                    <span className="text-xs font-mono font-bold text-brand-deep">{largestShare.toFixed(1)}%</span>
                 </div>
                 <div className="flex justify-between items-center border-b border-border pb-3">
                    <span className="text-[10px] font-black uppercase text-brand-earth">Active Layers</span>
                    <span className="text-xs font-mono font-bold text-brand-deep">{layers}</span>
                 </div>
                 <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black uppercase text-brand-earth">Stablecoin Share</span>
                    <span className="text-xs font-mono font-bold text-accent-earth">{stableShare.toFixed(1)}%</span>
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

const RefreshCw = ({ size, className }: { size: number, className?: string }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/></svg>
);

export default InvestorDashboard;
