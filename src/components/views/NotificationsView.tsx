import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, orderBy, updateDoc, doc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../AuthProvider';
import { 
  Bell, 
  CheckCircle, 
  AlertCircle, 
  Calendar, 
  ShoppingBag,
  Zap,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';
import { formatDistanceToNow } from 'date-fns';

export default function NotificationsView() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'notifications'),
      where('recipientId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setNotifications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  const markAsRead = async (notificationId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), { read: true });
    } catch (error) {
      console.error(error);
    }
  };

  const getIcon = (title: string) => {
    if (title.toLowerCase().includes('approved')) return <CheckCircle className="text-emerald-500" />;
    if (title.toLowerCase().includes('booking') || title.toLowerCase().includes('event')) return <Calendar className="text-blue-500" />;
    if (title.toLowerCase().includes('service')) return <ShoppingBag className="text-amber-500" />;
    return <Zap className="text-blue-500" />;
  };

  return (
    <div className="p-10 max-w-4xl mx-auto h-full overflow-y-auto bg-slate-50">
      <div className="flex items-center justify-between mb-12">
        <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-4">
          Updates 
          {notifications.filter(n => !n.read).length > 0 && (
            <span className="px-3 py-1 bg-blue-50 text-blue-600 text-[10px] font-black tracking-widest uppercase rounded-xl border border-blue-100 shadow-sm">
              {notifications.filter(n => !n.read).length} New
            </span>
          )}
        </h1>
        <button className="text-sm font-bold text-blue-600 hover:text-blue-700 transition">Mark all as read</button>
      </div>

      <div className="space-y-4 pb-12">
        {loading ? (
          [1,2,3].map(i => <div key={i} className="h-24 bg-white animate-pulse rounded-2xl border border-slate-200" />)
        ) : notifications.length === 0 ? (
          <div className="text-center py-24 bg-white border border-slate-200 rounded-[2.5rem] shadow-sm">
            <Bell size={64} className="mx-auto text-slate-100 mb-6" strokeWidth={1} />
            <h3 className="text-xl font-bold text-slate-900 mb-1 tracking-tight">Inbox Empty</h3>
            <p className="text-slate-400 font-medium whitespace-pre-wrap">We'll alert you when there's news to share.</p>
          </div>
        ) : (
          <AnimatePresence>
            {notifications.map((n) => (
              <motion.div
                key={n.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => markAsRead(n.id)}
                className={cn(
                  "p-6 rounded-2xl border transition-all cursor-pointer flex items-center gap-6 group",
                  n.read ? "bg-white border-slate-200 text-slate-500 opacity-80" : "bg-white border-blue-200 shadow-xl shadow-slate-200"
                )}
              >
                <div className={cn(
                  "w-14 h-14 rounded-xl flex items-center justify-center shrink-0 border border-slate-100 shadow-sm transition-transform group-hover:scale-105",
                  n.read ? "bg-slate-50" : "bg-blue-50 border-blue-100"
                )}>
                  {getIcon(n.title)}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-baseline mb-1">
                    <h4 className={cn("font-black tracking-tight", n.read ? "text-slate-700" : "text-slate-900")}>
                      {n.title}
                    </h4>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                      {n.createdAt ? formatDistanceToNow(n.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
                    </span>
                  </div>
                  <p className="text-xs font-medium line-clamp-1">{n.body}</p>
                </div>
                <div className="shrink-0 opacity-0 group-hover:opacity-100 transition">
                  <ArrowRight size={20} className="text-blue-600" />
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
