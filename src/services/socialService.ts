import { db } from '../lib/firebase';
import { collection, doc, getDocs, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import axios from 'axios';

export type SocialPlatform = 'facebook' | 'instagram' | 'youtube';

export interface SocialConnection {
  platform: SocialPlatform;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
  profileName?: string;
  profileId?: string;
  updatedAt: any;
}

export const socialService = {
  async getAuthUrl(platform: SocialPlatform) {
    const origin = window.location.origin;
    const response = await axios.get(`/api/social/auth-url/${platform}`, {
      params: { origin, state: Math.random().toString(36).substring(7) }
    });
    return response.data.url;
  },

  async connect(userId: string, platform: SocialPlatform) {
    return new Promise<void>(async (resolve, reject) => {
      try {
        const url = await this.getAuthUrl(platform);
        const width = 600;
        const height = 700;
        const left = window.screen.width / 2 - width / 2;
        const top = window.screen.height / 2 - height / 2;
        
        const popup = window.open(
          url,
          `connect_${platform}`,
          `width=${width},height=${height},left=${left},top=${top}`
        );

        const handleMessage = async (event: MessageEvent) => {
          if (event.origin !== window.location.origin) return;
          
          if (event.data?.type === 'SOCIAL_AUTH_SUCCESS' && event.data.platform === platform) {
            window.removeEventListener('message', handleMessage);
            
            // Store the connection in Firestore
            // In a real app, 'code' would be exchanged on backend and returned or backend would store it.
            // For this demo, we'll store mock data to show the connection works.
            const connRef = doc(db, 'users', userId, 'socialConnections', platform);
            await setDoc(connRef, {
              platform,
              accessToken: event.data.code || 'mock_access_token',
              profileName: `User on ${platform}`,
              updatedAt: serverTimestamp()
            });
            
            resolve();
          } else if (event.data?.type === 'SOCIAL_AUTH_ERROR') {
            window.removeEventListener('message', handleMessage);
            reject(new Error(event.data.error));
          }
        };

        window.addEventListener('message', handleMessage);
        
        // Polling for window close as fallback
        const poll = setInterval(() => {
          if (popup?.closed) {
            clearInterval(poll);
            window.removeEventListener('message', handleMessage);
            // No need to reject if closed, user might have just cancelled or it succeeded
          }
        }, 1000);

      } catch (err) {
        reject(err);
      }
    });
  },

  async disconnect(userId: string, platform: SocialPlatform) {
    const connRef = doc(db, 'users', userId, 'socialConnections', platform);
    await deleteDoc(connRef);
  },

  async getConnections(userId: string): Promise<SocialConnection[]> {
    const colRef = collection(db, 'users', userId, 'socialConnections');
    const snap = await getDocs(colRef);
    return snap.docs.map(d => d.data() as SocialConnection);
  },

  async share(content: string, platforms: SocialPlatform[], mediaUrl?: string) {
    const response = await axios.post('/api/social/post', {
      content,
      platforms,
      mediaUrl
    });
    return response.data;
  },

  getShareIntent(platform: 'twitter' | 'facebook' | 'linkedin' | 'whatsapp', url: string, text: string) {
    const encodedUrl = encodeURIComponent(url);
    const encodedText = encodeURIComponent(text);
    
    switch (platform) {
      case 'twitter': return `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`;
      case 'facebook': return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
      case 'linkedin': return `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
      case 'whatsapp': return `https://wa.me/?text=${encodedText}%20${encodedUrl}`;
      default: return '';
    }
  }
};
