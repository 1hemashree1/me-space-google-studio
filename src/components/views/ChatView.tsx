import React, { useState, useEffect, useRef } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  serverTimestamp, 
  orderBy, 
  doc, 
  getDocs, 
  limit,
  updateDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useAuth } from '../AuthProvider';
import { 
  Send, 
  Search, 
  Plus, 
  MoreVertical, 
  Phone, 
  Video,
  User as UserIcon,
  MessageCircleOff,
  MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';
import { formatDistanceToNow } from 'date-fns';

export default function ChatView({ preselectedUserId }: { preselectedUserId?: string | null }) {
  const { user } = useAuth();
  const [chats, setChats] = useState<any[]>([]);
  const [activeChat, setActiveChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
      setChats(chatList);
      setLoading(false);

      // Handle preselected user
      if (preselectedUserId && !activeChat) {
        const existingChat = chatList.find(c => c.participants.includes(preselectedUserId));
        if (existingChat) {
          setActiveChat(existingChat);
        } else {
          // Create new chat
          const startNewChat = async () => {
            try {
              const newChatRef = await addDoc(collection(db, 'chats'), {
                participants: [user.uid, preselectedUserId],
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                lastMessage: 'Conversation started'
              });
              // activeChat will be set by the next onSnapshot trigger
            } catch (err) {
              console.error('Error starting new chat:', err);
            }
          };
          startNewChat();
        }
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'chats');
    });

    return () => unsubscribe();
  }, [user, preselectedUserId]);

  useEffect(() => {
    if (!activeChat) return;

    const q = query(
      collection(db, 'chats', activeChat.id, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `chats/${activeChat.id}/messages`);
    });

    return () => unsubscribe();
  }, [activeChat]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !activeChat) return;

    try {
      const msg = {
        senderId: user.uid,
        text: newMessage,
        createdAt: serverTimestamp(),
      };
      
      await addDoc(collection(db, 'chats', activeChat.id, 'messages'), msg);
      
      // Update last message in chat meta
      await updateDoc(doc(db, 'chats', activeChat.id), {
        lastMessage: newMessage,
        updatedAt: serverTimestamp(),
      });

      setNewMessage('');
    } catch (error) {
      console.error(error);
    }
  };

  const getOtherParticipant = (participants: string[]) => {
    return participants.find(p => p !== user?.uid) || 'Unknown';
  };

  const startVideoCall = () => {
    if (!activeChat) return;
    const roomName = `community-grid-${activeChat.id}`;
    window.open(`https://meet.jit.si/${roomName}`, '_blank');
  };

  const startVoiceCall = () => {
    alert("Initiating secure voice call... (Demo feature)");
  };

  return (
    <div className="flex h-full overflow-hidden bg-slate-50">
      {/* Chat List */}
      <div className="w-80 bg-white border-r border-slate-200 flex flex-col shrink-0 shadow-sm">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Chats</h1>
            <button className="p-2 bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-900 hover:text-white transition group">
              <Plus size={20} className="group-active:rotate-90 transition" />
            </button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search messages..." 
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border-none rounded-xl text-xs focus:ring-2 focus:ring-blue-500 transition-all outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1 px-4 pb-6">
          {chats.length === 0 && !loading && (
            <div className="text-center py-10 px-6">
              <MessageCircleOff size={32} className="mx-auto text-slate-200 mb-2" />
              <p className="text-xs text-slate-400 font-medium">No conversations yet.</p>
            </div>
          )}
          {chats.map(chat => (
            <button
              key={chat.id}
              onClick={() => setActiveChat(chat)}
              className={cn(
                "w-full flex items-center gap-3 p-3 rounded-2xl transition group text-left",
                activeChat?.id === chat.id ? "bg-blue-50 shadow-sm" : "hover:bg-slate-50"
              )}
            >
              <div className="w-12 h-12 rounded-xl bg-slate-100 shrink-0 border-2 border-white shadow-sm overflow-hidden">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${chat.id}`} alt="" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline mb-0.5">
                  <h4 className={cn("text-sm font-bold truncate", activeChat?.id === chat.id ? "text-blue-900" : "text-slate-900")}>
                    {getOtherParticipant(chat.participants).substring(0, 8)}...
                  </h4>
                  <span className="text-[10px] text-slate-400 font-medium font-mono">
                    {chat.updatedAt ? formatDistanceToNow(chat.updatedAt.toDate(), { addSuffix: false }) : ''}
                  </span>
                </div>
                <p className={cn("text-xs truncate font-medium", activeChat?.id === chat.id ? "text-blue-600" : "text-slate-500")}>
                  {chat.lastMessage || 'Start talking...'}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Window */}
      <div className="flex-1 flex flex-col">
        {activeChat ? (
          <>
            <div className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 overflow-hidden">
                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${activeChat.id}`} alt="" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">
                    User {getOtherParticipant(activeChat.participants).substring(0, 8)}...
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Online</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={startVoiceCall}
                  className="p-3 text-slate-400 hover:bg-slate-50 hover:text-slate-900 rounded-xl transition"
                  title="Start Voice Call"
                >
                  <Phone size={20} />
                </button>
                <button 
                  onClick={startVideoCall}
                  className="p-3 text-slate-400 hover:bg-slate-50 hover:text-blue-600 rounded-xl transition"
                  title="Start Video Call"
                >
                  <Video size={20} />
                </button>
                <button className="p-3 text-slate-400 hover:bg-slate-50 hover:text-slate-900 rounded-xl transition">
                  <MoreVertical size={20} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-6">
              {messages.map((msg, i) => (
                <div 
                  key={msg.id}
                  className={cn(
                    "flex max-w-[70%] flex-col",
                    msg.senderId === user?.uid ? "ml-auto items-end" : "items-start"
                  )}
                >
                  <div className={cn(
                    "p-4 rounded-2xl text-sm font-medium leading-relaxed shadow-sm",
                    msg.senderId === user?.uid 
                      ? "bg-blue-600 text-white rounded-br-none shadow-blue-100" 
                      : "bg-white text-slate-700 rounded-bl-none border border-slate-100"
                  )}>
                    {msg.text}
                  </div>
                  <span className="mt-1.5 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    {msg.createdAt ? formatDistanceToNow(msg.createdAt.toDate(), { addSuffix: true }) : 'Sending...'}
                  </span>
                </div>
              ))}
              <div ref={scrollRef} />
            </div>

            <div className="p-6 bg-white border-t border-slate-200">
              <form onSubmit={handleSendMessage} className="flex gap-4">
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..." 
                  className="flex-1 px-6 bg-slate-50 border-none rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                />
                <button 
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="p-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 transition transform active:scale-95 shadow-lg shadow-blue-500/20"
                >
                  <Send size={24} />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
            <div className="w-24 h-24 bg-white rounded-3xl border border-slate-200 flex items-center justify-center text-slate-200 mb-8 shadow-xl shadow-slate-100/20">
              <MessageSquare size={48} strokeWidth={1.5} />
            </div>
            <h2 className="text-2xl font-black text-slate-900 mb-2 tracking-tight">Your Conversations</h2>
            <p className="text-slate-400 max-w-sm font-medium">Select a chat from the sidebar or start a new conversation to connect.</p>
          </div>
        )}
      </div>
    </div>
  );
}
