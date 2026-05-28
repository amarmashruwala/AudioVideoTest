import { Pool } from 'pg';
import bcrypt from 'bcrypt';
import { config } from '../config';

// Create Postgres Pool
export const pool = new Pool({
  user: config.db.user,
  password: config.db.password,
  host: config.db.host,
  port: config.db.port,
  database: config.db.name,
});

// Clean query helper
export const query = (text: string, params?: any[]) => pool.query(text, params);

// Self-Bootstrapping Database Initializer
export async function initializeDatabase() {
  const client = await pool.connect();
  try {
    console.log('🔄 Initializing Postgres database schema...');
    await client.query('BEGIN');

    // 1. Enable UUID Extension
    await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');

    // 2. Create Tenants Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS tenants (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE NOT NULL,
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 3. Create Users Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        tenant_id UUID REFERENCES tenants(id) ON DELETE SET NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        role VARCHAR(50) NOT NULL CHECK (role IN ('super_admin', 'tenant_admin', 'tenant_staff')),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 4. Create Credentials Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS tenant_credentials (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        tenant_id UUID UNIQUE REFERENCES tenants(id) ON DELETE CASCADE,
        azuracast_url VARCHAR(255) NOT NULL,
        azuracast_api_key_encrypted TEXT NOT NULL,
        azuracast_station_id VARCHAR(100) NOT NULL,
        owncast_url VARCHAR(255) NOT NULL,
        owncast_api_key_encrypted TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 5. Create Playlists Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS playlists (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
        external_id INTEGER NOT NULL,
        name VARCHAR(255) NOT NULL,
        is_enabled BOOLEAN DEFAULT TRUE,
        type VARCHAR(50) DEFAULT 'standard',
        weight INTEGER DEFAULT 3,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 6. Create Audit Logs Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        tenant_id UUID REFERENCES tenants(id) ON DELETE SET NULL,
        user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        action VARCHAR(100) NOT NULL,
        ip_address VARCHAR(45),
        details JSONB,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Indexes
    await client.query('CREATE INDEX IF NOT EXISTS idx_users_tenant_id ON users(tenant_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_tenant_credentials_tenant_id ON tenant_credentials(tenant_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_playlists_tenant_id ON playlists(tenant_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_id ON audit_logs(tenant_id)');

    // Seed default Super Admin
    const adminCheck = await client.query("SELECT * FROM users WHERE role = 'super_admin' LIMIT 1");
    if (adminCheck.rows.length === 0) {
      console.log('🌱 Seeding default Super Admin user account...');
      const defaultEmail = 'admin@mediasaas.com';
      const defaultPassword = 'AdminPassword123';
      const passwordHash = await bcrypt.hash(defaultPassword, 10);

      await client.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, role)
        VALUES ($1, $2, $3, $4, $5)
      `, [defaultEmail, passwordHash, 'Super', 'Admin', 'super_admin']);

      console.log(`✅ Default Super Admin Seeded!`);
      console.log(`📧 Email: ${defaultEmail}`);
      console.log(`🔑 Password: ${defaultPassword}`);
    }

    await client.query('COMMIT');
    console.log('✅ Database schema initialized successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error initializing database schema:', error);
    throw error;
  } finally {
    client.release();
  }
}
