export const $ = (id) => document.getElementById(id);
export const sampleLabel = 'Sample mode: example data, not live Grok output';
export const offlineLabel = 'model knowledge (cutoff May 2026), not live';
export const isText = (value) => typeof value === 'string' && Boolean(value.trim());
export const isList = (value, validate) => Array.isArray(value) && value.every(validate);
export const isConfidence = (value) => ['high', 'medium', 'low'].includes(value);

export function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function safeUrl(value) {
  if (!isText(value)) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

export function link(value, title) {
  const url = safeUrl(value);
  if (!url) return element('span', 'Source link unavailable');
  const anchor = element('a', title || url.hostname);
  anchor.href = url.href;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  return anchor;
}

export function table(headers, rows) {
  const wrap = element('div', undefined, 'table-wrap');
  wrap.tabIndex = 0;
  wrap.setAttribute('role', 'region');
  wrap.setAttribute('aria-label', headers.join(', '));
  const grid = element('table');
  const header = grid.createTHead().insertRow();
  for (const title of headers) {
    const th = element('th', title);
    th.scope = 'col';
    header.append(th);
  }
  const body = grid.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const value of row) tr.insertCell().append(value);
  }
  wrap.append(grid);
  return wrap;
}

export function list(items, emptyText) {
  if (!items.length) return element('p', emptyText, 'muted');
  const ul = element('ul');
  for (const item of items) {
    const li = element('li');
    li.append(item);
    ul.append(li);
  }
  return ul;
}

export function button(label, action) {
  const control = element('button', label);
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}

export function copyButton(label, text) {
  return button(label, async () => {
    const feedback = $('copy-status');
    try {
      await navigator.clipboard.writeText(text);
      feedback.nextElementSibling?.remove();
      feedback.textContent = 'Copied to clipboard.';
    } catch {
      feedback.textContent = 'Clipboard unavailable. Copy the selected text manually.';
      const field = element('textarea');
      field.value = text;
      field.readOnly = true;
      field.rows = 5;
      field.setAttribute('aria-label', 'Text to copy');
      feedback.nextElementSibling?.remove();
      feedback.after(field);
      field.select();
    }
  });
}

export function parseObject(raw) {
  const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try { return JSON.parse(text.slice(start, end + 1)); } catch { /* Report below. */ }
    }
  }
  throw new Error('Grok returned unreadable JSON. Please try again.');
}

export function readResponse(data) {
  const output = Array.isArray(data?.output) ? data.output : [];
  const parts = output.flatMap((item) => Array.isArray(item?.content) ? item.content : [])
    .filter((part) => part?.type === 'output_text');
  const annotations = parts.flatMap((part) => Array.isArray(part.annotations) ? part.annotations : [])
    .filter((item) => item?.type === 'url_citation');
  const citations = Array.isArray(data?.citations) ? data.citations : [];
  return {
    raw: isText(data?.output_text) ? data.output_text : parts.map((part) => part.text ?? '').join(''),
    citations: [...annotations, ...citations],
  };
}

async function askGrok({ key, model, prompt, noSearch, xSearch, signal }) {
  const message = { role: 'user', content: prompt };
  const path = noSearch ? 'chat/completions' : 'responses';
  const body = noSearch
    ? { model, messages: [message], response_format: { type: 'json_object' } }
    : { model, input: [message], tools: [{ type: 'web_search' }, ...(xSearch ? [{ type: 'x_search' }] : [])] };
  let response;
  try {
    response = await fetch('https://api.x.ai/v1/' + path, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      redirect: 'error',
      signal,
    });
  } catch {
    throw new Error('Could not reach xAI. Check your connection and try again.');
  }
  if (!response.ok) {
    const errors = {
      400: 'xAI rejected the request. Check the model name and search settings.',
      401: 'xAI could not authenticate the request. Check your API key.',
      403: 'This key does not have access to the selected model or tools.',
      429: 'xAI rate limit or quota reached. Check your account or try again later.',
    };
    throw new Error(errors[response.status] || 'xAI returned HTTP ' + response.status + '. Please try again.');
  }
  let data;
  try { data = await response.json(); } catch { throw new Error('xAI returned an unreadable response.'); }
  const result = noSearch
    ? { raw: data?.choices?.[0]?.message?.content, citations: [] }
    : readResponse(data);
  if (!isText(result.raw)) throw new Error('Grok returned no answer. Please try again.');
  return { item: parseObject(result.raw), citations: result.citations };
}

