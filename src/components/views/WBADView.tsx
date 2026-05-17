import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, where, increment } from 'firebase/firestore';
import { useAuth } from '../AuthProvider';
import { 
  Banknote, FilePlus, BarChart3, ShieldCheck, History, 
  DollarSign, Users, Handshake, ArrowRight, Clock, 
  CheckCircle2, AlertTriangle, Plus, Search, HelpCircle,
  FileText, TrendingUp, Wallet
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

export default function WBADView() {
  const { user, profile, isAdmin } = useAuth();
  const [debts, setDebts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

  const [form, setForm] = useState({
    creditorName: '',
    category: 'Personal Loan',
    originalAmount: '',
    outstandingBalance: '',
    monthlyPayment: '',
    dueDate: '',
    interestRate: '',
    penalties: '',
    hardshipExplanation: '',
    collateral: '',
    urgency: 'medium'
  });

  useEffect(() => {
    if (!user) return;
    
    const q = isAdmin 
      ? query(collection(db, 'kcx_debts'), orderBy('createdAt', 'desc'))
      : query(collection(db, 'kcx_debts'), where('submitterId', '==', user.uid), orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setDebts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'kcx_debts');
    });

    return () => unsubscribe();
  }, [user, isAdmin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      await addDoc(collection(db, 'kcx_debts'), {
        ...form,
        submitterId: user.uid,
        kcxId: profile?.kcxId || user.uid.substring(0, 8),
        originalAmount: Number(form.originalAmount),
        outstandingBalance: Number(form.outstandingBalance),
        monthlyPayment: Number(form.monthlyPayment),
        interestRate: Number(form.interestRate),
        penalties: Number(form.penalties || 0),
        status: 'submitted',
        proofUrls: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setShowSubmitModal(false);
      setForm({
        creditorName: '',
        category: 'Personal Loan',
        originalAmount: '',
        outstandingBalance: '',
        monthlyPayment: '',
        dueDate: '',
        interestRate: '',
        penalties: '',
        hardshipExplanation: '',
        collateral: '',
        urgency: 'medium'
      });
    } catch (err) {
      console.error(err);
    }
  };

  const updateDebtStatus = async (debtId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'kcx_debts', debtId), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.error(err);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted': return 'bg-amber-100 text-amber-700';
      case 'verified': return 'bg-blue-100 text-blue-700';
      case 'assessed': return 'bg-indigo-100 text-indigo-700';
      case 'offered': return 'bg-purple-100 text-purple-700';
      case 'agreed': return 'bg-emerald-100 text-emerald-700';
      case 'resolved': return 'bg-slate-100 text-slate-500';
      case 'rejected': return 'bg-rose-100 text-rose-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const filteredDebts = debts.filter(d => activeFilter === 'all' || d.status === activeFilter);

  // Mock data for charts
  const recoveryData = [
    { month: 'Jan', contribution: 400, liability: 1000 },
    { month: 'Feb', contribution: 800, liability: 900 },
    { month: 'Mar', contribution: 1200, liability: 750 },
    { month: 'Apr', contribution: 1800, liability: 500 },
    { month: 'May', contribution: 2500, liability: 200 },
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 p-6 md:p-12 font-sans">
      <header className="mb-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-rose-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-rose-200">
              <Banknote size={24} />
            </div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">WE BUY ANY DEBT</h1>
          </div>
          <p className="text-slate-500 font-medium font-sans">Community Liability Resolution & Restructuring System</p>
        </div>
        <button 
          onClick={() => setShowSubmitModal(true)}
          className="bg-slate-900 text-white px-8 py-4 rounded-[2rem] font-black hover:bg-rose-600 transition shadow-xl shadow-slate-200 flex items-center gap-3"
        >
          <Plus size={24} /> Submit New Liability
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        <div className="lg:col-span-2 space-y-8">
          {/* Recovery Analytics Overlay */}
          <section className="bg-white rounded-[3rem] border border-slate-200 p-8 shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <TrendingUp size={20} className="text-emerald-500" /> Recovery Analytics
              </h3>
              <div className="flex gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-rose-500" />
                  <span className="text-[10px] uppercase font-black text-slate-400">Liability</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-emerald-500" />
                  <span className="text-[10px] uppercase font-black text-slate-400">Contribution</span>
                </div>
              </div>
            </div>
            
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={recoveryData}>
                  <defs>
                    <linearGradient id="colorRec" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#94a3b8'}} dy={10} />
                  <YAxis hide />
                  <Tooltip 
                    contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Area type="monotone" dataKey="contribution" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRec)" />
                  <Area type="monotone" dataKey="liability" stroke="#f43f5e" strokeWidth={3} fill="none" strokeDasharray="5 5" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Debts Table/List */}
          <section className="bg-white rounded-[3rem] border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900">Active Restructuring Files</h3>
              <div className="flex gap-2">
                {['all', 'submitted', 'verified', 'agreed'].map(f => (
                  <button 
                    key={f}
                    onClick={() => setActiveFilter(f)}
                    className={cn(
                      "px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition",
                      activeFilter === f ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Creditor</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Category</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Balance</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredDebts.map(debt => (
                    <tr key={debt.id} className="hover:bg-slate-50 transition group">
                      <td className="px-8 py-6">
                        <div className="font-bold text-slate-900">{debt.creditorName}</div>
                        <div className="text-[10px] text-slate-400 font-medium">Ref: {debt.id.substring(0, 8)}</div>
                      </td>
                      <td className="px-8 py-6">
                        <span className="text-sm text-slate-600 font-medium">{debt.category}</span>
                      </td>
                      <td className="px-8 py-6">
                        <div className="font-black text-slate-900">${debt.outstandingBalance.toLocaleString()}</div>
                        <div className="text-[10px] text-rose-500 font-bold">{debt.interestRate}% Int.</div>
                      </td>
                      <td className="px-8 py-6">
                        <span className={cn("px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest", getStatusColor(debt.status))}>
                          {debt.status}
                        </span>
                      </td>
                      <td className="px-8 py-6">
                        <button className="p-2 hover:bg-white rounded-xl transition text-slate-400 hover:text-slate-900 border border-transparent hover:border-slate-200">
                          <ArrowRight size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredDebts.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-8 py-20 text-center text-slate-400 italic">No records found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="space-y-8">
          {/* Recovery Stats Card */}
          <div className="bg-slate-900 rounded-[3rem] p-8 text-white shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full -mr-16 -mt-16 blur-2xl" />
            <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6">Community Restored</h3>
            <div className="text-5xl font-black mb-2">$842.5k</div>
            <p className="text-emerald-400 text-xs font-bold mb-8 flex items-center gap-1">
              <TrendingUp size={14} /> +12% from last month
            </p>
            <div className="space-y-4">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Total Liabilities Restructured</span>
                <span className="font-bold">142 Cases</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full w-[70%]" />
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-[3rem] border border-slate-200 p-8 shadow-sm">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-6">Restructuring Modes</h3>
            <div className="space-y-4">
              {[
                { icon: Handshake, label: 'Work-Based Repayment', desc: 'Convert debt to service value', color: 'text-blue-500', bg: 'bg-blue-50' },
                { icon: Users, label: 'Cooperative Resolution', desc: 'Group-backed negotiations', color: 'text-rose-500', bg: 'bg-rose-50' },
                { icon: ShieldCheck, label: 'Treasury Assistance', desc: 'Emergency stabilization fund', color: 'text-indigo-500', bg: 'bg-indigo-50' },
                { icon: BarChart3, label: 'Liability Analytics', desc: 'AI-driven hardship assessment', color: 'text-emerald-500', bg: 'bg-emerald-50' },
              ].map((action, i) => (
                <div key={i} className="flex gap-4 p-4 rounded-3xl hover:bg-slate-50 transition cursor-pointer group">
                  <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shrink-0", action.bg, action.color)}>
                    <action.icon size={20} />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 group-hover:text-rose-600 transition">{action.label}</div>
                    <div className="text-[10px] text-slate-500 font-medium">{action.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-rose-50 rounded-[3rem] p-8 border border-rose-100">
             <div className="flex gap-2 text-rose-600 mb-4">
               <AlertTriangle size={20} />
               <h4 className="font-black uppercase tracking-widest text-xs">Sustainability Protocol</h4>
             </div>
             <p className="text-xs text-rose-700 font-medium leading-relaxed">
               WE BUY ANY DEBT operates on the principle of regenerative economics. 
               All resolutions require verified community contribution and transparent ethical agreements.
             </p>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showSubmitModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-4xl rounded-[3rem] shadow-2xl overflow-hidden overflow-y-auto max-h-[90vh]"
            >
              <div className="p-10 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white z-10">
                <div>
                  <h3 className="text-2xl font-black text-slate-900">Liability Submission Form</h3>
                  <p className="text-sm text-slate-500 font-medium">Community Debt Restructuring & Restorative Program</p>
                </div>
                <button onClick={() => setShowSubmitModal(false)} className="p-3 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-2xl transition">
                   <Plus size={24} className="rotate-45" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-10 grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Creditor / Corporation Name</label>
                    <input 
                      required
                      value={form.creditorName}
                      onChange={e => setForm({...form, creditorName: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-rose-500 outline-none transition"
                      placeholder="e.g. Acme Bank"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Debt Category</label>
                    <select 
                      value={form.category}
                      onChange={e => setForm({...form, category: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-rose-500 outline-none transition"
                    >
                      <option>Home Loan</option>
                      <option>Car Loan</option>
                      <option>Personal Loan</option>
                      <option>Credit Card Debt</option>
                      <option>Utility Bills</option>
                      <option>Medical Bills</option>
                      <option>Education Loan</option>
                      <option>Business Liability</option>
                      <option>Emergency Burden</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Outstanding Balance</label>
                      <input 
                        required
                        type="number"
                        value={form.outstandingBalance}
                        onChange={e => setForm({...form, outstandingBalance: e.target.value})}
                        className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-rose-500 outline-none transition"
                        placeholder="0.00"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Monthly Payment</label>
                      <input 
                        required
                        type="number"
                        value={form.monthlyPayment}
                        onChange={e => setForm({...form, monthlyPayment: e.target.value})}
                        className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-rose-500 outline-none transition"
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Interest Rate (%)</label>
                      <input 
                        type="number"
                        step="0.01"
                        value={form.interestRate}
                        onChange={e => setForm({...form, interestRate: e.target.value})}
                        className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-rose-500 outline-none transition"
                        placeholder="0.0"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Due Date</label>
                      <input 
                        type="date"
                        value={form.dueDate}
                        onChange={e => setForm({...form, dueDate: e.target.value})}
                        className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-rose-500 outline-none transition"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Hardship Explanation</label>
                    <textarea 
                      required
                      value={form.hardshipExplanation}
                      onChange={e => setForm({...form, hardshipExplanation: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-rose-500 outline-none transition h-[120px] resize-none"
                      placeholder="Explain your situation and why you need community assistance..."
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Collateral / Security (if any)</label>
                    <input 
                      value={form.collateral}
                      onChange={e => setForm({...form, collateral: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-rose-500 outline-none transition"
                      placeholder="e.g. Asset, Vehicle, etc."
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Urgency Level</label>
                    <div className="flex gap-4">
                      {['low', 'medium', 'high', 'critical'].map(u => (
                        <button 
                          key={u}
                          type="button"
                          onClick={() => setForm({...form, urgency: u})}
                          className={cn(
                            "flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition border-2",
                            form.urgency === u ? "bg-rose-600 border-rose-600 text-white" : "bg-white border-slate-100 text-slate-400 hover:border-rose-200"
                          )}
                        >
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4">
                    <button 
                      type="submit"
                      className="w-full py-5 bg-slate-900 text-white rounded-[1.5rem] font-black text-lg hover:bg-rose-600 transition shadow-xl shadow-slate-200"
                    >
                      Submit for Restructuring
                    </button>
                    <p className="text-center text-[10px] text-slate-400 mt-4 px-6 italic">
                      By submitting, you agree to transparent ethical verification and cooperative community resolution standards.
                    </p>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
