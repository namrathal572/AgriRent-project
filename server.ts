import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import os from "os";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getLocalIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]!) {
      // Standardize check for family 4 (IPv4)
      const isIPv4 = iface.family === 'IPv4' || (iface.family as unknown) === 4;
      if (isIPv4 && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

async function startServer() {
  const app = express();
  const PORT = 3000;
  const localIp = getLocalIp();
  const isCloud = process.env.APP_URL || process.env.K_SERVICE; // Detect if running in Cloud Run/AI Studio

  app.use(express.json());

  // Health check route to verify server is alive
  app.get("/api/ping", (req, res) => {
    res.json({ status: "pong", time: new Date().toISOString() });
  });

  // Route to get server info for phone access
  app.get("/api/info", (req, res) => {
    res.json({ 
      localIp, 
      port: PORT,
      url: isCloud ? process.env.APP_URL : `http://${localIp}:${PORT}`,
      isCloud: !!isCloud,
      env: process.env.NODE_ENV || 'development'
    });
  });

  // Check for firebase config
  const configPath = path.join(__dirname, 'firebase-applet-config.json');
  if (!fs.existsSync(configPath)) {
    console.warn('⚠️  WARNING: firebase-applet-config.json not found! Firebase will not work.');
  }

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    console.log('🛠️  Starting in DEVELOPMENT mode...');
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        host: true, // Allow external access
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log('🚀 Starting in PRODUCTION mode...');
    const distPath = path.join(process.cwd(), 'dist');
    if (!fs.existsSync(distPath)) {
      console.error('❌ ERROR: "dist" folder not found. Run "npm run build" first!');
    }
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`\n🚀 AgriRent Server is READY!`);
    console.log(`======================================`);
    console.log(`💻 COMPUTER: http://localhost:${PORT}`);
    console.log(`📱 PHONE:    http://${localIp}:${PORT}`);
    console.log(`======================================`);
    console.log(`TIP: Ensure both devices are on the SAME Wi-Fi.`);
    console.log(`--------------------------------------\n`);
  });

  server.on('error', (e: any) => {
    if (e.code === 'EADDRINUSE') {
      console.error(`❌ ERROR: Port ${PORT} is already in use!`);
      console.error(`Please close any other app running on port ${PORT} and try again.`);
      process.exit(1);
    } else {
      console.error('❌ Server Error:', e);
    }
  });
}

startServer();
