import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, getDocs, orderBy } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useAuth } from '../AuthProvider';
import { 
  ShoppingBag, 
  Plus, 
  Search, 
  Filter, 
  Star, 
  CheckCircle, 
  Clock, 
  ArrowRight,
  ShieldAlert,
  Tag,
  DollarSign,
  Share2,
  Facebook,
  Instagram,
  Youtube,
  Image as ImageIcon,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';
import ShareModal from '../ShareModal';
import { socialService, SocialPlatform } from '../../services/socialService';
import { useDropzone } from 'react-dropzone';

const CATEGORIES = [
  "Teach", "Learn", "Training", "Organic Farms", "Electronics", 
  "Electroculture", "Spiritual", "Design", "Dev", "Marketing", 
  "Consulting", "Wellness", "Legal", "Education"
];

export default function MarketplaceView({ onViewProvider }: { onViewProvider: (uid: string) => void }) {
  const { user, isAdmin } = useAuth();
  const [services, setServices] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSharing, setIsSharing] = useState<any>(null);
  const [autoShare, setAutoShare] = useState<SocialPlatform[]>([]);
  const [userConnections, setUserConnections] = useState<string[]>([]);
  const [isSyndicating, setIsSyndicating] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "Design",
    price: "",
    customCategory: "",
    mediaUrls: [] as string[]
  });

  const onDrop = async (acceptedFiles: File[]) => {
    setUploadingMedia(true);
    try {
      // Simulation of upload via object URLs
      const newUrls = acceptedFiles.map(file => URL.createObjectURL(file));
      setFormData(prev => ({ ...prev, mediaUrls: [...prev.mediaUrls, ...newUrls] }));
    } finally {
      setUploadingMedia(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    accept: {
      'image/*': [],
      'video/*': []
    }
  } as any);

  useEffect(() => {
    // Only fetch approved services unless user is admin or it's their own
    let q = query(collection(db, 'services'), orderBy('createdAt', 'desc'));
    if (!isAdmin) {
      q = query(collection(db, 'services'), where('status', '==', 'approved'), orderBy('createdAt', 'desc'));
    }
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setServices(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'services');
    });
    return () => unsubscribe();
  }, [isAdmin, user]);

  useEffect(() => {
    if (user) {
      socialService.getConnections(user.uid).then(conns => {
        setUserConnections(conns.map(c => c.platform));
      });
    }
  }, [user]);

  const toggleAutoShare = (platform: string) => {
    const p = platform as SocialPlatform;
    setAutoShare(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]);
  };

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const finalCategory = formData.category === "Other" ? formData.customCategory : formData.category;

    try {
      setIsSyndicating(true);
      const serviceData = {
        title: formData.title,
        description: formData.description,
        category: finalCategory || "General",
        price: formData.price,
        mediaUrls: formData.mediaUrls,
        providerId: user.uid,
        providerName: user.displayName || 'Creator',
        providerEmail: user.email,
        status: 'approved', // Auto-approve for demo
        rating: 5,
        reviewsCount: 0,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'services'), serviceData);
      
      if (autoShare.length > 0) {
        await socialService.share(`New Service Alert! ${formData.title}: ${formData.description}`, autoShare);
      }

      setShowOfferModal(false);
      setFormData({ title: "", description: "", category: "Design", price: "", customCategory: "", mediaUrls: [] });
      setAutoShare([]);
      alert("Offer submitted! Your community contribution is now live.");
    } catch (error) {
      console.error(error);
    } finally {
      setIsSyndicating(false);
    }
  };

  const filteredServices = services.filter(service => {
    const matchesCategory = activeCategory === "All" || service.category === activeCategory;
    const matchesSearch = service.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          service.description.toLowerCase().includes(searchTerm.toLowerCase());
    const isVisible = service.status === 'approved' || service.providerId === user?.uid || isAdmin;
    return matchesCategory && matchesSearch && isVisible;
  });

  return (
    <div className="p-8 max-w-7xl mx-auto h-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-black text-slate-900 mb-2 tracking-tight">Service Market</h1>
          <p className="text-slate-500 font-medium">Discover expert services within the community grid.</p>
        </div>
        <button 
          onClick={() => setShowOfferModal(true)}
          className="bg-slate-900 text-white px-6 py-4 rounded-xl font-bold flex items-center gap-3 hover:bg-black transition-all transform hover:scale-[1.02] shadow-xl shadow-slate-200"
        >
          <Plus size={20} /> Create an Offer
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-6 mb-10">
        <div className="flex-1 flex gap-3 overflow-x-auto pb-4 scrollbar-hide">
          {["All", ...CATEGORIES].map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={cn(
                "px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all border",
                activeCategory === cat 
                  ? "bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-500/20" 
                  : "bg-white text-slate-500 border-slate-200 hover:border-slate-300 hover:text-slate-900"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search services..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 shadow-sm transition-all outline-none"
          />
        </div>
      </div>

      {/* Service Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 py-20">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-80 bg-slate-100 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <AnimatePresence>
            {filteredServices.map((service) => (
              <motion.div
                key={service.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="group bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-xl hover:border-blue-200 transition-all duration-300 flex flex-col"
              >
                <div className="relative h-48 bg-slate-50 rounded-xl mb-4 overflow-hidden border border-slate-100">
                  {service.mediaUrls && service.mediaUrls.length > 0 ? (
                    <img src={service.mediaUrls[0]} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-200">
                      <ShoppingBag size={48} strokeWidth={1} />
                    </div>
                  )}
                  <div className="absolute top-3 right-3 z-10 flex gap-2">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setIsSharing(service); }}
                      className="p-2 bg-white/90 backdrop-blur rounded-lg text-slate-400 hover:text-blue-600 transition shadow-sm border border-slate-100"
                    >
                      <Share2 size={14} />
                    </button>
                    <span className="px-2 py-1 bg-white/90 backdrop-blur rounded-lg text-[10px] font-black uppercase tracking-widest text-blue-600 shadow-sm border border-slate-100">
                      ${service.price}
                    </span>
                  </div>
                  <div className="flex items-center justify-center h-full text-slate-200">
                    <ShoppingBag size={48} strokeWidth={1} />
                  </div>
                </div>

                <div className="flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg text-slate-900 group-hover:text-blue-600 transition leading-tight">
                      {service.title}
                    </h3>
                  </div>

                  <p className="text-slate-500 text-xs line-clamp-2 mb-4 leading-relaxed flex-1">
                    {service.description}
                  </p>

                  <div className="flex items-center justify-between pt-4 border-t border-slate-50 mt-auto">
                    <button 
                      onClick={() => onViewProvider(service.providerId)}
                      className="flex items-center gap-2 hover:opacity-70 transition group/provider"
                    >
                      <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200">
                        <img src={`https://api.dicebear.com/7.x/shapes/svg?seed=${service.providerId}`} alt="" />
                      </div>
                      <span className="text-[10px] font-bold text-slate-700 group-hover/provider:text-blue-600 transition">{service.providerName}</span>
                    </button>
                    <div className="flex items-center gap-1 text-amber-500">
                      <Star size={12} fill="currentColor" />
                      <span className="text-[10px] font-black">{service.rating}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
            {/* New Listing Placeholder */}
            <motion.button 
              onClick={() => setShowOfferModal(true)}
              className="bg-slate-50 rounded-2xl p-5 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 gap-3 hover:bg-slate-100 hover:border-blue-300 transition-all hover:text-blue-500 min-h-[200px]"
            >
              <div className="w-10 h-10 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center text-2xl group-hover:border-blue-400 group-hover:bg-blue-50">+</div>
              <span className="text-xs font-bold uppercase tracking-widest">New Listing</span>
            </motion.button>
          </AnimatePresence>
        </div>
      )}

      {/* Offer Modal */}
      {showOfferModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
            onClick={() => setShowOfferModal(false)}
          />
          <motion.div 
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            className="bg-white rounded-[2.5rem] w-full max-w-xl p-10 relative z-10 shadow-2xl"
          >
            <h2 className="text-3xl font-black mb-2">Create New Offer</h2>
            <p className="text-gray-500 mb-8">Share your expertise with the community.</p>
            
            <form onSubmit={handleSubmitOffer} className="space-y-6 max-h-[70vh] overflow-y-auto pr-2 scrollbar-hide">
              <div className="space-y-4">
                <label className="text-xs font-black uppercase tracking-widest text-slate-400">Media (Pictures or Video Clips)</label>
                <div 
                  {...getRootProps()} 
                  className={cn(
                    "border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer",
                    isDragActive ? "border-blue-500 bg-blue-50/50" : "border-slate-200 hover:border-blue-300"
                  )}
                >
                  <input {...getInputProps()} />
                  <div className="flex flex-col items-center gap-2">
                    <ImageIcon className="text-slate-400" size={32} />
                    <p className="text-sm text-slate-500 font-medium">Drag & drop files or click to select</p>
                    <p className="text-[10px] text-slate-400">MP4, JPEG, PNG supported</p>
                  </div>
                </div>

                {formData.mediaUrls.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {formData.mediaUrls.map((url, i) => (
                      <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden shadow-sm shrink-0">
                        <img src={url} className="w-full h-full object-cover" />
                        <button 
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, mediaUrls: prev.mediaUrls.filter((_, idx) => idx !== i) }))}
                          className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 hover:bg-rose-500 transition"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-400">Title</label>
                <input 
                  required
                  type="text" 
                  placeholder="e.g. Minimalist Branding Package"
                  value={formData.title}
                  onChange={e => setFormData({...formData, title: e.target.value})}
                  className="w-full px-5 py-4 bg-slate-50 rounded-xl border-none focus:ring-2 focus:ring-blue-500 text-slate-900" 
                />
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400">Category</label>
                  <select 
                    value={formData.category}
                    onChange={e => setFormData({...formData, category: e.target.value})}
                    className="w-full px-5 py-4 bg-slate-50 rounded-xl border-none focus:ring-2 focus:ring-blue-500 text-slate-900 appearance-none"
                  >
                    {[...CATEGORIES, "Other"].map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="space-y-2 text-right">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400 block text-left">Base Price ($)</label>
                  <input 
                    required
                    type="number" 
                    placeholder="150"
                    value={formData.price}
                    onChange={e => setFormData({...formData, price: e.target.value})}
                    className="w-full px-5 py-4 bg-slate-50 rounded-xl border-none focus:ring-2 focus:ring-blue-500 text-slate-900" 
                  />
                </div>
              </div>

              {formData.category === "Other" && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-2"
                >
                  <label className="text-xs font-black uppercase tracking-widest text-blue-600">Custom Category Name</label>
                  <input 
                    required
                    type="text" 
                    placeholder="e.g. 3D Animation"
                    value={formData.customCategory}
                    onChange={e => setFormData({...formData, customCategory: e.target.value})}
                    className="w-full px-5 py-4 bg-blue-50 rounded-xl border-2 border-blue-100 focus:border-blue-500 focus:ring-0 text-slate-900 outline-none transition-all" 
                  />
                </motion.div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-400">Description</label>
                <textarea 
                  required
                  placeholder="Describe your service in detail..."
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  className="w-full px-5 py-4 bg-slate-50 rounded-xl border-none focus:ring-2 focus:ring-blue-500 text-slate-900 min-h-[120px] resize-none" 
                />
              </div>

              {/* Auto-share Toggles */}
              {userConnections.length > 0 && (
                <div className="space-y-3">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block px-1">Syndicate to Socials</span>
                  <div className="flex gap-3">
                    {userConnections.map(platform => (
                      <button
                        key={platform}
                        type="button"
                        onClick={() => toggleAutoShare(platform)}
                        className={cn(
                          "flex-1 px-3 py-3 rounded-xl text-[10px] font-bold transition-all border flex items-center justify-center gap-2",
                          autoShare.includes(platform as SocialPlatform)
                            ? "bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-500/20"
                            : "bg-white text-slate-400 border-slate-200 hover:border-blue-300"
                        )}
                      >
                        {platform === 'facebook' && <Facebook size={12} />}
                        {platform === 'instagram' && <Instagram size={12} />}
                        {platform === 'youtube' && <Youtube size={12} />}
                        <span className="capitalize">{platform}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-4 pt-4">
                <button 
                  type="button"
                  onClick={() => setShowOfferModal(false)}
                  className="flex-1 px-6 py-4 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isSyndicating}
                  className="flex-1 px-6 py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition shadow-xl shadow-blue-500/20 disabled:opacity-50"
                >
                  {isSyndicating ? "Syndicating..." : "Submit for Approval"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {isSharing && (
        <ShareModal 
          isOpen={true}
          onClose={() => setIsSharing(null)}
          content={`Check out this service: ${isSharing.title}`}
          url={`${window.location.origin}/service/${isSharing.id}`}
          userId={user?.uid || ''}
          title={isSharing.title}
        />
      )}
    </div>
  );
}
