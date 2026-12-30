// Only the site's authored text is sent. Visitor notes and drawings are never included.
const endpoint = 'https://translate.googleapis.com/translate_a/single';
const cacheVersion = 'portfolio-translations-v1';
const markerStart = '\nZXQ',
  markerEnd = 'QXZ\n';
const maxEncodedLength = 2500;

function validPlaceholders(source, translated) {
  const tokens = (value) => (value.match(/\{\d+\}/g) || []).sort().join('|');
  return tokens(source) === tokens(translated);
}

export async function loadRemoteTranslations(values, language) {
  const unique = [...new Set(values)].filter((value) => value && value !== 'en_US');
  const key = cacheVersion + ':' + language;
  try {
    const cached = JSON.parse(localStorage.getItem(key) || 'null');
    if (cached && unique.every((value) => typeof cached[value] === 'string' && validPlaceholders(value, cached[value])))
      return cached;
  } catch {
    /* Storage is optional. */
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  const result = Object.create(null);
  let active = 0;
  const waiting = [];
  const limit = async (callback) => {
    if (active >= 8) await new Promise((resolve) => waiting.push(resolve));
    active++;
    try {
      return await callback();
    } finally {
      active--;
      waiting.shift()?.();
    }
  };

  async function translate(batch) {
    if (controller.signal.aborted) throw new Error('Translation timed out');
    const query = batch.map((value, index) => (index ? markerStart + index + markerEnd + value : value)).join('');
    const url = new URL(endpoint);
    for (const [name, value] of Object.entries({ client: 'gtx', sl: 'en', tl: language, dt: 't', q: query }))
      url.searchParams.set(name, value);
    let translated = null;
    try {
      const response = await limit(() => fetch(url, { signal: controller.signal, referrerPolicy: 'no-referrer' }));
      if (!response.ok) throw new Error('Translation service unavailable');
      const payload = await response.json();
      const output = payload[0].map((part) => part[0] || '').join('');
      const chunks = output.split(/\s*ZXQ(\d+)QXZ\s*/);
      const ids = chunks.filter((_, index) => index % 2 === 1).map(Number);
      const texts = chunks.filter((_, index) => index % 2 === 0).map((value) => value.trim());
      if (
        texts.length === batch.length &&
        ids.every((id, index) => id === index + 1) &&
        texts.every((value, index) => value && validPlaceholders(batch[index], value))
      )
        translated = texts;
    } catch (error) {
      if (controller.signal.aborted) throw error;
    }
    if (translated) {
      batch.forEach((value, index) => {
        result[value] = translated[index];
      });
      return;
    }
    if (batch.length === 1) throw new Error('Translation could not be verified');
    const middle = Math.ceil(batch.length / 2);
    await Promise.all([translate(batch.slice(0, middle)), translate(batch.slice(middle))]);
  }

  const batches = [];
  let batch = [],
    length = 0;
  for (const value of unique) {
    const size = encodeURIComponent(value).length + 25;
    if (batch.length && length + size > maxEncodedLength) {
      batches.push(batch);
      batch = [];
      length = 0;
    }
    batch.push(value);
    length += size;
  }
  if (batch.length) batches.push(batch);
  try {
    await Promise.all(batches.map(translate));
    if (!unique.every((value) => typeof result[value] === 'string')) return null;
    try {
      localStorage.setItem(key, JSON.stringify(result));
    } catch {
      /* The site works without a cache. */
    }
    return result;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}
