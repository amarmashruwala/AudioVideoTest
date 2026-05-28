import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth';
import { query } from '../db';
import { CryptoService } from '../services/crypto';
import { AzuraCastService } from '../services/azuracast';
import { OwncastService } from '../services/owncast';
import { config } from '../config';

/**
 * Middleware that loads and decrypts the active Tenant's external credentials,
 * and attaches fully instantiated service wrappers to the request object.
 */
export async function loadTenantServices(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required before loading tenant context.' });
    }

    const tenantId = req.user.tenant_id;

    // Standard Super Admin access might not have a specific tenant attached, unless they proxy one.
    if (!tenantId) {
      if (req.user.role === 'super_admin') {
        // Super Admins can proceed, but won't have active stations/streams unless they select one
        return next();
      }
      return res.status(403).json({ error: 'Forbidden. No tenant context assigned to user.' });
    }

    // In Mock Mode, skip database credential retrieval and inject Mock URL endpoints directly
    if (config.mockMode) {
      req.radioService = new AzuraCastService(config.mockUrl, 'mock_azura_key', '1');
      req.videoService = new OwncastService(config.mockUrl, 'mock_own_key');
      return next();
    }

    // Fetch credentials from the database
    const credsResult = await query(
      `SELECT azuracast_url, azuracast_api_key_encrypted, azuracast_station_id, owncast_url, owncast_api_key_encrypted 
       FROM tenant_credentials 
       WHERE tenant_id = $1`,
      [tenantId]
    );

    if (credsResult.rows.length === 0) {
      return res.status(404).json({ 
        error: 'SaaS tenant credentials not configured. Please contact the administrator to bind your station nodes.' 
      });
    }

    const creds = credsResult.rows[0];

    // Decrypt credentials
    let azuraKeyDecrypted: string;
    let owncastKeyDecrypted: string;

    try {
      azuraKeyDecrypted = CryptoService.decrypt(creds.azuracast_api_key_encrypted);
      owncastKeyDecrypted = CryptoService.decrypt(creds.owncast_api_key_encrypted);
    } catch (cryptoError) {
      console.error('❌ Failed to decrypt tenant API keys for tenant:', tenantId, cryptoError);
      return res.status(500).json({ error: 'System decryption failure. API credentials corrupted.' });
    }

    // Instantiate wrappers and bind to request lifecycle
    req.radioService = new AzuraCastService(creds.azuracast_url, azuraKeyDecrypted, creds.azuracast_station_id);
    req.videoService = new OwncastService(creds.owncast_url, owncastKeyDecrypted);

    next();
  } catch (error) {
    console.error('❌ Error in loadTenantServices middleware:', error);
    res.status(500).json({ error: 'Internal gateway error.' });
  }
}
