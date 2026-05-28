import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from '../db';
import { config } from '../config';
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth';

const router = Router();

// ==========================================
// Tenant Customer Registration
// ==========================================
router.post('/register', async (req: Request, res: Response) => {
  const { email, password, firstName, lastName, companyName, slug } = req.body;

  if (!email || !password || !firstName || !lastName || !companyName || !slug) {
    return res.status(400).json({ error: 'All fields (email, password, firstName, lastName, companyName, slug) are required.' });
  }

  try {
    // Check if user already exists
    const userCheck = await query('SELECT * FROM users WHERE email = $1', [email]);
    if (userCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Email address already registered.' });
    }

    // Check if slug is unique
    const slugCheck = await query('SELECT * FROM tenants WHERE slug = $1', [slug]);
    if (slugCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Tenant URL slug is already taken.' });
    }

    // Transaction to create Tenant and Admin User
    const passwordHash = await bcrypt.hash(password, 10);
    
    // 1. Create Tenant
    const tenantResult = await query(
      `INSERT INTO tenants (name, slug) 
       VALUES ($1, $2) 
       RETURNING id, name, slug`,
      [companyName, slug.toLowerCase()]
    );
    const newTenant = tenantResult.rows[0];

    // 2. Create User linked to Tenant
    const userResult = await query(
      `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, role)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, email, first_name, last_name, role`,
      [newTenant.id, email, passwordHash, firstName, lastName, 'tenant_admin']
    );
    const newUser = userResult.rows[0];

    // Log action
    await query(
      `INSERT INTO audit_logs (tenant_id, user_id, action, details)
       VALUES ($1, $2, $3, $4)`,
      [newTenant.id, newUser.id, 'TENANT_REGISTER', JSON.stringify({ tenant_name: newTenant.name })]
    );

    // If in Mock Mode, create placeholder mock credentials automatically so the new tenant runs instantly!
    if (config.mockMode) {
      await query(
        `INSERT INTO tenant_credentials (tenant_id, azuracast_url, azuracast_api_key_encrypted, azuracast_station_id, owncast_url, owncast_api_key_encrypted)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [newTenant.id, 'http://localhost:8000', 'mock_azura_key', '1', 'http://localhost:8000', 'mock_own_key']
      );
    }

    res.status(201).json({
      message: 'Tenant registration successful.',
      tenant: newTenant,
      user: newUser
    });
  } catch (error) {
    console.error('❌ Error in /register route:', error);
    res.status(500).json({ error: 'Database transaction failed during registration.' });
  }
});

// ==========================================
// Multi-tenant Sign In (Login)
// ==========================================
router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const userResult = await query(
      `SELECT u.id, u.email, u.password_hash, u.first_name, u.last_name, u.role, u.tenant_id, t.name as tenant_name, t.slug as tenant_slug 
       FROM users u 
       LEFT JOIN tenants t ON u.tenant_id = t.id 
       WHERE u.email = $1`,
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = userResult.rows[0];

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Sign JWT token
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        tenant_id: user.tenant_id
      },
      config.jwtSecret,
      { expiresIn: config.jwtExpiry }
    );

    // Log action
    await query(
      `INSERT INTO audit_logs (tenant_id, user_id, action)
       VALUES ($1, $2, $3)`,
      [user.tenant_id, user.id, 'USER_LOGIN']
    );

    res.json({
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        tenantId: user.tenant_id,
        tenantName: user.tenant_name,
        tenantSlug: user.tenant_slug
      }
    });
  } catch (error) {
    console.error('❌ Error in /login route:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// ==========================================
// Get Logged-In User Profile Details
// ==========================================
router.get('/me', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated.' });

  try {
    const userResult = await query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.tenant_id, t.name as tenant_name, t.slug as tenant_slug 
       FROM users u 
       LEFT JOIN tenants t ON u.tenant_id = t.id 
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User profile not found.' });
    }

    const user = userResult.rows[0];
    res.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        tenantId: user.tenant_id,
        tenantName: user.tenant_name,
        tenantSlug: user.tenant_slug
      }
    });
  } catch (error) {
    console.error('❌ Error in /me route:', error);
    res.status(500).json({ error: 'Database access failure.' });
  }
});

export default router;
