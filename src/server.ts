import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import {join} from 'node:path';
import multer from 'multer';
import { createServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

// Parse JSON bodies
app.use(express.json());

// Setup Multer for memory storage (for receiving files from the Radiology Agent)
const upload = multer({ storage: multer.memoryStorage() });

/**
 * Realtime WebSocket Server
 */
const wss = new WebSocketServer({ noServer: true });

// Track radiology sessions
const sessions = new Map<string, Set<WebSocket>>();

wss.on('connection', (ws) => {
  console.log('[WebSocket] Client connecté');
  let currentSessionId: string | null = null;

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message.toString());
      
      if (data.type === 'JOIN_SESSION') {
        currentSessionId = data.sessionId;
        if (currentSessionId) {
          if (!sessions.has(currentSessionId)) {
            sessions.set(currentSessionId, new Set());
          }
          sessions.get(currentSessionId)!.add(ws);
          console.log(`[WebSocket] Client a rejoint la session ${currentSessionId}`);
        }
      }
      else if (data.type === 'LASER_MOVE' || data.type === 'ANNOTATION_ADDED' || data.type === 'IMAGE_UPDATED') {
        // Broadcast to all other clients in the same session
        if (currentSessionId && sessions.has(currentSessionId)) {
          const sessionClients = sessions.get(currentSessionId)!;
          sessionClients.forEach(client => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
              client.send(JSON.stringify(data));
            }
          });
        }
      }
    } catch (e) {
      console.error('[WebSocket] Erreur traitement message:', e);
    }
  });

  ws.on('close', () => {
    if (currentSessionId && sessions.has(currentSessionId)) {
      sessions.get(currentSessionId)!.delete(ws);
      if (sessions.get(currentSessionId)!.size === 0) {
        sessions.delete(currentSessionId);
      }
    }
    console.log('[WebSocket] Client déconnecté');
  });
});

/**
 * Radiology APIs
 */

// 1. Validate Watch Folder
app.post('/api/radiology/validate-folder', (req, res) => {
  const { path } = req.body;
  if (!path || path.trim() === '') {
    res.json({ valid: false, message: 'Le chemin ne peut pas être vide.' });
  } else {
    res.json({ valid: true, message: 'Dossier valide.' });
  }
});

// 2. Upload Radiology File
app.post('/api/radiology/upload', upload.single('file'), (req, res) => {
  try {
    const file = req.file;
    
    if (!file) {
      res.status(400).json({ error: 'Aucun fichier reçu' });
      return;
    }

    const fileName = file.originalname || 'unknown.file';
    let patientId = null;
    const match = fileName.match(/PAT-\d+/i);
    if (match) {
      patientId = match[0].toUpperCase();
    }
    
    console.log(`[Radiology] Fichier reçu: ${fileName}, Patient identifié: ${patientId}`);
    
    // Convert to base64 for real-time broadcast demo (in production, use Google Cloud Storage URLs)
    const base64Image = `data:${file.mimetype || 'image/jpeg'};base64,${file.buffer.toString('base64')}`;

    // Broadcast the new image to all connected WebSocket clients (if they are in a "global" listening mode or we can broadcast to the patient's specific room)
    const broadcastEvent = JSON.stringify({
      type: 'NEW_RADIOLOGY_FILE',
      payload: {
        patientId,
        fileName,
        size: file.size,
        imageUrl: base64Image,
        timestamp: new Date().toISOString()
      }
    });

    // Send to all connected clients (a real app would restrict this by tenant/patient)
    sessions.forEach((clients) => {
      clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(broadcastEvent);
        }
      });
    });
    
    res.json({
      success: true,
      message: 'Fichier traité avec succès',
      patientId: patientId,
      fileName: fileName
    });
  } catch (error) {
    console.error('[Radiology] Upload error:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle WebSocket upgrade before Angular SSR
 */
app.use('/api', (req, res, next) => {
  if (req.path === '/radiology/live' && req.headers.upgrade?.toLowerCase() === 'websocket') {
    // Handled in server upgrade event below
    return;
  }
  next();
});

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  
  // Create HTTP Server to handle both Express and WebSockets
  const server = createServer(app);
  
  // Handle WebSocket Upgrade
  server.on('upgrade', (request, socket, head) => {
    const pathname = request.url;
    if (pathname === '/api/radiology/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  server.listen(port, () => {
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

export const reqHandler = createNodeRequestHandler(app);
