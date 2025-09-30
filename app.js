const els = {
  q: document.getElementById('q'),
  btnSearch: document.getElementById('btnSearch'),
  results: document.getElementById('results'),
  weather: document.getElementById('weather'),
  favs: document.getElementById('favs'),
  news: document.getElementById('news'),
  chart: document.getElementById('chart'),
  chartHint: document.getElementById('chartHint'),
};

const FAV_KEY = 'weather_favs_v1';
const LAST_KEY = 'weather_last_v1';

const WMAP = {
  0:'Helder ☀️',1:'Meest helder 🌤️',2:'Deels bewolkt ⛅',3:'Bewolkt ☁️',
  45:'Mist 🌫️',48:'Bevroren mist 🌫️',51:'Motregen licht 🌧️',53:'Motregen 🌧️',55:'Motregen zwaar 🌧️',
  61:'Regen licht 🌧️',63:'Regen 🌧️',65:'Regen zwaar 🌧️',
  80:'Buien licht 🌦️',81:'Buien 🌦️',82:'Buien zwaar 🌧️',
  71:'Sneeuw licht ❄️',73:'Sneeuw ❄️',75:'Sneeuw zwaar ❄️',
  95:'Onweer ⛈️',96:'Onweer (hagel) ⛈️',99:'Hevig onweer ⛈️'
};

function getFavs(){ try { return JSON.parse(localStorage.getItem(FAV_KEY)) ?? []; } catch { return []; } }
function setFavs(list){ localStorage.setItem(FAV_KEY, JSON.stringify(list)); renderFavs(); }
function setLast(obj){ localStorage.setItem(LAST_KEY, JSON.stringify(obj)); }
function getLast(){ try { return JSON.parse(localStorage.getItem(LAST_KEY)); } catch { return null; } }

function debounce(fn, ms=300){ let t; return (...a)=>{ clearTimeout(t); t=setTimeout(()=>fn(...a), ms); }; }
function cityLabel(c){ return `${c.name}${c.country ? ', ' + c.country : ''}${c.admin1 ? ' · ' + c.admin1 : ''}`; }
function cEl(tag, cls, html){ const el=document.createElement(tag); if(cls) el.className=cls; if(html) el.innerHTML=html; return el; }

async function searchCity(q){
  if(!q){ els.results.classList.add('empty'); els.results.textContent = 'Typ om te zoeken…'; return; }
  els.results.classList.remove('empty'); els.results.innerHTML = '<div class="spinner"></div>';
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=nl&format=json`;
  try{
    const data = await (await fetch(url)).json();
    renderResults(data.results ?? []);
  }catch(e){
    els.results.innerHTML = `<small>Kon niet laden (${e?.message||'onbekend'}).</small>`;
  }
}

function renderResults(list){
  els.results.innerHTML = '';
  if(!list.length){ els.results.classList.add('empty'); els.results.textContent = 'Geen resultaten.'; return; }
  list.forEach(c => {
    const label = cityLabel(c);
    const isFav = !!getFavs().find(f => f.lat===c.latitude && f.lon===c.longitude);
    const div = cEl('div', 'city', `
      <div>
        <strong>${label}</strong><br/>
        <small>lat ${c.latitude.toFixed(2)} · lon ${c.longitude.toFixed(2)}</small>
      </div>
      <div class="row">
        <button class="btn" data-show>Toon weer</button>
        <button class="btn star" data-star>${isFav ? '★' : '☆'}</button>
      </div>
    `);
    div.querySelector('[data-show]').onclick = () => getWeather(c.latitude, c.longitude, label, true);
    div.querySelector('[data-star]').onclick = () => toggleFav({name:label, lat:c.latitude, lon:c.longitude}, div.querySelector('[data-star]'));
    els.results.appendChild(div);
  });
}

function toggleFav(item, starBtn){
  const favs = getFavs();
  const i = favs.findIndex(f => f.lat===item.lat && f.lon===item.lon);
  if(i>=0){ favs.splice(i,1); starBtn.textContent='☆'; }
  else { favs.push(item); starBtn.textContent='★'; }
  setFavs(favs);
}

async function getWeather(lat, lon, label, setAsLast=false){
  els.weather.innerHTML = '<div class="spinner"></div>';
  els.chartHint.style.display='block';
  clearChart();

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m&forecast_days=2&timezone=auto`;
  try{
    const data = await (await fetch(url)).json();
    const w = data.current_weather;
    const desc = WMAP[w.weathercode] ?? `Code ${w.weathercode}`;
    els.weather.classList.remove('muted');
    els.weather.innerHTML = `
      <div class="row" style="justify-content:space-between">
        <div>
          <h3 style="margin:0">${label}</h3>
          <small>${desc} • update ${w.time.replace('T',' ')}</small>
        </div>
        <div style="text-align:right">
          <div style="font-size:2rem; font-weight:800">${Math.round(w.temperature)}°C</div>
          <small>Wind ${Math.round(w.windspeed)} km/u</small>
        </div>
      </div>`;

    // 24 uur vanaf nu
    const times = data.hourly.time.map(t => new Date(t));
    const temps = data.hourly.temperature_2m;
    const now = new Date();
    const from = times.findIndex(t => t >= now);
    const sliceT = times.slice(from, from+24);
    const sliceV = temps.slice(from, from+24);
    drawChart(els.chart, sliceT, sliceV);
    els.chartHint.style.display='none';

    if(setAsLast) setLast({lat, lon, label});
  }catch(e){
    els.weather.innerHTML = `<small>Kon weer niet laden (${e?.message||'onbekend'}).</small>`;
  }
}

