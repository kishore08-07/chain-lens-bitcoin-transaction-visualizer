import React, { useRef, useState } from 'react';

export default function BlockUploadForm({ onAnalyze, loading }) {
    const blkRef = useRef();
    const revRef = useRef();
    const xorRef = useRef();
    const [files, setFiles] = useState({ blk: null, rev: null, xor: null });
    const [formError, setFormError] = useState(null);

    const handleFile = (key) => (e) => {
        const file = e.target.files?.[0];
        setFiles(prev => ({ ...prev, [key]: file || null }));
        setFormError(null);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setFormError(null);
        const blk = blkRef.current?.files[0];
        const rev = revRef.current?.files[0];
        const xor = xorRef.current?.files[0];

        if (!blk || !rev || !xor) {
            setFormError('Please select all three files: blk*.dat, rev*.dat, and xor.dat');
            return;
        }

        const fd = new FormData();
        fd.append('blk', blk);
        fd.append('rev', rev);
        fd.append('xor', xor);
        onAnalyze(fd);
    };

    const fileInfo = [
        {
            key: 'blk', ref: blkRef, label: 'Block Data File',
            hint: 'blk*.dat — raw block data from Bitcoin Core',
            icon: '🧱'
        },
        {
            key: 'rev', ref: revRef, label: 'Undo Data File',
            hint: 'rev*.dat — prevout/undo data for fee calculation',
            icon: '🔄'
        },
        {
            key: 'xor', ref: xorRef, label: 'XOR Key File',
            hint: 'xor.dat — obfuscation key used by Bitcoin Core',
            icon: '🔑'
        },
    ];

    return (
        <div className="card">
            <div className="card-title">
                <span className="ic">📦</span>
                Analyze Block
            </div>

            <p className="help-text">
                Upload Bitcoin Core data files to analyze an entire block.
                The analyzer will parse all transactions, verify the Merkle root,
                and compute fees using the undo data.
            </p>

            <form onSubmit={handleSubmit}>
                <div style={{ display: 'grid', gap: 12 }}>
                    {fileInfo.map(({ key, ref, label, hint, icon }) => (
                        <div key={key} className="form-group">
                            <label>{label}</label>
                            <div className={`file-zone ${files[key] ? 'has-file' : ''}`}>
                                <input
                                    type="file"
                                    ref={ref}
                                    accept=".dat,.dat.gz"
                                    onChange={handleFile(key)}
                                />
                                <div className="file-zone-label">
                                    {files[key] ? (
                                        <>
                                            <span className="zone-icon">✅</span>
                                            <span className="zone-name">{files[key].name}</span>
                                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                                {' '}({(files[key].size / 1024).toFixed(1)} KB)
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <span className="zone-icon">{icon}</span>
                                            <span>{hint}</span>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {formError && (
                    <div className="form-error" style={{ marginBottom: 12 }}>⚠️ {formError}</div>
                )}

                <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading}
                    style={{ marginTop: 8 }}
                >
                    {loading ? '⏳ Parsing Block…' : '📦 Analyze Block'}
                </button>
            </form>
        </div>
    );
}
