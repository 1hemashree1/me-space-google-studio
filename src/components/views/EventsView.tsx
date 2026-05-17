import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../AuthProvider';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  MapPin, 
  Video, 
  Users, 
  Plus, 
  ChevronRight,
  ExternalLink,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';
import { format } from 'date-fns';

export default function EventsView() {
  const { user } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    type: 'social',
    meetingUrl: ''
  });

  useEffect(() => {
    const q = query(collection(db, 'events'), orderBy('date', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setEvents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      await addDoc(collection(db, 'events'), {
        ...formData,
        creatorId: user.uid,
        createdAt: serverTimestamp(),
      });
      setShowCreateModal(false);
      setFormData({ title: '', description: '', date: '', type: 'social', meetingUrl: '' });
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="p-10 max-w-7xl mx-auto h-full flex flex-col overflow-y-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-white rounded-2xl border border-slate-200 flex items-center justify-center text-blue-600 shadow-xl shadow-slate-100">
            <CalendarIcon size={32} />
          </div>
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">Events Hub</h1>
            <p className="text-slate-500 font-medium">Plan, schedule, and join community meetings.</p>
          </div>
        </div>
        <button 
          onClick={() => setShowCreateModal(true)}
          className="bg-slate-900 text-white px-8 py-4 rounded-xl font-bold flex items-center gap-3 hover:bg-black transition-all transform hover:scale-[1.02] shadow-xl shadow-slate-200"
        >
          <Plus size={20} /> Host an Event
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 flex-1">
        {/* Calendar Column */}
        <div className="lg:col-span-2 space-y-8">
          <h2 className="text-xl font-black text-slate-800 flex items-center gap-3 tracking-tight">
             Upcoming Events <span className="text-xs font-bold px-2 py-0.5 bg-blue-50 text-blue-600 rounded-md">{events.length}</span>
          </h2>
          
          <div className="space-y-6">
            {events.map((event) => (
              <motion.div 
                key={event.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white border border-slate-200 rounded-2xl p-8 flex flex-col md:flex-row md:items-center gap-8 group hover:border-blue-200 hover:shadow-xl hover:shadow-slate-100 transition-all duration-300"
              >
                <div className="w-24 h-24 bg-slate-50 rounded-xl flex flex-col items-center justify-center border border-slate-100 group-hover:bg-blue-50 group-hover:border-blue-200 transition-colors">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-blue-400">
                    {event.date ? format(new Date(event.date), 'MMM') : '...'}
                  </span>
                  <span className="text-3xl font-black text-slate-900 group-hover:text-blue-600">
                    {event.date ? format(new Date(event.date), 'dd') : '..'}
                  </span>
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={cn(
                      "px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border",
                      event.type === 'meeting' ? "bg-amber-50 text-amber-600 border-amber-100" : "bg-emerald-50 text-emerald-600 border-emerald-100"
                    )}>
                      {event.type}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
                      <Clock size={14} /> {event.date ? format(new Date(event.date), 'hh:mm a') : 'TBD'}
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-3 truncate max-w-sm group-hover:text-blue-600 transition tracking-tight">
                    {event.title}
                  </h3>
                  <p className="text-slate-500 text-sm line-clamp-2 max-w-xl mb-4 leading-relaxed font-medium">
                    {event.description}
                  </p>
                </div>

                <div className="shrink-0 flex flex-col md:items-end gap-3">
                  {event.meetingUrl && (
                    <a 
                      href={event.meetingUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="px-6 py-3 bg-blue-600 text-white rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-blue-700 transition shadow-lg shadow-blue-500/20"
                    >
                      <Video size={16} /> Join Call
                    </a>
                  )}
                  <button className="px-6 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-slate-200 transition">
                    Details
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Sidebar Column */}
        <div className="space-y-8">
           <div className="bg-slate-900 rounded-[2.5rem] p-10 text-white shadow-2xl shadow-slate-200 relative overflow-hidden">
             <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
             <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center mb-6 border border-white/10">
               <Zap size={24} className="text-blue-400" />
             </div>
             <h3 className="text-2xl font-black mb-4 tracking-tight">Instant Sync</h3>
             <p className="text-slate-400 mb-8 text-sm leading-relaxed font-medium">Create a quick meet room and share with your team instantly.</p>
             <button className="w-full py-4 bg-white text-slate-900 rounded-xl font-bold text-sm tracking-wide hover:bg-slate-50 transition shadow-xl">
               Generate Room
             </button>
           </div>

           <div className="bg-white border border-slate-200 rounded-[2rem] p-8 shadow-sm">
             <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2 tracking-tight">
               <Users size={20} className="text-blue-600" /> Host Spotlight
             </h3>
             <div className="space-y-4">
               {[1,2,3].map(i => (
                 <div key={i} className="flex items-center gap-4 p-3 hover:bg-slate-50 rounded-xl transition cursor-pointer">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                      <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=host${i}`} alt="" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Dr. Sarah West</p>
                      <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest mt-0.5">Top Creator</p>
                    </div>
                    <ChevronRight size={14} className="ml-auto text-slate-300" />
                 </div>
               ))}
             </div>
           </div>
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            className="absolute inset-0 bg-gray-900/60 backdrop-blur-md"
            onClick={() => setShowCreateModal(false)}
          />
          <motion.div 
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            className="bg-white rounded-2xl w-full max-w-xl p-10 relative z-10 shadow-2xl"
          >
            <h2 className="text-3xl font-black mb-2 tracking-tight">Host an Event</h2>
            <p className="text-slate-500 mb-8 font-medium">Create a new community event or meeting.</p>
            
            <form onSubmit={handleCreateEvent} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Event Title</label>
                <input 
                  required
                  type="text" 
                  placeholder="e.g. Creator Weekly Workshop"
                  value={formData.title}
                  onChange={e => setFormData({...formData, title: e.target.value})}
                  className="w-full px-6 py-4 bg-slate-50 rounded-xl border-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium" 
                />
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Date & Time</label>
                  <input 
                    required
                    type="datetime-local" 
                    value={formData.date}
                    onChange={e => setFormData({...formData, date: e.target.value})}
                    className="w-full px-6 py-4 bg-slate-50 rounded-xl border-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium text-xs" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Type</label>
                  <select 
                    value={formData.type}
                    onChange={e => setFormData({...formData, type: e.target.value})}
                    className="w-full px-6 py-4 bg-slate-50 rounded-xl border-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium appearance-none"
                  >
                    <option value="social">Social Gathering</option>
                    <option value="meeting">Video Meeting</option>
                    <option value="workshop">Workshop</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Meeting URL (Optional)</label>
                <input 
                  type="url" 
                  placeholder="https://zoom.us/..."
                  value={formData.meetingUrl}
                  onChange={e => setFormData({...formData, meetingUrl: e.target.value})}
                  className="w-full px-6 py-4 bg-slate-50 rounded-xl border-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium" 
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Summary</label>
                <textarea 
                  required
                  placeholder="Briefly describe the event..."
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  className="w-full px-6 py-4 bg-slate-50 rounded-xl border-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium min-h-[100px] resize-none" 
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-6 py-4 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition"
                >
                  Close
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-6 py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition shadow-xl shadow-blue-500/20"
                >
                  Create Event
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
