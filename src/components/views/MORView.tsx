import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, writeBatch } from 'firebase/firestore';
import { useAuth } from '../AuthProvider';
import { Scale, FileText, CheckCircle2, AlertCircle, Plus, Info, FileSearch, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';

export default function MORView() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const [cases, setCases] = useState<any[]>([]);
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const [complaintForm, setComplaintForm] = useState({
    category: 'General Complaint',
    description: '',
    entities: '',
    requestedRemedy: '',
    witnesses: '',
    urgency: 'medium'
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

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await addDoc(collection(db, 'kcx_requests'), {
        ...complaintForm,
        creatorId: user.uid,
        creatorName: user.displayName || 'Member',
        status: 'open',
        createdAt: serverTimestamp()
      });
      setShowComplaintModal(false);
      setComplaintForm({ category: 'General Complaint', description: '', entities: '', requestedRemedy: '', witnesses: '', urgency: 'medium' });
      alert("Complaint submitted to Ministry of Remedies. Our facilitators will review it.");
    } catch (err) {
      console.error(err);
    }
  };

  const handleAssignMOR = async (requestId: string) => {
    if (!user) return;
    try {
      const batch = writeBatch(db);
      const caseRef = doc(collection(db, 'kcx_cases'));
      batch.set(caseRef, {
        requestId,
        type: 'MOR',
        status: 'investigation',
        assignedTo: [user.uid],
        updates: [{ note: `Case investigation opened by ${user.displayName}`, timestamp: new Date().toISOString() }],
        updatedAt: serverTimestamp()
      });
      
      const requestRef = doc(db, 'kcx_requests', requestId);
      batch.update(requestRef, { status: 'assigned' });
      
      await batch.commit();
      alert("Case assigned to MOR arbitration.");
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="p-20 text-center animate-pulse">Establishing Remedy Interface...</div>;

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 p-6 md:p-10">
      <div className="bg-indigo-900 rounded-[3rem] p-12 text-white mb-12 shadow-2xl relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <div className="flex items-center gap-3 mb-6 bg-white/10 w-fit px-4 py-1.5 rounded-full backdrop-blur-md border border-white/10">
            <Scale size={16} className="text-indigo-300" />
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-300">Ministry of Remedies</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-black mb-6 tracking-tight">REMEDIES</h1>
          <p className="text-xl text-indigo-100/70 font-medium leading-relaxed font-sans mb-10">
            A remedy and restoration division. Rights restoration, mediation, community arbitration, transparency records, and administrative support.
          </p>
          <button 
            onClick={() => setShowComplaintModal(true)}
            className="px-10 py-5 bg-white text-indigo-900 rounded-3xl font-black text-xl hover:bg-slate-50 transition shadow-2xl flex items-center gap-3"
          >
            <Plus size={28} /> Submit New Complaint
          </button>
        </div>
        <div className="absolute -right-20 -bottom-20 opacity-10">
            <Scale size={400} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="space-y-8">
          <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3 px-2">
            <FileSearch className="text-indigo-600" /> Restoration Queue
          </h2>
          <div className="space-y-4">
            {requests.filter(r => r.status === 'open' && !r.category.includes('Protection') && r.urgency !== 'critical').map(req => (
              <div key={req.id} className="bg-white border-2 border-slate-50 rounded-[2.5rem] p-8 shadow-sm hover:border-indigo-100 transition">
                <div className="flex justify-between items-start mb-4">
                  <span className="px-3 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase tracking-widest rounded-lg">
                    {req.category}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">Urgency: {req.urgency}</span>
                </div>
                <h4 className="text-lg font-black text-slate-900 mb-2 truncate">{req.description}</h4>
                <p className="text-xs text-slate-500 mb-6 italic leading-relaxed">Remedy sought: {req.requestedRemedy}</p>
                <div className="flex items-center justify-between">
                  <div className="text-[10px] text-slate-400 font-bold">
                     Witnesses: {req.witnesses || 'None listed'}
                  </div>
                  <button 
                    onClick={() => handleAssignMOR(req.id)}
                    className="px-6 py-3 bg-indigo-600 text-white rounded-2xl text-xs font-black hover:bg-indigo-700 transition"
                  >
                    Open MOR Case
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-8">
          <h3 className="text-2xl font-black text-slate-900 flex items-center gap-3 px-2">
             <ShieldCheck className="text-emerald-500" /> Active Verifications
          </h3>
          <div className="space-y-4">
             {cases.filter(c => c.type === 'MOR' && c.status !== 'resolved').map(c => (
                <div key={c.id} className="bg-white border-2 border-blue-50 rounded-[2.5rem] p-8">
                  <div className="flex justify-between items-center mb-6">
                    <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full uppercase tracking-tighter">Case ID: {c.id.substring(0, 14)}</span>
                    <span className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg font-black text-[10px] uppercase">{c.status}</span>
                  </div>
                  
                  <div className="space-y-4 mb-8">
                    {c.updates?.slice(0, 3).map((upd: any, idx: number) => (
                      <div key={idx} className="flex gap-4">
                         <div className="w-1 h-1 bg-indigo-300 rounded-full mt-1.5 shrink-0" />
                         <div>
                           <p className="text-[10px] text-slate-400 font-bold">{new Date(upd.timestamp).toLocaleString()}</p>
                           <p className="text-xs text-slate-900 font-medium">{upd.note}</p>
                         </div>
                      </div>
                    ))}
                  </div>

                  <button className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs hover:bg-indigo-600 transition">
                     Access Administrative Notice
                  </button>
                </div>
             ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-[3rem] p-12 mt-20 mb-10">
        <h2 className="text-2xl font-black mb-8">Ministry Guidelines</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
           <div className="flex gap-4">
              <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center shrink-0">
                 <FileText size={24} />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 mb-1">Restoration Records</h4>
                <p className="text-xs text-slate-500 font-sans leading-relaxed">
                  We maintain a transparent ledger of rights restoration, complaint handling, and mediation outcomes to ensure community trust.
                </p>
              </div>
           </div>
           <div className="flex gap-4">
              <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
                 <CheckCircle2 size={24} />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 mb-1">Peer Arbitration</h4>
                <p className="text-xs text-slate-500 font-sans leading-relaxed">
                  Disputes are resolved through community-validated evidence and human-centered arbitration, avoiding interest-based dependency.
                </p>
              </div>
           </div>
        </div>
      </div>

      <AnimatePresence>
        {showComplaintModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden overflow-y-auto max-h-[90vh]"
            >
              <div className="p-10 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white z-10">
                <div>
                  <h3 className="text-2xl font-black text-slate-900">Submit Restoration Complaint</h3>
                  <p className="text-sm text-slate-500 font-medium">MOR Community Facilitation</p>
                </div>
                <button onClick={() => setShowComplaintModal(false)} className="p-3 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-2xl transition">
                   <Plus size={24} className="rotate-45" />
                </button>
              </div>
              <form onSubmit={handleSubmitComplaint} className="p-10 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Restoration Category</label>
                    <select 
                      value={complaintForm.category}
                      onChange={e => setComplaintForm({...complaintForm, category: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-indigo-500 outline-none transition"
                    >
                      <option>Rights Restoration</option>
                      <option>Mediation Request</option>
                      <option>Fraud Report</option>
                      <option>Identity Dispute</option>
                      <option>Administrative Notice</option>
                      <option>General Complaint</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Urgency</label>
                    <select 
                      value={complaintForm.urgency}
                      onChange={e => setComplaintForm({...complaintForm, urgency: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-indigo-500 outline-none transition font-bold"
                    >
                      <option value="low">Standard</option>
                      <option value="medium">Priority</option>
                      <option value="high">Urgent Case</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400">Detailed Complaint</label>
                  <textarea 
                    required
                    value={complaintForm.description}
                    onChange={e => setComplaintForm({...complaintForm, description: e.target.value})}
                    rows={4}
                    placeholder="Provide full sequence of events, entities involved..."
                    className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-indigo-500 outline-none transition resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400">Requested Remedy</label>
                  <input 
                    required
                    value={complaintForm.requestedRemedy}
                    onChange={e => setComplaintForm({...complaintForm, requestedRemedy: e.target.value})}
                    placeholder="What outcome or restoration are you seeking?"
                    className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-indigo-500 outline-none transition"
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Associated Entities</label>
                    <input 
                      type="text" 
                      value={complaintForm.entities}
                      onChange={e => setComplaintForm({...complaintForm, entities: e.target.value})}
                      placeholder="Corporation or Person Name"
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-indigo-500 outline-none transition"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Witnesses</label>
                    <input 
                      type="text" 
                      value={complaintForm.witnesses}
                      onChange={e => setComplaintForm({...complaintForm, witnesses: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-indigo-500 outline-none transition"
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full py-5 bg-indigo-600 text-white rounded-[1.5rem] font-black text-lg hover:bg-indigo-700 transition shadow-xl shadow-indigo-500/20"
                >
                  Submit Official Complaint
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
