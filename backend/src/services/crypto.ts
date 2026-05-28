import crypto from 'crypto';
import { config } from '../config';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Standard IV length for GCM is 12 bytes

// Resolve Encryption Key (Must be 32 bytes / 256 bits)
const getEncryptionKey = (): Buffer => {
  const hexKey = config.credentialEncryptionKey;
  if (!hexKey || hexKey.length !== 64) {
    throw new Error('CRITICAL: CREDENTIAL_ENCRYPTION_KEY must be a 64-character hex string representing a 256-bit key.');
  }
  return Buffer.from(hexKey, 'hex');
};

export class CryptoService {
  /**
   * Encrypts plain text using AES-256-GCM
   * @param text Original credentials to encrypt
   * @returns String formatted as 'iv:authTag:encryptedContent' in hex
   */
  static encrypt(text: string): string {
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag().toString('hex');

    // Combine IV, AuthTag, and Encrypted Data to store together safely
    return `${iv.toString('hex')}:${authTag}:${encrypted}`;
  }

  /**
   * Decrypts AES-256-GCM composite string
   * @param encryptedData String formatted as 'iv:authTag:encryptedContent' in hex
   * @returns Original plain text
   */
  static decrypt(encryptedData: string): string {
    const parts = encryptedData.split(':');
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted data format. Expected "iv:authTag:encryptedContent"');
    }

    const key = getEncryptionKey();
    const iv = Buffer.from(parts[0], 'hex');
    const authTag = Buffer.from(parts[1], 'hex');
    const encryptedText = Buffer.from(parts[2], 'hex');

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }
}
