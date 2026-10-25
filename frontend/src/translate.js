
const API_URL = "http://127.0.0.1:5000";
const API_KEY = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx";

const memoryCache = new Map();
const pendingRequests = new Map();

export async function translateText(text, language) {
  const original = text?.trim();

  if (!original || language === "en") return text;

  const key = `${language}:${original}`;

  if (memoryCache.has(key)) return memoryCache.get(key);

  try {
    const cached = localStorage.getItem(`himachal-translation:${key}`);
    if (cached !== null) {
      memoryCache.set(key, cached);
      return cached;
    }
  } catch {}

  if (pendingRequests.has(key)) {
    return pendingRequests.get(key);
  }

  const request = (async () => {
    const body = new URLSearchParams({
      q: original,
      source: "en",
      target: language,
      format: "text",
      alternatives: "3",
      api_key: API_KEY,
    });

    const response = await fetch(`${API_URL}/translate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Translation failed: ${response.status}`);
    }

    const translated = data.translatedText?.trim();

    if (!translated) throw new Error("No translation returned.");

    memoryCache.set(key, translated);

    try {
      localStorage.setItem(`himachal-translation:${key}`, translated);
    } catch {}

    return translated;
  })();

  pendingRequests.set(key, request);

  try {
    return await request;
  } finally {
    pendingRequests.delete(key);
  }
}
