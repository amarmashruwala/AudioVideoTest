'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { api } from '../../utils/api';

interface Playlist {
  id: number;
  name: string;
  type: string;
  is_enabled: boolean;
  weight: number;
}

interface MediaFile {
  id: string;
  filename: string;
  title: string;
  artist: string;
  duration: number;
  size: number;
}

export default function RadioPage() {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  
  // Form states for new playlists
  const [playlistName, setPlaylistName] = useState('');
  const [playlistType, setPlaylistType] = useState('standard');
  const [playlistWeight, setPlaylistWeight] = useState(3);
  
  // Uploading states
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [playlistsData, filesData] = await Promise.all([
        api.get('/api/radio/playlists'),
        api.get('/api/radio/media')
      ]);
      setPlaylists(playlistsData);
      setMediaFiles(filesData);
      setLoading(false);
      setError(null);
    } catch (err: any) {
      setError('Telemetry link failure. Could not load radio assets.');
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playlistName) return;

    try {
      await api.post('/api/radio/playlists', {
        name: playlistName,
        type: playlistType,
        weight: playlistWeight
      });
      setPlaylistName('');
      setPlaylistWeight(3);
      setPlaylistType('standard');
      loadData(); // reload
    } catch (err: any) {
      setError('Failed to create new playlist.');
    }
  };

  // Drag-and-drop file upload logic
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (max 25MB)
    if (file.size > 25 * 1024 * 1024) {
      setUploadError('File size exceeds the 25MB multi-tenant allowance limit.');
      return;
    }

    setUploadProgress(0);
    setUploadError(null);
    setUploadSuccess(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const buffer = event.target?.result as ArrayBuffer;
      try {
        setUploadProgress(45); // simulated pipeline buffering
        await api.uploadRaw(
          '/api/radio/media/upload',
          new Blob([buffer]),
          file.name,
          'Local Uploader',
          file.name.replace(/\.[^/.]+$/, "")
        );
        setUploadProgress(100);
        setUploadSuccess(`Track "${file.name}" uploaded successfully!`);
        setTimeout(() => setUploadProgress(null), 2000);
        loadData(); // refresh lists
      } catch (err: any) {
        setUploadError(err.message || 'File upload proxy failed.');
        setUploadProgress(null);
      }
    };

    reader.onerror = () => {
      setUploadError('Local file reading error.');
      setUploadProgress(null);
    };

    reader.readAsArrayBuffer(file);
  };

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  const formatSize = (bytes: number) => {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <DashboardLayout>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        
        {/* Header */}
        <header style={{ marginBottom: '40px' }}>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '6px', letterSpacing: '-0.5px' }}>🎙️ Radio Broadcast Console</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage your scheduling playlists, audio assets catalog, and upload track libraries.</p>
        </header>

        {error && (
          <div style={{ background: 'rgba(255, 51, 102, 0.1)', border: '1px solid rgba(255, 51, 102, 0.25)', borderRadius: '8px', padding: '14px 20px', color: 'var(--neon-red)', marginBottom: '24px' }}>
            ⚠️ {error}
          </div>
        )}

        {loading ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Retrieving radio station assets catalog...
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '32px', alignItems: 'start' }}>
            
            {/* LEFT COLUMN: Playlists Manager */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
              
              {/* Active Playlists View */}
              <section className="glass-card">
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
                  📅 Broadcast Playlists
                </h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {playlists.map(pl => (
                    <div 
                      key={pl.id} 
                      style={{ 
                        background: 'rgba(255,255,255,0.02)', border: '1px solid var(--glass-border)', padding: '14px 18px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{pl.name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                          Type: {pl.type} • Weight: {pl.weight}
                        </div>
                      </div>
                      <span style={{ 
                        background: pl.is_enabled ? 'rgba(0,255,135,0.08)' : 'rgba(255,255,255,0.05)',
                        color: pl.is_enabled ? 'var(--neon-success)' : 'var(--text-muted)',
                        padding: '2px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700
                      }}>
                        {pl.is_enabled ? 'ACTIVE' : 'MUTED'}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Provisioning Form Card */}
              <section className="glass-card">
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
                  ➕ Create Playlist
                </h2>

                <form onSubmit={handleCreatePlaylist} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '6px' }}>Playlist Name</label>
                    <input type="text" className="input-glow" placeholder="Synthwave Afterhours" value={playlistName} onChange={e => setPlaylistName(e.target.value)} required />
                  </div>

                  <div style={{ display: 'flex', gap: '16px' }}>
                    <div style={{ flex: 1.5 }}>
                      <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '6px' }}>Rotation Type</label>
                      <select 
                        value={playlistType} 
                        onChange={e => setPlaylistType(e.target.value)}
                        style={{ 
                          background: 'rgba(0, 0, 0, 0.3)', border: '1px solid var(--glass-border)', borderRadius: '8px', color: '#fff', padding: '12px', outline: 'none', width: '100%', fontSize: '0.95rem'
                        }}
                      >
                        <option value="standard">Standard Rotation</option>
                        <option value="once_per_hour">Once Per Hour</option>
                        <option value="scheduled">Scheduled Slot</option>
                      </select>
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '6px' }}>Weight (1-10)</label>
                      <input type="number" min="1" max="10" className="input-glow" value={playlistWeight} onChange={e => setPlaylistWeight(parseInt(e.target.value))} required />
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '6px' }}>
                    Generate Playlist Node
                  </button>
                </form>
              </section>

            </div>

            {/* RIGHT COLUMN: Media Library & Audio Uploader */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
              
              {/* Drag and Drop Uploader widget */}
              <section className="glass-card" style={{ textAlign: 'center', border: '2px dashed rgba(0, 242, 254, 0.3)', background: 'rgba(0, 242, 254, 0.01)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>🎵</div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '6px' }}>Drag & Drop Audio Broadcast Tracks</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '20px' }}>Only high-fidelity MP3/AAC audio files are provisioned. Max size: 25MB.</p>

                <div style={{ display: 'inline-block', position: 'relative' }}>
                  <input 
                    type="file" 
                    accept="audio/mpeg,audio/mp3,audio/aac"
                    onChange={handleFileUpload}
                    style={{ position: 'absolute', top: 0, left: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer' }}
                  />
                  <button type="button" className="btn btn-secondary">
                    📂 Select File From Disk
                  </button>
                </div>

                {/* Progress parameters */}
                {uploadProgress !== null && (
                  <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
                    <div style={{ fontSize: '0.85rem', color: 'var(--neon-cyan)', fontWeight: 600 }}>Proxy streaming file: {uploadProgress}%</div>
                    <div style={{ width: '200px', height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '3px', position: 'relative' }}>
                      <div style={{ position: 'absolute', top: 0, left: 0, height: '100%', width: `${uploadProgress}%`, background: 'var(--neon-cyan)', borderRadius: '3px', boxShadow: '0 0 8px var(--neon-cyan)' }}></div>
                    </div>
                  </div>
                )}

                {uploadError && (
                  <div style={{ color: 'var(--neon-red)', fontSize: '0.85rem', marginTop: '16px', fontWeight: 600 }}>⚠️ {uploadError}</div>
                )}
                {uploadSuccess && (
                  <div style={{ color: 'var(--neon-success)', fontSize: '0.85rem', marginTop: '16px', fontWeight: 600 }}>✓ {uploadSuccess}</div>
                )}
              </section>

              {/* Music catalog file list */}
              <section className="glass-card">
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
                  💿 Audio Library Assets
                </h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {mediaFiles.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '24px' }}>No tracks registered in media directory.</p>
                  ) : (
                    mediaFiles.map(file => (
                      <div 
                        key={file.id}
                        style={{ 
                          background: 'rgba(255,255,255,0.01)', border: '1px solid var(--glass-border)', padding: '12px 16px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem'
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1, paddingRight: '12px' }}>
                          <div style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{file.title}</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {file.artist} • {formatSize(file.size)}
                          </div>
                        </div>
                        <span style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-secondary)', padding: '2px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>
                          ⏱ {formatDuration(file.duration)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </section>

            </div>

          </div>
        )}

      </div>
    </DashboardLayout>
  );
}
