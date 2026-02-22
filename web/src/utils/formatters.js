/** Format satoshis to BTC string */
export function satsToBtc(sats) {
    if (sats == null) return '—';
    return (sats / 1e8).toFixed(8) + ' BTC';
}

/** Format satoshis with commas */
export function formatSats(sats) {
    if (sats == null) return '—';
    return Number(sats).toLocaleString() + ' sats';
}

/** Truncate hex for display */
export function truncHex(hex, chars = 8) {
    if (!hex) return '—';
    if (hex.length <= chars * 2 + 3) return hex;
    return hex.slice(0, chars) + '…' + hex.slice(-chars);
}

/** Script type to human-readable label */
export function scriptLabel(type) {
    const labels = {
        p2pkh: 'P2PKH (Legacy)',
        p2sh: 'P2SH (Script Hash)',
        'p2sh-p2wpkh': 'P2SH-P2WPKH (Nested SegWit)',
        'p2sh-p2wsh': 'P2SH-P2WSH (Nested SegWit)',
        p2wpkh: 'P2WPKH (Native SegWit)',
        p2wsh: 'P2WSH (Witness Script)',
        p2tr: 'P2TR (Taproot)',
        p2tr_keypath: 'P2TR Keypath (Taproot)',
        p2tr_scriptpath: 'P2TR Scriptpath (Taproot)',
        op_return: 'OP_RETURN (Data)',
        coinbase: 'Coinbase',
        unknown: 'Unknown',
    };
    return labels[type] || type || 'Unknown';
}

/** Script type short badge text */
export function scriptBadge(type) {
    const badges = {
        p2pkh: 'P2PKH', p2sh: 'P2SH', 'p2sh-p2wpkh': 'P2SH-P2WPKH',
        'p2sh-p2wsh': 'P2SH-P2WSH', p2wpkh: 'P2WPKH', p2wsh: 'P2WSH',
        p2tr: 'Taproot', p2tr_keypath: 'Taproot Key', p2tr_scriptpath: 'Taproot Script',
        op_return: 'OP_RETURN', coinbase: 'Coinbase', unknown: '???',
    };
    return badges[type] || type || '???';
}

/** Script type badge color class */
export function scriptColor(type) {
    if (!type) return 'badge-unknown';
    if (type.includes('p2tr')) return 'badge-taproot';
    if (type.includes('p2w')) return 'badge-segwit';
    if (type.includes('p2sh')) return 'badge-p2sh';
    if (type === 'p2pkh') return 'badge-legacy';
    if (type === 'op_return') return 'badge-opreturn';
    return 'badge-unknown';
}

/** Format fee rate */
export function formatFeeRate(rate) {
    if (rate == null) return '—';
    return Number(rate).toFixed(2) + ' sat/vB';
}

/** Format number with commas */
export function formatNum(n) {
    if (n == null) return '—';
    return Number(n).toLocaleString();
}

/** Locktime type label */
export function locktimeLabel(type) {
    const labels = { none: 'None', block_height: 'Block Height', unix_timestamp: 'Unix Timestamp' };
    return labels[type] || type;
}

/** Warning code to friendly text */
export function warningText(code) {
    const map = {
        HIGH_FEE: '⚠️ Unusually high fee detected',
        DUST_OUTPUT: '⚠️ Dust output (below 546 sats)',
        UNKNOWN_OUTPUT_SCRIPT: '⚠️ Unknown script type in outputs',
        RBF_SIGNALING: '🔄 This transaction signals Replace-By-Fee (can be replaced)',
    };
    return map[code] || `⚠️ ${code}`;
}
