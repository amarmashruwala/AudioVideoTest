'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../hooks/useAuth';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout, loading } = useAuth();
  const pathname = usePathname();

  if (loading) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
        Loading your media deck...
      </div>
    );
  }

  const navItems = [
    { label: '📊 Dashboard Workspace', path: '/dashboard' },
    { label: '🎙️ Radio Station Console', path: '/radio' },
    { label: '📺 Live Video Console', path: '/video' }
  ];

  return (
    <div className="dashboard-grid">
      
      {/* 1. Left Nav Panel */}
      <aside style={{ background: 'rgba(5, 5, 8, 0.95)', borderRight: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', padding: '24px', zIndex: 100 }}>
        
        {/* Dynamic Tenant Station Brand Badge */}
        <div style={{ paddingBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: '24px' }}>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, background: 'linear-gradient(135deg, var(--neon-cyan), var(--neon-purple))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-0.3px' }}>
            {user?.tenantName || 'Media SaaS Gateway'}
          </div>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600, display: 'inline-block', marginTop: '4px', background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: '4px' }}>
            🟢 {user?.role === 'super_admin' ? 'SUPER ADMIN' : 'TENANT WORKSPACE'}
          </span>
        </div>

        {/* Navigation list */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
          {user?.role === 'super_admin' && (
            <Link 
              href="/admin" 
              style={{ 
                padding: '12px 16px', borderRadius: '8px', textDecoration: 'none', fontSize: '0.95rem', fontWeight: 600, transition: 'var(--transition-fast)', display: 'block',
                background: pathname === '/admin' ? 'rgba(0, 242, 254, 0.1)' : 'transparent',
                color: pathname === '/admin' ? 'var(--neon-cyan)' : 'var(--text-secondary)',
                border: pathname === '/admin' ? '1px solid rgba(0, 242, 254, 0.2)' : '1px solid transparent'
              }}
            >
              👑 Super Admin Panel
            </Link>
          )}

          {navItems.map(item => {
            const isActive = pathname === item.path;
            return (
              <Link 
                key={item.path}
                href={item.path} 
                style={{ 
                  padding: '12px 16px', borderRadius: '8px', textDecoration: 'none', fontSize: '0.95rem', fontWeight: 600, transition: 'var(--transition-fast)', display: 'block',
                  background: isActive ? 'rgba(0, 242, 254, 0.1)' : 'transparent',
                  color: isActive ? 'var(--neon-cyan)' : 'var(--text-secondary)',
                  border: isActive ? '1px solid rgba(0, 242, 254, 0.2)' : '1px solid transparent'
                }}
              >
                {item.label}
              </Link>
            );
          })}

          {user?.tenantSlug && (
            <a 
              href={`/play/${user.tenantSlug}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ 
                padding: '12px 16px', borderRadius: '8px', textDecoration: 'none', fontSize: '0.95rem', fontWeight: 600, transition: 'var(--transition-fast)', display: 'block',
                background: 'rgba(155, 81, 224, 0.1)',
                color: 'var(--neon-purple)',
                border: '1px solid rgba(155, 81, 224, 0.2)',
                marginTop: '12px'
              }}
            >
              🔗 Public Player Page ↗
            </a>
          )}
        </nav>

        {/* Dynamic user profile card footer */}
        <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#fff' }}>
                {user?.firstName} {user?.lastName}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.email}
              </div>
            </div>
            
            <button 
              onClick={logout} 
              className="btn btn-danger" 
              style={{ width: '100%', padding: '8px 16px', fontSize: '0.85rem' }}
            >
              🚪 Exit Workspace
            </button>
          </div>
        </div>

      </aside>

      {/* 2. Main Work Panel Area */}
      <main style={{ padding: '40px', overflowY: 'auto', height: '100vh' }}>
        {children}
      </main>

    </div>
  );
}
