import { config } from '../config';

export class OwncastService {
  private baseUrl: string;
  private apiKey: string;

  constructor(url: string, apiKey: string) {
    // If mock mode is active, map all endpoints to our mock server
    this.baseUrl = config.mockMode ? config.mockUrl : url.replace(/\/$/, '');
    this.apiKey = apiKey;
  }

  private getHeaders() {
    return {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };
  }

  /**
   * Fetches stream online status, active viewer count, and metadata
   */
  async getStatus(): Promise<any> {
    const url = `${this.baseUrl}/api/status`;
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { 'Accept': 'application/json' } // Public endpoint on Owncast
      });
      if (!response.ok) throw new Error(`Owncast getStatus failed with status ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('❌ OwncastService getStatus error:', error);
      throw error;
    }
  }

  /**
   * Updates stream metadata (title and summary/description)
   */
  async updateMetadata(title: string, summary?: string): Promise<any> {
    const url = `${this.baseUrl}/api/admin/config/metadata`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ title, summary })
      });
      if (!response.ok) throw new Error(`Owncast updateMetadata failed with status ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('❌ OwncastService updateMetadata error:', error);
      throw error;
    }
  }

  /**
   * Retrieves active RTMP stream key
   */
  async getStreamKey(): Promise<any> {
    const url = `${this.baseUrl}/api/admin/config/video/streamkey`;
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders()
      });
      if (!response.ok) throw new Error(`Owncast getStreamKey failed with status ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('❌ OwncastService getStreamKey error:', error);
      throw error;
    }
  }

  /**
   * Rotates and regenerates a new RTMP stream key
   */
  async regenerateStreamKey(): Promise<any> {
    const url = `${this.baseUrl}/api/admin/config/video/streamkey/regenerate`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders()
      });
      if (!response.ok) throw new Error(`Owncast regenerateStreamKey failed with status ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('❌ OwncastService regenerateStreamKey error:', error);
      throw error;
    }
  }

  /**
   * Fetches active chat messages
   */
  async getChatMessages(): Promise<any> {
    const url = `${this.baseUrl}/api/chat/messages`;
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      });
      if (!response.ok) throw new Error(`Owncast getChatMessages failed with status ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('❌ OwncastService getChatMessages error:', error);
      throw error;
    }
  }

  /**
   * Deletes a toxic chat message
   */
  async deleteChatMessage(messageId: string): Promise<any> {
    const url = `${this.baseUrl}/api/admin/chat/message/${messageId}`;
    try {
      const response = await fetch(url, {
        method: 'DELETE',
        headers: this.getHeaders()
      });
      if (!response.ok) throw new Error(`Owncast deleteChatMessage failed with status ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('❌ OwncastService deleteChatMessage error:', error);
      throw error;
    }
  }

  /**
   * Permanently bans a user by username
   */
  async banUser(username: string): Promise<any> {
    const url = `${this.baseUrl}/api/admin/chat/user/ban`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ username })
      });
      if (!response.ok) throw new Error(`Owncast banUser failed with status ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('❌ OwncastService banUser error:', error);
      throw error;
    }
  }
}
