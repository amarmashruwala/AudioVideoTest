'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { api } from '../../utils/api';

interface ChatMessage {
  id: string;
  user: string;
  message: string;
}

export default function VideoPage() {
  const [streamKey, setStreamKey] = useState('');
  const [revealKey, setRevealKey] = useState(false);
  
  // Settings Form States
  const [streamTitle, setStreamTitle] = useState('');
  const [streamDesc, setStreamDesc] = useState('');
  
  // Chat Feed States
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Load telemetry config data
  const loadStreamConfig = async () => {
    try {
      const [keyData, statusData] = await Promise.all([
        api.get('/api/video/stream-key'),
        api.get('/api/dashboard/status') // retrieves title and description from aggregated status
      ]);
      
      setStreamKey(keyData.streamKey);
      setStreamTitle(statusData.video.title);
      setStreamDesc(statusData.video.description);
      setLoading(false);
    } catch (err: any) {
      setError('Telemetry link error. Could not retrieve stream credentials.');
      setLoading(false);
    }
  };

  // Poll Chat Messages every 3s
  const fetchChat = async () => {
    try {
      const chatData = await api.get('/api/video/chat');
      setChatMessages(chatData);
    } catch (err: any) {
      console.error('Failed to load chat feed:', err);
    }
  };

  useEffect(() => {
    loadStreamConfig();
    fetchChat();

    // Fast 3s interval for live chat updates
    const chatTimer = setInterval(fetchChat, 3000);
    return () => clearInterval(chatTimer);
  }, []);

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess(null);
    try {
      await api.put('/api/video/settings', { title: streamTitle, description: streamDesc });
      setSuccess('Live stream settings updated successfully!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError('Failed to update live stream settings.');
    }
  };

  const handleRegenerateKey = async () => {
    if (!window.confirm('WARNING: Regenerating the RTMP ingestion key will immediately disconnect any active broadcasting feeds. Are you sure you wish to proceed?')) {
      return;
    }

    try {
      const response = await api.post('/api/video/stream-key/regenerate');
      setStreamKey(response.result.streamKey);
      setSuccess('RTMP Stream Key rotated successfully! Please update your encoder.');
      setTimeout(() => setSuccess(null), 4000);
    } catch (err: any) {
      setError('Failed to rotate ingestion stream credentials.');
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      await api.delete(`/api/video/chat/${messageId}`);
      fetchChat(); // reload chat
    } catch (err: any) {
      setError('Failed to execute chat deletion.');
    }
  };

  const handleBanUser = async (username: string) => {
    if (!window.confirm(`Are you sure you wish to ban user "${username}" permanently from chat?`)) {
      return;
    }

    try {
      await api.post('/api/video/chat/ban', { username });
      setSuccess(`User "${username}" has been permanently banned.`);
      setTimeout(() => setSuccess(null), 3000);
      fetchChat(); // refresh chat message feed
    } catch (err: any) {
      setError(`Failed to execute user ban on "${username}".`);
    }
  };

  return (
    <DashboardLayout>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        
        {/* Header */}
        <header style={{ marginBottom: '40px' }}>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '6px', letterSpacing: '-0.5px' }}>📺 Video Ingestion & Moderation</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage RTMP ingestion keys, update public metadata, and moderate live event chat feeds.</p>
        </header>

        {error && (
          <div style={{ background: 'rgba(255, 51, 102, 0.1)', border: '1px solid rgba(255, 51, 102, 0.25)', borderRadius: '8px', padding: '14px 20px', color: 'var(--neon-red)', marginBottom: '24px' }}>
            ⚠️ {error}
          </div>
        )}
        {success && (
          <div style={{ background: 'rgba(0, 255, 135, 0.1)', border: '1px solid rgba(0, 255, 135, 0.25)', borderRadius: '8px', padding: '14px 20px', color: 'var(--neon-success)', marginBottom: '24px' }}>
            ✓ {success}
          </div>
        )}

        {loading ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Retrieving live video stream configurations...
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '32px', alignItems: 'start' }}>
            
            {/* LEFT COLUMN: Stream Settings & Keys */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
              
              {/* Ingestion Credentials panel */}
              <section className="glass-card">
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
                  🔑 RTMP Ingestion Credentials
                </h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '6px' }}>RTMP Ingestion Gateway Host</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input type="text" className="input-glow" style={{ fontFamily: 'monospace', fontSize: '0.9rem' }} value="rtmp://localhost/live" readOnly />
                      <button type="button" className="btn btn-secondary" onClick={() => { navigator.clipboard.writeText('rtmp://localhost/live'); alert('Host server copied to clipboard.'); }}>📋 Copy</button>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '6px' }}>RTMP Ingestion Stream Key</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input 
                        type={revealKey ? 'text' : 'password'} 
                        className="input-glow" 
                        style={{ fontFamily: 'monospace', fontSize: '0.9rem', borderRight: 'none', borderTopRightRadius: 0, borderBottomRightRadius: 0 }} 
                        value={streamKey} 
                        readOnly 
                      />
                      <button 
                        type="button" 
                        className="btn btn-secondary" 
                        style={{ borderRadius: 0 }}
                        onClick={() => setRevealKey(!revealKey)}
                      >
                        {revealKey ? '👁️ Mask' : '👁️ Reveal'}
                      </button>
                      <button 
                        type="button" 
                        className="btn btn-secondary" 
                        onClick={() => { navigator.clipboard.writeText(streamKey); alert('Stream key copied to clipboard.'); }}
                      >
                        📋 Copy
                      </button>
                    </div>
                  </div>

                  <button 
                    type="button" 
                    onClick={handleRegenerateKey}
                    className="btn btn-danger" 
                    style={{ width: '100%', marginTop: '12px' }}
                  >
                    🔄 Rotate RTMP Stream Key
                  </button>
                </div>
              </section>

              {/* Stream Settings Edit Panel */}
              <section className="glass-card">
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
                  ⚙️ Stream Event Settings
                </h2>

                <form onSubmit={handleUpdateSettings} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '6px' }}>Public Stream Title</label>
                    <input type="text" className="input-glow" value={streamTitle} onChange={e => setStreamTitle(e.target.value)} required />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '6px' }}>Public Stream Description (Markdown)</label>
                    <textarea 
                      rows={5} 
                      className="input-glow" 
                      style={{ resize: 'none' }}
                      value={streamDesc} 
                      onChange={e => setStreamDesc(e.target.value)} 
                    />
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '6px' }}>
                    Save Stream Settings
                  </button>
                </form>
              </section>

            </div>

            {/* RIGHT COLUMN: Chat Moderation Board */}
            <section className="glass-card" style={{ display: 'flex', flexDirection: 'column', height: '585px' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '16px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px', flexShrink: 0 }}>
                💬 Live Chat Moderation Feed
              </h2>

              {/* Chat Feed */}
              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', paddingRight: '4px', marginBottom: '16px' }}>
                {chatMessages.length === 0 ? (
                  <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    No messages in active chat feed.
                  </div>
                ) : (
                  chatMessages.map(msg => (
                    <div 
                      key={msg.id}
                      style={{ 
                        background: 'rgba(255,255,255,0.01)', border: '1px solid var(--glass-border)', padding: '12px 14px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '12px'
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ color: 'var(--neon-cyan)', fontSize: '0.9rem', cursor: 'pointer' }} onClick={() => handleBanUser(msg.user)}>
                          {msg.user}
                        </strong>
                        <p style={{ color: 'var(--text-primary)', fontSize: '0.9rem', marginTop: '4px', wordBreak: 'break-word', lineHeight: '1.4' }}>
                          {msg.message}
                        </p>
                      </div>
                      
                      {/* Mod Actions */}
                      <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                        <button 
                          type="button"
                          title="Delete Message"
                          onClick={() => handleDeleteMessage(msg.id)}
                          style={{ 
                            background: 'rgba(255, 51, 102, 0.08)', border: '1px solid rgba(255, 51, 102, 0.25)', borderRadius: '4px', width: '28px', height: '28px', cursor: 'pointer', transition: 'var(--transition-fast)',
                            color: 'var(--neon-red)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center'
                          }}
                        >
                          🗑️
                        </button>
                        <button 
                          type="button"
                          title="Ban User"
                          onClick={() => handleBanUser(msg.user)}
                          style={{ 
                            background: 'rgba(255, 255, 255, 0.04)', border: '1px solid var(--glass-border)', borderRadius: '4px', width: '28px', height: '28px', cursor: 'pointer', transition: 'var(--transition-fast)',
                            color: 'var(--text-secondary)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center'
                          }}
                        >
                          🚫
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* In-feed moderation guide footer */}
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '12px 16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)', fontSize: '0.8rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                💡 Click a user's glowing handle to invoke the permanent administrative ban mechanism. Banning a user will wipe all their previous message threads immediately.
              </div>
            </section>

          </div>
        )}

      </div>
    </DashboardLayout>
  );
}