export function startApp({ samples, sampleName, validate, render, prompt, storageKey, actionLabel }) {
  const form = $('form');
  const settings = $('live-settings');
  const status = $('status');
  const keyField = $('key');
  const remember = $('remember');
  const xSearch = $('x-search');
  const noSearch = $('no-search');
  let request;

  try {
    keyField.value = localStorage.getItem(storageKey) || '';
    remember.checked = Boolean(keyField.value);
  } catch { /* Storage can be disabled. */ }

  function saveKey() {
    try {
      if (remember.checked && keyField.value.trim()) localStorage.setItem(storageKey, keyField.value.trim());
      else localStorage.removeItem(storageKey);
    } catch {
      if (remember.checked) status.textContent = 'Browser storage is unavailable. Your key is kept for this tab only.';
      remember.checked = false;
    }
  }
  keyField.addEventListener('input', saveKey);
  remember.addEventListener('change', saveKey);

  function busy(value) {
    $('submit').disabled = value;
    $('submit').textContent = value ? 'Checking with Grok…' : actionLabel;
    $('result').setAttribute('aria-busy', String(value));
  }
  function cancel() {
    request?.abort();
    request = undefined;
    busy(false);
  }
  function updateMode() {
    cancel();
    settings.hidden = form.elements.mode.value !== 'live';
    keyField.required = !settings.hidden;
    status.textContent = '';
  }
  for (const radio of form.querySelectorAll('[name=mode]')) radio.addEventListener('change', updateMode);
  noSearch.addEventListener('change', () => {
    if (xSearch) xSearch.disabled = noSearch.checked;
  });

  function display(data, label, citations = []) {
    if (!validate(data)) throw new Error('Grok returned unexpected fields or values. Try again or load an example.');
    render(data, label, citations);
    $('banner').textContent = label;
  }

  function loadSample(sample) {
    form.elements.mode.value = 'sample';
    updateMode();
    $('query').value = sample.query;
    display(sample.item, sampleLabel);
  }

  for (const sample of samples) $('examples').append(button(sampleName(sample), () => loadSample(sample)));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const query = $('query').value.trim();
    status.textContent = '';
    if (!query) {
      status.textContent = 'Enter text to continue.';
      return;
    }
    if (form.elements.mode.value === 'sample') {
      const normalize = (text) => text.trim().toLowerCase().replace(/[?.!]+$/, '');
      const sample = samples.find((example) => [example.query, ...(example.aliases || [])]
        .some((value) => normalize(value) === normalize(query)));
      if (sample) loadSample(sample);
      else status.textContent = 'Choose a bundled example or switch to Live mode for your own input.';
      return;
    }

    const key = keyField.value.trim();
    if (!key) {
      status.textContent = 'Enter an xAI API key to use Live mode.';
      return;
    }
    const offline = noSearch.checked;
    const controller = new AbortController();
    request = controller;
    const timeout = setTimeout(() => controller.abort(), 120000);
    busy(true);
    status.textContent = offline ? 'Using ' + offlineLabel + '…' : 'Searching for sources…';
    try {
      const { item, citations } = await askGrok({
        key, model: $('model').value.trim() || 'grok-4.7', prompt: prompt(query, offline),
        noSearch: offline, xSearch: xSearch?.checked, signal: controller.signal,
      });
      if (request !== controller) return;
      display(item, offline ? offlineLabel : 'Live mode: Grok search results', citations);
      status.textContent = 'Result updated.';
    } catch (error) {
      if (request === controller) status.textContent = controller.signal.aborted
        ? 'The request took too long. Please try again.'
        : error.message;
    } finally {
      clearTimeout(timeout);
      if (request === controller) {
        request = undefined;
        busy(false);
      }
    }
  });
  loadSample(samples[0]);
}
