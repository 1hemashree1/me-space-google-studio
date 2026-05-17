import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useAuth } from '../AuthProvider';
import { MessageSquare, Heart, Share2, MoreHorizontal, Image as ImageIcon, Send, Globe, CheckCircle2, Facebook, Instagram, Youtube } from 'lucide-react';
import { cn } from '../../lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import ShareModal from '../ShareModal';
import { socialService, SocialPlatform } from '../../services/socialService';

export default function FeedView() {
  const { user, profile } = useAuth();
  const [posts, setPosts] = useState<any[]>([]);
  const [newPost, setNewPost] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSharing, setIsSharing] = useState<any>(null); // Post object or null
  const [autoShare, setAutoShare] = useState<SocialPlatform[]>([]);
  const [userConnections, setUserConnections] = useState<string[]>([]);
  const [isSyndicating, setIsSyndicating] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setPosts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'posts');
    });
    return () => unsubscribe();
  }, []);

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

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPost.trim() || !user) return;

    try {
      setIsSyndicating(true);
      const postData = {
        authorId: user.uid,
        authorName: profile?.displayName || user.displayName,
        authorPhoto: user.photoURL,
        content: newPost,
        type: 'post',
        likes: [],
        sharesCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'posts'), postData);
      
      // If auto-share is enabled, call the syndication API
      if (autoShare.length > 0) {
        await socialService.share(newPost, autoShare);
        await updateDoc(docRef, { sharesCount: autoShare.length });
      }

      setNewPost('');
      setAutoShare([]);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSyndicating(false);
    }
  };

  const toggleLike = async (postId: string, likes: string[]) => {
    if (!user) return;
    const postRef = doc(db, 'posts', postId);
    const hasLiked = likes.includes(user.uid);
    await updateDoc(postRef, {
      likes: hasLiked ? arrayRemove(user.uid) : arrayUnion(user.uid)
    });
  };

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 h-full">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm mb-8">
        <div className="flex gap-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 shrink-0 overflow-hidden border border-slate-200">
            <img src={user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid}`} alt="" />
          </div>
          <form onSubmit={handlePost} className="flex-1">
            <textarea
              placeholder="What's spinning in the community?"
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
              className="w-full bg-slate-50 border-none rounded-xl p-4 text-slate-700 min-h-[100px] focus:ring-2 focus:ring-blue-500 transition-all resize-none"
            />
            
            {/* Auto-share Toggles */}
            {userConnections.length > 0 && (
              <div className="mt-4 flex gap-3 items-center">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">Auto-Share to:</span>
                {userConnections.map(platform => (
                  <button
                    key={platform}
                    type="button"
                    onClick={() => toggleAutoShare(platform)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-[10px] font-bold transition-all border flex items-center gap-1.5",
                      autoShare.includes(platform as SocialPlatform)
                        ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                        : "bg-white text-slate-400 border-slate-200 hover:border-blue-300"
                    )}
                  >
                    {platform === 'facebook' && <Facebook size={12} />}
                    {platform === 'instagram' && <Instagram size={12} />}
                    {platform === 'youtube' && <Youtube size={12} />}
                    <span className="capitalize">{platform}</span>
                    {autoShare.includes(platform as SocialPlatform) && <CheckCircle2 size={10} />}
                  </button>
                ))}
              </div>
            )}

            <div className="flex justify-between items-center mt-4 pt-4 border-t border-slate-100">
              <div className="flex gap-2">
                <button type="button" className="p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition">
                  <ImageIcon size={20} />
                </button>
                <button type="button" className="p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition" title="Global Syndication Status">
                  <Globe size={20} className={cn(autoShare.length > 0 ? "text-blue-600" : "text-slate-400")} />
                </button>
              </div>
              <button 
                type="submit"
                disabled={!newPost.trim() || isSyndicating}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-md shadow-blue-500/20"
              >
                {isSyndicating ? "Syndicating..." : <><Send size={18} /> Post</>}
              </button>
            </div>
          </form>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-64 bg-slate-100 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <AnimatePresence>
            {posts.map((post) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition group"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 overflow-hidden">
                      <img src={post.authorPhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.authorId}`} alt="" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">{post.authorName || 'Member'}</h4>
                      <p className="text-xs text-slate-400">
                        {post.createdAt ? formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
                      </p>
                    </div>
                  </div>
                  <button className="text-slate-300 hover:text-slate-900 transition p-2">
                    <MoreHorizontal size={20} />
                  </button>
                </div>
                
                <div className="text-slate-700 mb-6 whitespace-pre-wrap leading-relaxed font-sans">
                  {post.content}
                </div>

                <div className="flex items-center gap-8 pt-4 border-t border-slate-50">
                  <button 
                    onClick={() => toggleLike(post.id, post.likes || [])}
                    className={cn(
                      "flex items-center gap-2 text-sm font-medium transition",
                      post.likes?.includes(user?.uid) ? "text-rose-500" : "text-slate-400 hover:text-rose-500"
                    )}
                  >
                    <Heart size={20} fill={post.likes?.includes(user?.uid) ? "currentColor" : "none"} />
                    {post.likes?.length || 0}
                  </button>
                  <CommentToggle postId={post.id} />
                  <button 
                    onClick={() => setIsSharing(post)}
                    className="flex items-center gap-2 text-slate-400 hover:text-emerald-500 text-sm font-medium transition ml-auto"
                  >
                    <Share2 size={20} />
                    {post.sharesCount || 0}
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {isSharing && (
        <ShareModal 
          isOpen={true}
          onClose={() => setIsSharing(null)}
          content={isSharing.content}
          url={`${window.location.origin}/post/${isSharing.id}`}
          userId={user?.uid || ''}
          title={`Check out this community post from ${isSharing.authorName}`}
        />
      )}
    </div>
  );
}

