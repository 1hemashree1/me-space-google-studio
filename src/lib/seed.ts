import { collection, addDoc, serverTimestamp, getDocs, query, limit } from 'firebase/firestore';
import { db } from './firebase';

const DUMMY_POSTS = [
  {
    content: "Just finished a marathon coding session for the new community UI. What do you think of the Bento Grid layout? 🍱",
    authorName: "Sarah Chen",
    authorId: "dummy_1",
    authorPhoto: "https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah",
    likes: ["user_1", "user_2"],
    sharesCount: 5,
  },
  {
    content: "Does anyone have recommendations for a good local coworking space with reliable fiber internet? ☕️💻",
    authorName: "Marcus Thorne",
    authorId: "dummy_2",
    authorPhoto: "https://api.dicebear.com/7.x/avataaars/svg?seed=Marcus",
    likes: ["user_3"],
    sharesCount: 2,
  },
  {
    content: "Excited to announce I'll be hosting a workshop on 'Sustainable Design Systems' next Tuesday! Hope to see you all there. 🌿✨",
    authorName: "Elena Rodriguez",
    authorId: "dummy_3",
    authorPhoto: "https://api.dicebear.com/7.x/avataaars/svg?seed=Elena",
    likes: ["user_1", "user_4", "user_5"],
    sharesCount: 12,
  }
];

const DUMMY_SERVICES = [
  {
    title: "High-End Product Photography",
    description: "Professional studio setup for e-commerce and lifestyle products. Includes 10 edited shots per product.",
    category: "Design",
    price: 250,
    providerName: "Capture Studio",
    providerId: "dummy_photo",
    providerEmail: "photo@example.com",
    status: "approved",
    rating: 4.9,
    reviewsCount: 28,
  },
  {
    title: "React & Next.js Consulting",
    description: "Architectural review and performance optimization for your scaleable web applications.",
    category: "Tech",
    price: 150,
    providerName: "DevFlow",
    providerId: "dummy_dev",
    providerEmail: "dev@example.com",
    status: "approved",
    rating: 5.0,
    reviewsCount: 15,
  },
  {
    title: "Personal Branding Strategy",
    description: "Comprehensive 4-week program to define your voice and grow your audience on social platforms.",
    category: "Content",
    price: 500,
    providerName: "Influence Lab",
    providerId: "dummy_brand",
    providerEmail: "brand@example.com",
    status: "approved",
    rating: 4.8,
    reviewsCount: 42,
  }
];

const DUMMY_EVENTS = [
  {
    title: "Creative Morning Coffee",
    description: "A casual meetup for local creators to network and share ideas over breakfast.",
    date: new Date(Date.now() + 86400000 * 2).toISOString(),
    type: "social",
    meetingUrl: "",
    creatorId: "dummy_1",
  },
  {
    title: "Monthly Town Hall",
    description: "Discussing platform updates and upcoming community initiatives.",
    date: new Date(Date.now() + 86400000 * 5).toISOString(),
    type: "meeting",
    meetingUrl: "https://meet.google.com/abc-defg-hij",
    creatorId: "admin",
  }
];

export async function seedDemoData() {
  console.log("Starting seeding...");
  
  // Check if we already have data to avoid duplicates
  const postsSnap = await getDocs(query(collection(db, 'posts'), limit(1)));
  if (!postsSnap.empty) {
    console.log("Data already exists. Skipping seed.");
    return false;
  }

  try {
    // Seed Posts
    for (const post of DUMMY_POSTS) {
      await addDoc(collection(db, 'posts'), {
        ...post,
        createdAt: serverTimestamp()
      });
    }

    // Seed Services
    for (const service of DUMMY_SERVICES) {
      await addDoc(collection(db, 'services'), {
        ...service,
        createdAt: serverTimestamp()
      });
    }

    // Seed Events
    for (const event of DUMMY_EVENTS) {
      await addDoc(collection(db, 'events'), {
        ...event,
        createdAt: serverTimestamp()
      });
    }

    console.log("Seeding completed successfully!");
    return true;
  } catch (error) {
    console.error("Seeding failed:", error);
    throw error;
  }
}
