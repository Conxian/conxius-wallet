
import React, { useState, useEffect, useContext } from 'react';
import { Coins, TrendingUp, Clock, Lock, Unlock, Bot, Loader2, CheckCircle2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { getAssetInsight } from '../services/gemini';
import { fetchPoxInfo, fetchRewardHistory, estimateStackingApy, fetchStackerInfo, type PoxCycleInfo, type RewardEntry, type StackerInfo } from '../services/stacking';
import { Asset } from '../types';
import { AppContext } from '../context';

const StackingManager: React.FC = () => {
  const { state, notify } = useContext(AppContext) || {};
  const [isStacking, setIsStacking] = useState(false);
  const [stackAmount, setStackAmount] = useState('5000');
  const [duration, setDuration] = useState(12);
  const [isProcessing, setIsProcessing] = useState(false);
  const [insight, setInsight] = useState<string | null>(null);
  const [isLoadingInsight, setIsLoadingInsight] = useState(false);
  const [poxInfo, setPoxInfo] = useState<PoxCycleInfo | null>(null);
  const [rewardHistory, setRewardHistory] = useState<RewardEntry[] | null>(null);
  const [stackerInfo, setStackerInfo] = useState<StackerInfo | null>(null);
  const [apy, setApy] = useState<number>(0);

  // Get addresses from wallet config if available
  const stxAddress = state?.walletConfig?.stacksAddress || '';
  const btcAddress = state?.walletConfig?.taprootAddress || state?.walletConfig?.masterAddress || '';

  useEffect(() => {
    const loadPoxData = async () => {
      // Prepare promises
      const network = state?.network || 'mainnet';
      const promises: [Promise<PoxCycleInfo | null>, Promise<RewardEntry[] | null>, Promise<number>, Promise<StackerInfo | null>] = [
        fetchPoxInfo(network),
        fetchRewardHistory(btcAddress, network), 
        estimateStackingApy(network),
        stxAddress ? fetchStackerInfo(stxAddress, network) : Promise.resolve(null)
      ];

      const [pox, rewards, estimatedApy, stackerInfo] = await Promise.all(promises);
      
      setPoxInfo(pox);
      setRewardHistory(rewards);
      setApy(estimatedApy);
      setStackerInfo(stackerInfo);
      setIsStacking(Boolean(stackerInfo?.isStacking));
    };
    loadPoxData();
  }, [stxAddress, btcAddress, state?.network]);

  useEffect(() => {
    const fetchInsight = async () => {
      setIsLoadingInsight(true);
      try {
        const res = await getAssetInsight({
          id: 'pox-protocol',
          name: 'Proof of Transfer (PoX)',
          symbol: 'STX',
          balance: 0,
          valueUsd: 0,
          layer: 'Stacks',
          type: 'Native'
        } as Asset);
        setInsight(res || "Insight unavailable.");
      } catch {
        setInsight("Insight unavailable.");
      } finally {
        setIsLoadingInsight(false);
      }
    };
    fetchInsight();
  }, []);

  const handleStartStacking = () => {
    setIsProcessing(true);
    notify?.('error', 'Stacking unavailable: no qualified PoX transaction provider is configured.');
    setIsProcessing(false);
  };

  const stackedAmountStx = stackerInfo?.isStacking ? stackerInfo.amountStacked / 1_000_000 : 0;
  const rewardsEarnedBtc = (rewardHistory ?? []).reduce((total, entry) => total + entry.btc, 0);

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <header className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold mb-1 tracking-tight">Stacking (PoX)</h2>
          <p className="text-brand-earth text-sm">Lock STX to earn native Bitcoin rewards</p>
        </div>
        <div className="flex gap-3">
          <div className="bg-off-white/50 border border-border px-4 py-2 rounded-xl">
            <p className="text-[10px] text-brand-earth font-bold uppercase">Estimated APY</p>
            <p className="text-lg font-bold text-green-500">~{apy > 0 ? apy.toFixed(1) : '—'}% <span className="text-[10px] text-brand-earth">in BTC</span></p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Main Stacking Card */}
          <div className="bg-off-white/40 border border-border rounded-3xl p-8 relative overflow-hidden">
            <div className="absolute -top-4 -right-4 opacity-5">
              <Coins size={200} />
            </div>
            
            <div className="relative z-10 space-y-8">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-bold mb-1">Stacking Cycle #{poxInfo?.currentCycle || '—'}</h3>
                  <div className="flex items-center gap-2 text-brand-earth text-sm">
                    <Clock size={14} />
                    <span>Next cycle starts in {poxInfo?.nextCycleIn?.toLocaleString() || '—'} blocks (~{poxInfo ? (poxInfo.nextCycleIn * 10 / 60 / 24).toFixed(1) : '—'} days)</span>
                  </div>
                </div>
                {isStacking && (
                  <div className="bg-green-500/10 text-green-500 border border-green-500/20 px-3 py-1 rounded-full text-xs font-black uppercase tracking-tighter flex items-center gap-1">
                    <CheckCircle2 size={12} /> Active
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white border border-border rounded-2xl p-6">
                  <p className="text-xs font-bold text-brand-earth uppercase mb-2">You are Stacking</p>
                  <p className="text-3xl font-mono font-bold tracking-tighter">{stackedAmountStx.toLocaleString()} <span className="text-brand-earth text-sm">STX</span></p>
                </div>
                <div className="bg-white border border-border rounded-2xl p-6">
                  <p className="text-xs font-bold text-brand-earth uppercase mb-2">Rewards Earned</p>
                  <p className="text-3xl font-mono font-bold text-accent-earth tracking-tighter">{rewardsEarnedBtc.toFixed(8)} <span className="text-brand-earth text-sm">BTC</span></p>
                </div>
              </div>

              {!isStacking ? (
                <div className="space-y-6 bg-white/50 p-8 rounded-3xl border border-border">
                  <div className="space-y-4">
                    <label className="text-xs font-bold text-brand-earth uppercase">Amount to Lock</label>
                    <div className="flex items-center gap-4">
                      <input 
                        type="number" 
                        value={stackAmount}
                        onChange={(e) => setStackAmount(e.target.value)}
                        className="bg-transparent text-4xl font-bold text-white focus:outline-none w-full"
                        aria-label="Amount to Lock"
                        title="Amount to Lock"
                        placeholder="0"
                      />
                      <button className="text-xs bg-border hover:bg-brand-earth px-3 py-1 rounded-lg text-brand-earth">MAX</button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-brand-earth uppercase">Duration ({duration} cycles)</label>
                      <span className="text-xs text-brand-earth">~{duration * 14} days</span>
                    </div>
                    <input 
                      type="range" 
                      min="1" 
                      max="12" 
                      value={duration}
                      onChange={(e) => setDuration(parseInt(e.target.value))}
                      className="w-full accent-orange-500"
                      aria-label="Stacking Duration in Cycles"
                      title="Stacking Duration in Cycles"
                    />
                    <div className="flex justify-between text-[10px] font-bold text-brand-earth uppercase">
                      <span>1 Cycle</span>
                      <span>6 Cycles</span>
                      <span>12 Cycles</span>
                    </div>
                  </div>

                  <button 
                    onClick={handleStartStacking}
                    disabled={isProcessing}
                    className="w-full bg-accent-earth hover:bg-accent-earth/90 disabled:opacity-50 text-white font-bold py-4 rounded-2xl transition-all shadow-lg shadow-orange-600/20 flex items-center justify-center gap-2 active:scale-[0.98]"
                  >
                    {isProcessing ? <Loader2 size={20} className="animate-spin" /> : <Lock size={20} />}
                    {isProcessing ? 'Broadcasting to Mainnet...' : 'Lock STX and Start Earning'}
                  </button>
                </div>
              ) : (
                <div className="flex gap-3">
                  <button className="flex-1 bg-border hover:bg-brand-earth text-brand-deep font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2">
                    <Unlock size={18} /> Stop Stacking
                  </button>
                  <button className="flex-1 bg-white hover:bg-white text-off-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2">
                    <TrendingUp size={18} /> Compounding On
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Stacking Analytics Chart */}
          <div className="bg-off-white/20 border border-border rounded-3xl p-8 space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <TrendingUp size={18} className="text-brand-earth" />
                Yield Performance
              </h3>
              <div className="flex items-center gap-4 text-xs font-bold text-brand-earth">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-orange-500" />
                  <span>BTC Rewards</span>
                </div>
              </div>
            </div>
            
            <div className="relative h-64 w-full">
              {(rewardHistory?.length ?? 0) === 0 && (
                <div
                  data-testid="yield-empty-fallback"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center text-2xl font-bold text-brand-earth/60"
                >
                  —
                </div>
              )}
              <p id="yield-performance-description" className="sr-only">
                BTC rewards earned per stacking cycle.
              </p>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={rewardHistory ?? []}
                  title="Yield Performance"
                  desc="BTC rewards earned per stacking cycle."
                  aria-label="Yield Performance"
                  aria-describedby="yield-performance-description"
                >
                  <defs>
                    <linearGradient id="colorBtc" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f97316" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1f1f23" />
                  <XAxis 
                    dataKey="cycle" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#52525b', fontSize: 10, fontWeight: 700 }} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#52525b', fontSize: 10, fontWeight: 700 }}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#09090b', border: '1px solid #27272a', borderRadius: '12px' }}
                    itemStyle={{ color: '#f97316', fontWeight: 700 }}
                    labelStyle={{ color: '#a1a1aa', fontSize: '10px', marginBottom: '4px' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="btc" 
                    stroke="#f97316" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorBtc)" 
                    animationDuration={1500}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Column: AI & Reward List */}
        <div className="space-y-6">
          <div className="bg-orange-500/5 border border-orange-500/10 rounded-3xl p-7">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-orange-500/20 p-2 rounded-lg">
                <Bot className="text-accent-earth" size={18} />
              </div>
              <h3 className="font-bold text-xs uppercase tracking-widest text-accent-earth">Stacking Specialist</h3>
            </div>
            
            <div className="text-sm text-brand-deep leading-relaxed min-h-[250px]">
              {isLoadingInsight ? (
                <div className="flex flex-col items-center justify-center gap-4 py-12 text-brand-earth italic">
                  <Loader2 className="animate-spin" size={24} />
                  <p className="text-xs uppercase font-bold tracking-widest">Calculating PoX yields...</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <p className="whitespace-pre-wrap leading-relaxed">{insight}</p>
                  <div className="pt-6 border-t border-orange-500/10 space-y-4">
                    <h4 className="text-xs font-bold text-brand-earth uppercase tracking-widest">Yield Comparison</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-brand-earth">Solo Stacking</span>
                        <span className="text-brand-deep font-mono font-bold">{apy > 0 ? `${apy.toFixed(1)}% APY` : '—'}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-brand-earth">Pool Stacking</span>
                        <span className="text-brand-deep font-mono font-bold">Unavailable</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-brand-earth">Liquid Stacking</span>
                        <span className="text-brand-deep font-mono font-bold">Unavailable</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-off-white/40 border border-border rounded-3xl p-7">
            <h4 className="font-bold text-sm mb-4 flex items-center gap-2">
              <HistoryIcon size={16} className="text-brand-earth" />
              Recent Reward History
            </h4>
            <div className="space-y-3">
              {rewardHistory === null ? (
                <p className="text-xs text-brand-earth">Reward history unavailable from the configured provider.</p>
              ) : rewardHistory.length === 0 ? (
                <p className="text-xs text-brand-earth">No on-chain reward history available.</p>
              ) : rewardHistory.slice(0, 5).map((item, i) => (
                <div key={`${item.cycle}-${i}`} className="flex justify-between items-center py-2 border-b border-border/50 last:border-0 group">
                  <div>
                    <p className="text-xs font-bold text-brand-deep group-hover:text-accent-earth transition-colors">Cycle {item.cycle}</p>
                    <p className="text-[10px] text-brand-earth">{item.date}</p>
                  </div>
                  <p className="text-xs font-mono font-bold text-accent-earth">+{item.btc} BTC</p>
                </div>
              ))}
            </div>
            <button className="w-full mt-4 py-2 text-xs font-bold text-brand-earth hover:text-brand-deep transition-colors border border-dashed border-border rounded-xl">
              View All History
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const HistoryIcon = ({ size, className }: { size: number, className?: string }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>
);

export default StackingManager;
