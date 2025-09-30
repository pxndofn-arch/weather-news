const els = {
  q: document.getElementById('q'),
  btnSearch: document.getElementById('btnSearch'),
  results: document.getElementById('results'),
  weather: document.getElementById('weather'),
  favs: document.getElementById('favs'),
  news: document.getElementById('news'),
};

const FAV_KEY = 'weather_favs_v1';

function getFavs(){ try { return JSON.parse(localStorage.getItem(FAV_KEY)) ?? []; } catch { return []; } }
function setFavs(list){ localStorage.setItem(FAV_KEY, JSON.stringify(list)); renderFavs(); }

function c(tag, cls){ const el=document.createElement(tag); if(cls) el.className=cls; return el; }
function cEl(tag, cls, html){ const el = document.createElement(tag); if(cls) el.className = cls; if(html) el.innerHTML = html; return el; }
function cityLabel(c){ return `${c.name}${c.country ? ', ' + c.country : ''}${c.admin1 ? ' · ' + c.admin1 : ''}`; }

async function searchCity(q){
  els.results.innerHTML = '';
  if(!q) return;
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=nl&format=json`;
  try{
    const res = await fetch(url);
    const data = await res.json();
    renderResults(data.results ?? []);
  }catch(e){
    els.results.innerHTML = `<small>Kon niet laden (${e?.message||'onbekend'}).</small>`;
  }
}

function renderResults(list){
  els.results.innerHTML = '';
  if(!list.length){ els.results.innerHTML = '<small>Geen resultaten.</small>'; return; }
  list.forEach(c => {
    const div = cEl('div', 'city', `
      <div>
        <strong>${cityLabel(c)}</strong><br/>
        <small>lat ${c.latitude.toFixed(2)} · lon ${c.longitude.toFixed(2)}</small>
      </div>
      <div class="row">
        <button class="btn" data-show>Toon weer</button>
        <button class="btn" data-save>★ Bewaar</button>
      </div>
    `);
    div.querySelector('[data-show]').onclick = () => getWeather(c.latitude, c.longitude, cityLabel(c));
    div.querySelector('[data-save]').onclick = () => saveFav(c);
    els.results.appendChild(div);
  });
}

function saveFav(c){
  const favs = getFavs();
  if(!favs.find(f => f.lat===c.latitude && f.lon===c.longitude)){
    favs.push({name:cityLabel(c), lat:c.latitude, lon:c.longitude});
    setFavs(favs);
  }
}

async function getWeather(lat, lon, label){
  els.weather.innerHTML = 'Laden...';
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;
  try{
    const res = await fetch(url);
    const data = await res.json();
    const w = data.current_weather;
    els.weather.classList.remove('muted');
    els.weather.innerHTML = `
      <div class="row" style="justify-content:space-between">
        <div>
          <h3 style="margin:0">${label}</h3>
          <small>Laatste update: ${w.time.replace('T',' ')}</small>
        </div>
        <div style="text-align:right">
          <div style="font-size:2rem; font-weight:800">${Math.round(w.temperature)}°C</div>
          <small>Wind ${Math.round(w.windspeed)} km/u • code ${w.weathercode}</small>
        </div>
      </div>`;
  }catch(e){
    els.weather.innerHTML = `<small>Kon weer niet laden (${e?.message||'onbekend'}).</small>`;
  }
}

function renderFavs(){
  const favs = getFavs();
  els.favs.innerHTML = '';
  if(!favs.length){ els.favs.classList.add('muted'); els.favs.textContent = 'Nog geen favorieten.'; return; }
  els.favs.classList.remove('muted');
  favs.forEach(f => {
    const div = c('div', 'city');
    div.innerHTML = `
      <div><strong>${f.name}</strong><br/><small>lat ${f.lat.toFixed(2)} · lon ${f.lon.toFixed(2)}</small></div>
      <div class="row">
        <button class="btn" data-show>Toon weer</button>
        <button class="btn" data-del>Verwijder</button>
      </div>`;
    div.querySelector('[data-show]').onclick = () => getWeather(f.lat, f.lon, f.name);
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
    els.news.innerHTML = '';
    items.forEach(i => {
      const a = document.createElement('a');
      a.href = i.url; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = '• ' + i.title;
      els.news.appendChild(a);
    });
  }catch(e){
    els.news.textContent = 'Kon news niet laden.';
  }
}

els.btnSearch.onclick = () => searchCity(els.q.value.trim());
els.q.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); searchCity(els.q.value.trim()); } });

renderFavs();
fetchNews();
