import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Database Configuration
  db: {
    user: process.env.DB_USER || 'saas_user',
    password: process.env.DB_PASSWORD || 'saas_password',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    name: process.env.DB_NAME || 'media_saas'
  },

  // Auth Configuration
  jwtSecret: process.env.JWT_SECRET || 'super_secret_jwt_key_123456',
  jwtExpiry: '24h',

  // Crypto / Encryption key for credentials
  // Ensure this is exactly a 64-character hex string (representing 32 bytes)
  credentialEncryptionKey: process.env.CREDENTIAL_ENCRYPTION_KEY || 'a0f81ce5b2149b4c09d57a2e584f1816e8b4e7a8e8f8c8d8a8b8c8d8e8f8a8b8',

  // Mock Streaming Mode
  mockMode: process.env.MOCK_MODE === 'true',
  mockUrl: process.env.MOCK_URL || 'http://localhost:8000'
};
