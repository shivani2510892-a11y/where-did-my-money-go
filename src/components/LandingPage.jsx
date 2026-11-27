import React, { useState } from 'react';
import { ArrowRight, Wallet, TrendingUp, PieChart, Shield } from 'lucide-react';
import { signInWithEmail, signUpWithEmail } from '../lib/supabase';

const MIN_PASSWORD_LENGTH = 6;

// Turn Supabase auth errors into friendlier inline messages
const friendlyError = (error) => {
  const msg = (error?.message || '').toLowerCase();
  if (msg.includes('invalid login credentials')) return 'Incorrect email or password.';
  if (msg.includes('email not confirmed')) return 'Please confirm your email first. Check your inbox for the link.';
  if (msg.includes('already registered')) return 'An account with this email already exists. Try signing in.';
  if (msg.includes('rate limit') || error?.status === 429) return 'Too many attempts. Please wait a bit and try again.';
  return error?.message || 'Something went wrong. Please try again.';
};

export default function LandingPage({ onLoginGoogle }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const isSignUp = mode === 'signup';

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setNotice('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setNotice('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter your email and password.');
      return;
    }
    if (isSignUp && password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const { data, error: err } = await signUpWithEmail(cleanEmail, password);
        if (err) {
          setError(friendlyError(err));
        } else if (data.user && data.user.identities?.length === 0) {
          // With email confirmation on, an existing address comes back as a user with no identities
          setError('An account with this email already exists. Try signing in.');
        } else if (data.user && !data.session) {
          // Email confirmation is enabled: no session until the link is clicked
          setNotice(`Check your inbox! We sent a confirmation link to ${cleanEmail}. Click it, then come back and sign in.`);
          setPassword('');
        }
        // If a session was returned, App picks it up via onAuthStateChange.
      } else {
        const { error: err } = await signInWithEmail(cleanEmail, password);
        if (err) setError(friendlyError(err));
      }
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="landing-hero" style={{ animation: 'fadeIn 0.6s ease-out' }}>
      <div className="landing-left">
        <div className="landing-badge">
          <Wallet size={16} />
          <span>Polished Student Budgeting</span>
        </div>
        <h1 className="landing-title">
          Where Did My<br />
          <span>Money Go?</span>
        </h1>
        <p className="landing-tagline">
          "Know where it went. Decide where it goes next."
        </p>
        <p className="landing-desc">
          Designed specifically for college life. Set priority-based budgets, run simulated expense checks, and get dynamic analytics tailored to a student's budget.
        </p>
        
        <div className="auth-box">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={!isSignUp}
              className={`auth-tab ${!isSignUp ? 'active' : ''}`}
              onClick={() => switchMode('signin')}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isSignUp}
              className={`auth-tab ${isSignUp ? 'active' : ''}`}
              onClick={() => switchMode('signup')}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <input
              className="form-input"
              type="email"
              placeholder="Email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              aria-label="Email"
            />
            <input
              className="form-input"
              type="password"
              placeholder={isSignUp ? `Password (min ${MIN_PASSWORD_LENGTH} characters)` : 'Password'}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              aria-label="Password"
            />

            {error && <div className="app-error" role="alert" style={{ margin: 0 }}><span>{error}</span></div>}
            {notice && <div className="auth-notice" role="status">{notice}</div>}

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? (isSignUp ? 'Creating account…' : 'Signing in…') : isSignUp ? 'Create Account' : 'Sign In'}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="auth-divider"><span>or</span></div>

          <button type="button" className="btn btn-secondary" onClick={onLoginGoogle} disabled={loading} style={{ width: '100%' }}>
            <span style={{ fontWeight: 700, color: '#4285F4', marginRight: '0.25rem' }}>G</span> Continue with Google
          </button>
        </div>
        
        <div style={{ display: 'flex', gap: '2rem', marginTop: '1.5rem', opacity: 0.8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
            <Shield size={16} style={{ color: 'var(--emerald-500)' }} />
            <span>Private & Secure</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
            <TrendingUp size={16} style={{ color: 'var(--indigo-500)' }} />
            <span>Interactive Tools</span>
          </div>
        </div>
      </div>
      
      <div className="landing-right">
        {/* Animated Visual representation (Generic) */}
        <div style={{ position: 'relative', width: '100%', maxWidth: '350px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center' }}>
          
          <div className="card glass-panel" style={{ 
            boxShadow: 'var(--shadow-premium)', 
            transform: 'rotate(-4deg)',
            zIndex: 3,
            animation: 'float 6s ease-in-out infinite',
            border: '1px solid rgba(226, 232, 240, 0.9)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            gap: '1rem'
          }}>
            <div style={{ 
              width: '4rem', height: '4rem', borderRadius: '50%', 
              backgroundColor: 'var(--indigo-100)', display: 'flex', 
              alignItems: 'center', justifyContent: 'center' 
            }}>
              <Wallet size={32} style={{ color: 'var(--indigo-600)' }} />
            </div>
            <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--slate-700)' }}>Plan Your Budget</span>
          </div>
          
          <div className="card" style={{ 
            position: 'absolute', 
            top: '120px', 
            left: '40px', 
            transform: 'rotate(6deg)',
            background: 'linear-gradient(135deg, #ffffff, #fcfcff)',
            zIndex: 1,
            opacity: 0.95,
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            padding: '1.5rem'
          }}>
            <div style={{ width: '2.5rem', height: '2.5rem', borderRadius: '50%', backgroundColor: 'var(--emerald-50)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp style={{ color: 'var(--emerald-600)' }} size={20} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '0.9rem', fontWeight: 700 }}>Track Spending</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
