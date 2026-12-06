import crypto from 'node:crypto';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const EXPECTED_SHA256 = '9675bb8ae125000ddea548ee9f875338c69f41ec8a59d874f4257f42c53c2ee0';
const supaUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const supaKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!fs.existsSync('src/App.tsx')) {
  if (!supaUrl || !supaKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY during build.');
  }
  const resp = await fetch(`${supaUrl}/storage/v1/object/capnest-releases/frontend_v3.tar.gz`, {
    headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` },
  });
  if (!resp.ok) {
    throw new Error(`Failed to fetch frontend release archive: HTTP ${resp.status}`);
  }
  const buf = Buffer.from(await resp.arrayBuffer());
  const actualSha = crypto.createHash('sha256').update(buf).digest('hex');
  if (actualSha !== EXPECTED_SHA256) {
    throw new Error(`SHA-256 mismatch: expected ${EXPECTED_SHA256}, got ${actualSha}`);
  }
  fs.writeFileSync('/tmp/capnest_frontend_v3.tar.gz', buf);
  execSync('tar -xzf /tmp/capnest_frontend_v3.tar.gz', { stdio: 'inherit' });
  console.log('Verified & extracted CapNest v3 frontend sources.');
}
