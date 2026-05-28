import { Router, Response } from 'express';
import { authenticateToken, requireSuperAdmin, AuthenticatedRequest } from '../middleware/auth';
import { query } from '../db';
import { CryptoService } from '../services/crypto';
import { AzuraCastService } from '../services/azuracast';
import { OwncastService } from '../services/owncast';

const router = Router();

// Apply Super Admin Guards to all sub-routes
router.use(authenticateToken);
router.use(requireSuperAdmin);

// ==========================================
// 1. List all SaaS Tenants
// ==========================================
router.get('/tenants', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await query(`
      SELECT t.id, t.name, t.slug, t.status, t.created_at,
             (CASE WHEN tc.tenant_id IS NOT NULL THEN true ELSE false END) as credentials_configured,
             tc.azuracast_url, tc.owncast_url
      FROM tenants t
      LEFT JOIN tenant_credentials tc ON t.id = tc.tenant_id
      ORDER BY t.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('❌ Error fetching admin tenants:', error);
    res.status(500).json({ error: 'Database access failure.' });
  }
});

// ==========================================
// 2. Provision new SaaS Tenant (Super Admin)
// ==========================================
router.post('/tenants', async (req: AuthenticatedRequest, res: Response) => {
  const { name, slug } = req.body;

  if (!name || !slug) {
    return res.status(400).json({ error: 'Tenant name and URL slug are required.' });
  }

  try {
    const slugCheck = await query('SELECT * FROM tenants WHERE slug = $1', [slug]);
    if (slugCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Tenant URL slug is already taken.' });
    }

    const result = await query(
      `INSERT INTO tenants (name, slug) 
       VALUES ($1, $2) 
       RETURNING id, name, slug, status, created_at`,
      [name, slug.toLowerCase()]
    );
    const newTenant = result.rows[0];

    // Log action
    await query(
      `INSERT INTO audit_logs (tenant_id, user_id, action, details)
       VALUES ($1, $2, $3, $4)`,
      [newTenant.id, req.user!.id, 'ADMIN_PROVISION_TENANT', JSON.stringify({ tenant_name: name })]
    );

    res.status(201).json(newTenant);
  } catch (error) {
    console.error('❌ Error provisioning tenant:', error);
    res.status(500).json({ error: 'Database failure during tenant creation.' });
  }
});

// ==========================================
// 3. Save/Update & Verify Tenant Credentials
// ==========================================
router.put('/tenants/:id/credentials', async (req: AuthenticatedRequest, res: Response) => {
  const tenantId = req.params.id;
  const { azuracastUrl, azuracastApiKey, azuracastStationId, owncastUrl, owncastApiKey } = req.body;

  if (!azuracastUrl || !azuracastApiKey || !azuracastStationId || !owncastUrl || !owncastApiKey) {
    return res.status(400).json({ error: 'All fields (azuracastUrl, azuracastApiKey, azuracastStationId, owncastUrl, owncastApiKey) are required.' });
  }

  try {
    // Verify that the Tenant exists
    const tenantCheck = await query('SELECT id, name FROM tenants WHERE id = $1', [tenantId]);
    if (tenantCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found.' });
    }

    console.log(`🔄 Verifying remote server connections for tenant ${tenantCheck.rows[0].name}...`);

    // Live Verification Step: attempt actual API status checks before saving!
    try {
      const azuraWrapper = new AzuraCastService(azuracastUrl, azuracastApiKey, azuracastStationId);
      await azuraWrapper.getStatus();
      console.log('✅ AzuraCast API Key validated!');
    } catch (azuraError) {
      return res.status(400).json({ 
        error: `Could not connect to AzuraCast at ${azuracastUrl} with the credentials supplied. Verify endpoint URL, API key, and Station ID.` 
      });
    }

    try {
      const owncastWrapper = new OwncastService(owncastUrl, owncastApiKey);
      await owncastWrapper.getStatus();
      console.log('✅ Owncast API Key validated!');
    } catch (owncastError) {
      // Note: Owncast status is public, but testing admin configuration or key check here is good practice
      return res.status(400).json({
        error: `Could not connect to Owncast at ${owncastUrl} with the credentials supplied. Verify endpoint URL and API Key.`
      });
    }

    // Encrypt both API Keys securely using AES-256-GCM
    const azuraEncrypted = CryptoService.encrypt(azuracastApiKey);
    const owncastEncrypted = CryptoService.encrypt(owncastApiKey);

    // Save encrypted credentials to the database using UPSERT
    await query(`
      INSERT INTO tenant_credentials (tenant_id, azuracast_url, azuracast_api_key_encrypted, azuracast_station_id, owncast_url, owncast_api_key_encrypted, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
      ON CONFLICT (tenant_id)
      DO UPDATE SET 
        azuracast_url = EXCLUDED.azuracast_url,
        azuracast_api_key_encrypted = EXCLUDED.azuracast_api_key_encrypted,
        azuracast_station_id = EXCLUDED.azuracast_station_id,
        owncast_url = EXCLUDED.owncast_url,
        owncast_api_key_encrypted = EXCLUDED.owncast_api_key_encrypted,
        updated_at = CURRENT_TIMESTAMP
    `, [tenantId, azuracastUrl, azuraEncrypted, azuracastStationId, owncastUrl, owncastEncrypted]);

    // Log action
    await query(
      `INSERT INTO audit_logs (tenant_id, user_id, action, details)
       VALUES ($1, $2, $3, $4)`,
      [tenantId, req.user!.id, 'ADMIN_UPDATE_CREDENTIALS', JSON.stringify({ tenant_name: tenantCheck.rows[0].name })]
    );

    res.json({ success: true, message: 'Tenant API credentials validated and stored securely.' });
  } catch (error) {
    console.error('❌ Error saving tenant credentials:', error);
    res.status(500).json({ error: 'Database transaction failed during credential save.' });
  }
});

export default router;
