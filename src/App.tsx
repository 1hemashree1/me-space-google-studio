import React, { useState } from 'react';
import { 
  Home, 
  MessageSquare, 
  ShoppingBag, 
  Calendar, 
  Heart,
  User, 
  Settings, 
  Bell, 
  Search,
  Plus,
  Video,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  Zap,
  Scale,
  Banknote,
  Boxes
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthProvider, useAuth } from './components/AuthProvider';
import { signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { auth } from './lib/firebase';
import { cn } from './lib/utils';

import FeedView from './components/views/FeedView';
import MarketplaceView from './components/views/MarketplaceView';
import AdminView from './components/views/AdminView';
import ChatView from './components/views/ChatView';
import EventsView from './components/views/EventsView';
import ProfileView from './components/views/ProfileView';
import NotificationsView from './components/views/NotificationsView';
import ProviderProfileView from './components/views/ProviderProfileView';
import AIChatBot from './components/AIChatBot';
import KCXView from './components/views/KCXView';
import PPPView from './components/views/PPPView';
import MORView from './components/views/MORView';
import WBADView from './components/views/WBADView';
import BBAMView from './components/views/BBAMView';

// SideBarItem and LandingPage ...

// ... existing code ...

const SideBarItem = ({ icon: Icon, label, active, onClick }: any) => (
  <button 
    onClick={onClick}
    className={cn(
      "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group text-sm font-medium",
      active 
        ? "bg-indigo-50 text-indigo-700" 
        : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
    )}
  >
    <Icon className={cn("transition-colors", active ? "text-indigo-600" : "group-hover:text-gray-900")} size={20} />
    {label}
  </button>
);

const LandingPage = () => {
  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl"
      >
        <div className="w-16 h-16 bg-indigo-600 rounded-2xl mx-auto mb-8 flex items-center justify-center text-white">
          <Zap size={32} />
        </div>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-gray-900 mb-6">
          ME <span className="text-indigo-600">COMMUNITY</span>
        </h1>
        <p className="text-xl text-gray-500 mb-10 leading-relaxed font-sans">
          The ultimate all-in-one platform for creators and communities. Meetings, chat, marketplace, and social — all in one place.
        </p>
        <button 
          onClick={handleLogin}
          className="px-8 py-4 bg-gray-900 text-white rounded-2xl font-bold text-lg hover:bg-black transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-gray-200"
        >
          Enter ME COMMUNITY
        </button>
      </motion.div>
    </div>
  );
}

