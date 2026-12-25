// Used only when the page runs as a Discord Activity (Discord adds frame_id to the address).
// Everything happens in the member's own browser: the sign-in uses PKCE, so there is no secret and no server.
export const inside = new URLSearchParams(location.search).has('frame_id');
export const LIMIT = 9.5e6; // Discord refuses files over 10 MB
const API = 'https://discord.com/api/v10';
let sdk = null, app = '', token = null, mobile = false;

// on.open: a member opened somebody's fit from a chat. on.small: Discord shrank the window to a thumbnail.
export async function start(on = {}) {
  if (!inside) return;
  const {DiscordSDK, Platform} = await import('./discord-sdk.mjs');
  app = location.hostname.split('.')[0]; sdk = new DiscordSDK(app, {disableConsoleLogOverride: true}); mobile = sdk.platform === Platform.MOBILE;
  // Links cannot open from inside Discord's window by themselves, so Discord is asked to open them.
  document.addEventListener('click', ev => { const a = ev.target.closest('a[href^="https:"]'); if (a) { ev.preventDefault(); open(a.href); } });
  await sdk.ready(); if (sdk.customId) on.open?.(sdk.customId);
  // 0 is the normal window, 1 the floating thumbnail, 2 a tile in a call
  await sdk.subscribe('ACTIVITY_LAYOUT_MODE_UPDATE', e => on.small?.(e.layout_mode === 1)).catch(() => {});
}
// Discord's own share window. The message opens this fit in the app. false when this Discord version has none.
export async function share(code, message) {
  if (!sdk || code.length > 1000) return false;
  try { await sdk.commands.shareLink({message, custom_id: code}); return true; } catch (e) { console.info('Discord share:', e.message); return e.code === 4002 || /cancel/i.test(e.message || ''); }
}
export const open = url => sdk.commands.openExternalLink({url}).catch(() => {});

const b64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function signIn() {
  if (token && token.until > Date.now()) return token.key;
  await sdk.ready();
  const verifier = b64(crypto.getRandomValues(new Uint8Array(48)));
  const code_challenge = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
  const {code} = await sdk.commands.authorize({client_id: app, response_type: 'code', scope: ['identify'], code_challenge, code_challenge_method: 'S256', state: ''});
  const r = await fetch(API + '/oauth2/token', {method: 'POST', body: new URLSearchParams({client_id: app, grant_type: 'authorization_code', code, code_verifier: verifier})});
  if (!r.ok) throw Error('token ' + r.status);
  const t = await r.json(); await sdk.commands.authenticate({access_token: t.access_token});
  token = {key: t.access_token, until: Date.now() + (t.expires_in - 60) * 1000}; return token.key;
}

const links = new WeakMap;
async function upload(blob, name) {
  if (links.has(blob)) return links.get(blob);
  if (blob.size > LIMIT) throw Error('size');
  const key = await signIn(), body = new FormData; body.append('file', new File([blob], name, {type: blob.type}));
  const r = await fetch(`${API}/applications/${app}/attachment`, {method: 'POST', headers: {Authorization: 'Bearer ' + key}, body});
  if (!r.ok) throw Error('upload ' + r.status);
  const url = (await r.json()).attachment.url; links.set(blob, url); return url;
}
// send: pick a channel in Discord. keep: open the file in the browser, to save it.
export async function send(blob, name, say) {
  say('Getting it ready.');
  try {
    const url = await upload(blob, name);
    if (mobile) { say('Opens in your browser. Save it there, then post it.'); return open(url); }
    await sdk.commands.openShareMomentDialog({mediaUrl: url}); say('');
  } catch (e) { fail(e, say); }
}
export async function keep(blob, name, say) {
  say('Getting it ready.');
  try { const url = await upload(blob, name); say('Opens in your browser. Save it from there.'); await open(url); } catch (e) { fail(e, say); }
}
function fail(e, say) {
  console.info('Discord:', e.message);
  say(e.message === 'size' ? 'This file is too big for Discord. Use fewer fits or less time per fit.' : e.code === 4002 || /cancel|denied/i.test(e.message) ? 'Nothing was sent.' : 'Discord did not accept the file. Try again in a moment.');
}
export const canSend = () => inside && !mobile;
