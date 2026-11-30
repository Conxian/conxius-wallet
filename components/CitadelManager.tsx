import React, { useContext, useState } from 'react';
import { Shield, Users, Network, Lock, MessageSquare, Award, Plus, Share2, Sparkles, Terminal, Search, Hammer, X, Loader2, Layers } from 'lucide-react';
import { AppContext } from '../context';
import type { Bounty } from '../types';
import { getBountyAudit } from '../services/gemini';
import { sanitizeUntrustedText } from '../services/ai-security';

const CitadelManager: React.FC = () => {
  const context = useContext(AppContext);
  const citadel = context?.state.activeCitadel;
  const bounties: Bounty[] = context?.state.bounties ?? [];
  const [activeTab, setActiveTab] = useState('pool');
  const [selectedBounty, setSelectedBounty] = useState<Bounty | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);
  const [bountyAudit, setBountyAudit] = useState<string>('');

  const auditBounty = async (bounty: Bounty) => {
    setSelectedBounty(bounty);
    setIsAuditing(true);
    setBountyAudit('');
    try {
      const result = await getBountyAudit(
        sanitizeUntrustedText(bounty.title),
        sanitizeUntrustedText(bounty.description),
      );
      setBountyAudit(result || 'Bounty audit unavailable.');
    } finally {
      setIsAuditing(false);
    }
  };

  const handleClaim = (bounty: Bounty) => {
    context?.claimBounty(bounty.id);
    context?.notify('success', `Work channel initialized for "${bounty.title}".`, 'Bounty claimed');
    setSelectedBounty(null);
  };

  const tabs = [
    { id: 'pool', label: 'Stacking Pool', icon: Layers },
    { id: 'treasury', label: 'Treasury', icon: Shield },
    { id: 'governance', label: 'Governance', icon: Users },
    { id: 'bounties', label: 'Bounties', icon: Sparkles },
    { id: 'members', label: 'Members', icon: Users }
  ];

  return (
    <div className="p-8 space-y-10 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-2">
          <h2 className="text-4xl font-black italic uppercase tracking-tighter text-brand-deep flex items-center gap-3">
            <Shield className="text-purple-500" size={36} />
            {citadel?.name ?? 'No Verified Citadel'}
          </h2>
          <p className="text-brand-earth text-sm italic">{citadel ? `"${citadel.motto}"` : 'Join or verify a Citadel membership to view shared pool, treasury, and governance data.'}</p>
        </div>
        <div className="flex gap-4">
           <div className="bg-off-white/50 border border-border rounded-2xl px-6 py-4">
              <p className="text-[10px] font-black uppercase text-brand-earth mb-1">Ecosystem Alignment</p>
              <p className="text-xl font-bold text-purple-100 font-mono">{citadel ? `${citadel.alignmentScore}%` : '—'}</p>
           </div>
           <div className="bg-off-white/50 border border-border rounded-2xl px-6 py-4">
              <p className="text-[10px] font-black uppercase text-brand-earth mb-1">Members</p>
              <p className="text-xl font-bold text-brand-deep font-mono">{citadel?.members.length ?? 0}</p>
           </div>
        </div>
      </div>

      <div className="flex gap-2 p-1.5 bg-off-white/50 border border-border rounded-2xl w-fit">
         {tabs.map((tab) => (
            <button
               key={tab.id}
               onClick={() => setActiveTab(tab.id)}
               className={`flex items-center gap-2 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                  activeTab === tab.id 
                     ? 'bg-purple-600 text-white shadow-lg' 
                     : 'text-brand-earth hover:text-brand-deep hover:bg-border'
               }`}
            >
               <tab.icon size={14} />
               {tab.label}
            </button>
         ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
         <div className="lg:col-span-8 space-y-10">
            
            {activeTab === 'pool' && (
               <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                  <div className="bg-off-white/40 border border-border rounded-[2.5rem] p-10 relative overflow-hidden group shadow-2xl">
                     <div className="relative z-10 flex flex-col gap-8">
                        <div>
                           <p className="text-[10px] font-black uppercase text-brand-earth tracking-[0.2em] mb-4">Batched Stacking Protocol (PoX-4)</p>
                           <h3 className="text-5xl font-bold text-brand-deep font-mono tracking-tighter mb-2">
                              {citadel ? citadel.pool.totalStacked.toLocaleString() : '—'} <span className="text-lg text-brand-earth">STX Pooled</span>
                           </h3>
                        </div>
                        <button className="w-full md:w-64 px-6 py-4 bg-purple-600 hover:bg-purple-500 text-white font-black rounded-2xl text-[10px] uppercase tracking-widest transition-all shadow-xl flex items-center justify-center gap-2 active:scale-[0.98]">
                           <Plus size={16} /> Delegate STX
                        </button>
                     </div>
                  </div>
               </div>
            )}

            {activeTab === 'bounties' && (
               <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                  <div className="grid grid-cols-1 gap-4">
                     {bounties.map((bounty) => (
                        <div key={bounty.id} className={`p-8 bg-white border border-border rounded-[2.5rem] flex flex-col md:flex-row justify-between items-start md:items-center gap-6 group hover:border-orange-500/30 transition-all ${selectedBounty?.id === bounty.id ? 'border-orange-500/50 ring-1 ring-orange-500/20' : ''}`}>
                           <div className="flex items-center gap-6">
                              <div className={`w-14 h-14 rounded-2xl bg-off-white border border-border flex items-center justify-center transition-all ${bounty.status === 'Open' ? 'text-green-500' : 'text-brand-earth'}`}>
                                 {bounty.category === 'Core' ? <Terminal size={24} /> : bounty.category === 'UI/UX' ? <Sparkles size={24} /> : <Lock size={24} />}
                              </div>
                              <div>
                                 <div className="flex items-center gap-3">
                                    <span className="text-[9px] font-black uppercase text-brand-earth tracking-widest bg-off-white px-2 py-0.5 rounded">v1.9.5 Enhancement</span>
                                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                                       bounty.difficulty === 'Elite' ? 'text-red-500 border-red-500/20' : 
                                       bounty.difficulty === 'Intermediate' ? 'text-accent-earth border-orange-500/20' :
                                       'text-green-500 border-green-500/20'
                                    }`}>{bounty.difficulty}</span>
                                    {bounty.status === 'Claimed' && <span className="text-[9px] font-black uppercase text-brand-deep bg-accent-earth px-2 py-0.5 rounded">Claimed</span>}
                                 </div>
                                 <h4 className="text-lg font-bold text-brand-deep mt-1">{bounty.title}</h4>
                                 <p className="text-xs text-brand-earth mt-1">{bounty.description}</p>
                              </div>
                           </div>
                           <div className="flex items-center gap-6 w-full md:w-auto justify-between border-t md:border-t-0 pt-4 md:pt-0">
                              <div className="text-right">
                                 <p className="text-[10px] font-black uppercase text-brand-earth">Reward</p>
                                 <p className="text-lg font-mono font-bold text-accent-earth">{bounty.reward}</p>
                              </div>
                              <button 
                                 disabled={bounty.status === 'Claimed'}
                                 onClick={() => auditBounty(bounty)}
                                 className="px-6 py-3 bg-off-white hover:bg-border disabled:opacity-50 text-brand-deep rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border border-border flex items-center gap-2"
                              >
                                 <Search size={14} /> Audit & Claim
                              </button>
                           </div>
                        </div>
                     ))}
                  </div>
                  
                  {selectedBounty && (
                     <div className="bg-off-white/40 border border-orange-500/30 rounded-[3rem] p-10 space-y-8 animate-in zoom-in duration-300 relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-[0.03] rotate-12">
                           <Award size={200} />
                        </div>
                        <div className="relative z-10 space-y-6">
                           <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                 <div className="p-3 bg-orange-500/10 rounded-2xl text-accent-earth">
                                    <Hammer size={24} />
                                 </div>
                                 <h3 className="text-2xl font-black italic uppercase tracking-tighter">Bounty Protocol Audit</h3>
                              </div>
                              <button 
                                onClick={() => setSelectedBounty(null)} 
                                className="p-2 text-brand-earth hover:text-white transition-colors"
                                aria-label="Close"
                                title="Close"
                              >
                                <X size={24} />
                              </button>
                           </div>

                           <div className="bg-white border border-border rounded-[2rem] p-8 min-h-[300px] relative">
                              {isAuditing ? (
                                 <div className="flex flex-col items-center justify-center h-full gap-4 py-20">
                                    <Loader2 className="animate-spin text-accent-earth" size={32} />
                                    <p className="text-[10px] font-black uppercase tracking-widest text-brand-earth animate-pulse">Sovereign CXN Guardian Auditing Codebase...</p>
                                 </div>
                              ) : (
                                 <div className="prose prose-invert max-w-none text-xs leading-relaxed text-brand-earth font-mono whitespace-pre-wrap selection:bg-orange-500/40">
                                    {bountyAudit}
                                 </div>
                              )}
                           </div>
                           
                           {!isAuditing && (
                              <div className="flex gap-4">
                                 <button onClick={() => selectedBounty && handleClaim(selectedBounty)} className="flex-1 py-4 bg-accent-earth hover:bg-accent-earth/90 text-white font-black rounded-2xl text-[10px] uppercase tracking-widest transition-all shadow-xl shadow-orange-600/20 active:scale-[0.98]">
                                    Initialize Work Channel
                                 </button>
                                 <button 
                                    className="px-6 py-4 bg-off-white hover:bg-border text-brand-earth rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border border-border"
                                    aria-label="Comment"
                                    title="Comment"
                                 >
                                    <MessageSquare size={16} />
                                 </button>
                              </div>
                           )}
                        </div>
                     </div>
                  )}
               </div>
            )}

            {activeTab === 'treasury' && (
               <div className="bg-white border border-border rounded-[2.5rem] p-8 space-y-6">
                  <h3 className="text-xs font-black uppercase text-brand-earth tracking-widest">Citadel Treasury</h3>
                  {citadel ? (
                     <>
                        <p className="text-4xl font-mono font-bold text-brand-deep">{citadel.treasuryBalance.toFixed(8)} BTC</p>
                        <p className="text-xs text-brand-earth">Shared RPC endpoint: <span className="font-mono">{citadel.sharedRpcEndpoint || 'not configured'}</span></p>
                        <p className="text-xs text-brand-earth">Next payout: {citadel.nextPayout}</p>
                     </>
                  ) : <p className="text-sm text-brand-earth italic">No verified treasury record is available.</p>}
               </div>
            )}

            {activeTab === 'governance' && (
               <div className="bg-white border border-border rounded-[2.5rem] p-8 space-y-4">
                  <h3 className="text-xs font-black uppercase text-brand-earth tracking-widest">Proposals</h3>
                  {citadel?.proposals.length ? citadel.proposals.map((proposal) => (
                     <div key={proposal.id} className="p-5 bg-off-white/50 border border-border rounded-2xl">
                        <p className="text-sm font-bold text-brand-deep">{proposal.title}</p>
                        <p className="text-xs text-brand-earth">{proposal.description}</p>
                        <p className="text-[10px] font-mono text-brand-earth mt-2">{proposal.status} · For {proposal.votesFor} · Against {proposal.votesAgainst} · Deadline {proposal.deadline}</p>
                     </div>
                  )) : <p className="text-sm text-brand-earth italic">No verified proposals are available.</p>}
               </div>
            )}

            {activeTab === 'members' && (
               <div className="bg-white border border-border rounded-[2.5rem] p-8 space-y-4">
                  <h3 className="text-xs font-black uppercase text-brand-earth tracking-widest">Members</h3>
                  {citadel?.members.length ? citadel.members.map((member) => (
                     <div key={member.id} className="flex justify-between items-center p-5 bg-off-white/50 border border-border rounded-2xl">
                        <div>
                           <p className="text-sm font-bold text-brand-deep">{member.name}</p>
                           <p className="text-[10px] text-brand-earth uppercase">{member.role} · {member.nodeStatus}</p>
                        </div>
                        <p className="text-xs font-mono text-brand-deep">{member.stackedAmount.toLocaleString()} STX</p>
                     </div>
                  )) : <p className="text-sm text-brand-earth italic">No verified member records are available.</p>}
               </div>
            )}
         </div>

         <div className="lg:col-span-4 space-y-8">
            <div className="bg-purple-600 border border-purple-500 rounded-[2.5rem] p-8 text-white relative overflow-hidden group shadow-2xl">
               <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform">
                  <Network size={100} />
               </div>
               <div className="relative z-10 space-y-6">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xl font-black italic uppercase tracking-tighter mb-4 flex items-center gap-2">
                        <Share2 size={20} /> Shared Hub
                    </h4>
                  </div>
                  <div className="p-4 bg-white/10 rounded-2xl border border-white/10">
                     <p className="text-[9px] font-black uppercase opacity-70 mb-1">Treasury (Multi-Sig)</p>
                     <p className="text-lg font-mono font-bold">{citadel ? `${citadel.treasuryBalance.toFixed(8)} BTC` : '—'}</p>
                  </div>
                  <p className="text-xs font-medium leading-relaxed opacity-80">
                     "Architects set the vision. Initiates follow the path. Together we out-compete the legacy system."
                  </p>
               </div>
            </div>
         </div>
      </div>
    </div>
  );
};

export default CitadelManager;
