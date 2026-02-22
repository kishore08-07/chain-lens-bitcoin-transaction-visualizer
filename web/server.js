/**
 * Chain Lens — Express Backend
 *
 * Serves the React SPA and exposes REST API endpoints that
 * delegate to the existing Python CLI analyzer.
 */

import express from 'express';
import { execSync } from 'child_process';
import { writeFileSync, readFileSync, unlinkSync, mkdirSync, readdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_ROOT = join(__dirname, '..');
const PORT = parseInt(process.env.PORT || '3000', 10);

const app = express();
app.use(express.json({ limit: '50mb' }));

// Multer for block file uploads — store in /tmp
const upload = multer({ dest: '/tmp/chain-lens-uploads/' });

// ---------- Static files (built React app) ----------
const distDir = join(__dirname, 'dist');
if (existsSync(distDir)) {
    app.use(express.static(distDir));
}

// ---------- GET /api/health ----------
app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
});

// ---------- POST /api/analyze (transaction mode) ----------
app.post('/api/analyze', (req, res) => {
    const fixture = req.body;
    if (!fixture || !fixture.raw_tx) {
        return res.status(400).json({
            ok: false,
            error: { code: 'INVALID_FIXTURE', message: 'Missing raw_tx in request body' },
        });
    }

    const tmpId = randomUUID();
    const tmpPath = join('/tmp', `chain-lens-fixture-${tmpId}.json`);

    try {
        writeFileSync(tmpPath, JSON.stringify(fixture));
        const stdout = execSync(`python3 run_cli.py "${tmpPath}"`, {
            cwd: REPO_ROOT,
            timeout: 120_000,
            encoding: 'utf-8',
            stdio: ['pipe', 'pipe', 'pipe'],
        });
        const result = JSON.parse(stdout.trim());
        res.json(result);
    } catch (err) {
        // Try to parse structured error from CLI stdout
        const output = err.stdout || '';
        try {
            const errJson = JSON.parse(output.trim());
            return res.status(400).json(errJson);
        } catch {
            // Fallback
        }
        res.status(500).json({
            ok: false,
            error: {
                code: 'CLI_ERROR',
                message: err.stderr ? err.stderr.toString().slice(0, 500) : err.message,
            },
        });
    } finally {
        try { unlinkSync(tmpPath); } catch { }
    }
});

// ---------- POST /api/analyze-block (block mode) ----------
app.post(
    '/api/analyze-block',
    upload.fields([
        { name: 'blk', maxCount: 1 },
        { name: 'rev', maxCount: 1 },
        { name: 'xor', maxCount: 1 },
    ]),
    (req, res) => {
        const files = req.files;
        if (!files || !files.blk || !files.rev || !files.xor) {
            return res.status(400).json({
                ok: false,
                error: { code: 'MISSING_FILES', message: 'Must upload blk, rev, and xor files' },
            });
        }

        const blkPath = files.blk[0].path;
        const revPath = files.rev[0].path;
        const xorPath = files.xor[0].path;

        // Clean out/ before block parse
        const outDir = join(REPO_ROOT, 'out');
        mkdirSync(outDir, { recursive: true });
        try {
            readdirSync(outDir).forEach(f => unlinkSync(join(outDir, f)));
        } catch { }

        try {
            execSync(
                `python3 run_cli.py --block "${blkPath}" "${revPath}" "${xorPath}"`,
                {
                    cwd: REPO_ROOT,
                    timeout: 300_000,
                    encoding: 'utf-8',
                    stdio: ['pipe', 'pipe', 'pipe'],
                }
            );

            // Read all block JSON files from out/
            const outFiles = readdirSync(outDir).filter(f => f.endsWith('.json'));
            const blocks = outFiles.map(f => {
                const content = readFileSync(join(outDir, f), 'utf-8');
                return JSON.parse(content);
            });

            res.json({ ok: true, blocks });
        } catch (err) {
            const output = err.stdout || '';
            try {
                const errJson = JSON.parse(output.trim());
                return res.status(400).json(errJson);
            } catch { }
            res.status(500).json({
                ok: false,
                error: {
                    code: 'BLOCK_PARSE_ERROR',
                    message: err.stderr ? err.stderr.toString().slice(0, 500) : err.message,
                },
            });
        } finally {
            // Clean up uploaded temp files
            try { unlinkSync(blkPath); } catch { }
            try { unlinkSync(revPath); } catch { }
            try { unlinkSync(xorPath); } catch { }
        }
    }
);

// ---------- SPA fallback ----------
app.get('*', (_req, res) => {
    const indexPath = join(distDir, 'index.html');
    if (existsSync(indexPath)) {
        res.sendFile(indexPath);
    } else {
        res.status(404).send('Frontend not built. Run: cd web && npm run build');
    }
});

// ---------- Start ----------
app.listen(PORT, '127.0.0.1', () => {
    console.log(`http://127.0.0.1:${PORT}`);
});
