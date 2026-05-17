import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import axios from "axios";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Mock Social Service for demo purposes
// In a real app, these would use actual OAuth Client IDs and Secrets
const SOCIAL_CONFIG = {
  facebook: {
    authUrl: "https://www.facebook.com/v12.0/dialog/oauth",
    tokenUrl: "https://graph.facebook.com/v12.0/oauth/access_token",
    scope: "public_profile,email,publish_video",
  },
  instagram: {
    authUrl: "https://api.instagram.com/oauth/authorize",
    tokenUrl: "https://api.instagram.com/oauth/access_token",
    scope: "user_profile,user_media",
  },
  youtube: {
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scope: "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly",
  }
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Social Auth URL
  app.get("/api/social/auth-url/:platform", (req, res) => {
    const { platform } = req.params;
    const config = SOCIAL_CONFIG[platform as keyof typeof SOCIAL_CONFIG];
    
    if (!config) {
      return res.status(400).json({ error: "Invalid platform" });
    }

    const redirectUri = `${req.query.origin}/api/social/callback/${platform}`;
    
    // In a real app, you'd use a real CLIENT_ID from env
    const clientId = process.env[`${platform.toUpperCase()}_CLIENT_ID`] || "MOCK_CLIENT_ID";

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: config.scope,
      state: req.query.state as string || "random_state",
    });

    res.json({ url: `${config.authUrl}?${params.toString()}` });
  });

  // Social Callback
  app.get("/api/social/callback/:platform", (req, res) => {
    const { platform } = req.params;
    const { code, error } = req.query;

    if (error) {
      return res.send(`
        <html><body><script>
          window.opener.postMessage({ type: 'SOCIAL_AUTH_ERROR', platform: '${platform}', error: '${error}' }, '*');
          window.close();
        </script></body></html>
      `);
    }

    // Here you would normally exchange the code for an access token
    // For this demo, we'll simulate a successful connection
    res.send(`
      <html><body><script>
        window.opener.postMessage({ 
          type: 'SOCIAL_AUTH_SUCCESS', 
          platform: '${platform}', 
          code: '${code}' 
        }, '*');
        window.close();
      </script></body></html>
    `);
  });

  // Cross-platform Posting API
  app.post("/api/social/post", async (req, res) => {
    const { content, platforms, mediaUrl, userToken } = req.body;

    console.log(`[SOCIAL] Posting content to: ${platforms.join(", ")}`);
    console.log(`[SOCIAL] Content: ${content}`);
    if (mediaUrl) console.log(`[SOCIAL] Media: ${mediaUrl}`);

    // Simulate API calls to platforms
    const results = await Promise.all(platforms.map(async (platform: string) => {
      try {
        // Here you would use the platform's specific API with the user's stored token
        // Example for Facebook:
        // await axios.post(`https://graph.facebook.com/me/feed`, { message: content, access_token: userToken[platform] });
        
        await new Promise(resolve => setTimeout(resolve, 500)); // Simulate network latency
        return { platform, status: "success", postId: `mock_${platform}_${Date.now()}` };
      } catch (err) {
        return { platform, status: "error", message: "Failed to post" };
      }
    }));

    res.json({ success: true, results });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
