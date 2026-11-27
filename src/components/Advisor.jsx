import React, { useState } from 'react';
import { Sparkles, Send } from 'lucide-react';
import { askAdvisor } from '../lib/advisor';

export default function Advisor() {
  const [question, setQuestion] = useState('');
  const [advice, setAdvice] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAsk = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      setAdvice(await askAdvisor(question));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ marginBottom: '2rem' }}>
      <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
        <Sparkles size={18} /> AI Money Advisor
      </h3>
      <p style={{ color: 'var(--slate-600)', fontSize: '0.85rem', marginBottom: '1rem' }}>
        Gets budgeting advice from a private summary of your budgets and recent spending. Your name and email are never shared.
      </p>

      <form onSubmit={handleAsk} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <input
          className="form-input"
          style={{ flex: '1 1 14rem' }}
          type="text"
          maxLength={300}
          placeholder="Optional: ask something, e.g. “Where can I cut back?”"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={loading}
        />
        <button type="submit" className="btn btn-primary" disabled={loading}>
          <Send size={16} /> {loading ? 'Thinking…' : advice ? 'Ask again' : 'Get advice'}
        </button>
      </form>

      {loading && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '1rem', color: 'var(--slate-600)' }}>
          <div className="spinner" style={{ width: '1.25rem', height: '1.25rem' }} />
          <span>Reviewing your budget…</span>
        </div>
      )}

      {error && !loading && (
        <div className="app-error" role="alert" style={{ marginTop: '1rem', marginBottom: 0 }}>
          <span>{error}</span>
        </div>
      )}

      {advice && !loading && !error && (
        <div style={{ marginTop: '1rem', whiteSpace: 'pre-wrap', lineHeight: 1.6, fontSize: '0.95rem' }}>
          {advice}
        </div>
      )}
    </div>
  );
}
