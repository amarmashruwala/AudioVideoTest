import { Router, Response, raw } from 'express';
import { authenticateToken, requireTenantUser, AuthenticatedRequest } from '../middleware/auth';
import { loadTenantServices } from '../middleware/tenant';
import { query } from '../db';

const router = Router();

// Apply core auth and tenant middlewares
router.use(authenticateToken);
router.use(requireTenantUser);
router.use(loadTenantServices);

// ==========================================
// 1. Start / Stop / Restart Broadcaster Station
// ==========================================
router.post('/control', async (req: AuthenticatedRequest, res: Response) => {
  const { action } = req.body;
  if (!action || !['start', 'stop', 'restart'].includes(action)) {
    return res.status(400).json({ error: 'Action must be start, stop, or restart.' });
  }

  try {
    const result = await req.radioService.toggleStation(action);
    
    // Log action to audit logs
    await query(
      `INSERT INTO audit_logs (tenant_id, user_id, action, details)
       VALUES ($1, $2, $3, $4)`,
      [req.user!.tenant_id, req.user!.id, `RADIO_${action.toUpperCase()}`, JSON.stringify(result)]
    );

    res.json({ success: true, message: `Station ${action} action triggered successfully.`, result });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to toggle station status.' });
  }
});

// ==========================================
// 2. Playlists Feed
// ==========================================
router.get('/playlists', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const playlists = await req.radioService.getPlaylists();
    res.json(playlists);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch station playlists.' });
  }
});

// ==========================================
// 3. Create a New Playlist
// ==========================================
router.post('/playlists', async (req: AuthenticatedRequest, res: Response) => {
  const { name, type, is_enabled, weight } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Playlist name is required.' });
  }

  try {
    const newPlaylist = await req.radioService.createPlaylist({ name, type, is_enabled, weight });

    // Cache playlist metadata in local DB for relational auditing
    await query(`
      INSERT INTO playlists (tenant_id, external_id, name, type, is_enabled, weight)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [req.user!.tenant_id, newPlaylist.id, newPlaylist.name, newPlaylist.type, newPlaylist.is_enabled, newPlaylist.weight]);

    // Log action to audit logs
    await query(
      `INSERT INTO audit_logs (tenant_id, user_id, action, details)
       VALUES ($1, $2, $3, $4)`,
      [req.user!.tenant_id, req.user!.id, 'RADIO_CREATE_PLAYLIST', JSON.stringify({ playlist_id: newPlaylist.id, name })]
    );

    res.status(201).json(newPlaylist);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to create playlist.' });
  }
});

// ==========================================
// 4. Get Media Library
// ==========================================
router.get('/media', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const files = await req.radioService.getFiles();
    res.json(files);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch media library.' });
  }
});

// ==========================================
// 5. Raw File Uploader Proxy (Streams direct to AzuraCast)
// ==========================================
router.post(
  '/media/upload',
  raw({ type: '*/*', limit: '25mb' }), // Standard express raw parser for audio binary upload streams
  async (req: AuthenticatedRequest, res: Response) => {
    const fileBuffer = req.body;
    
    // Read custom headers set by uploader client
    const rawFilename = req.headers['x-filename'] as string || 'uploaded_track.mp3';
    const artist = req.headers['x-artist'] as string || 'Unknown Artist';
    const title = req.headers['x-title'] as string || rawFilename.replace(/\.[^/.]+$/, "");

    if (!fileBuffer || fileBuffer.length === 0) {
      return res.status(400).json({ error: 'Empty file stream. Please upload a valid audio binary.' });
    }

    try {
      console.log(`🚀 Proxying audio binary stream to AzuraCast: ${rawFilename} (${fileBuffer.length} bytes)...`);
      const uploadResponse = await req.radioService.uploadFile(rawFilename, fileBuffer, artist, title);

      // Log action to audit logs
      await query(
        `INSERT INTO audit_logs (tenant_id, user_id, action, details)
         VALUES ($1, $2, $3, $4)`,
        [req.user!.tenant_id, req.user!.id, 'RADIO_UPLOAD_MEDIA', JSON.stringify({ filename: rawFilename, artist, title })]
      );

      res.status(201).json({ success: true, message: 'Audio track uploaded and catalogued successfully.', response: uploadResponse });
    } catch (error: any) {
      console.error('❌ Upload proxy failed:', error);
      res.status(500).json({ error: error.message || 'Failed to stream audio file upload to radio engine.' });
    }
  }
);

export default router;
