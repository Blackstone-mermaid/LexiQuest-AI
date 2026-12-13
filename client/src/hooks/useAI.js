export async function callAI(prompt) {
  try {
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt })
    });
    if (!res.ok) throw new Error('API error');
    return await res.json();
  } catch (e) {
    console.error('AI error:', e);
    return {};
  }
}
