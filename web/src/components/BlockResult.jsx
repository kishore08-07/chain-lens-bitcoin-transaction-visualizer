import React, { useState } from 'react';
import { formatSats, formatFeeRate, formatNum, truncHex, scriptBadge, scriptColor } from '../utils/formatters';
import TxResult from './TxResult';

function Tip({ text, children }) {
    return (
        <span className="tip">
            {children}
            <span className="tip-dot">?</span>
            <span className="tip-text">{text}</span>
        </span>
    );
}

function Stat({ label, value, color, tip }) {
    return (
        <div className="stat-box">
            <div className="stat-lbl">
                {tip ? <Tip text={tip}>{label}</Tip> : label}
            </div>
            <div className={`stat-val ${color || ''}`}>{value}</div>
        </div>
    );
}

export default function BlockResult({ data }) {
    const blocks = data.blocks || [];
    if (!blocks.length) {
        return (
            <div className="err-box">
                <h3>❌ No blocks parsed</h3>
                <p>The block file did not contain any parseable blocks.</p>
            </div>
        );
    }
    return blocks.map((block, bi) => (
        <BlockView key={bi} block={block} idx={bi} total={blocks.length} />
    ));
}

function BlockView({ block, idx, total }) {
    const [expanded, setExpanded] = useState(null);
    const hdr = block.block_header || {};
    const stats = block.block_stats || {};
    const cb = block.coinbase || {};

    if (!block.ok) {
        return (
            <div className="err-box">
                <h3>❌ Block {idx + 1} Error</h3>
                <p><code>{block.error?.code}</code> — {block.error?.message}</p>
            </div>
        );
    }

    return (
        <div className="block-overview">
            {/* ===== Narrative ===== */}
            <div className="story-section story-happened">
                <h3>📦 Block Overview {total > 1 ? `(${idx + 1}/${total})` : ''}</h3>
                <p>
                    This block at height <strong>{cb.bip34_height != null ? formatNum(cb.bip34_height) : '?'}</strong> contains{' '}
                    <strong>{formatNum(block.tx_count)}</strong> transactions.
                    Miners earned <strong>{formatSats(stats.total_fees_sats)}</strong> in transaction fees
                    at an average rate of <strong>{formatFeeRate(stats.avg_fee_rate_sat_vb)}</strong>.
                    The total block weight is <strong>{formatNum(stats.total_weight)} WU</strong>.
                    The computed Merkle root is <strong>{hdr.merkle_root_valid ? '✅ valid' : '❌ invalid'}</strong> — {
                        hdr.merkle_root_valid
                            ? 'all transactions are correctly committed in the block header.'
                            : 'the block header does not match the transaction set!'
                    }
                </p>
            </div>

            {/* ===== Block Header Stats ===== */}
            <div className="card">
                <div className="card-title">
                    <span className="ic">🧱</span>
                    <Tip text="The 80-byte block header contains the essential metadata: previous block hash, Merkle root, timestamp, difficulty target (bits), and nonce.">Block Header</Tip>
                </div>
                <div className="stats-grid">
                    <Stat label="Block Hash" value={truncHex(hdr.block_hash, 8)} tip="The hash of this block's 80-byte header — the block's unique identifier." />
                    <Stat label="Height" value={formatNum(cb.bip34_height)} color="orange" tip="Block height extracted from the coinbase transaction (BIP34)." />
                    <Stat label="Transactions" value={formatNum(block.tx_count)} color="blue" tip="Total number of transactions in this block, including the coinbase." />
                    <Stat label="Total Fees" value={formatSats(stats.total_fees_sats)} color="orange" tip="Sum of all transaction fees (inputs minus outputs) across all non-coinbase transactions." />
                    <Stat label="Avg Fee Rate" value={formatFeeRate(stats.avg_fee_rate_sat_vb)} tip="Average fee rate across all block transactions." />
                    <Stat label="Total Weight" value={`${formatNum(stats.total_weight)} WU`} tip="Sum of all transaction weights in this block." />
                    <Stat
                        label="Timestamp"
                        value={hdr.timestamp ? new Date(hdr.timestamp * 1000).toISOString().replace('T', ' ').slice(0, 19) + ' UTC' : '?'}
                        tip="Block timestamp set by the miner. Must be greater than the median of the last 11 blocks."
                    />
                    <Stat label="Merkle Root" value={hdr.merkle_root_valid ? '✅ Valid' : '❌ Invalid'} color={hdr.merkle_root_valid ? 'green' : 'red'} tip="Whether the computed Merkle root matches the one in the block header." />
                    <Stat label="Version" value={hdr.version} tip="Block version — used for signaling soft fork support." />
                    <Stat label="Nonce" value={formatNum(hdr.nonce)} tip="The nonce value that the miner iterated to find a valid block hash." />
                </div>
            </div>

            {/* ===== Script Type Distribution ===== */}
            {stats.script_type_summary && (
                <div className="card">
                    <div className="card-title">
                        <span className="ic">📊</span>
                        <Tip text="Distribution of output script types across all transactions in this block. Shows the mix of address formats used.">Script Type Distribution</Tip>
                    </div>
                    <div className="stats-grid">
                        {Object.entries(stats.script_type_summary)
                            .sort(([, a], [, b]) => b - a)
                            .map(([type, count]) => (
                                <div key={type} className="stat-box">
                                    <div className="stat-lbl">
                                        <span className={`badge ${scriptColor(type)}`}>{scriptBadge(type)}</span>
                                    </div>
                                    <div className="stat-val">{formatNum(count)}</div>
                                </div>
                            ))}
                    </div>
                </div>
            )}

            {/* ===== Coinbase ===== */}
            <div className="card">
                <div className="card-title">
                    <span className="ic">⛏</span>
                    <Tip text="The coinbase is a special transaction created by the miner. It has no real inputs — instead, it creates new Bitcoin as the block reward plus collected transaction fees.">Coinbase Transaction</Tip>
                </div>
                <div className="stats-grid">
                    <Stat label="Block Reward + Fees" value={formatSats(cb.total_output_sats)} color="green" tip="Total value of all coinbase outputs — the block subsidy plus all transaction fees." />
                    <Stat label="BIP34 Height" value={formatNum(cb.bip34_height)} tip="Block height encoded in the coinbase scriptSig as required by BIP34." />
                    <Stat label="Coinbase Script" value={truncHex(cb.coinbase_script_hex, 10)} tip="The raw coinbase scriptSig — often contains miner identification text." />
                </div>
            </div>

            {/* ===== Transaction List ===== */}
            <div className="card">
                <div className="card-title">
                    <span className="ic">📑</span>
                    Transactions ({formatNum(block.tx_count)})
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 12 }}>
                    Click any transaction to expand its full analysis with value flow and narrative explanation.
                </p>
                {block.transactions?.slice(0, 100).map((tx, ti) => (
                    <div className="tx-row" key={ti}>
                        <div className="tx-row-head" onClick={() => setExpanded(expanded === ti ? null : ti)}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                                <span className="tx-row-num">#{ti}</span>
                                <span className="tx-row-id">{truncHex(tx.txid, 10)}</span>
                                {ti === 0 && <span className="badge badge-coinbase">Coinbase</span>}
                            </div>
                            <div className="tx-row-meta">
                                <span>{tx.vin?.length || 0} in → {tx.vout?.length || 0} out</span>
                                {tx.fee_sats > 0 && <span style={{ color: 'var(--orange)' }}>{formatSats(tx.fee_sats)}</span>}
                                <span className={`tx-row-chevron ${expanded === ti ? 'open' : ''}`}>▶</span>
                            </div>
                        </div>
                        {expanded === ti && (
                            <div className="tx-row-body">
                                <TxResult data={tx} />
                            </div>
                        )}
                    </div>
                ))}
                {(block.transactions?.length || 0) > 100 && (
                    <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', padding: 14 }}>
                        Showing first 100 of {formatNum(block.tx_count)} transactions
                    </p>
                )}
            </div>
        </div>
    );
}
