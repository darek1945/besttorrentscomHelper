(async function () {
    console.log("🌊 TorrentHelper v1.1: Initializing...");

    // UI Status Element
    let statusBar;
    function showStatus(text, color) {
        if (!statusBar) {
            statusBar = document.createElement('div');
            statusBar.id = 'torrenthelper-status';
            statusBar.style = `
                position: fixed; bottom: 20px; right: 20px; 
                background: rgba(0,0,0,0.85); color: white; 
                padding: 10px 15px; border-radius: 8px; 
                font-family: sans-serif; font-size: 14px;
                z-index: 2147483647; transition: opacity 0.5s;
                display: flex; align-items: center; gap: 8px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.4);
                border: 1px solid rgba(255,255,255,0.1); backdrop-filter: blur(4px);
                pointer-events: none;
            `;
            document.body.appendChild(statusBar);
        }
        statusBar.style.opacity = '1';
        statusBar.innerHTML = text;
        statusBar.style.background = color || 'rgba(0,0,0,0.85)';
    }

    // 1. Fetch Configuration
    let config;
    try {
        config = await chrome.storage.local.get(['jellyfinUrl', 'jellyfinApiKey']);
    } catch (e) { showStatus('❌ Błąd odczytu ustawień', '#f44336'); return; }

    if (!config.jellyfinUrl || !config.jellyfinApiKey) {
        showStatus('⚙️ Skonfiguruj rozszerzenie (kliknij ikonkę)', '#ff9800');
        return;
    }

    const JELLYFIN_URL = config.jellyfinUrl.replace(/\/+$/g, '');
    const checkCache = new Map(); // cleanTitle -> Promise<boolean>
    const processedElements = new WeakSet(); // element -> boolean
    let checkedTotal = 0;

    // Helper: Clean Titles (Handles PL / EN mixed titles by splitting)
    function cleanTitles(title) {
        if (!title) return [];
        
        // Split title by slash which often separates PL / EN titles
        const parts = title.split('/');
        
        const cleanedArray = parts.map(part => {
            return part
                .replace(/\./g, ' ')               // Replace dots with spaces
                .replace(/[\[\(].*?[\]\)]/g, ' ') // Remove brackets and parenthesis 
                .replace(/\b(PL|DUB|DUBBING|LEKTOR|NAPISY|1080p|720p|480p|4K|2160p|WEB-DL|WEBRip|BLURAY|BRRip|BDRIP|HDTS|MD|X264|X265|H264|HEVC|AV1|AAC|AC3|DTS|MP3|MP4|MKV|AVI|REPACK|UNRATED|REMASTERED|MULTI|NF|AMZN|HMAX|MAX|SKST|H265|DDP5\.1|DD5\.1|DD2\.0|K83|GR4PE|GHN|RAVEN|PX|LEX|LLA|FOX|OZW|KiT|wasik|R68|FT|ARiSCO|JAMES|Ralf|IVO|HDR|10BIT)\b/gi, ' ')
                .replace(/\b[Ss]\d{2}[Ee]\d{2,4}\b/gi, ' ')
                .replace(/\b[Ss]ezon\s*\d+\b/gi, ' ')
                .replace(/\b20[012][0-9]\b/g, ' ')     // Match years 2000-2029
                .replace(/\b19[0-9]{2}\b/g, ' ')       // Match old years 1900-1999
                .replace(/[-*:]/g, ' ')                // Remove dashes, stars, colons
                .replace(/\s+/g, ' ').trim();
        });
        
        // Return only non-empty strings
        return cleanedArray.filter(t => t.length > 2);
    }

    function addCheck(element, title, uiUpdater) {
        if (!element || processedElements.has(element)) return;
        
        const titlesToCheck = cleanTitles(title);
        if (titlesToCheck.length === 0) {
            console.warn(`⚠️ Skipping empty title for: "${title}"`);
            return;
        }

        console.log(`🔍 TorrentHelper: Scanned "${title}" -> Cleaned as [${titlesToCheck.map(t=>`"${t}"`).join(', ')}]`);
        processedElements.add(element);
        
        // Use a wrapper promise so we can cache the final result against the element if needed, 
        // but we cache individual title checks globally to save API requests.
        const checkSequence = (async () => {
            for (const t of titlesToCheck) {
                let exists = false;
                if (checkCache.has(t)) {
                    exists = await checkCache.get(t);
                } else {
                    const promise = checkJellyfin(t);
                    checkCache.set(t, promise);
                    exists = await promise;
                }
                
                if (exists) return true; // Stop early if we found a match!
            }
            return false;
        })();

        checkSequence.then(exists => {
            uiUpdater(exists);
            checkedTotal++;
            updateGlobalStatus();
        });
    }

    function updateGlobalStatus() {
        if (checkedTotal > 0) {
            showStatus(`🔍 Sprawdzono ${checkedTotal} torrentów...`, '#2196f3');
            clearTimeout(window.statusHideTimeout);
            window.statusHideTimeout = setTimeout(() => {
                if (statusBar) statusBar.style.opacity = '0';
            }, 3000);
        }
    }

    // 2. Library Check (via Background Service Worker)
    async function checkJellyfin(title) {
        return new Promise((resolve) => {
            chrome.runtime.sendMessage({ type: 'jellyfinCheck', title }, (response) => {
                if (chrome.runtime.lastError) {
                    console.error('Extension message error:', chrome.runtime.lastError);
                    resolve(false);
                } else if (response && response.success) {
                    resolve(response.exists);
                } else {
                    console.error('Jellyfin check error:', response ? response.error : 'Unknown');
                    resolve(false);
                }
            });
        });
    }

    // 3. Scanning Logic
    function scanPage() {
        // A. Posters
        document.querySelectorAll('.box_poster_all_new_box_last_movies:not(.th-processed), .box_poster_all:not(.th-processed)').forEach(el => {
            el.classList.add('th-processed');
            const link = el.querySelector('a');
            if (link) {
                const title = link.getAttribute('title') || link.innerText;
                addCheck(el, title, (exists) => injectPosterIndicator(el, exists));
            }
        });

        // B. Sidebar / Lists
        document.querySelectorAll('a.ostatnie_30:not(.th-processed), .tTable a.title:not(.th-processed)').forEach(link => {
            link.classList.add('th-processed');
            addCheck(link, link.innerText, (exists) => injectInlineIndicator(link, exists));
        });

        // C. Tables
        document.querySelectorAll('.torrent_table tbody tr:not(.th-processed), table.t_table tbody tr:not(.th-processed)').forEach(row => {
            row.classList.add('th-processed');
            const link = row.querySelector('td:nth-child(2) a') || row.querySelector('a');
            if (link) addCheck(row, link.innerText, (exists) => injectRowIndicator(row, exists));
        });

        // D. Generic and center table links
        document.querySelectorAll('a.torrent-name-2:not(.th-processed), a.torrent-name:not(.th-processed), .box_list_all_new_box_last_movies a:not(.th-processed)').forEach(link => {
            link.classList.add('th-processed');
            addCheck(link, link.innerText, (exists) => injectInlineIndicator(link, exists));
        });
    }

    // 4. UI Injectors
    function createBadge(exists) {
        const span = document.createElement('span');
        span.className = 'torrenthelper-badge th-badge';
        span.style = `display: inline-block; margin-left: 8px; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: bold; color: #fff; vertical-align: middle; border: 1px solid rgba(255,255,255,0.2); cursor: help;`;
        if (exists) {
            span.innerText = "✅ MAM";
            span.style.background = "#4caf50";
            span.title = "Ten plik istnieje w twojej bibliotece Jellyfin.";
        } else {
            span.innerText = "📥 POBIERZ";
            span.style.background = "#2196f3";
            span.title = "Nie znaleziono pliku w bibliotece.";
        }
        return span;
    }

    function injectInlineIndicator(link, exists) {
        if (link.nextElementSibling?.classList.contains('th-badge')) return;
        const badge = createBadge(exists);
        link.after(badge);
        if (exists) {
            link.style.opacity = "0.6";
        } else {
            link.style.opacity = "1";
            link.style.fontWeight = "bold";
        }
    }

    function injectRowIndicator(row, exists) {
        const target = row.querySelector('td:nth-child(2)') || row;
        if (target.querySelector('.th-badge')) return;
        const badge = createBadge(exists);
        target.appendChild(badge);
        if (exists) {
            row.style.borderLeft = "4px solid #4caf50";
            row.style.opacity = "0.7";
        }
    }

    function injectPosterIndicator(container, exists) {
        if (container.querySelector('.th-badge')) return;
        if (exists) {
            container.style.opacity = "0.4";
            container.style.position = "relative";
            const badge = createBadge(true);
            badge.style.position = "absolute"; 
            badge.style.top = "5px"; 
            badge.style.right = "5px";
            container.appendChild(badge);
        }
    }

    // 5. Execution & Observation
    console.log("🌊 TorrentHelper: Starting scan...");
    scanPage();

    // Debounced MutationObserver for dynamic content
    let debounceTimer;
    const observer = new MutationObserver(() => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            // Only scan if elements changed
            scanPage();
        }, 500);
    });

    observer.observe(document.body, { childList: true, subtree: true });

})();