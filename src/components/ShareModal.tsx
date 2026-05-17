import React, { useState, useEffect } from 'react';
import { X, Facebook, Instagram, Youtube, Twitter, Linkedin, Link as LinkIcon, Send, CheckCircle2, Loader2, Share2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../lib/utils';
import { socialService, SocialPlatform, SocialConnection } from '../services/socialService';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  content: string;
  url: string;
  userId: string;
  title?: string;
  mediaUrl?: string;
}

export default function ShareModal({ isOpen, onClose, content, url, userId, title, mediaUrl }: ShareModalProps) {
  const [connections, setConnections] = useState<SocialConnection[]>([]);
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>([]);
  const [sharing, setSharing] = useState(false);
  const [shareResult, setShareResult] = useState<any>(null);
  const [copying, setCopying] = useState(false);

  useEffect(() => {
    if (isOpen && userId) {
      socialService.getConnections(userId).then(setConnections);
    }
  }, [isOpen, userId]);

  const togglePlatform = (platform: SocialPlatform) => {
    setSelectedPlatforms(prev => 
      prev.includes(platform) ? prev.filter(p => p !== platform) : [...prev, platform]
    );
  };

  const handleSeamlessShare = async () => {
    setSharing(true);
    try {
      const result = await socialService.share(content, selectedPlatforms, mediaUrl);
      setShareResult(result);
    } catch (err) {
      console.error(err);
      alert('Failed to syndicate content. Please check your connections.');
    } finally {
      setSharing(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(url);
    setCopying(true);
    setTimeout(() => setCopying(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="p-8 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Share Content</h2>
            <p className="text-sm text-slate-500 font-medium">Spread the word across your networks.</p>
          </div>
          <button onClick={onClose} className="p-3 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-2xl transition">
            <X size={24} />
          </button>
        </div>

        <div className="p-8 space-y-8 overflow-y-auto max-h-[70vh]">
          {/* Quick Share Intents */}
          <div className="space-y-4">
            <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest">Direct Links</h3>
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
              {[
                { id: 'twitter', icon: Twitter, color: 'text-sky-500', bg: 'bg-sky-50' },
                { id: 'facebook', icon: Facebook, color: 'text-blue-600', bg: 'bg-blue-50' },
                { id: 'linkedin', icon: Linkedin, color: 'text-blue-700', bg: 'bg-blue-50' },
                { id: 'whatsapp', icon: Send, color: 'text-emerald-600', bg: 'bg-emerald-50' }
              ].map(item => (
                <button
                  key={item.id}
                  onClick={() => window.open(socialService.getShareIntent(item.id as any, url, content), '_blank')}
                  className={cn(
                    "flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all hover:scale-105 active:scale-95 shrink-0",
                    item.bg, "border-transparent shadow-sm"
                  )}
                >
                  <item.icon size={24} className={item.color} />
                  <span className="text-[10px] font-bold text-slate-600 capitalize">{item.id}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Seamless Syndication */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest">Seamless Syndication</h3>
              <span className="text-[10px] font-black bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full tracking-wider uppercase">Pro Feature</span>
            </div>

            {connections.length === 0 ? (
              <div className="p-6 bg-slate-50 rounded-[1.5rem] border border-dashed border-slate-200 text-center">
                <p className="text-sm text-slate-500 font-medium mb-4">No social accounts connected yet.</p>
                <button 
                  onClick={onClose}
                  className="text-blue-600 text-xs font-bold hover:underline"
                >
                  Visit Profile to connect accounts →
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3">
                  {connections.map(conn => {
                    const isSelected = selectedPlatforms.includes(conn.platform);
                    const PlatformIcon = conn.platform === 'facebook' ? Facebook : conn.platform === 'instagram' ? Instagram : Youtube;
                    return (
                      <button
                        key={conn.platform}
                        onClick={() => togglePlatform(conn.platform)}
                        className={cn(
                          "flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left",
                          isSelected 
                            ? "border-blue-600 bg-blue-50/50 shadow-sm" 
                            : "border-slate-100 bg-white hover:border-slate-200"
                        )}
                      >
                        <div className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center",
                          isSelected ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-400"
                        )}>
                          <PlatformIcon size={20} />
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-slate-900 capitalize">{conn.platform}</p>
                          <p className="text-[10px] text-slate-500 font-medium">Post as {conn.profileName || 'Authorized User'}</p>
                        </div>
                        <div className={cn(
                          "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                          isSelected ? "bg-blue-600 border-blue-600 text-white" : "border-slate-200"
                        )}>
                          {isSelected && <CheckCircle2 size={14} />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {shareResult ? (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center gap-3 text-emerald-700"
                  >
                    <CheckCircle2 size={20} />
                    <div>
                      <p className="font-bold text-sm">Successfully Syndicated!</p>
                      <p className="text-[10px] font-medium opacity-80">Content is now live on {selectedPlatforms.join(', ')}</p>
                    </div>
                  </motion.div>
                ) : (
                  <button
                    onClick={handleSeamlessShare}
                    disabled={selectedPlatforms.length === 0 || sharing}
                    className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold text-sm hover:bg-blue-700 transition flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 disabled:opacity-50"
                  >
                    {sharing ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Share2 size={18} />
                    )}
                    {sharing ? 'Sharing seamlessly...' : `Syndicate to ${selectedPlatforms.length} Platforms`}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Copy Link */}
          <div className="space-y-4">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">Share URL</h3>
            <div className="flex gap-2">
              <input 
                type="text" 
                readOnly 
                value={url} 
                className="flex-1 bg-slate-50 border-none rounded-xl px-4 py-3 text-xs font-medium text-slate-500 outline-none"
              />
              <button 
                onClick={copyToClipboard}
                className={cn(
                  "px-4 py-3 rounded-xl font-bold text-xs transition min-w-[100px]",
                  copying ? "bg-emerald-500 text-white" : "bg-slate-900 text-white hover:bg-black"
                )}
              >
                {copying ? 'Copied!' : 'Copy Link'}
              </button>
            </div>
          </div>
        </div>

        <div className="p-8 border-t border-slate-100 bg-slate-50/50 flex justify-center">
          <button onClick={onClose} className="text-slate-500 font-bold text-xs hover:text-slate-900 transition">
            Dismiss Share View
          </button>
        </div>
      </motion.div>
    </div>
  );
}
