'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../utils/api';

export default function LoginPage() {
  const { login } = useAuth();
  const searchParams = useSearchParams();
  
  // Tab states: Sign In vs Sign Up
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [slug, setSlug] = useState('');

  useEffect(() => {
    // If URL contains ?register=true, swap to signup form
    if (searchParams.get('register') === 'true') {
      setIsRegister(true);
    }
    if (searchParams.get('expired') === 'true') {
      setError('Your security session has expired. Please sign in again.');
    }
  }, [searchParams]);

  const handleToggle = () => {
    setIsRegister(!isRegister);
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      if (isRegister) {
        // Register Tenant admin + company
        const regResponse = await api.post('/api/auth/register', {
          email,
          password,
          firstName,
          lastName,
          companyName,
          slug
        });
        setSuccess('Registration successful! Logging you in...');
        
        // Auto Login after successful sign-up
        const loginResponse = await api.post('/api/auth/login', { email, password });
        login(loginResponse.token, loginResponse.user);
      } else {
        // Normal JWT Login
        const loginResponse = await api.post('/api/auth/login', { email, password });
        login(loginResponse.token, loginResponse.user);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div className="glass-card" style={{ maxWidth: '480px', width: '100%', border: '1px solid rgba(255, 255, 255, 0.12)' }}>
        
        {/* Branding header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ display: 'inline-block', fontSize: '2rem', fontWeight: 800, background: 'linear-gradient(135deg, var(--neon-cyan), var(--neon-purple))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-0.5px' }}>
            MediaStream SaaS
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '6px' }}>
            {isRegister ? 'Provision your custom broadcasting node' : 'Access your operational media deck'}
          </p>
        </div>

        {/* Dynamic sliding selector tabs */}
        <div style={{ display: 'flex', background: 'rgba(0, 0, 0, 0.25)', borderRadius: '8px', padding: '4px', marginBottom: '24px', border: '1px solid rgba(255,255,255,0.05)' }}>
          <button 
            type="button" 
            onClick={handleToggle}
            style={{ 
              flex: 1, padding: '10px', border: 'none', borderRadius: '6px', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', transition: 'var(--transition-fast)',
              background: !isRegister ? 'var(--neon-cyan)' : 'transparent',
              color: !isRegister ? '#000' : 'var(--text-secondary)'
            }}
          >
            Sign In
          </button>
          <button 
            type="button" 
            onClick={handleToggle}
            style={{ 
              flex: 1, padding: '10px', border: 'none', borderRadius: '6px', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', transition: 'var(--transition-fast)',
              background: isRegister ? 'var(--neon-cyan)' : 'transparent',
              color: isRegister ? '#000' : 'var(--text-secondary)'
            }}
          >
            Register Tenant
          </button>
        </div>

        {/* Feedback alerts */}
        {error && (
          <div style={{ background: 'rgba(255, 51, 102, 0.1)', border: '1px solid rgba(255, 51, 102, 0.25)', borderRadius: '8px', padding: '12px 16px', color: 'var(--neon-red)', fontSize: '0.9rem', marginBottom: '20px', display: 'flex', gap: '8px' }}>
            ⚠️ {error}
          </div>
        )}
        {success && (
          <div style={{ background: 'rgba(0, 255, 135, 0.1)', border: '1px solid rgba(0, 255, 135, 0.25)', borderRadius: '8px', padding: '12px 16px', color: 'var(--neon-success)', fontSize: '0.9rem', marginBottom: '20px', display: 'flex', gap: '8px' }}>
            ✓ {success}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {isRegister && (
            <>
              <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '6px', fontWeight: 500 }}>First Name</label>
                  <input type="text" className="input-glow" placeholder="Jane" value={firstName} onChange={e => setFirstName(e.target.value)} required />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '6px', fontWeight: 500 }}>Last Name</label>
                  <input type="text" className="input-glow" placeholder="Doe" value={lastName} onChange={e => setLastName(e.target.value)} required />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '6px', fontWeight: 500 }}>SaaS Station Name</label>
                <input type="text" className="input-glow" placeholder="Retro Wave Radio" value={companyName} onChange={e => setCompanyName(e.target.value)} required />
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '6px', fontWeight: 500 }}>Tenant URL Slug (Subdomain)</label>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-muted)', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', padding: '12px', borderRight: 'none', borderTopLeftRadius: '8px', borderBottomLeftRadius: '8px', fontSize: '0.9rem' }}>/play/</span>
                  <input type="text" className="input-glow" style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }} placeholder="retrowave" value={slug} onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ''))} required />
                </div>
              </div>
            </>
          )}

          <div>
            <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '6px', fontWeight: 500 }}>Email Address</label>
            <input type="email" className="input-glow" placeholder="name@company.com" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>

          <div>
            <label style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '6px', fontWeight: 500 }}>Password</label>
            <input type="password" className="input-glow" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>

          <button type="submit" className="btn btn-primary" style={{ padding: '14px', width: '100%', marginTop: '12px' }} disabled={loading}>
            {loading ? 'Processing session...' : isRegister ? 'Confirm Tenant Provisioning' : 'Authenticate Session'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '24px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
          {isRegister ? (
            <span>Already have an active workspace? <a onClick={handleToggle} style={{ color: 'var(--neon-cyan)', cursor: 'pointer', fontWeight: 600 }}>Login here</a></span>
          ) : (
            <span>New customer? <a onClick={handleToggle} style={{ color: 'var(--neon-cyan)', cursor: 'pointer', fontWeight: 600 }}>Register your tenant radio here</a></span>
          )}
        </div>

      </div>
    </div>
  );
}
