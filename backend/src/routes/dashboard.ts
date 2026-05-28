import { Router, Response } from 'express';
import { authenticateToken, requireTenantUser, AuthenticatedRequest } from '../middleware/auth';
import { loadTenantServices } from '../middleware/tenant';

const router = Router();

// Apply auth and tenant loading middleware to all dashboard routes
router.use(authenticateToken);
router.use(requireTenantUser);
router.use(loadTenantServices);

// ==========================================
// Get Unified Media SaaS Operational Status
// ==========================================
router.get('/status', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const radioService = req.radioService;
    const videoService = req.videoService;

    // Concurrently fetch statuses to minimize load latency
    const [radioStatus, videoStatus] = await Promise.all([
      radioService.getStatus().catch((err: any) => {
        console.error('❌ Failed to fetch radio status in dashboard:', err.message);
        return { error: 'Radio backend offline' };
      }),
      videoService.getStatus().catch((err: any) => {
        console.error('❌ Failed to fetch video status in dashboard:', err.message);
        return { error: 'Video backend offline' };
      })
    ]);

    // Format a beautiful aggregated payload for our frontend console widgets
    res.json({
      timestamp: new Date().toISOString(),
      tenantId: req.user!.tenant_id,
      radio: {
        status: radioStatus.station?.status || 'offline',
        nowPlaying: {
          title: radioStatus.now_playing?.song?.title || 'No audio tracks playing',
          artist: radioStatus.now_playing?.song?.artist || 'None',
          album: radioStatus.now_playing?.song?.album || 'None',
          artUrl: radioStatus.now_playing?.song?.art || null
        },
        progress: {
          duration: radioStatus.now_playing?.duration || 0,
          elapsed: radioStatus.now_playing?.elapsed || 0
        },
        listeners: radioStatus.listeners?.total || 0,
        streamUrl: radioStatus.station?.mounts?.[0]?.url || ''
      },
      video: {
        isLive: videoStatus.online || false,
        viewerCount: videoStatus.viewerCount || 0,
        title: videoStatus.streamTitle || 'Untitled Stream',
        description: videoStatus.summary || '',
        hlsUrl: videoStatus.hlsUrl || ''
      }
    });
  } catch (error) {
    console.error('❌ Error building aggregated dashboard status:', error);
    res.status(500).json({ error: 'Failed to aggregate station statuses.' });
  }
});

export default router;
