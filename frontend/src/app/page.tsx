'use client';

import Link from 'next/link';
import { useAuth } from '../hooks/useAuth';

export default function Home() {
  const { token, user } = useAuth();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '24px', textAlign: 'center' }}>
      <div className="glass-card" style={{ maxWidth: '640px', width: '100%', padding: '48px', border: '1px solid rgba(255, 255, 255, 0.12)' }}>
        <div style={{ background: 'linear-gradient(135deg, var(--neon-cyan), var(--neon-purple))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontSize: '3.5rem', fontWeight: 800, marginBottom: '16px', letterSpacing: '-1px' }}>
          MediaStream SaaS
        </div>
        
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.25rem', lineHeight: '1.6', marginBottom: '32px' }}>
          The ultimate branded control console for multi-tenant streaming networks. Manage your <span style={{ color: 'var(--neon-cyan)', fontWeight: 600 }}>AzuraCast Radio</span> broadcasts and <span style={{ color: 'var(--neon-purple)', fontWeight: 600 }}>Owncast Live Streams</span> in one place.
        </p>

        {token ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>
              Logged in as <strong style={{ color: '#fff' }}>{user?.firstName} {user?.lastName}</strong> ({user?.role})
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <Link href={user?.role === 'super_admin' ? '/admin' : '/dashboard'} className="btn btn-primary" style={{ textDecoration: 'none' }}>
                Go to Control Panel
              </Link>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/login" className="btn btn-primary" style={{ textDecoration: 'none', padding: '14px 32px' }}>
              Launch Control Panel
            </Link>
            <Link href="/login?register=true" className="btn btn-secondary" style={{ textDecoration: 'none', padding: '14px 32px' }}>
              Provision New Tenant
            </Link>
          </div>
        )}
      </div>

      <div style={{ marginTop: '48px', display: 'flex', gap: '24px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        <div>🎙️ High-Fidelity Radio Proxy</div>
        <div>•</div>
        <div>📺 Ultra-Low Latency Live Video</div>
        <div>•</div>
        <div>🛡️ Multi-Tenant Decoupled Security</div>
      </div>
    </div>
  );
}
