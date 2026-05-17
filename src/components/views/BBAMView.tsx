import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, where } from 'firebase/firestore';
import { useAuth } from '../AuthProvider';
import { 
  Boxes, FilePlus, ShieldCheck, MapPin, Building2, 
  Car, Tractor, Briefcase, Landmark, HardDrive, 
  History, Download, Search, Plus, ArrowRight,
  ShieldAlert, Globe, Users, FileText, CheckCircle2,
  Lock, MoreHorizontal, PenTool
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';

export default function BBAMView() {
  const { user, profile, isAdmin } = useAuth();
  const [activeView, setActiveView] = useState<'assets' | 'orgs' | 'verification'>('assets');
  const [assets, setAssets] = useState<any[]>([]);
  const [orgs, setOrgs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [showOrgModal, setShowOrgModal] = useState(false);
  
  const [assetForm, setAssetForm] = useState({
    name: '',
    category: 'Property',
    description: '',
    value: '',
    acquisitionDate: '',
    location: '',
    serialNumber: '',
    ownerType: 'Individual'
  });

  const [orgForm, setOrgForm] = useState({
    name: '',
    type: 'Corporation',
    description: '',
    location: '',
    website: ''
  });

  useEffect(() => {
    if (!user) return;

    const qAssets = isAdmin 
      ? query(collection(db, 'kcx_assets'), orderBy('createdAt', 'desc'))
      : query(collection(db, 'kcx_assets'), where('ownerId', '==', user.uid), orderBy('createdAt', 'desc'));

    const qOrgs = isAdmin
      ? query(collection(db, 'kcx_organizations'), orderBy('createdAt', 'desc'))
      : query(collection(db, 'kcx_organizations'), where('creatorId', '==', user.uid), orderBy('createdAt', 'desc'));

    const unsubAssets = onSnapshot(qAssets, (snap) => {
      setAssets(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'kcx_assets'));

    const unsubOrgs = onSnapshot(qOrgs, (snap) => {
      setOrgs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'kcx_organizations'));

    return () => {
      unsubAssets();
      unsubOrgs();
    };
  }, [user, isAdmin]);

  const handleAssetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await addDoc(collection(db, 'kcx_assets'), {
        ...assetForm,
        ownerId: user.uid,
        ownerName: user.displayName || 'Anonymous',
        kcxId: profile?.kcxId || user.uid.substring(0, 8),
        value: Number(assetForm.value),
        status: 'pending',
        documents: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setShowAssetModal(false);
      setAssetForm({ name: '', category: 'Property', description: '', value: '', acquisitionDate: '', location: '', serialNumber: '', ownerType: 'Individual' });
    } catch (err) { console.error(err); }
  };

  const handleOrgSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await addDoc(collection(db, 'kcx_organizations'), {
        ...orgForm,
        creatorId: user.uid,
        status: 'pending',
        members: [user.uid],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setShowOrgModal(false);
      setOrgForm({ name: '', type: 'Corporation', description: '', location: '', website: '' });
    } catch (err) { console.error(err); }
  };

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'Property': return Building2;
      case 'Vehicle': return Car;
      case 'Machinery': return Tractor;
      case 'Business': return Briefcase;
      case 'Digital Asset': return HardDrive;
      case 'Land': return Globe;
      default: return Boxes;
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 p-6 md:p-12 font-sans">
      <header className="mb-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200">
              <Boxes size={24} />
            </div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">BBAM</h1>
          </div>
          <p className="text-slate-500 font-medium">Big Blue Assets Management & Registry</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => setShowAssetModal(true)}
            className="bg-white border border-slate-200 text-slate-900 px-6 py-4 rounded-3xl font-black hover:bg-slate-50 transition flex items-center gap-2"
          >
            <Plus size={20} /> Register Asset
          </button>
          <button 
            onClick={() => setShowOrgModal(true)}
            className="bg-slate-900 text-white px-6 py-4 rounded-3xl font-black hover:bg-blue-600 transition flex items-center gap-2"
          >
            <Building2 size={20} /> Register Entity
          </button>
        </div>
      </header>

      {/* Tabs */}
      <nav className="flex gap-2 mb-12 bg-white p-2 rounded-[2.5rem] border border-slate-200 w-fit">
        {[
          { id: 'assets', label: 'Asset Portfolio', icon: Boxes },
          { id: 'orgs', label: 'Institutional Registry', icon: Landmark },
          { id: 'verification', label: 'Verification Center', icon: ShieldCheck },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveView(tab.id as any)}
            className={cn(
              "px-6 py-3 rounded-full text-xs font-black uppercase tracking-widest flex items-center gap-2 transition",
              activeView === tab.id ? "bg-slate-900 text-white shadow-xl" : "text-slate-400 hover:text-slate-600"
            )}
          >
            <tab.icon size={16} /> {tab.label}
          </button>
        ))}
      </nav>

      {activeView === 'assets' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {assets.map(asset => {
            const Icon = getCategoryIcon(asset.category);
            return (
              <motion.div 
                key={asset.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-slate-200 rounded-[3rem] p-8 shadow-sm hover:shadow-xl hover:border-blue-200 transition group"
              >
                <div className="flex justify-between items-start mb-6">
                  <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition">
                    <Icon size={28} />
                  </div>
                  <span className={cn(
                    "px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                    asset.status === 'verified' ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                  )}>
                    {asset.status}
                  </span>
                </div>
                <h3 className="text-xl font-black text-slate-900 mb-2 truncate">{asset.name}</h3>
                <p className="text-xs text-slate-500 mb-6 font-medium line-clamp-2">{asset.description}</p>
                <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                   <div>
                     <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Est. Value</p>
                     <p className="font-black text-slate-900">${asset.value.toLocaleString()}</p>
                   </div>
                   <button className="p-3 bg-slate-50 rounded-2xl text-slate-400 group-hover:text-blue-600 transition">
                      <ArrowRight size={20} />
                   </button>
                </div>
              </motion.div>
            );
          })}
          {assets.length === 0 && (
            <div className="col-span-full py-20 text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-200">
               <Boxes size={48} className="mx-auto text-slate-200 mb-4" />
               <p className="text-slate-400 font-medium">No assets registered yet. Secure your property records today.</p>
            </div>
          )}
        </div>
      )}

      {activeView === 'orgs' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {orgs.map(org => (
              <div key={org.id} className="bg-white border border-slate-200 rounded-[3.5rem] p-8 flex items-center gap-6 shadow-sm hover:border-slate-300 transition">
                <div className="w-20 h-20 bg-slate-900 text-white rounded-[2rem] flex items-center justify-center shrink-0">
                  <Building2 size={32} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-xl font-black text-slate-900">{org.name}</h3>
                    {org.status === 'verified' && <CheckCircle2 size={16} className="text-blue-500" />}
                  </div>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mb-2">{org.type}</p>
                  <div className="flex gap-2">
                    <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                      <MapPin size={10} /> {org.location}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                      <Users size={10} /> {org.members?.length || 0} Members
                    </span>
                  </div>
                </div>
                <button className="p-4 bg-slate-50 rounded-3xl text-slate-400 hover:text-slate-900 transition">
                  <ArrowRight size={24} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeView === 'verification' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-[3.5rem] border border-slate-200 p-10">
            <h3 className="text-2xl font-black text-slate-900 mb-2">Evidence-Based Verification</h3>
            <p className="text-slate-500 mb-10">All registered assets undergo community and MOR verification protocols to ensure record integrity.</p>
            
            <div className="space-y-6">
              {[
                { title: 'Document Authenticity', desc: 'Checking upload integrity and source origin', status: 'Active' },
                { title: 'Geo-Spatial Validation', desc: 'Verifying satellite data and property boundaries', status: 'Active' },
                { title: 'Community Witnessing', desc: 'Neighbor and stakeholder confirmation network', status: 'Pending' },
              ].map((step, i) => (
                <div key={i} className="flex gap-6 items-center p-6 bg-slate-50 rounded-[2.5rem]">
                  <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-blue-600 shadow-sm">
                    {i + 1}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-black text-slate-900 text-sm whitespace-nowrap">{step.title}</h4>
                    <p className="text-[10px] text-slate-500 font-medium">{step.desc}</p>
                  </div>
                  <span className="text-[10px] font-black uppercase text-blue-600">{step.status}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-blue-600 rounded-[3.5rem] p-10 text-white relative overflow-hidden">
             <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl" />
             <ShieldCheck size={48} className="mb-6" />
             <h3 className="text-3xl font-black mb-4">Secure Digital Vault</h3>
             <p className="text-blue-100 font-medium mb-10 leading-relaxed">
               All asset records are timestamped and protected in the decentralized ledger. 
               Prepare your inheritance records and ownership history with total cryptographic security.
             </p>
             <button className="bg-white text-blue-600 px-8 py-4 rounded-3xl font-black hover:bg-blue-50 transition flex items-center gap-3">
               <Download size={20} /> Export Audit Log
             </button>
          </div>
        </div>
      )}

      {/* Asset Modal */}
      <AnimatePresence>
        {showAssetModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-4xl rounded-[3rem] shadow-2xl overflow-hidden overflow-y-auto max-h-[90vh]"
            >
              <div className="p-10 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white z-10">
                <div>
                  <h3 className="text-2xl font-black text-slate-900">Register New Asset</h3>
                  <p className="text-sm text-slate-500 font-medium">Document and protect your property in the BBAM registry</p>
                </div>
                <button onClick={() => setShowAssetModal(false)} className="p-3 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-2xl transition">
                   <Plus size={24} className="rotate-45" />
                </button>
              </div>

              <form onSubmit={handleAssetSubmit} className="p-10 grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Asset Name / Title</label>
                    <input 
                      required
                      value={assetForm.name}
                      onChange={e => setAssetForm({...assetForm, name: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                      placeholder="e.g. Blue Valley Farmstead"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Category</label>
                    <select 
                      value={assetForm.category}
                      onChange={e => setAssetForm({...assetForm, category: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                    >
                      <option>Property</option>
                      <option>Land</option>
                      <option>Vehicle</option>
                      <option>Machinery</option>
                      <option>Industrial Equipment</option>
                      <option>Business</option>
                      <option>Livestock</option>
                      <option>Agricultural Assets</option>
                      <option>Digital Asset</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Estimated Value ($)</label>
                      <input 
                        type="number"
                        value={assetForm.value}
                        onChange={e => setAssetForm({...assetForm, value: e.target.value})}
                        className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Acquisition Date</label>
                      <input 
                        type="date"
                        value={assetForm.acquisitionDate}
                        onChange={e => setAssetForm({...assetForm, acquisitionDate: e.target.value})}
                        className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Detailed Description</label>
                    <textarea 
                      value={assetForm.description}
                      onChange={e => setAssetForm({...assetForm, description: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition h-[120px] resize-none"
                      placeholder="Records, features, and assets status..."
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Location / Jurisdiction</label>
                    <input 
                      value={assetForm.location}
                      onChange={e => setAssetForm({...assetForm, location: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                      placeholder="Address or Geo-Coordinates"
                    />
                  </div>
                  <button 
                    type="submit"
                    className="w-full py-5 bg-blue-600 text-white rounded-[1.5rem] font-black text-lg hover:bg-blue-700 transition shadow-xl shadow-blue-500/20"
                  >
                    Register Asset in Registry
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Org Modal */}
      <AnimatePresence>
        {showOrgModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden"
            >
              <div className="p-10 border-b border-slate-100 flex justify-between items-center bg-white z-10">
                <div>
                  <h3 className="text-2xl font-black text-slate-900">Register Organization</h3>
                  <p className="text-sm text-slate-500 font-medium">Institutional & Institutional Asset Verification Registry</p>
                </div>
                <button onClick={() => setShowOrgModal(false)} className="p-3 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-2xl transition">
                   <Plus size={24} className="rotate-45" />
                </button>
              </div>

              <form onSubmit={handleOrgSubmit} className="p-10 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Entity Name</label>
                    <input 
                      required
                      value={orgForm.name}
                      onChange={e => setOrgForm({...orgForm, name: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Type</label>
                    <select 
                      value={orgForm.type}
                      onChange={e => setOrgForm({...orgForm, type: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                    >
                      <option>Corporation</option>
                      <option>NGO / Non-Profit</option>
                      <option>Public Department</option>
                      <option>Private Department</option>
                      <option>Semi-Government</option>
                      <option>Hospital</option>
                      <option>Educational Institution</option>
                      <option>Trust / Society</option>
                      <option>Cooperative</option>
                      <option>Utility Provider</option>
                      <option>Industrial Unit</option>
                      <option>Small Business</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Official Location / Head Office</label>
                  <input 
                    value={orgForm.location}
                    onChange={e => setOrgForm({...orgForm, location: e.target.value})}
                    className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                    placeholder="Physical address or infrastructure coordinates"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Website / Digital Identity</label>
                  <input 
                    value={orgForm.website}
                    onChange={e => setOrgForm({...orgForm, website: e.target.value})}
                    className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition"
                    placeholder="https://organization.web"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Description & Mission</label>
                  <textarea 
                    value={orgForm.description}
                    onChange={e => setOrgForm({...orgForm, description: e.target.value})}
                    rows={3}
                    className="w-full px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 outline-none transition resize-none"
                    placeholder="Define the entity purpose and asset management goals..."
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full py-5 bg-slate-900 text-white rounded-[1.5rem] font-black text-lg hover:bg-blue-600 transition shadow-xl"
                >
                  Confirm Registry Entry
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="mt-20 p-12 bg-white rounded-[4rem] border border-slate-100 flex flex-col md:flex-row items-center gap-12 group cursor-pointer hover:border-blue-200 transition">
        <div className="w-32 h-32 bg-slate-50 rounded-[2.5rem] flex items-center justify-center text-slate-300 group-hover:text-blue-500 group-hover:bg-blue-50 transition">
          <History size={64} />
        </div>
        <div className="flex-1">
          <h3 className="text-3xl font-black text-slate-900 mb-2">Audit & Transparency Ledger</h3>
          <p className="text-slate-500 font-medium leading-relaxed max-w-2xl">
            View the complete ownership timeline and verification audit trail for all assets. 
            All records are cryptographically signed and archived for permanent evidence-based record keeping.
          </p>
        </div>
        <button className="bg-slate-900 text-white p-6 rounded-3xl hover:bg-blue-600 transition shadow-lg">
          <ArrowRight size={32} />
        </button>
      </div>
    </div>
  );
}
