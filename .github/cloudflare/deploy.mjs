import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, realpathSync} from 'node:fs';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';

const {CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token, REVISION: sha, SITE: site} = process.env;
const project = 'triplexsolutio2';
const domain = 'triplexsolutio.dev';
const database = 'f52518da-19d5-41bf-8796-6e09450aa68d';

function requireCondition(ok, message) {
  if (!ok) throw new Error(message);
}

requireCondition(process.env.GITHUB_REPOSITORY === 'triplexsolutio/triplexsolutio.github.io' &&
  process.env.GITHUB_REF === 'refs/heads/main' && /^[a-f0-9]{40}$/.test(sha), 'Unexpected repository, branch or revision');
requireCondition(token && createHash('sha256').update(account || '').digest('hex') ===
  'e5ad6dcb44da401d4c1c56686ac83057c1f2d85575bed1977f35cdaa77d694f1', 'Missing token or wrong Cloudflare account');
requireCondition(realpathSync(site) === realpathSync(join(process.env.RUNNER_TEMP, 'triplexsolutio-dev')) &&
  !['.wrangler','wrangler.jsonc','wrangler.json','wrangler.toml'].some(f => existsSync(join(site,f))),
  'Expected an isolated build with dashboard-managed bindings');

async function getProject() {
  const res = await fetch('https://api.cloudflare.com/client/v4/accounts/' + account + '/pages/projects/' + project, {
    headers: {Authorization: 'Bearer ' + token}, redirect: 'error', signal: AbortSignal.timeout(15000)
  });
  requireCondition(res.ok, 'Cannot check Cloudflare Pages project (HTTP ' + res.status + ')');
  const {result: p, success} = await res.json();
  requireCondition(success && p.id === '8ba65584-333e-4789-b12c-e87177c4fb7d' && p.name === project &&
    !p.source && p.production_branch === 'main' && p.domains.includes(domain), 'Unexpected Pages destination');
  const config = p.deployment_configs.production;
  const vars = config.env_vars;
  requireCondition(config.d1_databases?.GUIDE_DB?.id === database &&
    vars?.BREVO_API_KEY?.type === 'secret_text' && vars?.TURNSTILE_SECRET_KEY?.type === 'secret_text' &&
    vars?.TURNSTILE_SITE_KEY?.type === 'plain_text' &&
    vars?.GUIDE_PUBLIC_URL?.value === 'https://' + domain + '/muestras/guia-ia.pdf',
    'Unexpected production bindings for the guide');
  return p.canonical_deployment;
}

const previous = await getProject();
const wrangler = fileURLToPath(new URL('./node_modules/wrangler/bin/wrangler.js', import.meta.url));
execFileSync(process.execPath, [wrangler, 'pages', 'deploy', 'dist', '--project-name', project,
  '--branch', 'main', '--commit-hash', sha], {cwd: site, stdio: ['ignore','inherit','inherit']});

for (let attempt = 0; attempt < 15; attempt++) {
  const live = await getProject();
  if (live && live.id !== previous?.id && live.deployment_trigger?.metadata?.commit_hash === sha &&
      live.environment === 'production' && live.latest_stage?.status === 'success') {
    requireCondition(live.uses_functions && live.d1_databases?.GUIDE_DB?.id === database,
      'Pages deployed without the expected function or D1 binding');
    console.log('Verified production deployment', live.id, sha);
    break;
  }
  requireCondition(attempt < 14, 'Timed out waiting for the production revision');
  await delay(4000);
}

// Use only GET requests. Never submit the form from CI.
for (const path of ['/', '/api/guia-gratuita-ia']) {
  const response = await fetch('https://' + domain + path, {redirect:'error', signal:AbortSignal.timeout(20000)});
  requireCondition(response.ok, 'Site check failed for ' + path + ' (HTTP ' + response.status + ')');
  const ok = path === '/' ? (await response.text()).includes('https://' + domain + '/') : (await response.json()).sitekey;
  requireCondition(ok, 'Unexpected response for ' + path);
}
console.log('Verified https://' + domain + ' and the guide endpoint');
