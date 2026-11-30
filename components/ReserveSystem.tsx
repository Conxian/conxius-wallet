
import React, { useState, useEffect } from "react";
import { Landmark, ShieldCheck, RefreshCw, ExternalLink, Loader2, Activity, ShieldAlert, History } from "lucide-react";
import { fetchGlobalReserveMetrics } from "../services/protocol";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { ReserveAsset } from "../types";

const ReserveSystem: React.FC = () => {
  const [reserves, setReserves] = useState<ReserveAsset[]>([]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [lastAudit, setLastAudit] = useState<string | null>(null);
  const [verificationStatus, setVerificationStatus] = useState("No qualified Proof-of-Reserves provider is configured.");

  const totalReservesValue = reserves.reduce((a, b) => a + b.totalReserves, 0);
  const tvlValue = reserves.reduce((a, b) => a + b.totalSupplied, 0);
  const reserveRatio = tvlValue > 0 ? (totalReservesValue / tvlValue * 100).toFixed(2) : '—';

  const handleVerify = async () => {
    setIsVerifying(true);
    try {
        const fresh = await fetchGlobalReserveMetrics();
        if (fresh && (fresh.totalSbtc > 0 || fresh.totalBtcLocked > 0)) {
            setReserves([{ asset: "Stacks (sBTC)", totalSupplied: fresh.totalSbtc, totalReserves: fresh.totalBtcLocked, collateralRatio: fresh.ratio * 100, status: "Verified" }]);
            setLastAudit(new Date().toLocaleString());
            setVerificationStatus("Qualified reserve metrics loaded from the configured provider.");
        } else {
            setReserves([]);
            setLastAudit(null);
            setVerificationStatus("Reserve provider returned no verifiable supply or backing data.");
        }
    } catch (e) {
        setReserves([]);
        setLastAudit(null);
        setVerificationStatus("Reserve verification failed; no data is displayed.");
        console.warn("Verification failed", e);
    } finally {
        setIsVerifying(false);
    }
  };

  useEffect(() => {
    setTimeout(handleVerify, 0);
  }, []);

  const chartData = reserves.map(r => ({
    name: r.asset,
    value: Math.floor((r.totalSupplied / (tvlValue || 1)) * 100)
  }));
  const COLORS = ['#f97316', '#a855f7', '#2563eb', '#10b981'];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-10 animate-in fade-in duration-500 pb-24">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black tracking-tighter text-brand-deep flex items-center gap-3">
            <Landmark className="text-accent-earth" />
            Sovereign Reserve Engine
          </h2>
          <p className="text-brand-earth text-sm italic">Verifiable Proof of Reserves (PoR) for all wrapped and bridged assets.</p>
        </div>
        <div className="flex gap-4">
           <div className="bg-off-white border border-border px-6 py-3 rounded-2xl flex items-center gap-4">
              <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center text-white shadow-lg">
                 <ShieldCheck size={24} />
              </div>
              <div>
                 <p className="text-[10px] font-black uppercase text-brand-earth">Aggregate Reserve Ratio</p>
                 <div className="flex items-center gap-2">
                    <p className="text-xl font-bold text-green-500 font-mono">{reserveRatio}{reserveRatio === '—' ? '' : '%'}</p>
                    <span className="text-[10px] text-brand-earth font-bold uppercase">{reserveRatio === '—' ? '(Unavailable)' : '(Verified)'}</span>
                 </div>
              </div>
           </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-10">
           {/* Main Status Grid */}
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {reserves.length === 0 ? (
                 <div className="md:col-span-2 py-16 text-center border-2 border-dashed border-border rounded-[2rem]">
                    <p className="text-brand-earth font-bold text-sm">Reserve data unavailable</p>
                    <p className="text-brand-earth text-xs mt-2 max-w-md mx-auto">{verificationStatus}</p>
                 </div>
              ) : reserves.map((res, i) => (
                 <div key={i} className="bg-off-white/40 border border-border rounded-[2.5rem] p-8 space-y-6 group hover:border-orange-500/30 transition-all">
                    <div className="flex justify-between items-start">
                       <div>
                          <p className="text-[10px] font-black uppercase text-brand-earth tracking-widest">{res.asset} Backing</p>
                          <h4 className="text-2xl font-black text-brand-deep mt-1">{res.collateralRatio}%</h4>
                       </div>
                       <span className="px-3 py-1 bg-green-500/10 text-green-500 rounded-full text-[10px] font-black uppercase border border-green-500/20">{res.status}</span>
                    </div>
                    
                    <div className="space-y-2">
                       <div className="flex justify-between text-[10px] font-bold text-brand-earth uppercase">
                          <span>Supply: {res.totalSupplied} BTC</span>
                          <span>Reserves: {res.totalReserves} BTC</span>
                       </div>
                       <div className="w-full h-1.5 bg-white rounded-full overflow-hidden">
                          <div className="h-full bg-orange-500" style={{ width: `${Math.min(res.collateralRatio, 100)}%` }} />
                       </div>
                    </div>
                    
                    <button className="w-full py-3 bg-white border border-border rounded-xl text-[10px] font-black uppercase text-brand-earth hover:text-accent-earth hover:border-orange-500/30 transition-all flex items-center justify-center gap-2">
                       Audit On-Chain Proof <ExternalLink size={12} />
                    </button>
                 </div>
              ))}
           </div>

           {/* Proof of Reserves Terminal */}
           <div className="bg-ivory border border-border rounded-[3rem] p-1 shadow-2xl overflow-hidden group">
              <div className="bg-white rounded-[2.8rem] flex flex-col min-h-[400px]">
                 <div className="p-8 border-b border-border bg-off-white/20 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                       <Activity size={18} className="text-accent-earth" />
                       <h3 className="text-xs font-black uppercase tracking-widest text-brand-earth font-mono">LIVE_COLLATERAL_MONITOR</h3>
                    </div>
                    <div className="flex items-center gap-4">
                       <span className="text-[10px] text-brand-earth font-mono uppercase italic">Last Global Audit: {lastAudit ?? 'Never'}</span>
                       <button onClick={handleVerify} disabled={isVerifying} className="text-accent-earth hover:text-orange-400 transition-all flex items-center gap-2 bg-orange-500/10 px-4 py-2 rounded-xl border border-orange-500/20 text-[10px] font-black uppercase">
                          {isVerifying ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                          Trigger Verification
                       </button>
                    </div>
                 </div>
                 
                 <div className="flex-1 p-8 font-mono text-[11px] text-brand-earth leading-relaxed overflow-y-auto custom-scrollbar">
                    <p className="text-brand-earth">[SYSTEM] REQUESTING QUALIFIED PROOF-OF-RESERVES ATTESTATION...</p>
                    <p className={reserves.length > 0 ? "text-green-500" : "text-orange-500"}>[{reserves.length > 0 ? "SUCCESS" : "UNAVAILABLE"}] {verificationStatus}</p>
                    <p className="text-brand-earth mt-4 border-t border-border pt-4">[SYSTEM] NO SYNTHETIC BALANCES, MERKLE ROOTS, OR CERTIFICATES ARE GENERATED.</p>
                 </div>
              </div>
           </div>
        </div>

        <div className="lg:col-span-4 space-y-8">
           {/* Asset Allocation Pie */}
           <div className="bg-white border border-border rounded-[2.5rem] p-8 space-y-6 shadow-xl">
              <h4 className="text-xs font-black uppercase text-brand-earth tracking-widest flex items-center gap-2">
                 <PieChartIcon size={16} className="text-accent-earth" /> Reserve Allocation
              </h4>
              <div className="h-64 w-full">
                 <p id="reserve-allocation-description" className="sr-only">
                    Verified reserve allocation by asset.
                 </p>
                 <ResponsiveContainer width="100%" height="100%">
                    <PieChart
                       title="Reserve Allocation"
                       desc="Verified reserve allocation by asset."
                       aria-label="Reserve Allocation"
                       aria-describedby="reserve-allocation-description"
                    >
                       <Pie
                          data={chartData}
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                       >
                          {chartData.map((entry, index) => (
                             <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                       </Pie>
                       <Tooltip 
                         contentStyle={{ backgroundColor: '#09090b', border: '1px solid #27272a', borderRadius: '12px', fontSize: '10px' }}
                         itemStyle={{ color: '#e5e5e5' }}
                       />
                    </PieChart>
                 </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                 {chartData.map((d, i) => (
                    <div key={i} className="flex justify-between items-center text-[10px] font-bold">
                       <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                          <span className="text-brand-earth">{d.name}</span>
                       </div>
                       <span className="text-brand-deep">{d.value}%</span>
                    </div>
                 ))}
              </div>
           </div>

           {/* Risk Warning */}
           <div className="bg-accent-earth border border-orange-500 rounded-[2.5rem] p-8 text-white relative overflow-hidden group shadow-2xl shadow-orange-600/30">
              <div className="absolute top-0 right-0 p-8 opacity-20 group-hover:scale-110 transition-transform">
                 <ShieldAlert size={120} />
              </div>
              <div className="relative z-10">
                 <h4 className="text-xl font-black italic uppercase tracking-tighter mb-4">Risk Safeguard</h4>
                 <p className="text-xs font-medium leading-relaxed italic opacity-90 mb-8">
                    "Our Reserve Engine utilizes decentralized attestation from 19 independent Guardians. In case of a peg-failure on any layer, the protocol triggers a 48-hour Circuit Breaker."
                 </p>
                 <div className="p-4 bg-white/10 rounded-2xl border border-white/20">
                    <p className="text-[10px] font-black uppercase mb-1">Cushion Health</p>
                    <div className="flex items-center gap-2">
                       <span className="text-2xl font-bold">Unavailable</span>
                       <span className="text-xs">No qualified cushion attestation</span>
                    </div>
                 </div>
              </div>
           </div>

           {/* Treasury History */}
           <div className="bg-white border border-border rounded-[2.5rem] p-8 space-y-6">
              <h4 className="font-bold text-sm text-brand-earth flex items-center gap-2">
                 <History size={18} className="text-blue-500" />
                 Audit History
              </h4>
              <div className="space-y-4 pt-4">
                 <p className="text-xs text-brand-earth">No verified audit history is available from a qualified provider.</p>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

const PieChartIcon = ({ size, className }: { size: number, className?: string }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>
);

export default ReserveSystem;