function CommentToggle({ postId }: { postId: string }) {
  const [showComments, setShowComments] = useState(false);
  
  return (
    <>
      <button 
        onClick={() => setShowComments(!showComments)}
        className={cn(
          "flex items-center gap-2 text-sm font-medium transition",
          showComments ? "text-blue-600" : "text-slate-400 hover:text-blue-600"
        )}
      >
        <MessageSquare size={20} fill={showComments ? "currentColor" : "none"} />
        Comments
      </button>
      {showComments && <CommentSection postId={postId} />}
    </>
  );
}

function CommentSection({ postId }: { postId: string }) {
  const { user, profile } = useAuth();
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'posts', postId, 'comments'), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setComments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `posts/${postId}/comments`);
    });
    return () => unsubscribe();
  }, [postId]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;

    try {
      await addDoc(collection(db, 'posts', postId, 'comments'), {
        senderId: user.uid,
        displayName: profile?.displayName || user.displayName,
        photoURL: user.photoURL,
        text: newComment,
        createdAt: serverTimestamp(),
      });
      setNewComment('');
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  return (
    <div className="mt-6 pt-6 border-t border-slate-100">
      <div className="space-y-4 mb-6">
        {loading ? (
          <div className="animate-pulse flex gap-3">
            <div className="w-8 h-8 bg-slate-100 rounded-lg"></div>
            <div className="flex-1 space-y-2">
              <div className="h-3 bg-slate-100 rounded w-1/4"></div>
              <div className="h-3 bg-slate-50 rounded w-full"></div>
            </div>
          </div>
        ) : comments.length === 0 ? (
          <p className="text-center text-slate-400 text-xs py-4 font-medium italic">No comments yet. Be the first to join the conversation!</p>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="flex gap-3 items-start group">
              <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-100 overflow-hidden shrink-0 mt-1">
                <img src={comment.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${comment.senderId}`} alt="" />
              </div>
              <div className="bg-slate-50 rounded-2xl px-4 py-3 flex-1">
                <div className="flex justify-between items-baseline mb-1">
                  <h5 className="font-bold text-slate-900 text-xs">{comment.displayName || 'Member'}</h5>
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                    {comment.createdAt ? formatDistanceToNow(comment.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">{comment.text}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {user && (
        <form onSubmit={handleAddComment} className="flex gap-3">
          <div className="w-8 h-8 rounded-lg bg-slate-100 shrink-0 overflow-hidden border border-slate-200">
            <img src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} alt="" />
          </div>
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="Write a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="w-full bg-slate-50 border-none rounded-xl py-2 pl-4 pr-10 text-xs font-medium focus:ring-2 focus:ring-blue-500 transition-all"
            />
            <button 
              type="submit"
              disabled={!newComment.trim()}
              className="absolute right-2 top-1.5 p-1 text-blue-600 hover:bg-blue-50 rounded-lg disabled:opacity-30 transition"
            >
              <Send size={14} />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

