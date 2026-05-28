import { Router, Request, Response } from 'express';
import { query } from '../db';
import { CryptoService } from '../services/crypto';
import { AzuraCastService } from '../services/azuracast';
import { OwncastService } from '../services/owncast';
import { config } from '../config';

const router = Router();

// ==========================================
// Get Public Player Metadata for a Tenant by Slug
// ==========================================
router.get('/tenant/:slug', async (req: Request, res: Response) => {
  const { slug } = req.params;

  try {
    // 1. Fetch Tenant details
    const tenantResult = await query(
      'SELECT id, name, slug FROM tenants WHERE slug = $1 AND status = \'active\'',
      [slug.toLowerCase()]
    );

    if (tenantResult.rows.length === 0) {
      return res.status(404).json({ error: 'Station tenant not found or inactive.' });
    }

    const tenant = tenantResult.rows[0];

    let radioService: AzuraCastService;
    let videoService: OwncastService;

    // 2. Fetch Credentials and instantiate wrappers
    if (config.mockMode) {
      // In local Mock Mode, bind directly to the simulated endpoint
      radioService = new AzuraCastService(config.mockUrl, 'mock_azura_key', '1');
      videoService = new OwncastService(config.mockUrl, 'mock_own_key');
    } else {
      const credsResult = await query(
        `SELECT azuracast_url, azuracast_api_key_encrypted, azuracast_station_id, owncast_url, owncast_api_key_encrypted 
         FROM tenant_credentials 
         WHERE tenant_id = $1`,
        [tenant.id]
      );

      if (credsResult.rows.length === 0) {
        return res.status(404).json({ error: 'Station stream endpoints not yet provisioned by administrator.' });
      }

      const creds = credsResult.rows[0];

      try {
        const azuraKeyDecrypted = CryptoService.decrypt(creds.azuracast_api_key_encrypted);
        const owncastKeyDecrypted = CryptoService.decrypt(creds.owncast_api_key_encrypted);

        radioService = new AzuraCastService(creds.azuracast_url, azuraKeyDecrypted, creds.azuracast_station_id);
        videoService = new OwncastService(creds.owncast_url, owncastKeyDecrypted);
      } catch (cryptoError) {
        console.error('❌ Failed to decrypt tenant API keys for public lookup:', tenant.id, cryptoError);
        return res.status(500).json({ error: 'Failed to access station. Cryptographic error.' });
      }
    }

    // 3. Concurrently fetch radio now playing and video live state
    const [radioStatus, videoStatus] = await Promise.all([
      radioService.getStatus().catch((err: any) => {
        console.error(`❌ Public Radio check failed for ${tenant.name}:`, err.message);
        return null;
      }),
      videoService.getStatus().catch((err: any) => {
        console.error(`❌ Public Video check failed for ${tenant.name}:`, err.message);
        return null;
      })
    ]);

    // 4. Return dynamic public player config payload
    res.json({
      tenantName: tenant.name,
      tenantSlug: tenant.slug,
      radio: {
        status: radioStatus?.station?.status || 'offline',
        nowPlaying: {
          title: radioStatus?.now_playing?.song?.title || 'Offline Broadcaster',
          artist: radioStatus?.now_playing?.song?.artist || 'None',
          album: radioStatus?.now_playing?.song?.album || 'None',
          artUrl: radioStatus?.now_playing?.song?.art || null
        },
        progress: {
          duration: radioStatus?.now_playing?.duration || 0,
          elapsed: radioStatus?.now_playing?.elapsed || 0
        },
        listeners: radioStatus?.listeners?.total || 0,
        // In mock mode we route to mock url, in production use the Icecast stream mount
        streamUrl: config.mockMode 
          ? 'http://localhost:8000/radio/stream.mp3' 
          : (radioStatus?.station?.mounts?.[0]?.url || '')
      },
      video: {
        isLive: videoStatus?.online || false,
        viewerCount: videoStatus?.online ? (videoStatus?.viewerCount || 0) : 0,
        title: videoStatus?.streamTitle || 'Live Video Broadcast',
        description: videoStatus?.summary || '',
        hlsUrl: config.mockMode 
          ? 'http://localhost:8000/video/stream.m3u8' 
          : (videoStatus?.hlsUrl || '')
      }
    });
  } catch (error) {
    console.error('❌ Public tenant retrieval failed:', error);
    res.status(500).json({ error: 'Failed to retrieve public player context.' });
  }
});

export default router;