function clearChart(){ const ctx = els.chart.getContext('2d'); ctx.clearRect(0,0,els.chart.width,els.chart.height); }

function drawChart(canvas, xs, ys){
  const ctx = canvas.getContext('2d');
  const W = canvas.width = canvas.clientWidth * (window.devicePixelRatio||1);
  const H = canvas.height = canvas.getAttribute('height') * (window.devicePixelRatio||1);
  const pad = 28;
  const min = Math.min(...ys), max = Math.max(...ys);
  const x = i => pad + (W-2*pad) * (i/(ys.length-1||1));
  const y = v => H-pad - (H-2*pad) * ((v-min)/((max-min)||1));

  // grid
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,.08)';
  for(let i=0;i<5;i++){ const gy = pad + i*((H-2*pad)/4); ctx.beginPath(); ctx.moveTo(pad,gy); ctx.lineTo(W-pad,gy); ctx.stroke(); }

  // line
  ctx.lineWidth = 2; ctx.strokeStyle = '#ffb366';
  ctx.beginPath(); ctx.moveTo(x(0), y(ys[0]));
  for(let i=1;i<ys.length;i++){ ctx.lineTo(x(i), y(ys[i])); }
  ctx.stroke();

  // points
  ctx.fillStyle = '#ffc899';
  for(let i=0;i<ys.length;i++){ ctx.beginPath(); ctx.arc(x(i), y(ys[i]), 3.5, 0, Math.PI*2); ctx.fill(); }

  // labels min/max
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`${Math.round(min)}°C`, 6, H-8);
  ctx.fillText(`${Math.round(max)}°C`, 6, 16);
}

function renderFavs(){
  const favs = getFavs();
  els.favs.innerHTML = '';
  if(!favs.length){ els.favs.classList.add('muted'); els.favs.textContent = 'Nog geen favorieten.'; return; }
  els.favs.classList.remove('muted');
  favs.forEach(f => {
    const div = cEl('div', 'city', `
      <div><strong>${f.name}</strong><br/><small>lat ${f.lat.toFixed(2)} · lon ${f.lon.toFixed(2)}</small></div>
      <div class="row">
        <button class="btn" data-show>Toon weer</button>
        <button class="btn star" data-del>✕</button>
      </div>`);
    div.querySelector('[data-show]').onclick = () => getWeather(f.lat, f.lon, f.name, true);
    div.querySelector('[data-del]').onclick = () => { setFavs(getFavs().filter(x => !(x.lat===f.lat && x.lon===f.lon))); };
    els.favs.appendChild(div);
  });
}

async function fetchNews(){
  try{
    const ids = await (await fetch('https://hacker-news.firebaseio.com/v0/topstories.json')).json();
    const top10 = ids.slice(0,10);
    const items = await Promise.all(top10.map(async id => {
      const data = await (await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`)).json();
      return { title: data.title, url: data.url || `https://news.ycombinator.com/item?id=${id}` };
    }));
    els.news.classList.remove('loading'); els.news.innerHTML = '';
    items.forEach(i => {
      const a = document.createElement('a');
      a.href = i.url; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = '• ' + i.title;
      els.news.appendChild(a);
    });
  }catch(e){
    els.news.classList.remove('loading');
    els.news.textContent = 'Kon news niet laden.';
  }
}

// Events
els.btnSearch.onclick = () => searchCity(els.q.value.trim());
els.q.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); searchCity(els.q.value.trim()); } });
els.q.addEventListener('input', debounce(() => searchCity(els.q.value.trim()), 350));

// Init
renderFavs();
fetchNews();
const last = getLast(); if(last){ getWeather(last.lat, last.lon, last.label); }
