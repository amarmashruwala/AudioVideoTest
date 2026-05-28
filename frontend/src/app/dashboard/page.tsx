'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { api } from '../../utils/api';

interface DashboardStatus {
  radio: {
    status: 'online' | 'offline';
    nowPlaying: { title: string; artist: string; album: string; artUrl: string | null };
    progress: { duration: number; elapsed: number };
    listeners: number;
    streamUrl: string;
  };
  video: {
    isLive: boolean;
    viewerCount: number;
    title: string;
    description: string;
    hlsUrl: string;
  };
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Power action state loaders
  const [actionLoading, setActionLoading] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Status fetcher
  const fetchStatus = async () => {
    try {
      const response = await api.get('/api/dashboard/status');
      setData(response);
      setError(null);
    } catch (err: any) {
      setError('Connection link broken. Failed to retrieve operational status.');
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchStatus();

    // High frequency 5s polling loop for real-time tracking
    const timer = setInterval(fetchStatus, 5000);
    return () => clearInterval(timer);
  }, []);

  const handleRadioPower = async (action: 'start' | 'stop' | 'restart') => {
    setActionLoading(true);
    setActionSuccess(null);
    try {
      await api.post('/api/radio/control', { action });
      setActionSuccess(`Broadcaster station ${action} triggered!`);
      fetchStatus(); // immediate reload
    } catch (err: any) {
      setError(`Failed to perform ${action} action.`);
    } finally {
      setActionLoading(false);
    }
  };

  // Helper for tracking song percentage
  const getProgressPercentage = () => {
    if (!data?.radio?.progress?.duration) return 0;
    return Math.min(100, Math.floor((data.radio.progress.elapsed / data.radio.progress.duration) * 100));
  };

