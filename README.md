# 🌤️ Weer & 🗞️ News — mini-app (Week 2)

**Live:** https://weather-news-zeta.vercel.app/  
**Repo:** https://github.com/pxndofn-arch/weather-news

Een compacte webapp om **steden te zoeken**, **huidig weer** te bekijken, **favorieten** op te slaan (localStorage) en **tech-headlines** te lezen (Hacker News). V2 bevat ook een **24-uurs temperatuur-grafiek** zonder externe chart-library.

---

## ✨ Features
- 🔎 **Zoeken met debounce** (sneller gevoel, minder requests)
- 🌡️ **Huidig weer** (Open-Meteo, geen API-key)
- 📈 **Volgende 24 uur** lijn-grafiek (canvas, no libs)
- ⭐ **Favorieten** (opslaan/verwijderen met localStorage + autoload laatste stad)
- 📰 **Tech News** (Hacker News top-stories, zonder key)
- ✅ **States**: loading spinners, lege en fout-meldingen
- 📱 **Responsive** donkere UI

---

## 🧰 Tech
- **HTML/CSS/JS** (vanilla, ES modules)
- **Open-Meteo Geocoding & Forecast** (zonder API-key)
- **Hacker News Firebase API** (zonder API-key)
- **Vercel** voor hosting

---

## 🚀 Snel starten (lokaal)
```bash
# vereisten: alleen een browser
# open het project en dubbelklik op index.html
