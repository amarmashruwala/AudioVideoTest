const DEFAULT_API_URL = 'http://localhost:4000';

class ApiClient {
  private getBaseUrl(): string {
    if (typeof window !== 'undefined') {
      return window.location.hostname === 'localhost' ? DEFAULT_API_URL : '';
    }
    return DEFAULT_API_URL;
  }

  private getHeaders(isRaw: boolean = false): HeadersInit {
    const headers: Record<string, string> = {};
    
    if (!isRaw) {
      headers['Content-Type'] = 'application/json';
    }
    
    headers['Accept'] = 'application/json';

    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('saas_token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    return headers;
  }

  async request(path: string, options: RequestInit = {}, isRaw: boolean = false): Promise<any> {
    const baseUrl = this.getBaseUrl();
    const url = `${baseUrl}${path}`;
    
    const headers = {
      ...this.getHeaders(isRaw),
      ...(options.headers || {})
    };

    const config = {
      ...options,
      headers
    };

    try {
      const response = await fetch(url, config);
      
      if (response.status === 401 || response.status === 403) {
        if (typeof window !== 'undefined' && !window.location.pathname.includes('/login') && !window.location.pathname.startsWith('/play')) {
          localStorage.removeItem('saas_token');
          localStorage.removeItem('saas_user');
          window.location.href = '/login?expired=true';
        }
      }

      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || `HTTP error! status: ${response.status}`);
        }
        return data;
      } else {
        const text = await response.text();
        if (!response.ok) {
          throw new Error(text || `HTTP error! status: ${response.status}`);
        }
        return text;
      }
    } catch (error: any) {
      console.error('❌ ApiClient Request Error:', error.message);
      throw error;
    }
  }

  get(path: string, options: RequestInit = {}) {
    return this.request(path, { ...options, method: 'GET' });
  }

  post(path: string, body?: any, options: RequestInit = {}) {
    return this.request(path, {
      ...options,
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined
    });
  }

  put(path: string, body?: any, options: RequestInit = {}) {
    return this.request(path, {
      ...options,
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined
    });
  }

  delete(path: string, options: RequestInit = {}) {
    return this.request(path, { ...options, method: 'DELETE' });
  }
  
  // Custom raw body upload helper
  uploadRaw(path: string, fileBuffer: ArrayBuffer | Blob, filename: string, artist?: string, title?: string) {
    const headers: Record<string, string> = {
      'x-filename': filename,
      'x-artist': artist || '',
      'x-title': title || ''
    };
    return this.request(path, {
      method: 'POST',
      headers,
      body: fileBuffer
    }, true);
  }
}

export const api = new ApiClient();
