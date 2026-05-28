import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: 'super_admin' | 'tenant_admin' | 'tenant_staff';
    tenant_id: string | null;
  };
  radioService?: any;
  videoService?: any;
}

/**
   * Main authentication middleware to verify JWTs
   */
export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Format: Bearer <TOKEN>

  if (!token) {
    return res.status(401).json({ error: 'Access token is required. Authorization header missing.' });
  }

  jwt.verify(token, config.jwtSecret, (err, decoded: any) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired access token.' });
    }

    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
      tenant_id: decoded.tenant_id
    };

    next();
  });
}

/**
 * Middleware ensuring user is a Super Admin
 */
export function requireSuperAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'super_admin') {
    return res.status(403).json({ error: 'Administrative privilege required.' });
  }
  next();
}

/**
 * Middleware ensuring user is associated with a valid Tenant
 */
export function requireTenantUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || !req.user.tenant_id) {
    return res.status(403).json({ error: 'Tenant context required. You do not belong to a tenant.' });
  }
  next();
}
