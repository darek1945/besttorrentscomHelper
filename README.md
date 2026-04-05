# 🌊 TorrentHelper (v1.1)

![TorrentHelper Logo](icons/logo.png)

**An intelligent companion for Best-Torrents.com & Jellyfin.**  
*Inteligentny asystent dla Best-Torrents.com oraz Jellyfin.*

---

## 🌟 English Description

**TorrentHelper** is a browser extension designed to streamline your media management. It automatically scans the movie and series listings on `best-torrents.com` and checks if you already have them in your **Jellyfin** library. No more manual searching to see if you've already downloaded that 4K remaster!

### ✨ Features
- **🔍 Smart Scanning**: Automatically detects titles on posters, lists, and tables.
- **🧬 Intelligent Matching**: Handles dual-language titles (e.g., *Polish / English*) and uses fuzzy matching to skip metadata like "1080p", "WEB-DL", or "Lektor".
- **⚡ Performance Caching**: Remembers results for 24 hours (found) or 10 minutes (not found) to keep your Jellyfin server happy.
- **🎨 Visual Clarity**:
  - ✅ **MAM** (Got it): Highlights items you already own.
  - 📥 **POBIERZ** (Download): Marks missing items clearly.
  - Fades out items already in your library to help you focus on new content.

### 🚀 Installation
1. Download or clone this repository.
2. Open Chrome/Edge and go to `chrome://extensions/`.
3. Enable **"Developer mode"** in the top right.
4. Click **"Load unpacked"** and select the extension folder.

### ⚙️ Configuration
1. Click the TorrentHelper icon in your browser toolbar.
2. Enter your **Jellyfin Server URL** (e.g., `http://192.168.1.100:8096`).
3. Enter your **API Key** (generate one in Jellyfin: *Dashboard -> API Keys*).
4. Click **Save & Check**.

---

## 🇵🇱 Opis po Polsku

**TorrentHelper** to rozszerzenie przeglądarkowe stworzone, aby ułatwić zarządzanie Twoją biblioteką multimediów. Automatycznie skanuje listy filmów i seriali na stronie `best-torrents.com` i sprawdza, czy masz je już w swojej bibliotece **Jellyfin**. Koniec z ręcznym sprawdzaniem, czy ten konkretny remaster 4K już u Ciebie gości!

### ✨ Funkcje
- **🔍 Inteligentne Skanowanie**: Automatycznie wykrywa tytuły na plakatach, listach i w tabelach.
- **🧬 Zaawansowane Dopasowanie**: Obsługuje dwujęzyczne tytuły (np. *Polski / Angielski*) i ignoruje zbędne metadane typu "1080p", "Lektor", "WEB-DL".
- **⚡ Pamięć Podręczna (Cache)**: Zapamiętuje wyniki na 24h (znalezione) lub 10 min (nieznalezione), aby nie obciążać serwera Jellyfin.
- **🎨 Czytelność Wizualna**:
  - ✅ **MAM**: Wyróżnia filmy, które już masz.
  - 📥 **POBIERZ**: Jasno oznacza brakujące pozycje.
  - Przyciemnia elementy, które już posiadasz, pozwalając skupić się na nowościach.

### 🚀 Instalacja
1. Pobierz lub sklonuj to repozytorium.
2. Otwórz Chrome/Edge i przejdź do `chrome://extensions/`.
3. Włącz **"Tryb programisty"** (Developer mode) w prawym górnym rogu.
4. Kliknij **"Załaduj rozpakowane"** (Load unpacked) i wybierz folder z rozszerzeniem.

### ⚙️ Konfiguracja
1. Kliknij ikonkę TorrentHelper na pasku narzędzi.
2. Wpisz **URL swojego serwera Jellyfin** (np. `http://192.168.1.100:8096`).
3. Wpisz swój **Klucz API** (wygeneruj go w Jellyfin: *Panel sterowania -> Klucze API*).
4. Kliknij **Zapisz i sprawdź**.

---

## 🔒 Privacy & Security / Prywatność i Bezpieczeństwo
All communication happens directly between your browser and your local Jellyfin server. No data is sent to third-party servers.  
*Cała komunikacja odbywa się bezpośrednio między Twoją przeglądarką a lokalnym serwerem Jellyfin. Żadne dane nie są wysyłane na zewnętrzne serwery.*

---

**Created by darek1945**