function MainApp() {
  const { user, profile, loading, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('feed');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(null);
  const [viewedProfileId, setViewedProfileId] = useState<string | null>(null);
  const [preselectedChatUserId, setPreselectedChatUserId] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 bg-indigo-200 rounded-xl mb-4"></div>
          <div className="h-4 w-32 bg-indigo-100 rounded"></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LandingPage />;
  }

  const renderContent = () => {
    if (activeTab === 'provider_profile' && selectedProviderId) {
      return (
        <ProviderProfileView 
          providerId={selectedProviderId} 
          onBack={() => setActiveTab('market')}
          onViewMainProfile={(uid) => {
            setViewedProfileId(uid);
            setActiveTab('profile');
          }}
          onContact={(uid) => {
            setPreselectedChatUserId(uid);
            setActiveTab('chat');
          }}
        />
      );
    }

    switch (activeTab) {
      case 'feed': return <FeedView />;
      case 'market': return (
        <MarketplaceView 
          onViewProvider={(uid) => {
            setSelectedProviderId(uid);
            setActiveTab('provider_profile');
          }}
        />
      );
      case 'chat': return <ChatView preselectedUserId={preselectedChatUserId} />;
      case 'events': return <EventsView />;
      case 'kcx': return <KCXView />;
      case 'ppp': return <PPPView />;
      case 'mor': return <MORView />;
      case 'wbad': return <WBADView />;
      case 'bbam': return <BBAMView />;
      case 'admin': return <AdminView />;
      case 'profile': return <ProfileView uid={viewedProfileId || undefined} />;
      case 'notifications': return <NotificationsView />;
      default: return <FeedView />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex overflow-hidden">
      {/* Sidebar */}
      <AnimatePresence mode="wait">
        {sidebarOpen && (
          <motion.aside 
            initial={{ x: -80 }}
            animate={{ x: 0 }}
            exit={{ x: -80 }}
            className="w-20 bg-slate-900 flex flex-col items-center py-8 gap-10 shadow-2xl z-20"
          >
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-blue-500/30">
              <Zap size={24} fill="currentColor" />
            </div>

            <nav className="flex flex-col gap-8">
              <button onClick={() => setActiveTab('feed')} className={cn("p-3 rounded-xl transition-all", activeTab === 'feed' ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white")}>
                <Home size={24} />
              </button>
              <button onClick={() => { setActiveTab('chat'); setPreselectedChatUserId(null); }} className={cn("p-3 rounded-xl transition-all", activeTab === 'chat' ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white")}>
                <MessageSquare size={24} />
              </button>
              <button onClick={() => setActiveTab('market')} className={cn("p-3 rounded-xl transition-all", activeTab === 'market' ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white")}>
                <ShoppingBag size={24} />
              </button>
              <button onClick={() => setActiveTab('events')} className={cn("p-3 rounded-xl transition-all", activeTab === 'events' ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white")}>
                <Calendar size={24} />
              </button>
              <button 
                onClick={() => setActiveTab('kcx')} 
                title="KCX Ecosystem"
                className={cn("p-3 rounded-xl transition-all", activeTab === 'kcx' ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white")}
              >
                <Heart size={24} />
              </button>
              <button 
                onClick={() => setActiveTab('ppp')} 
                title="People's Protection Patrol"
                className={cn("p-3 rounded-xl transition-all", activeTab === 'ppp' ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white")}
              >
                <ShieldCheck size={24} />
              </button>
              <button 
                onClick={() => setActiveTab('mor')} 
                title="Ministry of Remedies"
                className={cn("p-3 rounded-xl transition-all", activeTab === 'mor' ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white")}
              >
                <Scale size={24} />
              </button>
              <button 
                onClick={() => setActiveTab('wbad')} 
                title="WE BUY ANY DEBT (Community Restructuring)"
                className={cn("p-3 rounded-xl transition-all", activeTab === 'wbad' ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white")}
              >
                <Banknote size={24} />
              </button>
              <button 
                onClick={() => setActiveTab('bbam')} 
                title="BBAM (Asset Management)"
                className={cn("p-3 rounded-xl transition-all", activeTab === 'bbam' ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white")}
              >
                <Boxes size={24} />
              </button>
              {isAdmin && (
                <button onClick={() => setActiveTab('admin')} className={cn("p-3 rounded-xl transition-all", activeTab === 'admin' ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white")}>
                  <ShieldCheck size={24} />
                </button>
              )}
            </nav>

            <div className="mt-auto mb-4 flex flex-col items-center gap-6">
              <button onClick={() => setActiveTab('profile')} className={cn("w-10 h-10 rounded-full border-2 transition-all overflow-hidden", activeTab === 'profile' ? "border-blue-500" : "border-slate-700")}>
                <img src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} alt="" />
              </button>
              <button onClick={() => signOut(auth)} className="text-slate-500 hover:text-rose-500 transition-colors">
                <LogOut size={20} />
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden h-screen bg-slate-50">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 shrink-0 flex items-center justify-between px-8 z-10 shadow-sm">
          <div className="flex items-center gap-6 flex-1 max-w-xl">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search services, posts, or people..." 
                className="w-full bg-slate-100 border-none rounded-full py-2 pl-10 text-sm focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>
          </div>
          <div className="flex items-center gap-6">
            <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-md hover:bg-blue-700 transition">
              + Create Post
            </button>
            <div className="relative">
              <button 
                onClick={() => setActiveTab('notifications')}
                className={cn(
                  "p-2 rounded-lg transition relative",
                  activeTab === 'notifications' ? "text-blue-600" : "text-slate-500"
                )}
              >
                <Bell size={24} />
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full"></span>
              </button>
            </div>
            <div className="h-8 w-px bg-slate-200 mx-2"></div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-slate-600">Admin Panel</span>
              <button className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200">
                <Menu size={16} />
              </button>
            </div>
          </div>
        </header>

        {/* View content */}
        <div className="flex-1 overflow-y-auto">
          {renderContent()}
        </div>
      </main>
      <AIChatBot />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
