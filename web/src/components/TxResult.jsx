import React, { useState } from 'react';
import { formatSats, formatFeeRate, formatNum, truncHex, scriptBadge, scriptColor, locktimeLabel, warningText, satsToBtc } from '../utils/formatters';

/* ---- Reusable sub-components ---- */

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

/* ---- Main Component ---- */

export default function TxResult({ data: d }) {
    const [showTech, setShowTech] = useState(false);
    const outputTypes = (d.vout || []).map(v => v.script_type);

    return (
        <div>
            {/* ===== Warnings (top, prominent) ===== */}
            {d.warnings?.length > 0 && (
                <div className="warnings">
                    {d.warnings.map((w, i) => {
                        const cls = w.code === 'HIGH_FEE' ? 'warn-danger'
                            : w.code === 'RBF_SIGNALING' ? 'warn-info'
                                : w.code === 'DUST_OUTPUT' ? 'warn-caution'
                                    : 'warn-caution';
                        return <div key={i} className={`warn-item ${cls}`}>{warningText(w.code)}</div>;
                    })}
                </div>
            )}

            {/* ===== STORY: What Happened? ===== */}
            <div className="story-section story-happened">
                <h3>📖 What happened?</h3>
                <p>
                    A Bitcoin transaction moved value from <strong>{d.vin?.length || 0} input{d.vin?.length !== 1 ? 's' : ''}</strong> to{' '}
                    <strong>{d.vout?.length || 0} output{d.vout?.length !== 1 ? 's' : ''}</strong>.
                    {d.segwit
                        ? ' This is a SegWit transaction — it separates witness data (signatures) from the core transaction, unlocking a fee discount.'
                        : ' This is a legacy transaction — no witness discount applies, so it pays full weight for signatures.'}
                    {' '}Transaction version {d.version}{d.version === 2 ? ' (enables BIP68 relative timelocks)' : ''}.
                </p>
            </div>

            {/* ===== STORY: Who paid whom? ===== */}
            <div className="story-section story-who">
                <h3>👥 Who paid whom?</h3>
                <p>
                    The sender spent <strong>{formatSats(d.total_input_sats)}</strong> ({satsToBtc(d.total_input_sats)}) from
                    {' '}{d.vin?.length === 1 ? 'a single UTXO' : `${d.vin?.length} UTXOs`}.
                    {d.vout?.length === 1
                        ? ' All funds (minus the miner fee) went to one recipient.'
                        : ` The value was split across ${d.vout?.length} outputs — typically one payment and one change output returned to the sender.`}
                    {outputTypes.includes('op_return') && ' One output carries embedded data (OP_RETURN) — it holds no spendable value and is used for storing information on-chain.'}
                </p>
            </div>

            {/* ===== STORY: What did it cost? ===== */}
            <div className="story-section story-cost">
                <h3>💰 What did it cost?</h3>
                <p>
                    The miner fee is <strong>{formatSats(d.fee_sats)}</strong> ({satsToBtc(d.fee_sats)}) at a rate of{' '}
                    <strong>{formatFeeRate(d.fee_rate_sat_vb)}</strong>.
                    {d.fee_sats > 1000000
                        ? ' ⚠️ This is an unusually high fee — possibly an overpayment!'
                        : d.fee_rate_sat_vb > 100
                            ? ' This is a relatively high rate — the sender prioritized fast confirmation.'
                            : ' This is a reasonable fee for a typical transaction.'}{' '}
                    The transaction is <strong>{formatNum(d.size_bytes)} bytes</strong> serialized, but only <strong>{formatNum(d.vbytes)} virtual bytes</strong> for fee purposes (weight: <strong>{formatNum(d.weight)} WU</strong>).
                    {d.segwit_savings && d.segwit_savings.savings_pct > 0 &&
                        ` SegWit saves ${d.segwit_savings.savings_pct}% compared to a hypothetical legacy transaction.`}
                </p>
            </div>

            {/* ===== STORY: Is anything risky? ===== */}
            <div className="story-section story-risk">
                <h3>🔍 Is anything risky?</h3>
                <p>
                    {d.rbf_signaling
                        ? '🔄 This transaction signals Replace-By-Fee (RBF) — the sender can broadcast a replacement with a higher fee before this confirms. Recipients should wait for confirmation.'
                        : 'This transaction does NOT signal RBF — once broadcast, it cannot be easily replaced.'}
                    {d.locktime_type !== 'none' && ` ⏰ Absolute timelock: ${locktimeLabel(d.locktime_type)} ${formatNum(d.locktime_value)} — the transaction cannot be included in a block before this constraint is met.`}
                    {(d.vin || []).some(v => v.relative_timelock?.enabled) && ' 🔒 Some inputs have relative timelocks (BIP68) — they require a minimum number of blocks or time since their UTXO was created.'}
                    {(d.warnings || []).some(w => w.code === 'DUST_OUTPUT') && ' ⚠️ Contains dust outputs (below 546 sats) — these are uneconomical to spend since the fee to claim them would exceed their value.'}
                    {(d.warnings || []).some(w => w.code === 'UNKNOWN_OUTPUT_SCRIPT') && ' ⚠️ Contains unknown script types — these outputs may be unspendable by standard wallets.'}
                    {!(d.warnings?.length) && !d.rbf_signaling && d.locktime_type === 'none' && ' ✅ No warnings or risks detected — this looks like a standard transaction.'}
                </p>
            </div>

            {/* ===== Summary Stats ===== */}
            <div className="card">
                <div className="card-title">
                    <span className="ic">📊</span>
                    <Tip text="Key metrics computed from the raw transaction bytes and prevout data.">Transaction Summary</Tip>
                </div>
                <div className="stats-grid">
                    <Stat label="TXID" value={truncHex(d.txid, 8)} tip="Unique transaction identifier — double-SHA256 hash of the non-witness serialization." />
                    <Stat label="Fee" value={formatSats(d.fee_sats)} color="orange" tip="The difference between total inputs and total outputs. Miners collect this as incentive to include the transaction." />
                    <Stat label="Fee Rate" value={formatFeeRate(d.fee_rate_sat_vb)} tip="Fee per virtual byte. Miners prioritize transactions with higher fee rates in each block." />
                    <Stat label="Size" value={`${formatNum(d.size_bytes)} B`} tip="Total serialized size including witness data (signatures)." />
                    <Stat label="Weight" value={`${formatNum(d.weight)} WU`} color="blue" tip="BIP141 weight: non-witness data counts 4×, witness data counts 1×." />
                    <Stat label="vBytes" value={`${formatNum(d.vbytes)} vB`} tip="Virtual bytes = ceil(weight / 4). Fee rate is calculated using this." />
                    <Stat label="SegWit" value={d.segwit ? '✅ Yes' : '❌ No'} color={d.segwit ? 'green' : ''} tip="SegWit separates signatures into witness data, giving them a 75% weight discount." />
                    <Stat label="RBF" value={d.rbf_signaling ? '🔄 Yes' : 'No'} tip="Replace-By-Fee: if any input sequence < 0xFFFFFFFE, the tx can be replaced before confirmation." />
                    <Stat label="Locktime" value={`${locktimeLabel(d.locktime_type)}${d.locktime_value ? ': ' + formatNum(d.locktime_value) : ''}`} tip="Absolute timelock: < 500M = block height, ≥ 500M = Unix timestamp. 0 = no lock." />
                    <Stat label="Version" value={d.version} tip="Transaction version. Version 2 enables BIP68 relative timelocks via sequence numbers." />
                </div>
            </div>

            {/* ===== Value Flow Diagram ===== */}
            <div className="card">
                <div className="card-title">
                    <span className="ic">💸</span>
                    <Tip text="Bitcoin value flows from inputs (previously received coins being spent) to outputs (new coins created). The gap between total inputs and outputs is the miner fee.">Value Flow Diagram</Tip>
                </div>
                <div className="flow-wrap">
                    {/* Inputs */}
                    <div className="flow-col">
                        <h4>
                            <Tip text="Inputs reference previously unspent outputs (UTXOs). Spending them requires proving ownership with a signature.">⬅ Inputs ({d.vin?.length})</Tip>
                        </h4>
                        {d.vin?.map((inp, i) => (
                            <div className="flow-entry" key={i}>
                                <div className="flow-row">
                                    <span className="flow-val">{formatSats(inp.prevout?.value_sats)}</span>
                                    <span className={`badge ${scriptColor(inp.script_type)}`}>{scriptBadge(inp.script_type)}</span>
                                </div>
                                <div className="flow-addr">{inp.address || truncHex(inp.txid, 8) + ':' + inp.vout}</div>
                                {inp.relative_timelock?.enabled && (
                                    <div className="flow-lock">
                                        🔒 Relative lock: {inp.relative_timelock.value} {inp.relative_timelock.type}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Arrow */}
                    <div className="flow-arrows">
                        <div className="flow-arrow-icon">→</div>
                    </div>

                    {/* Outputs */}
                    <div className="flow-col">
                        <h4>
                            <Tip text="Outputs create new UTXOs. Each has a locking script that defines who can spend the coins and how much Bitcoin it holds.">Outputs ({d.vout?.length}) ➡</Tip>
                        </h4>
                        {d.vout?.map((out, i) => (
                            <div className="flow-entry" key={i}>
                                <div className="flow-row">
                                    <span className="flow-val">{formatSats(out.value_sats)}</span>
                                    <span className={`badge ${scriptColor(out.script_type)}`}>{scriptBadge(out.script_type)}</span>
                                </div>
                                <div className="flow-addr">
                                    {out.script_type === 'op_return'
                                        ? `📝 ${out.op_return_data_utf8 || (out.op_return_data_hex ? truncHex(out.op_return_data_hex, 16) : '(empty data)')}`
                                        : (out.address || 'Unknown address')}
                                </div>
                            </div>
                        ))}
                        {/* Fee as missing slice */}
                        <div className="fee-card">
                            <div className="fee-lbl">⛏ Miner Fee (inputs − outputs)</div>
                            <div className="fee-val">{formatSats(d.fee_sats)}</div>
                            <div className="fee-sub">{formatFeeRate(d.fee_rate_sat_vb)}</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ===== SegWit Savings ===== */}
            {d.segwit_savings && (
                <div className="card">
                    <div className="card-title">
                        <span className="ic">📉</span>
                        <Tip text="SegWit gives witness data (signatures) a 75% weight discount. This compares the actual weight to the hypothetical weight if the transaction were legacy format.">SegWit Discount Analysis</Tip>
                    </div>
                    <p className="savings-desc">
                        SegWit separates witness data (signatures) from the transaction, giving it a reduced weight.
                        {d.segwit_savings.savings_pct > 0
                            ? <> This transaction saves <strong>{d.segwit_savings.savings_pct}%</strong> weight compared to legacy format — that means lower fees for the same transaction.</>
                            : <> The savings percentage is <strong>{d.segwit_savings.savings_pct}%</strong>.</>}
                    </p>
                    <div className="savings-bar">
                        {d.segwit_savings.savings_pct > 0 ? (
                            <>
                                <div className="savings-actual" style={{ width: `${Math.max(25, 100 - d.segwit_savings.savings_pct)}%` }}>
                                    Actual: {formatNum(d.segwit_savings.weight_actual)} WU
                                </div>
                                <div className="savings-gap" style={{ width: `${Math.max(15, d.segwit_savings.savings_pct)}%` }}>
                                    −{d.segwit_savings.savings_pct}%
                                </div>
                            </>
                        ) : (
                            <div className="savings-actual" style={{ width: '100%' }}>
                                Weight: {formatNum(d.segwit_savings.weight_actual)} WU
                            </div>
                        )}
                    </div>
                    <div className="stats-grid">
                        <Stat label="Witness Bytes" value={formatNum(d.segwit_savings.witness_bytes)} color="blue" tip="Bytes of witness data (signatures, scripts). These get a 75% weight discount under SegWit rules." />
                        <Stat label="Non-Witness" value={formatNum(d.segwit_savings.non_witness_bytes)} tip="Bytes of non-witness data (version, inputs, outputs, locktime). These count at full 4× weight." />
                        <Stat label="Total Bytes" value={`${formatNum(d.segwit_savings.total_bytes)} B`} tip="Total serialized size of the transaction on the wire." />
                        <Stat label="Actual Weight" value={`${formatNum(d.segwit_savings.weight_actual)} WU`} color="green" tip="Actual weight with SegWit discount applied." />
                        <Stat label="Legacy Weight" value={`${formatNum(d.segwit_savings.weight_if_legacy)} WU`} color="red" tip="Hypothetical weight if all bytes counted at full 4× weight (no SegWit discount)." />
                        <Stat label="Savings" value={`${d.segwit_savings.savings_pct}%`} color="green" tip="Percentage weight reduction thanks to the SegWit witness discount." />
                    </div>
                </div>
            )}

            {/* ===== Technical Details ===== */}
            <div className="card">
                <button className="tech-toggle" onClick={() => setShowTech(!showTech)}>
                    <span className={`chevron ${showTech ? 'open' : ''}`}>▶</span>
                    {showTech ? 'Hide' : 'Show'} Technical Details
                </button>
                {showTech && (
                    <div className="tech-panel">
                        <div className="t-row"><span className="t-k">TXID</span><span className="t-v">{d.txid}</span></div>
                        {d.wtxid && <div className="t-row"><span className="t-k">WTXID</span><span className="t-v">{d.wtxid}</span></div>}
                        <div className="t-row"><span className="t-k">Network</span><span className="t-v">{d.network}</span></div>
                        <div className="t-row"><span className="t-k">Version</span><span className="t-v">{d.version}</span></div>
                        <div className="t-row"><span className="t-k">Locktime</span><span className="t-v">{d.locktime} ({d.locktime_type})</span></div>

                        <div className="t-section">Inputs ({d.vin?.length})</div>
                        {d.vin?.map((inp, i) => (
                            <div className="t-indent" key={i}>
                                <div className="t-row"><span className="t-k">#{i} prevout</span><span className="t-v">{inp.txid}:{inp.vout}</span></div>
                                <div className="t-row"><span className="t-k">value</span><span className="t-v">{formatSats(inp.prevout?.value_sats)}</span></div>
                                <div className="t-row"><span className="t-k">scriptSig</span><span className="t-v">{inp.script_sig_hex || '(empty)'}</span></div>
                                {inp.script_asm && <div className="t-row"><span className="t-k">ASM</span><span className="t-v">{inp.script_asm}</span></div>}
                                <div className="t-row"><span className="t-k">sequence</span><span className="t-v">0x{inp.sequence?.toString(16).padStart(8, '0').toUpperCase()}</span></div>
                                <div className="t-row"><span className="t-k">type</span><span className="t-v">{inp.script_type}</span></div>
                                {inp.address && <div className="t-row"><span className="t-k">address</span><span className="t-v">{inp.address}</span></div>}
                                {inp.witness?.length > 0 && (
                                    <>
                                        <div className="t-row"><span className="t-k">witness</span><span className="t-v">[{inp.witness.length} items]</span></div>
                                        {inp.witness.map((w, wi) => (
                                            <div className="t-row" key={wi}><span className="t-k"> [{wi}]</span><span className="t-v">{w || '(empty)'}</span></div>
                                        ))}
                                    </>
                                )}
                                {inp.witness_script_asm && (
                                    <div className="t-row"><span className="t-k">witnessScript</span><span className="t-v">{inp.witness_script_asm}</span></div>
                                )}
                                {inp.relative_timelock && (
                                    <div className="t-row"><span className="t-k">rel. timelock</span><span className="t-v">
                                        {inp.relative_timelock.enabled
                                            ? `${inp.relative_timelock.type}: ${inp.relative_timelock.value}`
                                            : 'disabled'}
                                    </span></div>
                                )}
                            </div>
                        ))}

                        <div className="t-section">Outputs ({d.vout?.length})</div>
                        {d.vout?.map((out, i) => (
                            <div className="t-indent" key={i}>
                                <div className="t-row"><span className="t-k">#{out.n} value</span><span className="t-v">{formatSats(out.value_sats)}</span></div>
                                <div className="t-row"><span className="t-k">scriptPubKey</span><span className="t-v">{out.script_pubkey_hex}</span></div>
                                <div className="t-row"><span className="t-k">ASM</span><span className="t-v">{out.script_asm}</span></div>
                                <div className="t-row"><span className="t-k">type</span><span className="t-v">{out.script_type}</span></div>
                                {out.address && <div className="t-row"><span className="t-k">address</span><span className="t-v">{out.address}</span></div>}
                                {out.op_return_data_hex != null && <div className="t-row"><span className="t-k">OP_RETURN hex</span><span className="t-v">{out.op_return_data_hex || '(empty)'}</span></div>}
                                {out.op_return_data_utf8 != null && <div className="t-row"><span className="t-k">OP_RETURN utf8</span><span className="t-v">{out.op_return_data_utf8}</span></div>}
                                {out.op_return_protocol && <div className="t-row"><span className="t-k">Protocol</span><span className="t-v">{out.op_return_protocol}</span></div>}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
