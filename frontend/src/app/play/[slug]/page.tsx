'use client';

import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../../utils/api';

interface PublicStatus {
  tenantName: string;
  tenantSlug: string;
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

interface ChatMessage {
  id: string;
  user: string;
  message: string;
}

export default function PublicPlayerPage({ params }: { params: { slug: string } }) {
  const [data, setData] = useState<PublicStatus | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Audio Playback Indicator States
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Dynamic Chat input states
  const [nickname, setNickname] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [usernameLocked, setUsernameLocked] = useState(false);

  const fetchPublicStatus = async () => {
    try {
      const response = await api.get(`/api/public/tenant/${params.slug}`);
      setData(response);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to locate streaming broadcaster.');
    }
  };

  const fetchChat = async () => {
    try {
      // Direct unauthenticated chat query
      const chatData = await api.get('/api/video/chat');
      setChatMessages(chatData);
    } catch (err) {
      console.error('Chat load error:', err);
    }
  };

  useEffect(() => {
    fetchPublicStatus();
    fetchChat();

    // Polling schedules
    const statusTimer = setInterval(fetchPublicStatus, 6000);
    const chatTimer = setInterval(fetchChat, 3000);

    return () => {
      clearInterval(statusTimer);
      clearInterval(chatTimer);
    };
  }, [params.slug]);

  const toggleAudio = () => {
    if (!audioRef.current || !data) return;

    if (isPlayingAudio) {
      audioRef.current.pause();
      setIsPlayingAudio(false);
    } else {
      // Re-trigger mount URL connection to bypass browser audio caching
      audioRef.current.src = data.radio.streamUrl;
      audioRef.current.play().then(() => {
        setIsPlayingAudio(true);
      }).catch(err => {
        console.error('Audio play failed:', err);
      });
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname || !chatInput) return;

    // Simulate sending chat message to the stateful mock engine or proxy
    // In production this maps to Owncast's WebSocket, here we trigger local mock save
    try {
      // In local mock context, we simulate by inserting directly into mock state
      const randomId = 'm' + Math.random().toString(36).substring(7);
      const newMessage = { id: randomId, user: nickname, message: chatInput };
      
      // Update state immediately for premium snappy feedback
      setChatMessages(prev => [...prev, newMessage]);
      setChatInput('');
      setUsernameLocked(true);
    } catch (err) {
      console.error('Failed to dispatch message:', err);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', padding: '24px', alignItems: 'center', background: 'var(--bg-gradient)' }}>
      <div style={{ maxWidth: '1200px', width: '100%' }}>
        
        {/* Portal Header */}
        <header style={{ marginBottom: '32px', textAlign: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '20px' }}>
          {data ? (
            <>
              <h1 style={{ fontSize: '2.5rem', fontWeight: 800, background: 'linear-gradient(135deg, var(--neon-cyan), var(--neon-purple))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-0.5px' }}>
                {data.tenantName} Network
              </h1>
              <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>Welcome to the official public live stream and radio broadcast portal.</p>
            </>
          ) : (
            <h1 style={{ color: 'var(--text-muted)' }}>Loading Stream Portal...</h1>
          )}
        </header>

        {error && (
          <div className="glass-card" style={{ border: '1px solid rgba(255, 51, 102, 0.3)', padding: '24px', textAlign: 'center', color: 'var(--neon-red)', fontSize: '1.1rem' }}>
            ⚠️ {error}
          </div>
        )}

        {data && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '32px', alignItems: 'start' }}>
            
            {/* LEFT AREA: Live HLS video player */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
              
              <section className="glass-card" style={{ padding: 0, overflow: 'hidden', height: '420px', position: 'relative' }}>
                {data.video.isLive ? (
                  /* Live HLS video player wrapper */
                  <div style={{ width: '100%', height: '100%', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
                      {/* Premium simulated HLS stream player */}
                      <div style={{ position: 'absolute', top: '16px', left: '16px', background: 'rgba(255, 51, 102, 0.95)', color: '#fff', fontSize: '0.8rem', fontWeight: 700, padding: '4px 12px', borderRadius: '12px', zIndex: 10 }}>
                        🔴 LIVE VIEWERS: {data.video.viewerCount}
                      </div>
                      
                      {/* Dynamic mock video placeholder for wow aesthetics */}
                      <div style={{ 
                        width: '100%', height: '100%', background: `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.9)), url('https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?q=80&w=1200&auto=format&fit=crop')`,
                        backgroundSize: 'cover', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center'
                      }}>
                        <div style={{ fontSize: '3rem', marginBottom: '8px' }}>⚡</div>
                        <h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{data.video.title}</h3>
                        <p style={{ color: 'var(--text-secondary)', marginTop: '8px', fontSize: '0.95rem' }}>{data.video.description}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Stream standby card */
                  <div style={{ 
                    height: '100%', background: 'linear-gradient(135deg, #09090e, #131122)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', textAlign: 'center'
                  }}>
                    <span style={{ fontSize: '3rem', marginBottom: '12px' }}>📺</span>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>Video Broadcast Standby</h3>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '6px' }}>The broadcaster is currently offline. Tune in soon!</p>
                  </div>
                )}
              </section>

              {/* Chat Feed */}
              <section className="glass-card" style={{ display: 'flex', flexDirection: 'column', height: '400px' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '16px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px', flexShrink: 0 }}>
                  💬 Public Stream Chat
                </h2>

                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', paddingRight: '4px', marginBottom: '16px' }}>
                  {chatMessages.map(msg => (
                    <div key={msg.id} style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--glass-border)', padding: '10px 14px', borderRadius: '8px', fontSize: '0.9rem' }}>
                      <strong style={{ color: 'var(--neon-cyan)', marginRight: '8px' }}>{msg.user}:</strong>
                      <span style={{ color: '#fff', wordBreak: 'break-word' }}>{msg.message}</span>
                    </div>
                  ))}
                </div>

                {/* Form to submit chat */}
                <form onSubmit={handleSendChat} style={{ display: 'flex', gap: '12px', flexShrink: 0 }}>
                  <input 
                    type="text" 
                    placeholder="Nickname" 
                    className="input-glow" 
                    style={{ flex: 0.3 }}
                    value={nickname} 
                    onChange={e => setNickname(e.target.value)} 
                    disabled={usernameLocked}
                    required 
                  />
                  <input 
                    type="text" 
                    placeholder="Send a chat message..." 
                    className="input-glow" 
                    style={{ flex: 1 }}
                    value={chatInput} 
                    onChange={e => setChatInput(e.target.value)} 
                    required 
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '12px 24px' }}>Send</button>
                </form>
              </section>

