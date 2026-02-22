import React, { useState } from 'react';
import TransactionForm from './components/TransactionForm';
import BlockUploadForm from './components/BlockUploadForm';
import TxResult from './components/TxResult';
import BlockResult from './components/BlockResult';

function BitcoinLogo() {
    return (
        <svg width="44" height="44" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="btcGrad" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#F7931A" />
                    <stop offset="50%" stopColor="#FFB84D" />
                    <stop offset="100%" stopColor="#F7931A" />
                </linearGradient>
                <filter id="glow">
                    <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                    <feMerge>
                        <feMergeNode in="coloredBlur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
            </defs>
            <circle cx="50" cy="50" r="46" fill="url(#btcGrad)" filter="url(#glow)" />
            <path d="M65.5 42.3c1.2-7.8-4.8-12-12.9-14.8l2.6-10.6-6.4-1.6-2.6 10.3c-1.7-.4-3.4-.8-5.1-1.2l2.6-10.4-6.4-1.6-2.6 10.6c-1.4-.3-2.8-.6-4.1-1l-8.8-2.2-1.7 6.8s4.8 1.1 4.7 1.2c2.6.6 3.1 2.4 3 3.7l-3 12.2c.2 0 .4.1.7.2l-.7-.2-4.2 17c-.3.8-1.1 2-3 1.5.1.1-4.7-1.2-4.7-1.2l-3.2 7.3 8.3 2.1c1.5.4 3.1.8 4.6 1.2l-2.7 10.7 6.4 1.6 2.6-10.6c1.7.5 3.4.9 5 1.3l-2.6 10.5 6.4 1.6 2.7-10.7c10.9 2.1 19.1 1.2 22.5-8.6 2.8-7.9-.1-12.5-5.8-15.4 4.1-1 7.2-3.7 8-9.3zm-14.4 20.2c-2 7.9-15.3 3.6-19.6 2.5l3.5-14c4.3 1.1 18.2 3.2 16.1 11.5zm2-20.3c-1.8 7.2-12.9 3.5-16.5 2.6l3.2-12.7c3.6.9 15.2 2.6 13.3 10.1z"
                fill="white" fillOpacity="0.95" />
        </svg>
    );
}

export default function App() {
    const [mode, setMode] = useState('transaction');
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleTxAnalyze = async (fixture) => {
        setLoading(true);
        setError(null);
        setResult(null);
        try {
            const res = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(fixture),
            });
            const data = await res.json();
            if (data.ok) {
                setResult({ type: 'tx', data });
            } else {
                setError(data.error || { code: 'UNKNOWN', message: 'Analysis failed' });
            }
        } catch (e) {
            setError({ code: 'NETWORK', message: e.message });
        } finally {
            setLoading(false);
        }
    };

    const handleBlockAnalyze = async (formData) => {
        setLoading(true);
        setError(null);
        setResult(null);
        try {
            const res = await fetch('/api/analyze-block', { method: 'POST', body: formData });
            const data = await res.json();
            if (data.ok) {
                setResult({ type: 'block', data });
            } else {
                setError(data.error || { code: 'UNKNOWN', message: 'Block analysis failed' });
            }
        } catch (e) {
            setError({ code: 'NETWORK', message: e.message });
        } finally {
            setLoading(false);
        }
    };

    const switchMode = (m) => {
        setMode(m);
        setResult(null);
        setError(null);
    };

    return (
        <div className="app">
            {/* ===== Header ===== */}
            <header className="header">
                <div className="logo">
                    <div className="logo-icon"><BitcoinLogo /></div>
                    <h1>Chain Lens</h1>
                </div>
                <p className="tagline">Bitcoin Transaction & Block Protocol Analyzer</p>
                <div className="header-divider" />
            </header>

            {/* ===== Mode Tabs ===== */}
            <div className="mode-tabs">
                <button
                    className={`mode-tab ${mode === 'transaction' ? 'active' : ''}`}
                    onClick={() => switchMode('transaction')}
                >
                    <span className="tab-icon">📄</span> Transaction Analysis
                </button>
                <button
                    className={`mode-tab ${mode === 'block' ? 'active' : ''}`}
                    onClick={() => switchMode('block')}
                >
                    <span className="tab-icon">📦</span> Block Analysis
                </button>
            </div>

            {/* ===== Input Forms ===== */}
            {mode === 'transaction' ? (
                <TransactionForm onAnalyze={handleTxAnalyze} loading={loading} />
            ) : (
                <BlockUploadForm onAnalyze={handleBlockAnalyze} loading={loading} />
            )}

            {/* ===== Loading ===== */}
            {loading && (
                <div className="loading">
                    <div className="spinner" />
                    <p className="loading-text">
                        {mode === 'block' ? 'Mining through block data…' : 'Decoding transaction…'}
                    </p>
                    <p className="loading-sub">Running protocol analysis via CLI engine</p>
                </div>
            )}

            {/* ===== Error ===== */}
            {error && (
                <div className="err-box">
                    <h3>❌ Analysis Error</h3>
                    <p>
                        <code>{error.code}</code> — {error.message}
                    </p>
                </div>
            )}

            {/* ===== Results ===== */}
            {result?.type === 'tx' && (
                <div className="result-container">
                    <TxResult data={result.data} />
                </div>
            )}
            {result?.type === 'block' && (
                <div className="result-container">
                    <BlockResult data={result.data} />
                </div>
            )}

            {/* ===== Footer ===== */}
            <footer className="footer">
                <div className="footer-text">
                    <span>Chain Lens — Summer of Bitcoin 2026</span>
                    <span className="footer-badge">
                        <span className="dot" />
                        Fully Offline
                    </span>
                    <span className="footer-badge">
                        Powered by CLI Engine
                    </span>
                </div>
            </footer>
        </div>
    );
}
