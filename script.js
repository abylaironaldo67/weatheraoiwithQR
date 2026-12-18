const WEATHER = {
  0: ['☀️', 'Ясно'], 1: ['🌤️', 'Почти ясно'], 2: ['⛅', 'Переменная облачность'], 3: ['☁️', 'Пасмурно'],
  45: ['🌫️', 'Туман'], 48: ['🌫️', 'Изморозь'],
  51: ['🌦️', 'Морось'], 53: ['🌦️', 'Морось'], 55: ['🌦️', 'Сильная морось'],
  61: ['🌧️', 'Небольшой дождь'], 63: ['🌧️', 'Дождь'], 65: ['🌧️', 'Сильный дождь'],
  71: ['🌨️', 'Небольшой снег'], 73: ['🌨️', 'Снег'], 75: ['❄️', 'Сильный снег'],
  80: ['🌦️', 'Ливень'], 81: ['🌧️', 'Ливень'], 82: ['⛈️', 'Сильный ливень'],
  95: ['⛈️', 'Гроза'], 96: ['⛈️', 'Гроза с градом'], 99: ['⛈️', 'Гроза с градом']
};
const getWeather = code => WEATHER[code] || ['🌡️', 'Без описания'];
const $ = id => document.getElementById(id);

async function findCity(name) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=ru`;
  const data = await (await fetch(url)).json();
  if (!data.results) throw new Error('Город не найден');
  return data.results[0];
}

async function getForecast(lat, lon) {
  const url = 'https://api.open-meteo.com/v1/forecast'
    + `?latitude=${lat}&longitude=${lon}`
    + '&current=temperature_2m,pressure_msl,weather_code'
    + '&hourly=precipitation_probability'
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,sunrise,sunset'
    + '&timezone=auto';
  return (await fetch(url)).json();
}

async function getAirQuality(lat, lon) {
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi`;
  const data = await (await fetch(url)).json();
  return data.current.us_aqi;
}

function setStatus(id, text, cls) {
  $(id).textContent = text;
  $(id).className = 'status ' + cls;
}

function showAir(aqi) {
  $('aqi').textContent = aqi ?? '—';
  if (aqi == null) return setStatus('aqiText', '', '');
  if (aqi <= 50) setStatus('aqiText', 'Хорошо', 'good');
  else if (aqi <= 100) setStatus('aqiText', 'Умеренно', 'mid');
  else setStatus('aqiText', 'Вредно', 'bad');
}

function drawChart(hourly) {
  let line = '';
  for (let i = 0; i < 24; i++) {
    const x = (i / 23) * 300;
    const y = 80 - hourly[i] * 0.75;
    line += (i === 0 ? 'M' : 'L') + x + ',' + y + ' ';
  }
  $('chart').innerHTML = `<path d="${line} L300,80 L0,80 Z"></path>`;
}

function show(city, data, aqi) {
  const c = data.current;
  const d = data.daily;
  const [icon, text] = getWeather(c.weather_code);

  $('icon').textContent = icon;
  $('temp').textContent = Math.round(c.temperature_2m);
  $('name').textContent = city.name;
  $('weekday').textContent = new Date(c.time).toLocaleDateString('ru-RU', { weekday: 'long' });
  $('desc').textContent = text;
  $('min').textContent = Math.round(d.temperature_2m_min[0]) + '°C';
  $('max').textContent = Math.round(d.temperature_2m_max[0]) + '°C';

  let daysHtml = '';
  for (let i = 0; i < d.time.length; i++) {
    const name = new Date(d.time[i]).toLocaleDateString('ru-RU', { weekday: 'short' });
    daysHtml += `<div class="day ${i === 0 ? 'today' : ''}">
      <div>${name}</div>
      <div class="ico">${getWeather(d.weather_code[i])[0]}</div>
      <div>${Math.round(d.temperature_2m_max[i])}°</div>
    </div>`;
  }
  $('days').innerHTML = daysHtml;

  showAir(aqi);

  const uv = d.uv_index_max[0];
  $('uv').textContent = Math.round(uv);
  if (uv < 3) setStatus('uvText', 'Низкий', 'good');
  else if (uv < 6) setStatus('uvText', 'Умеренный', 'mid');
  else setStatus('uvText', 'Высокий', 'bad');

  const p = Math.round(c.pressure_msl);
  $('pressure').textContent = p;
  if (p < 1000) setStatus('pressureText', 'Низкое', 'mid');
  else if (p > 1020) setStatus('pressureText', 'Высокое', 'mid');
  else setStatus('pressureText', 'Нормальное', 'good');

  drawChart(data.hourly.precipitation_probability);
  $('sunrise').textContent = d.sunrise[0].slice(11, 16);
  $('sunset').textContent = d.sunset[0].slice(11, 16);
}

async function search(name) {
  $('error').textContent = '';
  try {
    const city = await findCity(name);
    const data = await getForecast(city.latitude, city.longitude);

    let aqi = null;
    try { aqi = await getAirQuality(city.latitude, city.longitude); } catch (e) {}

    show(city, data, aqi);
  } catch (e) {
    $('error').textContent = e.message === 'Город не найден'
      ? 'Город не найден. Проверьте название.'
      : 'Не удалось загрузить погоду.';
  }
}

$('form').addEventListener('submit', e => {
  e.preventDefault();
  search($('city').value.trim());
});

search($('city').value);
