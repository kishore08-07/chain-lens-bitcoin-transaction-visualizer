import React, { useState } from 'react';

const EXAMPLE_FIXTURE = {
    "network": "mainnet",
    "raw_tx": "02000000000101b8da397c93cfc28fb98eb0e78b23e7e5c45e86437cf39e04f8bf3a75b1d1ba0e0000000000fdffffff0240420f0000000000160014e8df018c7e28e9643d263b39e6166e6e81de7e3e44ffc3000000000016001468ce1082b87b36a56c40f47e7c46ce99e74a2a0f02473044022048bf597c1edf457d73bfda40b5c8072db6e03182f3b8a4b9d9dd3e94be3fcfdd02200b6e3c3e4e5b3f9147756efd8d8e79f1b6e47a73d6b0e57ce3e61e3f41d7a21e012102a1633cafcc01ebfb6d78e39f687a1f0995c62fc95f51ead10a02ee0be551b5dc00000000",
    "prevouts": [{
        "txid": "0ebad1b1753abff8049ef37c43865ec4e5e7238be7b08eb98fc2cf937c39dab8",
        "vout": 0,
        "value_sats": 13880000,
        "script_pubkey_hex": "0014e8df018c7e28e9643d263b39e6166e6e81de7e3e"
    }]
};

export default function TransactionForm({ onAnalyze, loading }) {
    const [inputMode, setInputMode] = useState('fixture');
    const [fixtureJson, setFixtureJson] = useState('');
    const [rawTx, setRawTx] = useState('');
    const [prevoutsJson, setPrevoutsJson] = useState('');
    const [formError, setFormError] = useState(null);

    const handleSubmit = (e) => {
        e.preventDefault();
        setFormError(null);

        if (inputMode === 'fixture') {
            const text = fixtureJson.trim();
            if (!text) {
                setFormError('Please paste a fixture JSON or load the example.');
                return;
            }
            try {
                const parsed = JSON.parse(text);
                if (!parsed.raw_tx) {
                    setFormError('Fixture JSON must contain a "raw_tx" field.');
                    return;
                }
                onAnalyze(parsed);
            } catch {
                setFormError('Invalid JSON — please check your syntax and try again.');
            }
        } else {
            const tx = rawTx.trim();
            if (!tx) {
                setFormError('Please enter a raw transaction hex string.');
                return;
            }
            if (!/^[0-9a-fA-F]+$/.test(tx)) {
                setFormError('Raw transaction must be a valid hex string (0-9, a-f only).');
                return;
            }
            try {
                const prevouts = prevoutsJson.trim() ? JSON.parse(prevoutsJson) : [];
                if (!Array.isArray(prevouts)) {
                    setFormError('Prevouts must be a JSON array.');
                    return;
                }
                onAnalyze({ raw_tx: tx, prevouts, network: 'mainnet' });
            } catch {
                setFormError('Invalid prevouts JSON — please check your syntax.');
            }
        }
    };

    const loadExample = () => {
        setInputMode('fixture');
        setFixtureJson(JSON.stringify(EXAMPLE_FIXTURE, null, 2));
        setFormError(null);
    };

    return (
        <div className="card">
            <div className="card-title">
                <span className="ic">🔍</span>
                Analyze Transaction
            </div>

            <div className="sub-tabs">
                <button
                    className={`sub-tab ${inputMode === 'fixture' ? 'active' : ''}`}
                    onClick={() => { setInputMode('fixture'); setFormError(null); }}
                >
                    📋 Paste Fixture JSON
                </button>
                <button
                    className={`sub-tab ${inputMode === 'raw' ? 'active' : ''}`}
                    onClick={() => { setInputMode('raw'); setFormError(null); }}
                >
                    🔤 Raw Tx + Prevouts
                </button>
            </div>

            <form onSubmit={handleSubmit}>
                {inputMode === 'fixture' ? (
                    <div className="form-group">
                        <label>Transaction Fixture JSON</label>
                        <textarea
                            placeholder='{"network":"mainnet","raw_tx":"0200...","prevouts":[{"txid":"...","vout":0,"value_sats":...,"script_pubkey_hex":"..."}]}'
                            value={fixtureJson}
                            onChange={(e) => { setFixtureJson(e.target.value); setFormError(null); }}
                            spellCheck={false}
                        />
                    </div>
                ) : (
                    <>
                        <div className="form-group">
                            <label>Raw Transaction Hex</label>
                            <textarea
                                placeholder="0200000001..."
                                value={rawTx}
                                onChange={(e) => { setRawTx(e.target.value); setFormError(null); }}
                                style={{ minHeight: 90 }}
                                spellCheck={false}
                            />
                        </div>
                        <div className="form-group">
                            <label>Prevouts JSON Array</label>
                            <textarea
                                placeholder='[{"txid":"...","vout":0,"value_sats":...,"script_pubkey_hex":"..."}]'
                                value={prevoutsJson}
                                onChange={(e) => { setPrevoutsJson(e.target.value); setFormError(null); }}
                                spellCheck={false}
                            />
                        </div>
                    </>
                )}

                {formError && (
                    <div className="form-error">⚠️ {formError}</div>
                )}

                <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                    <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? '⏳ Analyzing…' : '🔍 Analyze Transaction'}
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={loadExample}>
                        📂 Load Example
                    </button>
                </div>
            </form>
        </div>
    );
}
