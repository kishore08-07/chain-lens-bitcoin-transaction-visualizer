"""
Bitcoin Transaction & Block Analyzer CLI

Usage:
    python run_cli.py <fixture.json>                      # Transaction mode
    python run_cli.py --block <blk.dat> <rev.dat> <xor.dat>  # Block mode
"""

import sys
import json
import os

# Import core parsers
from core.tx_parser import parse_transaction
from core.block_parser import parse_blocks_from_file
from core.undo_parser import parse_undo_file


def main():
    # Ensure output directory exists
    os.makedirs('out', exist_ok=True)
    
    # Parse command-line arguments
    if len(sys.argv) < 2:
        error_exit("INVALID_ARGS", "Usage: run_cli.py <fixture.json> or run_cli.py --block <blk.dat> <rev.dat> <xor.dat>")
    
    if sys.argv[1] == '--block':
        # Block mode
        if len(sys.argv) < 5:
            error_exit("INVALID_ARGS", "Block mode requires: --block <blk.dat> <rev.dat> <xor.dat>")
        
        blk_file = sys.argv[2]
        rev_file = sys.argv[3]
        xor_file = sys.argv[4]
        
        # Verify files exist
        for fpath in [blk_file, rev_file, xor_file]:
            if not os.path.isfile(fpath):
                error_exit("FILE_NOT_FOUND", f"File not found: {fpath}")
        
        # Run block mode
        run_block_mode(blk_file, rev_file, xor_file)
    
    else:
        # Transaction mode
        fixture_file = sys.argv[1]
        
        if not os.path.isfile(fixture_file):
            error_exit("FILE_NOT_FOUND", f"Fixture file not found: {fixture_file}")
        
        # Run transaction mode
        run_transaction_mode(fixture_file)


def validate_fixture(fixture):
    """
    Validate fixture JSON structure before passing to parser.
    
    Raises ValueError on invalid fixture fields.
    """
    # Check required fields
    if 'raw_tx' not in fixture or not fixture['raw_tx']:
        raise ValueError("Fixture missing 'raw_tx' field")
    
    raw_tx = fixture['raw_tx']
    
    # Validate raw_tx is valid hex
    try:
        bytes.fromhex(raw_tx)
    except ValueError:
        raise ValueError(f"Invalid hex in 'raw_tx' field")
    
    # Validate raw_tx minimum length (version + input_count + output_count + locktime = at least 10 bytes)
    if len(raw_tx) < 20:  # 10 bytes = 20 hex chars minimum
        raise ValueError(f"raw_tx too short ({len(raw_tx) // 2} bytes)")
    
    # Validate network
    network = fixture.get('network', 'mainnet')
    if network not in ('mainnet', 'testnet', 'signet', 'regtest'):
        raise ValueError(f"Invalid network: {network}")
    
    # Validate prevouts structure
    prevouts = fixture.get('prevouts', [])
    if not isinstance(prevouts, list):
        raise ValueError("'prevouts' must be a list")
    
    for i, p in enumerate(prevouts):
        if not isinstance(p, dict):
            raise ValueError(f"prevouts[{i}] must be a dict")
        for required_key in ('txid', 'vout', 'value_sats', 'script_pubkey_hex'):
            if required_key not in p:
                raise ValueError(f"prevouts[{i}] missing required key '{required_key}'")
        # Validate txid is 64-char hex
        if not isinstance(p['txid'], str) or len(p['txid']) != 64:
            raise ValueError(f"prevouts[{i}].txid must be 64-character hex string")
        try:
            bytes.fromhex(p['txid'])
        except ValueError:
            raise ValueError(f"prevouts[{i}].txid is not valid hex")
        # Validate vout is non-negative int
        if not isinstance(p['vout'], int) or p['vout'] < 0:
            raise ValueError(f"prevouts[{i}].vout must be a non-negative integer")
        # Validate value_sats is non-negative int
        if not isinstance(p['value_sats'], int) or p['value_sats'] < 0:
            raise ValueError(f"prevouts[{i}].value_sats must be a non-negative integer")
        # Validate script_pubkey_hex is valid hex
        if not isinstance(p['script_pubkey_hex'], str):
            raise ValueError(f"prevouts[{i}].script_pubkey_hex must be a hex string")
        try:
            bytes.fromhex(p['script_pubkey_hex'])
        except ValueError:
            raise ValueError(f"prevouts[{i}].script_pubkey_hex is not valid hex")


def run_transaction_mode(fixture_file):
    """
    Parse transaction from fixture JSON.
    """
    try:
        # Read fixture
        with open(fixture_file, 'r') as f:
            fixture = json.load(f)
        
        # Validate fixture structure before parsing
        try:
            validate_fixture(fixture)
        except ValueError as e:
            error_exit("INVALID_FIXTURE", str(e))
        
        # Extract fields
        network = fixture.get('network', 'mainnet')
        raw_tx = fixture.get('raw_tx')
        prevouts = fixture.get('prevouts', [])
        
        # Parse transaction
        result = parse_transaction(raw_tx, prevouts, network)
        
        # Write to output file
        txid = result['txid']
        output_file = os.path.join('out', f"{txid}.json")
        with open(output_file, 'w') as f:
            json.dump(result, f, indent=2)
        
        # Print to stdout
        print(json.dumps(result, indent=2))
        
        sys.exit(0)
    
    except SystemExit:
        raise
    except Exception as e:
        error_exit("PARSE_ERROR", str(e))


def run_block_mode(blk_file, rev_file, xor_file):
    """
    Parse blocks using Bitcoin Core's official sequential model.
    
    Key pattern: Open undo file ONCE, read sequentially.
    The undo parser returns a list of block_undos (one per block), which
    maps 1:1 with blocks in the blk file.
    
    Undo parse failures now propagate as exit code 1 (no silent degradation).
    Block parse errors also cause exit code 1.
    """
    try:
        # Parse undo file ONCE — failure is fatal per spec
        undo_data = None
        if rev_file:
            try:
                undo_data = parse_undo_file(rev_file, xor_file)
            except Exception as e:
                error_exit("UNDO_PARSE_ERROR", f"Failed to parse undo file: {e}")
        
        # Parse all blocks (undo_data is list of block_undos)
        # parse_blocks_from_file now returns (blocks, has_errors)
        blocks, has_errors = parse_blocks_from_file(blk_file, undo_data, network='mainnet', xor_file_path=xor_file)
        
        os.makedirs('out', exist_ok=True)
        
        # Write ALL blocks to output
        for block in blocks:
            if block.get('ok'):
                block_hash = block['block_header']['block_hash']
                output_file = os.path.join('out', f"{block_hash}.json")
                with open(output_file, 'w') as f:
                    json.dump(block, f, indent=2)
            else:
                # Block parse error — log to stderr
                error_code = block.get('error', {}).get('code', 'UNKNOWN_ERROR')
                error_msg = block.get('error', {}).get('message', 'Unknown error')
                print(f"Error: Block parse error: {error_code}: {error_msg}", file=sys.stderr)
        
        # Exit 1 if any block had errors
        if has_errors:
            sys.exit(1)
        
        sys.exit(0)
    
    except SystemExit:
        raise
    except Exception as e:
        error_exit("BLOCK_PARSE_ERROR", str(e))


def error_exit(code, message):
    """
    Print structured error JSON and exit with code 1.
    """
    error_json = {
        "ok": False,
        "error": {
            "code": code,
            "message": message
        }
    }
    print(json.dumps(error_json))
    sys.exit(1)


if __name__ == '__main__':
    main()
