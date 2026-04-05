/**
 * TorrentHelper Background Service Worker
 * Handles Jellyfin API requests with detailed logging for debugging.
 */

const TTL_FOUND = 24 * 60 * 60 * 1000; // 24 hours
const TTL_NOT_FOUND = 10 * 60 * 1000;   // 10 minutes

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'jellyfinCheck') {
        processJellyfinCheck(message.title).then(sendResponse);
        return true; // Keeps the message channel open for sendResponse
    }
    if (message.type === 'clearCache') {
        chrome.storage.local.remove('jellyfin_cache', () => {
            console.log("🧹 Cache cleared manually.");
            sendResponse({ success: true });
        });
        return true;
    }
});

async function processJellyfinCheck(title) {
    const timestamp = new Date().toLocaleTimeString();
    const now = Date.now();
    
    // 1. Check Cache
    try {
        const cacheData = await chrome.storage.local.get('jellyfin_cache');
        const cache = cacheData.jellyfin_cache || {};
        
        if (cache[title]) {
            const entry = cache[title];
            const ttl = entry.exists ? TTL_FOUND : TTL_NOT_FOUND;
            
            if (now - entry.timestamp < ttl) {
                console.log(`%c[${timestamp}] ⚡ CACHE HIT: "${title}" (exists: ${entry.exists})`, "color: #9c27b0; font-weight: bold;");
                return { success: true, exists: entry.exists, fromCache: true };
            } else {
                console.log(`%c[${timestamp}] 🕒 Cache expired for: "${title}"`, "color: #795548;");
                delete cache[title];
                await chrome.storage.local.set({ jellyfin_cache: cache });
            }
        }
    } catch (e) {
        console.error("⚠️ Cache read error:", e);
    }

    console.log(`%c[${timestamp}] 🔍 API REQUEST: "${title}"`, "color: #2196f3; font-weight: bold;");

    try {
        const config = await chrome.storage.local.get(['jellyfinUrl', 'jellyfinApiKey']);
        if (!config.jellyfinUrl || !config.jellyfinApiKey) {
            console.error("❌ Configuration missing: jellyfishUrl or jellyfishApiKey not set.");
            return { success: false, error: 'Missing configuration' };
        }

        const JELLYFIN_URL = config.jellyfinUrl.replace(/\/+$/g, '');
        const url = `${JELLYFIN_URL}/Items?SearchTerm=${encodeURIComponent(title)}&Recursive=true&IncludeItemTypes=Movie,Series&Limit=5`;

        const response = await fetch(url, {
            headers: { 
                'X-MediaBrowser-Token': config.jellyfinApiKey,
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            console.error(`❌ Jellyfin API error: HTTP ${response.status} at ${url}`);
            return { success: false, error: `HTTP ${response.status}` };
        }

        const data = await response.json();
        const itemCount = data.Items ? data.Items.length : 0;
        console.log(`📡 Jellyfin found ${itemCount} items for "${title}"`);

        if (itemCount === 0) {
            console.log(`%c❌ No items returned for "${title}" from API.`, "color: #f44336;");
            return { success: true, exists: false };
        }

        // Fuzzy match logic
        const words = title.toLowerCase().split(' ').filter(w => w.length > 2);
        if (words.length === 0) {
            console.log("⚠️ Title too short for fuzzy matching, assuming match if API returned anything.");
            return { success: true, exists: true };
        }

        console.log(`🧩 Comparing against ${itemCount} results using words: [${words.join(', ')}]`);

        let matchedItem = null;
        for (const item of data.Items) {
            const itemName = item.Name.toLowerCase();
            let matches = 0;
            for (const w of words) {
                if (itemName.includes(w)) matches++;
            }
            
            const matchRatio = matches / words.length;
            const threshold = 0.45;
            
            console.log(`   - "${item.Name}" (Matches: ${matches}/${words.length}, Ratio: ${matchRatio.toFixed(2)} vs Threshold: ${threshold})`);

            if (matchRatio >= threshold) {
                matchedItem = item;
                break;
            }
        }

        let finalResult = { success: true, exists: !!matchedItem };
        
        // 2. Save to Cache
        try {
            const cacheData = await chrome.storage.local.get('jellyfin_cache');
            const cache = cacheData.jellyfin_cache || {};
            cache[title] = {
                exists: finalResult.exists,
                timestamp: now
            };
            
            // Basic cache cleanup (limit size to ~500 entries to avoid storage limits)
            const keys = Object.keys(cache);
            if (keys.length > 500) {
                delete cache[keys[0]];
            }
            
            await chrome.storage.local.set({ jellyfin_cache: cache });
        } catch (e) {
            console.error("⚠️ Cache write error:", e);
        }

        if (matchedItem) {
            console.log(`%c✅ MATCH FOUND: "${matchedItem.Name}"`, "color: #4caf50; font-weight: bold;");
        } else {
            console.log(`%c❌ NO MATCH: None of the ${itemCount} results passed the threshold.`, "color: #ff9800;");
        }
        
        return finalResult;

    } catch (error) {
        console.error('❌ Background Error:', error);
        return { success: false, error: error.message };
    }
}
