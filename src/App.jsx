import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  ReceiptIndianRupee, 
  Settings, 
  TrendingUp, 
  UserCircle2, 
  Wallet,
  LogOut
} from 'lucide-react';

import LandingPage from './components/LandingPage';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import Expenses from './components/Expenses';
import BudgetSettings from './components/BudgetSettings';
import Insights from './components/Insights';
import Profile from './components/Profile';
import { supabase, signInWithGoogle, signOut } from './lib/supabase';
import { loadUserData, saveBudgets, addTransaction, deleteTransaction, deleteAllUserData } from './lib/db';

export default function App() {
  const [view, setView] = useState('dashboard'); // dashboard, expenses, budget, insights, profile
  const [isOnboarded, setIsOnboarded] = useState(false);

  // Supabase auth session
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const userId = session?.user?.id;

  // Budget data (loaded from Supabase Postgres)
  const [totalBudget, setTotalBudget] = useState(0);
  const [budgetPeriod, setBudgetPeriod] = useState('monthly');
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);

  // Data/UI status
  const [loadedFor, setLoadedFor] = useState(null); // userId whose data has finished loading
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => subscription.unsubscribe();
  }, []);

  // Load this user's budgets + transactions whenever the signed-in user changes
  useEffect(() => {
    if (!userId) {
      setLoadedFor(null);
      setCategories([]);
      setExpenses([]);
      setTotalBudget(0);
      setIsOnboarded(false);
      setView('dashboard');
      return;
    }
    let cancelled = false;
    setLoadedFor(null);
    setLoadError('');
    loadUserData(userId)
      .then((data) => {
        if (cancelled) return;
        setCategories(data.categories);
        setExpenses(data.expenses);
        setTotalBudget(data.totalBudget);
        setBudgetPeriod(data.budgetPeriod);
        setIsOnboarded(data.isOnboarded);
        setLoadedFor(userId);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed to load data', err);
        setLoadError(err?.message || 'Could not load your data.');
      });
    return () => { cancelled = true; };
  }, [userId, reloadKey]);

  const handleSignIn = async () => {
    const { error } = await signInWithGoogle();
    if (error) console.error('Google sign-in failed', error);
  };

  const handleSignOut = async () => {
    const { error } = await signOut();
    if (error) console.error('Sign out failed', error);
  };

  // Runs a write, tracking saving/error state. Resolves true on success.
  const runWrite = async (fn) => {
    setSaving(true);
    setError('');
    try {
      await fn();
      return true;
    } catch (err) {
      console.error(err);
      setError(err?.message || 'Something went wrong while saving. Please try again.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleOnboardingComplete = (data) =>
    runWrite(async () => {
      await saveBudgets(userId, data.categories, data.budgetPeriod);
      setTotalBudget(data.totalBudget);
      setBudgetPeriod(data.budgetPeriod);
      setCategories(data.categories);
      setExpenses([]);
      setIsOnboarded(true);
      setView('dashboard');
    });

  const handleAddExpense = (newExp) =>
    runWrite(async () => {
      const saved = await addTransaction(userId, newExp);
      setExpenses((prev) => [...prev, saved]);
    });

  const handleDeleteExpense = (id) =>
    runWrite(async () => {
      await deleteTransaction(userId, id);
      setExpenses((prev) => prev.filter((exp) => exp.id !== id));
    });

  const handleSaveSettings = (settingsData) => {
    const removedKeys = categories
      .filter((old) => !settingsData.categories.some((c) => c.id === old.id))
      .map((c) => c.id);
    return runWrite(async () => {
      await saveBudgets(userId, settingsData.categories, settingsData.budgetPeriod, removedKeys);
      setTotalBudget(settingsData.totalBudget);
      setBudgetPeriod(settingsData.budgetPeriod);
      setCategories(settingsData.categories);
      setView('dashboard');
    });
  };

  // Wipe this user's budgets + transactions and restart onboarding
  const handleResetApp = () =>
    runWrite(async () => {
      await deleteAllUserData(userId);
      setTotalBudget(0);
      setBudgetPeriod('monthly');
      setCategories([]);
      setExpenses([]);
      setIsOnboarded(false);
      setView('dashboard');
    });

  // Identity comes from the Supabase session
  const currentUser = session
    ? {
        // Google users have a full name; email users fall back to the part before the @
        name:
          session.user.user_metadata?.full_name ||
          session.user.user_metadata?.name ||
          session.user.email?.split('@')[0] ||
          '',
        email: session.user.email || '',
        isLoggedIn: true
      }
    : { name: '', email: '', isLoggedIn: false };

  const errorBanner = error ? (
    <div className="app-error" role="alert">
      <span>{error}</span>
      <button onClick={() => setError('')} aria-label="Dismiss error">✕</button>
    </div>
  ) : null;

  // Render Sub views
  const renderActiveView = () => {
    switch (view) {
      case 'dashboard':
        return (
          <Dashboard
            user={currentUser}
            totalBudget={totalBudget}
            budgetPeriod={budgetPeriod}
            categories={categories}
            expenses={expenses}
            onAddExpense={handleAddExpense}
            saving={saving}
          />
        );
      case 'expenses':
        return (
          <Expenses 
            categories={categories}
            expenses={expenses}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
            saving={saving}
          />
        );
      case 'budget':
        return (
          <BudgetSettings 
            totalBudget={totalBudget}
            budgetPeriod={budgetPeriod}
            categories={categories}
            onSave={handleSaveSettings}
            saving={saving}
          />
        );
      case 'insights':
        return (
          <Insights 
            categories={categories}
            expenses={expenses}
            totalBudget={totalBudget}
            budgetPeriod={budgetPeriod}
          />
        );
      case 'profile':
        return (
          <Profile
            user={currentUser}
            totalBudget={totalBudget}
            budgetPeriod={budgetPeriod}
            categories={categories}
            onResetApp={handleResetApp}
            onSignOut={handleSignOut}
            saving={saving}
          />
        );
      default:
        return <div>View not found</div>;
    }
  };

  // Full-screen gates: auth check → landing (signed out) → data load → onboarding (first run)
  if (authLoading) {
    return <div className="app-loading"><div className="spinner" /></div>;
  }
  if (!session) {
    return <LandingPage onLoginGoogle={handleSignIn} />;
  }
  if (loadError) {
    return (
      <div className="app-loading">
        <p style={{ fontWeight: 700 }}>We couldn't load your data</p>
        <p style={{ color: 'var(--slate-600)', fontSize: '0.9rem', maxWidth: '24rem', textAlign: 'center' }}>{loadError}</p>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-primary" onClick={() => setReloadKey((k) => k + 1)}>Retry</button>
          <button className="btn btn-secondary" onClick={handleSignOut}>Sign Out</button>
        </div>
      </div>
    );
  }
  if (loadedFor !== userId) {
    return (
      <div className="app-loading">
        <div className="spinner" />
        <p style={{ color: 'var(--slate-600)' }}>Loading your budget…</p>
      </div>
    );
  }
  if (!isOnboarded) {
    return (
      <>
        {errorBanner}
        <Onboarding user={currentUser} onComplete={handleOnboardingComplete} saving={saving} />
      </>
    );
  }

  // Sidebar link items config
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'expenses', label: 'Expenses', icon: ReceiptIndianRupee },
    { id: 'budget', label: 'Budget Plan', icon: Settings },
    { id: 'insights', label: 'Insights', icon: TrendingUp },
    { id: 'profile', label: 'Profile', icon: UserCircle2 },
  ];

  return (
    <div className="app-container">
      
      {/* Sidebar - Desktop Layout */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">💸</div>
          <div className="brand-name">
            Where Did My<br />
            <span style={{ fontSize: '0.8rem', color: 'var(--indigo-600)' }}>Money Go?</span>
          </div>
        </div>
        
        <ul className="nav-links">
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <li key={item.id}>
                <a 
                  className={`nav-link ${view === item.id ? 'active' : ''}`}
                  onClick={() => setView(item.id)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </a>
              </li>
            );
          })}
        </ul>

        <div className="sidebar-profile">
          <div className="avatar">
            {currentUser.name ? currentUser.name[0] : 'U'}
          </div>
          <div className="avatar-info">
            <span className="avatar-name">{currentUser.name || 'Student'}</span>
            <span className="avatar-email">{currentUser.email || ''}</span>
          </div>
          <button
            onClick={handleSignOut}
            title="Sign Out"
            aria-label="Sign Out"
            style={{ 
              marginLeft: 'auto', 
              background: 'transparent', 
              border: 'none', 
              cursor: 'pointer',
              color: 'var(--slate-400)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Bottom Nav - Mobile Layout */}
      <nav className="mobile-nav">
        {navItems.map(item => {
          const Icon = item.icon;
          return (
            <a 
              key={item.id}
              className={`mobile-nav-item ${view === item.id ? 'active' : ''}`}
              onClick={() => setView(item.id)}
            >
              <Icon size={18} />
              <span>{item.label.split(' ')[0]}</span>
            </a>
          );
        })}
      </nav>

      {/* Main Content View Panel */}
      <main className="main-content">
        {errorBanner}
        {renderActiveView()}
      </main>

    </div>
  );
}
