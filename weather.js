const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const weatherCard = document.getElementById('weatherCard');
const cityName = document.getElementById('cityName');
const weatherDate = document.getElementById('weatherDate');
const weatherDesc = document.getElementById('weatherDesc');
const temperature = document.getElementById('temperature');
const humidity = document.getElementById('humidity');
const feelsLike = document.getElementById('feelsLike');
const weatherIcon = document.getElementById('weatherIcon');
const prevDayBtn = document.getElementById('prevDay');
const nextDayBtn = document.getElementById('nextDay');
const forecastContainer = document.getElementById('forecastContainer');

const weatherIcons = {
    'clear': 'fa-sun',
    'cloudy': 'fa-cloud',
    'partly-cloudy': 'fa-cloud-sun',
    'rainy': 'fa-cloud-rain',
    'stormy': 'fa-bolt',
    'snowy': 'fa-snowflake',
    'windy': 'fa-wind',
    'foggy': 'fa-smog'
};

let forecast = [];
let currentDay = 0;
let currentCity = "İstanbul";

function formatFullDate(dateStr) {
    const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    const parts = dateStr.split('.');
    if (parts.length === 2) {
        const day = parseInt(parts[0], 10);
        const monthIndex = parseInt(parts[1], 10) - 1;
        if (monthIndex >= 0 && monthIndex < 12) {
            return `${day} ${months[monthIndex]}`;
        }
    }
    return dateStr;
}

function showWeather(index) {
    const data = forecast[index];

    cityName.textContent = data.city || '-';
    weatherDate.textContent = `${formatFullDate(data.date)} ${data.dayName || ''}`;
    weatherDesc.textContent = data.description || '-';

    const maxTemp = data.maxTemp !== undefined ? data.maxTemp : (data.temperature || 0);
    const minTemp = data.minTemp !== undefined ? data.minTemp : (data.temperature || 0);
    temperature.innerHTML = `${data.temperature ?? 0}°C<br><small>Y: ${maxTemp}° D: ${minTemp}°</small>`;

    humidity.textContent = `${data.humidity ?? '-'}%`;
    const feels = data.feelsLike !== undefined ? data.feelsLike : (data.temperature || 0);
    feelsLike.textContent = `${feels}°C`;

    const nightTemp = document.getElementById('nightTemp');
    nightTemp.textContent = data.nightTemp ? `${data.nightTemp}°C` : '-';

    const iconClass = weatherIcons[data.mainCondition] || 'fa-cloud';
    weatherIcon.innerHTML = `<i class="fas ${iconClass}"></i>`;

    updateBackground(data.temperature ?? 0);

    prevDayBtn.disabled = index === 0;
    nextDayBtn.disabled = index === forecast.length - 1;

    document.querySelectorAll('.forecast-day').forEach((el, i) => {
        el.classList.toggle('active', i === index);
    });
}

function updateBackground(temp) {
    let gradient;
    if (temp < 10) gradient = 'linear-gradient(135deg, #1a2980, #26d0ce)';
    else if (temp < 20) gradient = 'linear-gradient(135deg, #3494E6, #EC6EAD)';
    else if (temp < 30) gradient = 'linear-gradient(135deg, #ff7e5f, #feb47b)';
    else gradient = 'linear-gradient(135deg, #ff416c, #ff4b2b)';
    document.body.style.background = gradient;
}

function generateForecastDays() {
    forecastContainer.innerHTML = '';
    forecast.forEach((day, index) => {
        const dayEl = document.createElement('div');
        dayEl.className = `forecast-day ${index === currentDay ? 'active' : ''}`;
        dayEl.innerHTML = `
            <i class="fas ${weatherIcons[day.mainCondition] || 'fa-cloud'}"></i>
            <div class="day-name">${day.dayName || '-'}</div>
            <div class="day-date">${day.date || '-'}</div>
            <div class="forecast-temp">${day.temperature ?? '-'}°</div>
        `;
        dayEl.addEventListener('click', () => {
            currentDay = index;
            showWeather(currentDay);
        });
        forecastContainer.appendChild(dayEl);
    });
}

async function fetchWeather(city) {
    try {
        const response = await fetch(`weather.php?city=${encodeURIComponent(city)}`);
        if (!response.ok) throw new Error(`API ${response.status} hatası döndürdü`);
        const data = await response.json();
        if (!data.success || !data.data) throw new Error(data.error || 'Hava durumu alınamadı');

        forecast = data.data.map(day => ({
            city: day.city,
            date: day.date,
            dayName: day.dayName,
            temperature: Number.isFinite(day.temperature) ? day.temperature : 0,
            feelsLike: Number.isFinite(day.feelsLike) ? day.feelsLike : day.temperature,
            description: day.description || 'Belirsiz',
            humidity: day.humidity ?? '-',
            nightTemp: Number.isFinite(day.nightTemp) ? day.nightTemp : null,
            maxTemp: Number.isFinite(day.maxTemp) ? day.maxTemp : day.temperature,
            minTemp: Number.isFinite(day.minTemp) ? day.minTemp : day.temperature,
            mainCondition: day.mainCondition || 'cloudy'
        }));

        currentDay = 0;
        showWeather(currentDay);
        generateForecastDays();
        weatherCard.classList.add('show');

    } catch (error) {
        console.error('Hata:', error);
    }
}

searchBtn.addEventListener('click', () => {
    const city = cityInput.value.trim();
    if (!city) return;
    currentCity = city;
    fetchWeather(city);
    cityInput.value = '';
});

prevDayBtn.addEventListener('click', () => {
    if (currentDay > 0) {
        currentDay--;
        showWeather(currentDay);
    }
});

nextDayBtn.addEventListener('click', () => {
    if (currentDay < forecast.length - 1) {
        currentDay++;
        showWeather(currentDay);
    }
});

cityInput.addEventListener('keypress', e => {
    if (e.key === 'Enter') searchBtn.click();
});

fetchWeather('İstanbul');
cityInput.value = 'İstanbul';
