'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { api } from '../../utils/api';

interface TenantRecord {
  id: string;
  name: string;
  slug: string;
  status: string;
  created_at: string;
  credentials_configured: boolean;
  azuracast_url: string | null;
  owncast_url: string | null;
}

export default function AdminPage() {
  const [tenants, setTenants] = useState<TenantRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Modal / Drawer States
  const [activeTenant, setActiveTenant] = useState<TenantRecord | null>(null);
  
  // Provisioning form states
  const [newTenantName, setNewTenantName] = useState('');
  const [newTenantSlug, setNewTenantSlug] = useState('');

  // Credential Binding Form States
  const [azuraUrl, setAzuraUrl] = useState('');
  const [azuraKey, setAzuraKey] = useState('');
  const [azuraStationId, setAzuraStationId] = useState('');
  const [owncastUrl, setOwncastUrl] = useState('');
  const [owncastKey, setOwncastKey] = useState('');
  const [savingCreds, setSavingCreds] = useState(false);

  const fetchTenants = async () => {
    try {
      const data = await api.get('/api/admin/tenants');
      setTenants(data);
      setLoading(false);
    } catch (err: any) {
      setError('Administrative auth check failure. Telemetry lost.');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTenantName || !newTenantSlug) return;
    setError(null);
    setSuccess(null);

    try {
      await api.post('/api/admin/tenants', { name: newTenantName, slug: newTenantSlug });
      setSuccess(`Tenant "${newTenantName}" provisioned successfully!`);
      setNewTenantName('');
      setNewTenantSlug('');
      fetchTenants(); // reload
    } catch (err: any) {
      setError(err.message || 'Failed to provision tenant.');
    }
  };

  const handleSelectTenant = (tenant: TenantRecord) => {
    setActiveTenant(tenant);
    setAzuraUrl(tenant.azuracast_url || '');
    setAzuraKey('');
    setAzuraStationId('');
    setOwncastUrl(tenant.owncast_url || '');
    setOwncastKey('');
    setError(null);
    setSuccess(null);
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTenant) return;
    setSavingCreds(true);
    setError(null);
    setSuccess(null);

    try {
      await api.put(`/api/admin/tenants/${activeTenant.id}/credentials`, {
        azuracastUrl: azuraUrl,
        azuracastApiKey: azuraKey,
        azuracastStationId: azuraStationId,
        owncastUrl: owncastUrl,
        owncastApiKey: owncastKey
      });

      setSuccess(`Credentials verified and securely stored for tenant "${activeTenant.name}"!`);
      setActiveTenant(null); // close panel
      fetchTenants(); // reload lists
    } catch (err: any) {
      setError(err.message || 'Failed to bind credentials. Connection validation failed.');
    } finally {
      setSavingCreds(false);
    }
  };

  return (
    <DashboardLayout>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        
        {/* Header */}
        <header style={{ marginBottom: '40px' }}>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '6px', letterSpacing: '-0.5px' }}>👑 Super Admin Tenant Control</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Provision tenant workspaces, connect external streaming servers, and monitor multi-tenant databases.</p>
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
            Retrieving SaaS tenants registry database...
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: activeTenant ? '1.5fr 1fr' : '1.8fr 1fr', gap: '32px', alignItems: 'start' }}>
            
            {/* 1. SaaS tenants grid registry */}
            <section className="glass-card">
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
                🏢 Active Registered SaaS Tenants ({tenants.length})
              </h2>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '12px 16px' }}>Tenant Name</th>
                      <th style={{ padding: '12px 16px' }}>URL Route</th>
                      <th style={{ padding: '12px 16px' }}>API Config</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tenants.map(t => (
                      <tr key={t.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'var(--transition-fast)' }}>
                        <td style={{ padding: '16px', fontWeight: 700 }}>{t.name}</td>
                        <td style={{ padding: '16px' }}><code style={{ color: 'var(--neon-purple)' }}>/play/{t.slug}</code></td>
                        <td style={{ padding: '16px' }}>
                          <span style={{ 
                            background: t.credentials_configured ? 'rgba(0, 255, 135, 0.08)' : 'rgba(255, 255, 255, 0.04)',
                            color: t.credentials_configured ? 'var(--neon-success)' : 'var(--text-muted)',
                            padding: '2px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700
                          }}>
                            {t.credentials_configured ? 'CONNECTED' : 'UNCONFIGURED'}
                          </span>
                        </td>
                        <td style={{ padding: '16px', textAlign: 'right' }}>
                          <button 
                            type="button" 
                            className="btn btn-secondary" 
                            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                            onClick={() => handleSelectTenant(t)}
                          >
                            🔌 Bind API Nodes
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 2. DYNAMIC WORKSPACE: Credentials Drawer OR Provisioner Form */}
            {activeTenant ? (
              
              /* BIND EXTERNAL NODE CREDENTIALS DRAWER */
              <section className="glass-card" style={{ border: '1px solid var(--neon-cyan)', boxShadow: '0 0 20px rgba(0, 242, 254, 0.1)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                    🔌 Node Ingest: {activeTenant.name}
                  </h2>
                  <button type="button" onClick={() => setActiveTenant(null)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
                </div>

                <form onSubmit={handleSaveCredentials} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  
                  {/* AzuraCast configs */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                    <strong style={{ color: 'var(--neon-cyan)', fontSize: '0.85rem' }}>🎙️ AZURACAST RADIO ENDPOINT</strong>
                    
                    <div>
                      <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '4px' }}>Server Base API URL</label>
                      <input type="url" className="input-glow" placeholder="https://radio.myserver.com" value={azuraUrl} onChange={e => setAzuraUrl(e.target.value)} required />
                    </div>
                    
                    <div>
                      <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '4px' }}>Station ID</label>
                      <input type="text" className="input-glow" placeholder="1" value={azuraStationId} onChange={e => setAzuraStationId(e.target.value)} required />
                    </div>

                    <div>
                      <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '4px' }}>Admin API Token Key</label>
                      <input type="password" className="input-glow" placeholder="••••••••••••••••••••" value={azuraKey} onChange={e => setAzuraKey(e.target.value)} required />
                    </div>
                  </div>

                  {/* Owncast configs */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                    <strong style={{ color: 'var(--neon-purple)', fontSize: '0.85rem' }}>📺 OWNCAST VIDEO ENDPOINT</strong>

                    <div>
                      <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '4px' }}>Server Base API URL</label>
                      <input type="url" className="input-glow" placeholder="https://stream.myserver.com" value={owncastUrl} onChange={e => setOwncastUrl(e.target.value)} required />
                    </div>

                    <div>
                      <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '4px' }}>Admin API Key Token</label>
                      <input type="password" className="input-glow" placeholder="••••••••••••••••••••" value={owncastKey} onChange={e => setOwncastKey(e.target.value)} required />
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }} disabled={savingCreds}>
                    {savingCreds ? 'Checking connections live...' : '✓ Verify Node Connection & Save'}
                  </button>
                </form>
              </section>

            ) : (
              
              /* TENANT PROVISIONING FORM CARD */
              <section className="glass-card">
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
                  ➕ Provision New Customer Tenant
                </h2>

                <form onSubmit={handleCreateTenant} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '6px' }}>SaaS Customer/Company Name</label>
                    <input type="text" className="input-glow" placeholder="Starlight Broadcasters Ltd" value={newTenantName} onChange={e => setNewTenantName(e.target.value)} required />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '6px' }}>Dynamic URL Route Slug</label>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', padding: '12px', borderRight: 'none', borderTopLeftRadius: '8px', borderBottomLeftRadius: '8px', fontSize: '0.9rem' }}>/play/</span>
                      <input type="text" className="input-glow" style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }} placeholder="starlight" value={newTenantSlug} onChange={e => setNewTenantSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ''))} required />
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '6px' }}>
                    Generate SaaS Tenant Account
                  </button>
                </form>
              </section>

            )}

          </div>
        )}

      </div>
    </DashboardLayout>
  );
}
