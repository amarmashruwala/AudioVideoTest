import { config } from '../config';

export class AzuraCastService {
  private baseUrl: string;
  private apiKey: string;
  private stationId: string;

  constructor(url: string, apiKey: string, stationId: string) {
    // If mock mode is enabled globally, route all traffic to our mock engine
    this.baseUrl = config.mockMode ? config.mockUrl : url.replace(/\/$/, '');
    this.apiKey = apiKey;
    this.stationId = stationId;
  }

  private getHeaders() {
    return {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };
  }

  /**
   * Retrieves station now playing details, status and stats
   */
  async getStatus(): Promise<any> {
    const url = `${this.baseUrl}/api/station/${this.stationId}/nowplaying`;
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders()
      });
      if (!response.ok) throw new Error(`AzuraCast getStatus failed with status ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('❌ AzuraCastService getStatus error:', error);
      throw error;
    }
  }

  /**
   * Triggers station controls (start/stop/restart)
   */
  async toggleStation(action: 'start' | 'stop' | 'restart'): Promise<any> {
    const url = `${this.baseUrl}/api/station/${this.stationId}/control/${action}`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders()
      });
      if (!response.ok) throw new Error(`AzuraCast toggleStation ${action} failed with status ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error(`❌ AzuraCastService toggleStation ${action} error:`, error);
      throw error;
    }
  }

  /**
   * Gets station playlists
   */
  async getPlaylists(): Promise<any> {
    const url = `${this.baseUrl}/api/station/${this.stationId}/playlists`;
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders()
      });
      if (!response.ok) throw new Error(`AzuraCast getPlaylists failed with status ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('❌ AzuraCastService getPlaylists error:', error);
      throw error;
    }
  }

  /**
   * Creates a new playlist
   */
  async createPlaylist(playlistData: { name: string; type?: string; is_enabled?: boolean; weight?: number }): Promise<any> {
    const url = `${this.baseUrl}/api/station/${this.stationId}/playlists`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(playlistData)
      });
      if (!response.ok) throw new Error(`AzuraCast createPlaylist failed with status ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('❌ AzuraCastService createPlaylist error:', error);
      throw error;
    }
  }

  /**
   * Gets station music files
   */
  async getFiles(): Promise<any> {
    const url = `${this.baseUrl}/api/station/${this.stationId}/files`;
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders()
      });
      if (!response.ok) throw new Error(`AzuraCast getFiles failed with status ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('❌ AzuraCastService getFiles error:', error);
      throw error;
    }
  }

  /**
   * Uploads an audio file into AzuraCast's station library
   */
  async uploadFile(filename: string, fileBuffer: Buffer, artist?: string, title?: string): Promise<any> {
    const url = `${this.baseUrl}/api/station/${this.stationId}/files`;
    try {
      const headers: Record<string, string> = {
        'Authorization': `Bearer ${this.apiKey}`,
        'x-filename': filename,
        'x-artist': artist || 'Unknown Artist',
        'x-title': title || filename.replace(/\.[^/.]+$/, "")
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: fileBuffer
      });

      if (!response.ok) throw new Error(`AzuraCast uploadFile failed with status ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('❌ AzuraCastService uploadFile error:', error);
      throw error;
    }
  }
}
