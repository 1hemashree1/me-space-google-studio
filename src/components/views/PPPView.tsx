import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, writeBatch } from 'firebase/firestore';
import { useAuth } from '../AuthProvider';
import { ShieldCheck, AlertCircle, Clock, Zap, Plus, MapPin, Users, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';

export default function PPPView() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const [cases, setCases] = useState<any[]>([]);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const [requestForm, setRequestForm] = useState({
    category: 'Protection Request',
    description: '',
    location: '',
    urgency: 'medium',
    witnesses: ''
  });

  useEffect(() => {
    if (!user) return;
    const qRequests = query(collection(db, 'kcx_requests'), orderBy('createdAt', 'desc'));
    const unsubRequests = onSnapshot(qRequests, (snap) => {
      setRequests(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'kcx_requests');
    });

    const qCases = query(collection(db, 'kcx_cases'), orderBy('updatedAt', 'desc'));
    const unsubCases = onSnapshot(qCases, (snap) => {
      setCases(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'kcx_cases');
    });

    return () => {
      unsubRequests();
      unsubCases();
    };
  }, [user]);

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await addDoc(collection(db, 'kcx_requests'), {
        ...requestForm,
        creatorId: user.uid,
        creatorName: user.displayName || 'Anonymous Member',
        status: 'open',
        createdAt: serverTimestamp()
      });
      setShowRequestModal(false);
      setRequestForm({ category: 'Protection Request', description: '', location: '', urgency: 'medium', witnesses: '' });
      alert("PPP Protection request broadcasted to nearby teams.");
    } catch (err) {
      console.error(err);
    }
  };

  const handleAssignPatrol = async (requestId: string) => {
    if (!user) return;
    try {
      const batch = writeBatch(db);
      const caseRef = doc(collection(db, 'kcx_cases'));
      batch.set(caseRef, {
        requestId,
        type: 'PPP',
        status: 'patrol_active',
        assignedTo: [user.uid],
        updates: [{ note: `Patrol response initiated by ${user.displayName}`, timestamp: new Date().toISOString() }],
        updatedAt: serverTimestamp()
      });
      
      const requestRef = doc(db, 'kcx_requests', requestId);
      batch.update(requestRef, { status: 'assigned' });
      
      await batch.commit();
      alert("Patrol assigned. Respond carefully and lawfully.");
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="p-20 text-center animate-pulse">Establishing Protected Connection...</div>;

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 p-6 md:p-10">
      <div className="bg-slate-900 rounded-[3rem] p-12 text-white mb-12 shadow-2xl relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <div className="flex items-center gap-3 mb-6 bg-white/10 w-fit px-4 py-1.5 rounded-full backdrop-blur-md border border-white/10">
            <ShieldCheck size={16} className="text-emerald-400" />
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">People's Protection Patrol</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-black mb-6 tracking-tight">PROTECTION</h1>
          <p className="text-xl text-slate-400 font-medium leading-relaxed font-sans mb-10">
            A community protection and rapid assistance division. Lawful community safety, emergency response, and protection of unalienable rights.
          </p>
          <button 
            onClick={() => setShowRequestModal(true)}
            className="px-10 py-5 bg-rose-600 text-white rounded-3xl font-black text-xl hover:bg-rose-700 transition shadow-2xl shadow-rose-600/30 flex items-center gap-3"
          >
            <AlertCircle size={28} /> Request Emergency Help
          </button>
        </div>
        <div className="absolute -right-20 -bottom-20 opacity-10">
            <ShieldCheck size={400} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-20">
        <div>
          <h2 className="text-2xl font-black text-slate-900 mb-8 flex items-center gap-3 px-2">
            <Clock className="text-rose-500" /> Open Dispatch Queue
          </h2>
          <div className="space-y-6">
            {requests.filter(r => r.status === 'open' && (r.category.includes('Protection') || r.urgency === 'critical')).map(req => (
              <motion.div 
                key={req.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white border-2 border-slate-100 rounded-[2.5rem] p-8 shadow-sm hover:border-rose-200 transition"
              >
                <div className="flex justify-between items-start mb-4">
                  <span className={cn(
                    "px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                    req.urgency === 'critical' ? "bg-rose-100 text-rose-700" : "bg-blue-100 text-blue-700"
                  )}>{req.urgency} Urgency</span>
                  <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold">
                    <MapPin size={12} /> {req.location}
                  </div>
                </div>
                <h3 className="text-xl font-black text-slate-900 mb-2">{req.category}</h3>
                <p className="text-sm text-slate-500 font-sans mb-6 leading-relaxed">{req.description}</p>
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold text-slate-400">By: {req.creatorName}</p>
                  <button 
                    onClick={() => handleAssignPatrol(req.id)}
                    className="px-6 py-3 bg-slate-900 text-white rounded-2xl text-xs font-black hover:bg-emerald-600 transition flex items-center gap-2"
                  >
                    Deploy Patrol <Zap size={14} />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-black text-slate-900 mb-8 flex items-center gap-3 px-2">
            <Users className="text-blue-600" /> Active Operations
          </h2>
          <div className="space-y-6">
            {cases.filter(c => c.type === 'PPP' && c.status !== 'resolved').map(c => (
              <div key={c.id} className="bg-white border border-blue-100 rounded-[2.5rem] p-8 shadow-md">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600 text-white rounded-xl flex items-center justify-center">
                      <ShieldCheck size={20} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase text-blue-600 tracking-widest">Active Case</p>
                      <p className="font-bold text-slate-900 truncate max-w-[150px]">{c.id.substring(0, 12)}</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg font-black text-[10px] uppercase">{c.status}</span>
                </div>
                
                <div className="space-y-4 mb-8 border-l-2 border-slate-100 pl-6 ml-4">
                  {c.updates?.map((u: any, i: number) => (
                    <div key={i} className="relative">
                      <div className="absolute -left-[31px] top-1.5 w-2.5 h-2.5 bg-slate-200 rounded-full border-4 border-white" />
                      <p className="text-[10px] text-slate-400 font-bold mb-0.5">{new Date(u.timestamp).toLocaleTimeString()}</p>
                      <p className="text-xs text-slate-600 font-medium">{u.note}</p>
                    </div>
                  ))}
                </div>

                <div className="flex gap-3">
                   <button className="flex-1 py-3 bg-slate-50 text-slate-900 rounded-2xl text-xs font-black hover:bg-slate-100 transition">Case Details</button>
                   <button className="flex-1 py-3 bg-blue-600 text-white rounded-2xl text-xs font-black hover:bg-blue-700 transition">Update Log</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-[3rem] p-12 mb-20">
        <h2 className="text-2xl font-black mb-6">PPP Principles</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
           <div className="space-y-3">
             <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
               <Info size={20} />
             </div>
             <h4 className="font-bold text-slate-900">Unalienable Rights</h4>
             <p className="text-xs text-slate-500 font-sans leading-relaxed">We protect inheritance, witness verification, community safety, and elderly/child support.</p>
           </div>
           <div className="space-y-3">
             <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
               <Zap size={20} />
             </div>
             <h4 className="font-bold text-slate-900">Rapid Response</h4>
             <p className="text-xs text-slate-500 font-sans leading-relaxed">Integrated notification system deploys nearby volunteers and trained patrols instantly.</p>
           </div>
           <div className="space-y-3">
             <div className="w-10 h-10 bg-slate-50 text-slate-900 rounded-xl flex items-center justify-center">
               <ShieldCheck size={20} />
             </div>
             <h4 className="font-bold text-slate-900">Lawful Peacekeeping</h4>
             <p className="text-xs text-slate-500 font-sans leading-relaxed">We act as a community assistance network, not an unlawful vigilante or unauthorized police force.</p>
           </div>
        </div>
      </div>

      <AnimatePresence>
        {showRequestModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-xl rounded-[3rem] shadow-2xl overflow-hidden"
            >
              <div className="p-10 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white z-10">
                <div>
                  <h3 className="text-2xl font-black text-slate-900">Emergency Protection Request</h3>
                  <p className="text-sm text-slate-500 font-medium">Broadcast to all nearby PPP Teams</p>
                </div>
                <button onClick={() => setShowRequestModal(false)} className="p-3 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-2xl transition">
                   <Plus size={24} className="rotate-45" />
                </button>
              </div>
              <form onSubmit={handleSubmitRequest} className="p-10 space-y-6 overflow-y-auto max-h-[70vh]">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Request Type</label>
                    <select 
                      value={requestForm.category}
                      onChange={e => setRequestForm({...requestForm, category: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                    >
                      <option>Protection Request</option>
                      <option>Emergency Help</option>
                      <option>Violence Threat</option>
                      <option>Missing Person</option>
                      <option>Elderly Support</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Urgency</label>
                    <select 
                      value={requestForm.urgency}
                      onChange={e => setRequestForm({...requestForm, urgency: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition text-rose-600 font-bold"
                    >
                      <option value="medium">Medium Priority</option>
                      <option value="high">High Priority</option>
                      <option value="critical">CRITICAL EMERGENCY</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400">Live Location</label>
                  <input 
                    required 
                    type="text" 
                    value={requestForm.location}
                    onChange={e => setRequestForm({...requestForm, location: e.target.value})}
                    placeholder="Where is assistance needed?"
                    className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400">Situation Details</label>
                  <textarea 
                    required
                    value={requestForm.description}
                    onChange={e => setRequestForm({...requestForm, description: e.target.value})}
                    rows={4}
                    placeholder="What is happening? Describe the threat or emergency..."
                    className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition resize-none"
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full py-5 bg-rose-600 text-white rounded-[1.5rem] font-black text-lg hover:bg-rose-700 transition shadow-xl shadow-rose-500/20"
                >
                  Confirm & Broadcast Request
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
