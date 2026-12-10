// Sets up the Firebase parts the website needs, using the service account key.
// Each part is tried on its own and reports what happened; nothing here stops the deploy.
//  1. a web app (so the page knows its Firebase settings) -> writes site/nb-config.json
//  2. the Firestore database
//  3. email + password sign-in (for the owner menu)
const fs = require('fs'), crypto = require('crypto');
const sa = JSON.parse(fs.readFileSync(process.env.SA_FILE, 'utf8'));
const P = sa.project_id;

async function accessToken() {
  const now = Math.floor(Date.now() / 1000);
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const unsigned = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/firebase', aud: sa.token_uri, iat: now, exp: now + 3600 });
  const sig = crypto.createSign('RSA-SHA256').update(unsigned).sign(sa.private_key).toString('base64url');
  const r = await fetch(sa.token_uri, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=' + unsigned + '.' + sig });
  const j = await r.json(); if (!j.access_token) throw new Error('token: ' + JSON.stringify(j)); return j.access_token;
}
async function call(tok, method, url, body) {
  const r = await fetch(url, { method, headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json', 'x-goog-user-project': P }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {}
  return { ok: r.ok, status: r.status, j, t: t.slice(0, 400) };
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitOp(tok, name, base) {
  for (let i = 0; i < 30; i++) { const r = await call(tok, 'GET', base + name); if (r.j && r.j.done) return r.j; await sleep(3000); }
  return null;
}

(async () => {
  const tok = await accessToken();
  const result = {};
  // 1. web app + config
  try {
    let apps = await call(tok, 'GET', `https://firebase.googleapis.com/v1beta1/projects/${P}/webApps`);
    let app = apps.j && apps.j.apps && apps.j.apps.find(a => a.state !== 'DELETED');
    if (!app) {
      const c = await call(tok, 'POST', `https://firebase.googleapis.com/v1beta1/projects/${P}/webApps`, { displayName: 'Nebula' });
      if (!c.ok) throw new Error('create web app: ' + c.status + ' ' + c.t);
      await waitOp(tok, c.j.name, 'https://firebase.googleapis.com/v1beta1/');
      apps = await call(tok, 'GET', `https://firebase.googleapis.com/v1beta1/projects/${P}/webApps`);
      app = apps.j && apps.j.apps && apps.j.apps[0];
    }
    if (!app) throw new Error('no web app: ' + apps.t);
    const cfg = await call(tok, 'GET', `https://firebase.googleapis.com/v1beta1/projects/${P}/webApps/${app.appId}/config`);
    if (!cfg.ok) throw new Error('config: ' + cfg.status + ' ' + cfg.t);
    fs.writeFileSync('site/nb-config.json', JSON.stringify({ apiKey: cfg.j.apiKey, projectId: cfg.j.projectId, appId: cfg.j.appId, authDomain: cfg.j.authDomain }));
    result.webApp = 'ok';
  } catch (e) { result.webApp = 'FAILED ' + e.message; }
  // 2. Firestore database
  try {
    const g = await call(tok, 'GET', `https://firestore.googleapis.com/v1/projects/${P}/databases/(default)`);
    if (g.ok) result.database = 'already there';
    else {
      const c = await call(tok, 'POST', `https://firestore.googleapis.com/v1/projects/${P}/databases?databaseId=(default)`, { type: 'FIRESTORE_NATIVE', locationId: 'nam5' });
      if (!c.ok) throw new Error(c.status + ' ' + c.t);
      result.database = 'created';
    }
  } catch (e) { result.database = 'FAILED ' + e.message; }
  // 3. email + password sign-in
  try {
    const base = `https://identitytoolkit.googleapis.com/admin/v2/projects/${P}/config`;
    let g = await call(tok, 'GET', base);
    if (!g.ok) {
      const init = await call(tok, 'POST', `https://identitytoolkit.googleapis.com/v2/projects/${P}/identityPlatform:initializeAuth`, {});
      result.authInit = init.ok ? 'ok' : init.status + ' ' + init.t;
    }
    const u = await call(tok, 'PATCH', base + '?updateMask=signIn.email.enabled,signIn.email.passwordRequired', { signIn: { email: { enabled: true, passwordRequired: true } } });
    if (!u.ok) throw new Error(u.status + ' ' + u.t);
    result.emailSignIn = 'on';
  } catch (e) { result.emailSignIn = 'FAILED ' + e.message; }
  // 4. database security rules (firestore.rules)
  try {
    const rs = await call(tok, 'POST', `https://firebaserules.googleapis.com/v1/projects/${P}/rulesets`, { source: { files: [{ name: 'firestore.rules', content: fs.readFileSync('firestore.rules', 'utf8') }] } });
    if (!rs.ok) throw new Error('ruleset ' + rs.status + ' ' + rs.t);
    const rel = { name: `projects/${P}/releases/cloud.firestore`, rulesetName: rs.j.name };
    let r = await call(tok, 'PATCH', `https://firebaserules.googleapis.com/v1/projects/${P}/releases/cloud.firestore`, { release: rel });
    if (!r.ok) r = await call(tok, 'POST', `https://firebaserules.googleapis.com/v1/projects/${P}/releases`, rel);
    if (!r.ok) throw new Error('release ' + r.status + ' ' + r.t);
    result.rules = 'released ' + rs.j.name.split('/').pop();
  } catch (e) { result.rules = 'FAILED ' + e.message; }
  console.log(JSON.stringify(result, null, 2));
})().catch(e => { console.log('SETUP FAILED', e.message); });
