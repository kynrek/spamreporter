// Submits the already-filled FCC form from inside the page: builds the same POST the Submit button would send
// (FormData of the form, plus the button's own name/value) and reads the FCC's answer directly, so no scrolling or tap.
// The page was loaded by the browser, so its session cookies and authenticity_token are already in place.
// Returns JSON: { sent, status, url, ticket, limited, cloudflare, errors, error }
//   sent:false  → the request never reached the FCC (network error); nothing was filed, the caller may fall back to a tap.
(async () => {
  const d = document.querySelector('[name="request[description]"]');
  if (!d || !d.form) return { sent: false, error: 'no form' };
  const f = d.form;
  const bad = [...f.elements].filter(x => x.willValidate && !x.checkValidity()).map(x => x.name || x.id);
  if (bad.length) return { sent: false, error: 'invalid: ' + bad.slice(0, 4).join(',') };
  const fd = new FormData(f);
  const b = f.querySelector('button[type=submit],input[type=submit]');
  if (b && b.name && !fd.has(b.name)) fd.append(b.name, b.value || 'Submit');
  let res;
  try { res = await fetch(f.action || location.href, { method: 'POST', body: fd, credentials: 'same-origin', redirect: 'follow' }) }
  catch (e) { return { sent: false, error: 'fetch failed: ' + e } }
  const html = await res.text();
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const text = (doc.body ? doc.body.textContent : '').replace(/\s+/g, ' ');
  const tm = res.url.match(/\/hc\/[a-z-]+\/requests\/(\d+)/);
  const errors = [...doc.querySelectorAll('.notification-error, [role=alert], .form-field .notification, [data-garden-id="forms.input_message"]')]
    .map(e => e.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 4);
  return {
    sent: true, status: res.status, url: res.url, ticket: tm ? tm[1] : null,
    limited: /allowed per hour/i.test(text),
    cloudflare: /verify you are human|checking your browser|cf-turnstile|just a moment/i.test(html),
    stillForm: !!doc.querySelector('form#new_request [name="request[description]"]'),
    errors
  };
})().catch(e => ({ sent: false, error: String(e) })).then(r => AndroidBridge.result(JSON.stringify(r)));