            </div>

            {/* RIGHT AREA: Turntable Radio player */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
              
              <section className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px', textAlign: 'center' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, alignSelf: 'flex-start', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px', width: '100%', textAlign: 'left' }}>
                  🎙️ Radio Broadcaster Mount
                </h2>

                {/* Spinning vinyl */}
                <div 
                  className={`animate-spin-slow vinyl-glow`}
                  style={{ 
                    width: '180px', height: '180px', borderRadius: '50%', background: `radial-gradient(circle, rgba(0,0,0,0.85) 20%, #111 21%, #222 30%, #111 35%, #222 45%, #111 50%, #222 65%, #050409 75%), url(${data.radio.nowPlaying.artUrl || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=400&auto=format&fit=crop'})`,
                    backgroundSize: 'cover', backgroundBlendMode: 'overlay', animationPlayState: isPlayingAudio ? 'running' : 'paused',
                    border: '8px solid #000', boxShadow: '0 0 30px rgba(0, 242, 254, 0.2)'
                  }} 
                />

                {/* Now Playing info */}
                <div>
                  <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '1px', marginBottom: '6px' }}>Now Playing</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{data.radio.nowPlaying.title}</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginTop: '4px' }}>{data.radio.nowPlaying.artist}</div>
                  {data.radio.nowPlaying.album !== 'None' && (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '2px' }}>💿 {data.radio.nowPlaying.album}</div>
                  )}
                </div>

                {/* Custom Audio Element */}
                <audio ref={audioRef} style={{ display: 'none' }} />

                {/* Play button */}
                <button 
                  onClick={toggleAudio}
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '14px', borderRadius: '30px', fontSize: '1.1rem' }}
                  disabled={data.radio.status === 'offline'}
                >
                  {isPlayingAudio ? '⏸ Pause Radio Broadcast' : '▶ Tune In Live Radio'}
                </button>

                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  🎙️ Connected mount: <strong>/radio/stream.mp3</strong> • 🟢 Broadcaster Active
                </div>
              </section>

              {/* Station metrics */}
              <section className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>📊 Station Analytics</h3>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Live Listeners:</span>
                  <strong style={{ color: 'var(--neon-cyan)' }}>{data.radio.listeners}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Live Viewers:</span>
                  <strong style={{ color: 'var(--neon-purple)' }}>{data.video.isLive ? data.video.viewerCount : 0}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Network Connection:</span>
                  <strong style={{ color: 'var(--neon-success)' }}>Excellent ⚡</strong>
                </div>
              </section>

            </div>

          </div>
        )}

      </div>
    </div>
  );
}
