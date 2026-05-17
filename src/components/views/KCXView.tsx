import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, increment, where, writeBatch } from 'firebase/firestore';
import { useAuth } from '../AuthProvider';
import { 
  Heart, Users, Sparkles, Plus, Search, ArrowRight, ShieldCheck, 
  Zap, HandHeart, Info, Coins, FileText, CheckCircle2, Clock, 
  AlertCircle, ChevronRight, UserPlus, Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';

export default function KCXView() {
  const { user } = useAuth();
  const [purposes, setPurposes] = useState<any[]>([]);
  const [contracts, setContracts] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'purposes' | 'protocol' | 'ledger'>('purposes');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showContractModal, setShowContractModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const [purposeForm, setPurposeForm] = useState({
    title: '',
    description: '',
    goal: '',
    category: 'Community Contribution'
  });

  const [contractForm, setContractForm] = useState({
    receiverId: '',
    workType: '',
    description: '',
    amount: ''
  });

  useEffect(() => {
    // Listen to KCCC purposes
    const qPurposes = query(collection(db, 'kccc'), orderBy('createdAt', 'desc'));
    const unsubPurposes = onSnapshot(qPurposes, (snap) => {
      setPurposes(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'kccc');
    });

    // Listen to Work Contracts where user is worker or receiver
    if (user) {
      const qWorker = query(collection(db, 'kcx_contracts'), where('workerId', '==', user.uid));
      const qReceiver = query(collection(db, 'kcx_contracts'), where('receiverId', '==', user.uid));
      
      const unsubWorker = onSnapshot(qWorker, (snap) => {
        const workerConns = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setContracts(prev => {
          const others = prev.filter(c => c.receiverId === user.uid);
          return [...others, ...workerConns];
        });
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, 'kcx_contracts (worker)');
      });

      const unsubReceiver = onSnapshot(qReceiver, (snap) => {
        const receiverConns = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setContracts(prev => {
          const others = prev.filter(c => c.workerId === user.uid);
          return [...others, ...receiverConns];
        });
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, 'kcx_contracts (receiver)');
      });

      // Load some members for the agreement search
      const qMembers = query(collection(db, 'users'), where('role', '==', 'member'));
      onSnapshot(qMembers, (snap) => {
        setMembers(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      }, (error) => {
        // Log instead of throwing to avoid crashing if user listing is restricted
        console.error("Error listing members:", error);
      });

      return () => {
        unsubPurposes();
        unsubWorker();
        unsubReceiver();
      };
    }

    return () => unsubPurposes();
  }, [user]);

  const handleContribute = async (purposeId: string) => {
    if (!user) return;
    const amount = 10;
    try {
      const batch = writeBatch(db);
      const contribRef = doc(collection(db, 'kccc', purposeId, 'contributions'));
      batch.set(contribRef, {
        amount,
        contributorId: user.uid,
        timestamp: serverTimestamp()
      });
      const purposeRef = doc(db, 'kccc', purposeId);
      batch.update(purposeRef, { raised: increment(amount) });
      await batch.commit();
      alert(`Thank you for contributing ${amount} Kindness Credits!`);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmitPurpose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await addDoc(collection(db, 'kccc'), {
        ...purposeForm,
        goal: Number(purposeForm.goal),
        raised: 0,
        creatorId: user.uid,
        status: 'active',
        createdAt: serverTimestamp()
      });
      setShowAddModal(false);
      setPurposeForm({ title: '', description: '', goal: '', category: 'Community Contribution' });
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmitContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await addDoc(collection(db, 'kcx_contracts'), {
        ...contractForm,
        workerId: user.uid,
        amount: Number(contractForm.amount),
        status: 'proposed',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setShowContractModal(false);
      setContractForm({ receiverId: '', workType: '', description: '', amount: '' });
      alert("Work agreement proposed! Waiting for partner to accept.");
    } catch (err) {
      console.error(err);
    }
  };

  const updateContractStatus = async (contractId: string, newStatus: string, proof?: string) => {
    if (!user) return;
    try {
      const contractRef = doc(db, 'kcx_contracts', contractId);
      const updateData: any = { 
        status: newStatus,
        updatedAt: serverTimestamp()
      };
      if (proof) updateData.proofOfWork = proof;
      
      // If verifying, we also create the transaction ledger record
      if (newStatus === 'verified') {
        const contract = contracts.find(c => c.id === contractId);
        const batch = writeBatch(db);
        batch.update(contractRef, updateData);
        
        const txRef = doc(collection(db, 'kcx_transactions'));
        batch.set(txRef, {
          fromId: contract.receiverId,
          toId: contract.workerId,
          amount: contract.amount,
          contractId,
          type: 'peer_transfer',
          timestamp: serverTimestamp()
        });
        
        await batch.commit();
        alert("Verification complete! KC credits have been transferred.");
      } else {
        await updateDoc(contractRef, updateData);
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="p-20 text-center animate-pulse">Initializing KCX Ecosystem...</div>;

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 p-6 md:p-10">
      {/* KCX Hero Header */}
      <div className="bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-900 rounded-[3rem] p-12 text-white mb-12 shadow-2xl relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <div className="flex items-center gap-3 mb-6 bg-white/10 w-fit px-4 py-1.5 rounded-full backdrop-blur-md border border-white/10">
            <Sparkles size={16} className="text-blue-400" />
            <span className="text-[10px] font-black uppercase tracking-widest">Global Contribution Economy</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-black mb-4 tracking-tight">KCX</h1>
          <h2 className="text-2xl md:text-3xl font-black mb-8 text-blue-400 tracking-tight uppercase">KINDNESS CREDITS XCHANGE</h2>
          <p className="text-xl text-blue-100/80 font-medium leading-relaxed font-sans mb-10">
            Regenerative model alternative to extraction-heavy systems. Value is based on Quality, Time, and Contribution.
            Human-centered, AI-assisted, and decentralised.
          </p>
          
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-4 bg-white/5 border border-white/10 px-6 py-4 rounded-3xl backdrop-blur-md">
              <div className="w-12 h-12 bg-blue-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                <Coins size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-blue-400">Contribution Wallet</p>
                <p className="text-2xl font-black">2,450 KCX</p>
              </div>
            </div>
            <button 
              onClick={() => setActiveTab('protocol')}
              className="px-8 py-4 bg-white text-slate-900 rounded-3xl font-black text-lg hover:bg-blue-50 transition shadow-xl border border-transparent flex items-center gap-2"
            >
              Start Protocol <Zap size={20} className="text-blue-600" />
            </button>
          </div>
        </div>
        <div className="absolute -right-20 -bottom-20 opacity-10">
            <Zap size={400} />
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-4 mb-10 bg-white p-2 rounded-3xl border border-slate-200 w-fit">
        {[
          { id: 'purposes', label: 'Community Purposes', icon: HandHeart },
          { id: 'protocol', label: 'Peer Protocol', icon: Zap },
          { id: 'ledger', label: 'Global Ledger', icon: FileText }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "px-6 py-3 rounded-2xl text-sm font-black transition-all flex items-center gap-2",
                activeTab === tab.id 
                  ? "bg-slate-900 text-white shadow-lg shadow-slate-900/20" 
                  : "text-slate-400 hover:text-slate-900 hover:bg-slate-50"
              )}
            >
              <Icon size={18} />
              {tab.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'purposes' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            <div className="flex justify-between items-center px-4">
              <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                <Users className="text-blue-600" /> Active KCCC Goals
              </h2>
              <button 
                onClick={() => setShowAddModal(true)}
                className="p-3 bg-blue-600 text-white rounded-2xl hover:bg-blue-700 transition shadow-lg shadow-blue-500/20"
              >
                <Plus size={24} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {purposes.map(purpose => {
                const progress = Math.min((purpose.raised / purpose.goal) * 100, 100);
                return (
                  <div 
                    key={purpose.id}
                    className="bg-white border-2 border-slate-100 rounded-[2.5rem] p-8 hover:border-blue-200 transition-all shadow-sm hover:shadow-xl group"
                  >
                    <div className="flex justify-between items-start mb-6">
                      <span className="px-3 py-1 bg-blue-50 text-blue-600 text-[10px] font-black uppercase tracking-widest rounded-lg">
                        {purpose.category}
                      </span>
                      <ShieldCheck size={24} className="text-emerald-500" />
                    </div>
                    <h3 className="text-xl font-black text-slate-900 mb-3 group-hover:text-blue-600 transition-colors">{purpose.title}</h3>
                    <p className="text-sm text-slate-500 mb-8 font-sans leading-relaxed line-clamp-3">
                      {purpose.description}
                    </p>

                    <div className="space-y-4 mb-8">
                      <div className="flex justify-between items-end text-sm">
                        <p className="font-black text-slate-900">{purpose.raised.toLocaleString()} KCX</p>
                        <p className="font-bold text-slate-400">Goal: {purpose.goal.toLocaleString()} KCX</p>
                      </div>
                      <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          className="h-full bg-blue-600 rounded-full"
                        />
                      </div>
                    </div>

                    <button 
                      onClick={() => handleContribute(purpose.id)}
                      className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-sm hover:bg-blue-600 transition-all flex items-center justify-center gap-2"
                    >
                      Contribute 10 KCX <ArrowRight size={18} />
                    </button>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {activeTab === 'protocol' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            <div className="bg-white border border-slate-200 rounded-[2.5rem] p-10 flex flex-col md:flex-row items-center gap-10">
              <div className="w-24 h-24 bg-blue-50 text-blue-600 rounded-[2rem] flex items-center justify-center shrink-0 shadow-xl shadow-blue-500/10">
                <ShieldCheck size={48} />
              </div>
              <div className="flex-1">
                <h2 className="text-3xl font-black text-slate-900 mb-2">Peer-to-Peer Verification</h2>
                <p className="text-slate-500 font-medium leading-relaxed font-sans">
                  "Proof of Contribution" economy. KC is generated and transferred through real contribution, 
                  mutual agreement, and peer verification. No central authority creates KC randomly.
                </p>
              </div>
              <button 
                onClick={() => setShowContractModal(true)}
                className="px-8 py-5 bg-blue-600 text-white rounded-3xl font-black text-lg hover:bg-blue-700 transition shadow-xl shadow-blue-500/30 flex items-center gap-3"
              >
                <Plus size={24} /> New Agreement
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* My Pending Contributions */}
              <div className="space-y-6">
                <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest px-4 flex items-center gap-2">
                  <Clock size={16} /> My Contributions (As Worker)
                </h3>
                <div className="space-y-4">
                  {contracts.filter(c => c.workerId === user?.uid).map(contract => (
                    <div key={contract.id} className="bg-white border border-slate-100 rounded-[2rem] p-6 shadow-sm">
                      <div className="flex justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                            contract.status === 'verified' ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                          )}>
                            {contract.status}
                          </div>
                          <span className="text-xs font-bold text-slate-400">KC {contract.amount} Credits</span>
                        </div>
                        <span className="text-xs font-medium text-slate-500">To Profile: {contract.receiverId.substring(0, 8)}...</span>
                      </div>
                      <h4 className="font-black text-lg text-slate-900 mb-2">{contract.workType}</h4>
                      <p className="text-sm text-slate-500 font-sans mb-6 line-clamp-2">{contract.description}</p>
                      
                      {contract.status === 'proposed' && (
                        <div className="flex items-center gap-2 text-amber-600 bg-amber-50 p-4 rounded-2xl">
                          <AlertCircle size={16} />
                          <p className="text-xs font-bold">Waiting for receiver to accept agreement.</p>
                        </div>
                      )}
                      
                      {contract.status === 'active' && (
                        <button 
                          onClick={() => updateContractStatus(contract.id, 'completed', 'Work successfully completed as agreed.')}
                          className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-xs hover:bg-blue-600 transition"
                        >
                          Submit Proof of Work
                        </button>
                      )}

                      {contract.status === 'completed' && (
                        <div className="flex items-center gap-2 text-blue-600 bg-blue-50 p-4 rounded-2xl">
                          <CheckCircle2 size={16} />
                          <p className="text-xs font-bold">Work submitted. Waiting for verification.</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Verification Queue */}
              <div className="space-y-6">
                <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest px-4 flex items-center gap-2">
                  <ShieldCheck size={16} /> Verification Queue (As Receiver)
                </h3>
                <div className="space-y-4">
                  {contracts.filter(c => c.receiverId === user?.uid).map(contract => (
                    <div key={contract.id} className="bg-white border-2 border-blue-50 rounded-[2rem] p-6 shadow-sm">
                      <div className="flex justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <span className="px-3 py-1 bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest rounded-full">
                            {contract.status}
                          </span>
                          <span className="text-xs font-bold text-slate-900">Contribution: {contract.amount} KCX</span>
                        </div>
                      </div>
                      <h4 className="font-black text-lg text-slate-900 mb-2">{contract.workType}</h4>
                      <p className="text-xs font-bold text-blue-600 mb-6">Worker ID: {contract.workerId}</p>
                      
                      {contract.status === 'proposed' && (
                        <button 
                          onClick={() => updateContractStatus(contract.id, 'active')}
                          className="w-full py-3 bg-emerald-600 text-white rounded-xl font-bold text-xs hover:bg-emerald-700 transition"
                        >
                          Accept Agreement
                        </button>
                      )}

                      {contract.status === 'completed' && (
                        <div className="space-y-4">
                          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                            <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Proof Provided:</p>
                            <p className="text-xs text-slate-600">{contract.proofOfWork}</p>
                          </div>
                          <button 
                            onClick={() => updateContractStatus(contract.id, 'verified')}
                            className="w-full py-4 bg-blue-600 text-white rounded-xl font-black text-sm hover:bg-blue-700 transition shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2"
                          >
                            Approve & Transfer KC <Send size={16} />
                          </button>
                        </div>
                      )}

                      {contract.status === 'verified' && (
                        <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 p-4 rounded-2xl">
                          <CheckCircle2 size={16} />
                          <p className="text-xs font-bold">Agreement completed & verification logged.</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'ledger' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <div className="bg-white border border-slate-200 rounded-[2.5rem] overflow-hidden">
              <div className="p-8 border-b border-slate-100">
                <h2 className="text-2xl font-black text-slate-900">Immutable Ecosystem Ledger</h2>
                <p className="text-sm text-slate-500 font-medium">Transparent recording of all contribution transfers.</p>
              </div>
              <div className="p-8">
                <table className="w-full text-left font-sans">
                  <thead>
                    <tr className="text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-50">
                      <th className="pb-4">Transaction ID</th>
                      <th className="pb-4">Type</th>
                      <th className="pb-4 text-emerald-600">Credit (To)</th>
                      <th className="pb-4 text-rose-600">Debit (From)</th>
                      <th className="pb-4">Amount</th>
                      <th className="pb-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm">
                    {/* Simulation of Ledger Entries */}
                    {[
                      { id: 'tx_98k21...', type: 'Community Contribution', to: 'Community Organic Farm', from: 'mstanely@...', amount: '10 KCX', status: 'verified' },
                      { id: 'tx_44j12...', type: 'Peer Transfer', to: 'Skill Exchange - JS Mentoring', from: 'meblaze@...', amount: '50 KCX', status: 'verified' },
                      { id: 'tx_12a03...', type: 'Community Contribution', to: 'Electroculture Project', from: 'mstanely@...', amount: '10 KCX', status: 'verified' }
                    ].map((entry, i) => (
                      <tr key={i} className="border-b border-slate-50 group hover:bg-slate-50/50 transition">
                        <td className="py-4 font-mono text-xs text-slate-400">{entry.id}</td>
                        <td className="py-4 font-bold text-slate-900">{entry.type}</td>
                        <td className="py-4 text-emerald-600 font-medium truncate max-w-[150px]">{entry.to}</td>
                        <td className="py-4 text-rose-500 font-medium truncate max-w-[150px]">{entry.from}</td>
                        <td className="py-4 font-black">{entry.amount}</td>
                        <td className="py-4">
                          <span className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                            {entry.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Philosophy Details Section */}
      <div className="bg-slate-900 rounded-[3rem] p-12 text-white mt-12">
        <h2 className="text-3xl font-black mb-6 tracking-tight">KINDNESS CREDITS XCHANGE (KCX) Core Values</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div>
            <h4 className="text-blue-400 font-bold mb-4 uppercase text-xs tracking-widest">Proof of Contribution</h4>
            <p className="text-slate-400 text-sm leading-relaxed font-sans">
              "KCX is not mined; it is earned." Peer verification ensures accountability. Human trust is the primary layer,
              backed by community nodes and AI fraud detection.
            </p>
          </div>
          <div>
            <h4 className="text-blue-400 font-bold mb-4 uppercase text-xs tracking-widest">Immutable History</h4>
            <p className="text-slate-400 text-sm leading-relaxed font-sans">
              All transfers are recorded on a transparent ledger. Rights come with responsibility; those who contribute thrive
              more within the ecosystem utility network.
            </p>
          </div>
        </div>
      </div>

      {/* Add Purpose Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-xl rounded-[3rem] shadow-2xl overflow-hidden"
            >
              <div className="p-10 border-b border-slate-100 flex justify-between items-center">
                <div>
                  <h3 className="text-2xl font-black text-slate-900">Raise a Purpose</h3>
                  <p className="text-sm text-slate-500 font-medium">Create a community contribution goal.</p>
                </div>
                <button onClick={() => setShowAddModal(false)} className="p-3 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-2xl transition">
                   <Plus size={24} className="rotate-45" />
                </button>
              </div>
              <form onSubmit={handleSubmitPurpose} className="p-10 space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400">Purpose Title</label>
                  <input 
                    required 
                    type="text" 
                    value={purposeForm.title}
                    onChange={e => setPurposeForm({...purposeForm, title: e.target.value})}
                    placeholder="e.g. Community Organic Farm Tools"
                    className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                  />
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">KCX Goal</label>
                    <input 
                      required 
                      type="number" 
                      value={purposeForm.goal}
                      onChange={e => setPurposeForm({...purposeForm, goal: e.target.value})}
                      placeholder="5000"
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Category</label>
                    <select 
                      value={purposeForm.category}
                      onChange={e => setPurposeForm({...purposeForm, category: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                    >
                      <option>Resource Creation</option>
                      <option>Community Service</option>
                      <option>Spiritual Growth</option>
                      <option>Electroculture Project</option>
                      <option>Organic Farming</option>
                      <option>Technical Support</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400">Description & Mission</label>
                  <textarea 
                    required
                    value={purposeForm.description}
                    onChange={e => setPurposeForm({...purposeForm, description: e.target.value})}
                    rows={4}
                    placeholder="How will this help the ecosystem? What is the impact?"
                    className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition resize-none"
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full py-5 bg-blue-600 text-white rounded-[1.5rem] font-black text-lg hover:bg-blue-700 transition shadow-xl shadow-blue-500/20"
                >
                  Confirm and Launch Purpose
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {showContractModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-xl rounded-[3rem] shadow-2xl overflow-hidden"
            >
              <div className="p-10 border-b border-slate-100 flex justify-between items-center">
                <div>
                  <h3 className="text-2xl font-black text-slate-900">New Work Agreement</h3>
                  <p className="text-sm text-slate-500 font-medium">Define your contribution and compensation.</p>
                </div>
                <button onClick={() => setShowContractModal(false)} className="p-3 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-2xl transition">
                   <Plus size={24} className="rotate-45" />
                </button>
              </div>
              <form onSubmit={handleSubmitContract} className="p-10 space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400">Receiver (Service User)</label>
                  <select 
                    required 
                    value={contractForm.receiverId}
                    onChange={e => setContractForm({...contractForm, receiverId: e.target.value})}
                    className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                  >
                    <option value="">Select a Member</option>
                    {members.filter(m => m.uid !== user?.uid).map(member => (
                      <option key={member.uid} value={member.uid}>{member.displayName} ({member.email})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Contribution Type</label>
                    <input 
                      required 
                      type="text" 
                      value={contractForm.workType}
                      onChange={e => setContractForm({...contractForm, workType: e.target.value})}
                      placeholder="e.g. 5hrs Garden Work"
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">KC Credit Amount</label>
                    <input 
                      required 
                      type="number" 
                      value={contractForm.amount}
                      onChange={e => setContractForm({...contractForm, amount: e.target.value})}
                      placeholder="50"
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400">Detailed Scope</label>
                  <textarea 
                    required
                    value={contractForm.description}
                    onChange={e => setContractForm({...contractForm, description: e.target.value})}
                    rows={4}
                    placeholder="Clearly define what needs to be done..."
                    className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition resize-none"
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full py-5 bg-slate-900 text-white rounded-[1.5rem] font-black text-lg hover:bg-blue-600 transition shadow-xl shadow-slate-900/20 flex items-center justify-center gap-2"
                >
                  Propose Agreement <Plus size={20} />
                </button>
              </form>
            </motion.div>
          </div>
        )}

      </AnimatePresence>
    </div>
  );
}
