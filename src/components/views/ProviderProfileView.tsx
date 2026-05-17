import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { 
  Star, 
  ArrowLeft, 
  ShoppingBag, 
  User, 
  ExternalLink,
  MessageSquare,
  ShieldCheck,
  Zap
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

interface ProviderProfileProps {
  providerId: string;
  onBack: () => void;
  onViewMainProfile: (uid: string) => void;
  onContact: (uid: string) => void;
}

export default function ProviderProfileView({ providerId, onBack, onViewMainProfile, onContact }: ProviderProfileProps) {
  const [providerUser, setProviderUser] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProviderData() {
      setLoading(true);
      try {
        // Load provider user details from 'users' collection
        // Note: providerId in 'services' might be a separate ID or consistent with user UID
        // Assuming providerId matches user UID for demo consistency
        const userRef = doc(db, 'users', providerId);
        const userSnap = await getDoc(userRef);
        
        if (userSnap.exists()) {
          setProviderUser(userSnap.data());
        }

        // Load all services by this provider
        const q = query(collection(db, 'services'), where('providerId', '==', providerId), where('status', '==', 'approved'));
        const servicesSnap = await getDocs(q);
        setServices(servicesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error('Error loading provider profile:', err);
      } finally {
        setLoading(false);
      }
    }

    loadProviderData();
  }, [providerId]);

  if (loading) {
    return (
      <div className="p-20 text-center animate-pulse">
        <div className="w-24 h-24 bg-slate-200 rounded-3xl mx-auto mb-6"></div>
        <div className="h-8 bg-slate-100 rounded-lg w-48 mx-auto mb-4"></div>
        <div className="h-4 bg-slate-50 rounded-lg w-64 mx-auto"></div>
      </div>
    );
  }

  return (
    <div className="p-10 max-w-5xl mx-auto h-full overflow-y-auto pb-20">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-slate-500 hover:text-slate-900 font-bold mb-10 transition group"
      >
        <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" /> Back to Market
      </button>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
        {/* Left: Bio & Stats */}
        <div className="md:col-span-4 space-y-8">
          <div className="bg-white border border-slate-200 rounded-[2.5rem] p-8 shadow-sm">
            <div className="w-32 h-32 rounded-3xl bg-slate-50 border-2 border-white shadow-xl mx-auto mb-6 overflow-hidden">
              <img 
                src={`https://api.dicebear.com/7.x/shapes/svg?seed=${providerId}`} 
                alt="Provider" 
                className="w-full h-full object-cover"
              />
            </div>
            
            <div className="text-center mb-8">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-tight mb-1">
                {providerUser?.displayName || 'Expert Provider'}
              </h1>
              <p className="text-xs font-bold text-blue-600 uppercase tracking-widest">Certified Partner</p>
            </div>

            <div className="space-y-4 pt-6 border-t border-slate-100">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-xs font-bold uppercase tracking-widest">Avg Rating</span>
                <div className="flex items-center gap-1 text-amber-500 font-black">
                  <Star size={14} fill="currentColor" />
                  <span>4.9</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-xs font-bold uppercase tracking-widest">Total Sales</span>
                <span className="text-slate-900 font-black">124+</span>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              <button 
                onClick={() => onViewMainProfile(providerId)}
                className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-black transition shadow-lg shadow-slate-200"
              >
                <User size={18} /> View Community Profile
              </button>
              <button 
                onClick={() => onContact(providerId)}
                className="w-full py-4 bg-blue-50 text-blue-600 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-blue-100 transition"
              >
                <MessageSquare size={18} /> Message Expert
              </button>
            </div>
          </div>

          <div className="bg-blue-600 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-blue-100 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
            <h3 className="text-xl font-black mb-4 tracking-tight flex items-center gap-2">
              <Zap size={20} /> Identity Verified
            </h3>
            <p className="text-blue-100 text-xs font-medium leading-relaxed opacity-80">
              This provider has completed our rigorous verification process, including portfolio review and identity check.
            </p>
          </div>
        </div>

        {/* Right: Service List */}
        <div className="md:col-span-8 space-y-10">
          <div>
            <h2 className="text-3xl font-black text-slate-900 mb-2 tracking-tight">Active Offerings</h2>
            <p className="text-slate-500 font-medium">Browse through premium services offered by this expert.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {services.map(service => (
              <motion.div 
                key={service.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:border-blue-200 transition-all group flex flex-col h-full"
              >
                <div className="flex justify-between items-start mb-4">
                  <span className="px-2 py-1 bg-slate-50 text-slate-400 rounded-lg text-[10px] font-black uppercase tracking-widest border border-slate-100">
                    {service.category}
                  </span>
                  <span className="text-lg font-black text-slate-900 tracking-tight">${service.price}</span>
                </div>
                <h4 className="text-lg font-bold text-slate-900 mb-2 group-hover:text-blue-600 transition leading-tight">
                  {service.title}
                </h4>
                <p className="text-xs text-slate-500 font-medium leading-relaxed line-clamp-3 mb-6 flex-1">
                  {service.description}
                </p>
                <button className="w-full py-3 bg-slate-50 text-slate-900 rounded-xl font-bold text-xs hover:bg-slate-900 hover:text-white transition-all shadow-sm">
                  Book This Service
                </button>
              </motion.div>
            ))}
            
            {services.length === 0 && (
              <div className="col-span-full py-20 text-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl text-slate-400 font-bold uppercase tracking-widest text-xs">
                No active listings
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-10">
            <h3 className="text-xl font-black text-slate-900 mb-8 tracking-tight">Recent Client Reviews</h3>
            <div className="space-y-8">
              {[1, 2].map(i => (
                <div key={i} className="flex gap-6 pb-8 border-b border-slate-100 last:border-0 last:pb-0">
                  <div className="w-12 h-12 rounded-xl bg-slate-50 shrink-0 border border-slate-100 overflow-hidden">
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=rev${i}`} alt="Reviewer" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="font-bold text-slate-900 text-sm">Community Member #{i}</h4>
                      <div className="flex text-amber-500">
                        <Star size={12} fill="currentColor" />
                        <Star size={12} fill="currentColor" />
                        <Star size={12} fill="currentColor" />
                        <Star size={12} fill="currentColor" />
                        <Star size={12} fill="currentColor" />
                      </div>
                    </div>
                    <p className="text-slate-500 text-xs font-medium leading-relaxed">
                      "Absolutely incredible experience working with this professional. The attention to detail and communication was top-notch. Highly recommended for anyone in the community!"
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
