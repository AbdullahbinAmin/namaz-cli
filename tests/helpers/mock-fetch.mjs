// Preloaded into the built CLI by the e2e tests, so that they never touch the network.
const json = (value, status = 200) => new Response(JSON.stringify(value), { status });

globalThis.fetch = async (input) => {
  const url = new URL(input);
  if (process.env.MOCK_FETCH !== 'online') throw new TypeError('fetch failed');
  if (url.pathname.endsWith('/translations/updates')) {
    return json({ key: url.searchParams.get('key'), version: '9.8.7' });
  }
  const match = /\/translation\/aya\/\w+\/(\d+)\/(\d+)$/.exec(url.pathname);
  if (!match) return json('', 404);
  const [, sura, aya] = match;
  return json({
    result: { sura, aya, arabic_text: 'نص تجريبي', translation: 'آزمائشی متن', footnotes: null },
  });
};
