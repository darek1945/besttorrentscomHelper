document.addEventListener('DOMContentLoaded', function() {
  const urlInput = document.getElementById('url');
  const apiKeyInput = document.getElementById('apiKey');
  const saveBtn = document.getElementById('saveBtn');
  const statusEl = document.getElementById('status');
  const clearCacheBtn = document.getElementById('clearCacheBtn');

  // Load saved
  chrome.storage.local.get(['jellyfinUrl', 'jellyfinApiKey'], (res) => {
    if (res.jellyfinUrl) urlInput.value = res.jellyfinUrl;
    if (res.jellyfinApiKey) apiKeyInput.value = res.jellyfinApiKey;
  });

  saveBtn.addEventListener('click', async function() {
    const url = urlInput.value.replace(/\/+$|\/System\/Info/g, '').trim();
    const key = apiKeyInput.value.trim();

    if (!url || !key) {
      statusEl.innerHTML = "⚠️ Wypełnij oba pola."; statusEl.style.color = "#ff9800";
      return;
    }

    saveBtn.disabled = true; saveBtn.textContent = "🔄 Sprawdzanie...";
    statusEl.textContent = "";

    try {
      const resp = await fetch(`${url}/System/Info`, { headers: { 'X-MediaBrowser-Token': key } });
      if (resp.ok) {
        chrome.storage.local.set({ jellyfinUrl: url, jellyfinApiKey: key }, () => {
          statusEl.innerHTML = "✅ Zapisano! Gotowe do skanowania."; statusEl.style.color = "#4caf50";
          saveBtn.textContent = "💾 Zapisano!";
        });
      } else {
        statusEl.innerHTML = "❌ Błąd: Sprawdź URL lub Klucz API."; statusEl.style.color = "#f44336";
      }
    } catch (e) {
      statusEl.innerHTML = "❌ Błąd połączenia (czy Jellyfin działa?)"; statusEl.style.color = "#f44336";
    }
    saveBtn.disabled = false;
  });

  clearCacheBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'clearCache' }, (response) => {
      if (response && response.success) {
        statusEl.textContent = "🧹 Pamięć podręczna wyczyszczona!";
        statusEl.style.color = "#4caf50";
        setTimeout(() => { statusEl.textContent = ""; }, 2000);
      }
    });
  });
});