  // Helper for formatting duration
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  return (
    <DashboardLayout>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        
        {/* Workspace title banner */}
        <header style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '6px', letterSpacing: '-0.5px' }}>Broadcaster Operational Deck</h1>
            <p style={{ color: 'var(--text-secondary)' }}>Real-time dual-backend streaming telemetry and system controls.</p>
          </div>
          {data && (
            <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--glass-border)', padding: '10px 20px', borderRadius: '8px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Last updated: <strong>{new Date(data.timestamp).toLocaleTimeString()}</strong>
            </div>
          )}
        </header>

        {/* Global feedbacks */}
        {error && (
          <div style={{ background: 'rgba(255, 51, 102, 0.1)', border: '1px solid rgba(255, 51, 102, 0.25)', borderRadius: '8px', padding: '14px 20px', color: 'var(--neon-red)', fontSize: '0.95rem', marginBottom: '24px' }}>
            ⚠️ {error}
          </div>
        )}
        {actionSuccess && (
          <div style={{ background: 'rgba(0, 255, 135, 0.1)', border: '1px solid rgba(0, 255, 135, 0.25)', borderRadius: '8px', padding: '14px 20px', color: 'var(--neon-success)', fontSize: '0.95rem', marginBottom: '24px' }}>
            ✓ {actionSuccess}
          </div>
        )}

        {!data ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', borderRadius: '16px' }}>
            Establishing remote telemetry pipeline...
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))', gap: '32px' }}>
            
            {/* CARD 1: 🎙️ RADIO STATION (AzuraCast Proxy) */}
            <section className="glass-card glass-card-hover" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px' }}>🎙️ Radio Station Workspace</h2>
                <span style={{ 
                  background: data.radio.status === 'online' ? 'rgba(0, 255, 135, 0.1)' : 'rgba(255, 51, 102, 0.1)',
                  color: data.radio.status === 'online' ? 'var(--neon-success)' : 'var(--neon-red)',
                  border: `1px solid ${data.radio.status === 'online' ? 'rgba(0, 255, 135, 0.3)' : 'rgba(255, 51, 102, 0.3)'}`,
                  padding: '4px 12px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 700
                }}>
                  {data.radio.status.toUpperCase()}
                </span>
              </div>

              {/* Vinyl, Track and Audio Visualizer Info */}
              <div style={{ display: 'flex', gap: '20px', alignItems: 'center', background: 'rgba(0,0,0,0.25)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <div 
                  className={`animate-spin-slow vinyl-glow`}
                  style={{ 
                    width: '100px', height: '100px', borderRadius: '50%', background: `url(${data.radio.nowPlaying.artUrl || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=200&auto=format&fit=crop'})`,
                    backgroundSize: 'cover', flexShrink: 0, animationPlayState: data.radio.status === 'online' ? 'running' : 'paused',
                    border: '4px solid #111', boxShadow: '0 0 15px rgba(0,0,0,0.6)'
                  }} 
                />
                
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '1px', marginBottom: '4px' }}>Now Playing</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {data.radio.nowPlaying.title}
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                    {data.radio.nowPlaying.artist}
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                    💿 {data.radio.nowPlaying.album}
                  </div>
                </div>
              </div>

              {/* Track Playback Timeline Slider */}
              {data.radio.status === 'online' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '3px', position: 'relative', width: '100%' }}>
                    <div style={{ position: 'absolute', top: 0, left: 0, height: '100%', width: `${getProgressPercentage()}%`, background: 'linear-gradient(90deg, var(--neon-cyan), var(--neon-purple))', borderRadius: '3px', boxShadow: '0 0 8px var(--neon-cyan)' }}></div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    <span>{formatTime(data.radio.progress.elapsed)}</span>
                    <span>{formatTime(data.radio.progress.duration)}</span>
                  </div>
                </div>
              )}

              {/* Radio Stats metrics */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Active Listeners</div>
                  <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--neon-cyan)' }}>{data.radio.listeners}</div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Audio Mountpoint</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--neon-purple)', marginTop: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>/radio/stream.mp3</div>
                </div>
              </div>

              {/* Station Power Controllers */}
              <div style={{ marginTop: 'auto', display: 'flex', gap: '12px' }}>
                <button 
                  onClick={() => handleRadioPower('start')} 
                  className="btn btn-success" 
                  style={{ flex: 1 }}
                  disabled={actionLoading || data.radio.status === 'online'}
                >
                  ▶ Start Broadcaster
                </button>
                <button 
                  onClick={() => handleRadioPower('stop')} 
                  className="btn btn-danger" 
                  style={{ flex: 1 }}
                  disabled={actionLoading || data.radio.status === 'offline'}
                >
                  ⏹ Stop Broadcaster
                </button>
                <button 
                  onClick={() => handleRadioPower('restart')} 
                  className="btn btn-secondary" 
                  style={{ padding: '12px' }}
                  disabled={actionLoading || data.radio.status === 'offline'}
                >
                  🔄 Restart
                </button>
              </div>
            </section>

            {/* CARD 2: 📺 LIVE VIDEO (Owncast Proxy) */}
            <section className="glass-card glass-card-hover" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px' }}>📺 Live Video Workspace</h2>
                <span className={data.video.isLive ? 'animate-pulse-live' : ''} style={{ 
                  background: data.video.isLive ? 'rgba(255, 51, 102, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                  color: data.video.isLive ? 'var(--neon-red)' : 'var(--text-muted)',
                  border: `1px solid ${data.video.isLive ? 'rgba(255, 51, 102, 0.3)' : 'rgba(255,255,255,0.1)'}`,
                  padding: '4px 12px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 700
                }}>
                  {data.video.isLive ? '🔴 LIVE' : 'OFFLINE'}
                </span>
              </div>

              {/* Stream Settings Description */}
              <div style={{ background: 'rgba(0,0,0,0.25)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '1px', marginBottom: '6px' }}>Active Stream Metadata</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '6px' }}>{data.video.title}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.4' }}>{data.video.description || 'No description provisioned for this live stream event.'}</div>
              </div>

              {/* Video metrics */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Active Viewers</div>
                  <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--neon-purple)' }}>{data.video.viewerCount}</div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>HLS Stream URL</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--neon-cyan)', marginTop: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>/video/stream.m3u8</div>
                </div>
              </div>

              {/* RTMP ingestion guide */}
              <div style={{ background: 'rgba(0, 242, 254, 0.03)', border: '1px dashed rgba(0, 242, 254, 0.15)', padding: '16px', borderRadius: '8px', fontSize: '0.85rem' }}>
                <div style={{ fontWeight: 700, color: 'var(--neon-cyan)', marginBottom: '6px' }}>🛠️ RTMP Encoder Ingestion Configuration</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', color: 'var(--text-secondary)' }}>
                  <div>Host Server: <code style={{ color: '#fff', background: 'rgba(0,0,0,0.3)', padding: '2px 6px', borderRadius: '3px' }}>rtmp://localhost/live</code></div>
                  <div>Key: <code style={{ color: '#fff' }}>See video console for key management</code></div>
                </div>
              </div>

              {/* Links to custom settings console */}
              <div style={{ marginTop: 'auto' }}>
                <a href="/video" className="btn btn-primary" style={{ width: '100%', textDecoration: 'none' }}>
                  ⚙️ Configure Stream Keys & Moderate Chat
                </a>
              </div>
            </section>

          </div>
        )}

      </div>
    </DashboardLayout>
  );
}
