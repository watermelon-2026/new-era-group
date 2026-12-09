import { readFileSync, writeFileSync } from 'node:fs';

const service = process.argv[2];
if (service !== 'admin' && service !== 'feed') throw new Error('Choose admin or feed.');
const config = JSON.parse(readFileSync(new URL(`wrangler.${service}.example.jsonc`, import.meta.url), 'utf8'));
const required = (key, pattern) => {
  const value = process.env[key]?.trim();
  if (!value || !pattern.test(value)) throw new Error(`Missing or invalid Cloudflare Build variable: ${key}`);
  return value;
};
config.d1_databases[0].database_id = required('NEG_D1_ID', /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i);
if (service === 'admin') {
  config.vars.ACCESS_ISSUER = required('NEG_ACCESS_ISSUER', /^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/i);
  config.vars.ACCESS_AUD = required('NEG_ACCESS_AUD', /^[a-f0-9]{64}$/i);
}
writeFileSync(new URL(`wrangler.${service}.local.jsonc`, import.meta.url), JSON.stringify(config, null, 2) + '\n', {mode: 0o600});
