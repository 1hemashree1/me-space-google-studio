import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc, deleteDoc, orderBy } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useAuth } from '../AuthProvider';
import { 
  ShieldCheck, 
  UserPlus, 
  Trash2, 
  Check, 
  X, 
  AlertTriangle,
  ExternalLink,
  MessageSquare,
  Users,
  Database
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';
import { seedDemoData } from '../../lib/seed';

export default function AdminView() {
  const { isAdmin } = useAuth();
  const [pendingServices, setPendingServices] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [activeSubTab, setActiveSubTab] = useState('services');
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;

    // Pending Services
    const sQ = query(collection(db, 'services'), where('status', '==', 'pending'));
    const sUnsubscribe = onSnapshot(sQ, (snapshot) => {
      setPendingServices(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'services (pending)');
    });

    // All Users
    const uQ = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
    const uUnsubscribe = onSnapshot(uQ, (snapshot) => {
      setAllUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    });

    return () => {
      sUnsubscribe();
      uUnsubscribe();
    };
  }, [isAdmin]);

  const handleServiceAction = async (serviceId: string, status: 'approved' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'services', serviceId), { status });
    } catch (error) {
      console.error(error);
    }
  };

  const handleUserRole = async (userId: string, newRole: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), { role: newRole });
    } catch (error) {
      console.error(error);
    }
  };

  const handleSeed = async () => {
    if (!confirm('This will populate the database with demo posts, services, and events. Continue?')) return;
    setSeeding(true);
    try {
      const result = await seedDemoData();
      if (result) {
        alert('Demo data seeded successfully!');
      } else {
        alert('Data already exists or seeding was skipped.');
      }
    } catch (err) {
      alert('Error seeding data. Check console.');
    } finally {
      setSeeding(false);
    }
  };

  if (!isAdmin) return <div className="p-20 text-center"><ShieldCheck size={64} className="mx-auto text-rose-100 mb-6" /><h1 className="text-2xl font-bold">Access Denied</h1><p className="text-gray-500">Only community administrators can access this panel.</p></div>;

  return (
    <div className="p-10 max-w-6xl mx-auto h-full overflow-y-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-white border border-slate-200 rounded-2xl flex items-center justify-center text-blue-600 shadow-xl shadow-slate-100">
            <ShieldCheck size={32} />
          </div>
          <div>
            <h1 className="text-4xl font-black text-slate-900 leading-tight tracking-tight">Admin Hub</h1>
            <p className="text-slate-500 font-medium">Manage community requests, members, and platform health.</p>
          </div>
        </div>
        <button
          onClick={handleSeed}
          disabled={seeding}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition shadow-lg shadow-blue-500/20 disabled:opacity-50"
        >
          <Database size={18} />
          {seeding ? 'Seeding...' : 'Seed Demo Data'}
        </button>
      </div>

      <div className="flex gap-4 mb-10 p-1 bg-white rounded-xl border border-slate-200 w-fit">
        <button 
          onClick={() => setActiveSubTab('services')}
          className={cn(
            "px-6 py-2.5 rounded-lg text-sm font-bold transition-all",
            activeSubTab === 'services' ? "bg-slate-900 text-white shadow-lg shadow-slate-200" : "text-slate-500 hover:text-slate-900"
          )}
        >
          Approvals ({pendingServices.length})
        </button>
        <button 
          onClick={() => setActiveSubTab('users')}
          className={cn(
            "px-6 py-2.5 rounded-lg text-sm font-bold transition-all",
            activeSubTab === 'users' ? "bg-slate-900 text-white shadow-lg shadow-slate-200" : "text-slate-500 hover:text-slate-900"
          )}
        >
          Directory ({allUsers.length})
        </button>
      </div>

      {activeSubTab === 'services' ? (
        <div className="grid gap-6">
          {pendingServices.length === 0 ? (
            <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-20 text-center text-slate-400 font-bold uppercase tracking-widest text-xs">
              Approvals Queue Empty
            </div>
          ) : (
            pendingServices.map(service => (
              <motion.div 
                key={service.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm flex flex-col md:flex-row md:items-center gap-8 group hover:border-blue-200 transition"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="px-2 py-1 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black uppercase tracking-widest border border-blue-100">{service.category}</span>
                    <span className="text-xl font-black text-slate-900 tracking-tight">${service.price}</span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-2 tracking-tight">{service.title}</h3>
                  <p className="text-slate-500 text-sm line-clamp-2 max-w-xl font-medium leading-relaxed">{service.description}</p>
                  <div className="flex items-center gap-2 mt-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    <Users size={12} /> From <span className="text-blue-600 font-black">{service.providerName}</span>
                  </div>
                </div>
                <div className="flex gap-3 shrink-0">
                  <button 
                    onClick={() => handleServiceAction(service.id, 'rejected')}
                    className="p-4 bg-slate-50 text-slate-400 rounded-xl hover:bg-rose-50 hover:text-rose-500 transition group-hover:scale-105 active:scale-95 border border-slate-100"
                  >
                    <X size={24} />
                  </button>
                  <button 
                    onClick={() => handleServiceAction(service.id, 'approved')}
                    className="p-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition shadow-lg shadow-blue-500/20 group-hover:scale-105 active:scale-95"
                  >
                    <Check size={24} />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Information</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Access Level</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allUsers.map(user => (
                <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                        <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`} alt="" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 leading-tight tracking-tight">{user.displayName}</p>
                        <p className="text-xs text-slate-500 font-medium">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className={cn(
                      "px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest inline-block whitespace-nowrap border",
                      user.role === 'admin' ? "bg-blue-50 text-blue-600 border-blue-100" : "bg-slate-50 text-slate-500 border-slate-100"
                    )}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                       <button 
                        onClick={() => handleUserRole(user.id, user.role === 'admin' ? 'member' : 'admin')}
                        className="p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-900 rounded-lg transition"
                      >
                        <ShieldCheck size={18} />
                      </button>
                      <button className="p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-500 rounded-lg transition">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
