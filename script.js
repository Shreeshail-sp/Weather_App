/* =============================================
   WeatherVue — Application Logic
   ============================================= */

// ===== Configuration =====
const CONFIG = {
    API_KEY: '4c9d43b951a20cf1832a35dcaa7626cf', // Replace with your OpenWeatherMap API key
    BASE_URL: 'https://api.openweathermap.org/data/2.5',
    ICON_URL: 'https://openweathermap.org/img/wn',
    STORAGE_KEYS: {
        FAVORITES: 'weathervue_favorites',
        THEME: 'weathervue_theme',
        UNITS: 'weathervue_units',
        LAST_CITY: 'weathervue_last_city'
    }
};

// ===== App State =====
const state = {
    currentCity: '',
    currentCountry: '',
    units: localStorage.getItem(CONFIG.STORAGE_KEYS.UNITS) || 'metric',
    theme: localStorage.getItem(CONFIG.STORAGE_KEYS.THEME) || 'dark',
    favorites: JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.FAVORITES) || '[]'),
    weatherData: null,
    forecastData: null,
    isLoading: false
};

// ===== DOM Elements =====
const dom = {
    // Controls
    themeToggle: document.getElementById('themeToggle'),
    unitToggle: document.getElementById('unitToggle'),
    unitLabel: document.getElementById('unitLabel'),
    searchInput: document.getElementById('searchInput'),
    searchBtn: document.getElementById('searchBtn'),
    locationBtn: document.getElementById('locationBtn'),

    // Sections
    weatherContent: document.getElementById('weatherContent'),
    loadingSection: document.getElementById('loadingSection'),
    errorSection: document.getElementById('errorSection'),
    alertsSection: document.getElementById('alertsSection'),
    favoritesSection: document.getElementById('favoritesSection'),

    // Weather display
    weatherBg: document.getElementById('weatherBg'),
    weatherParticles: document.getElementById('weatherParticles'),
    cityName: document.getElementById('cityName'),
    dateTime: document.getElementById('dateTime'),
    weatherIcon: document.getElementById('weatherIcon'),
    currentTemp: document.getElementById('currentTemp'),
    weatherDesc: document.getElementById('weatherDesc'),
    feelsLike: document.getElementById('feelsLike'),
    humidity: document.getElementById('humidity'),
    windSpeed: document.getElementById('windSpeed'),
    pressure: document.getElementById('pressure'),
    visibility: document.getElementById('visibility'),
    uvIndex: document.getElementById('uvIndex'),

    // Forecast
    forecastGrid: document.getElementById('forecastGrid'),

    // Favorites
    addFavBtn: document.getElementById('addFavBtn'),
    favoritesList: document.getElementById('favoritesList'),
    noFavorites: document.getElementById('noFavorites'),

    // Alerts
    alertBanner: document.getElementById('alertBanner'),
    alertTitle: document.getElementById('alertTitle'),
    alertDesc: document.getElementById('alertDesc'),
    alertDismiss: document.getElementById('alertDismiss'),

    // Error
    errorMessage: document.getElementById('errorMessage'),
    retryBtn: document.getElementById('retryBtn')
};

// ===== API Functions =====
async function fetchCurrentWeather(city) {
    const url = `${CONFIG.BASE_URL}/weather?q=${encodeURIComponent(city)}&units=${state.units}&appid=${CONFIG.API_KEY}`;
    const res = await fetch(url);
    if (!res.ok) {
        if (res.status === 404) throw new Error(`City "${city}" not found. Please check the spelling.`);
        if (res.status === 401) throw new Error('Invalid API key. Please update your OpenWeatherMap API key.');
        throw new Error('Failed to fetch weather data. Please try again.');
    }
    return res.json();
}

async function fetchForecast(city) {
    const url = `${CONFIG.BASE_URL}/forecast?q=${encodeURIComponent(city)}&units=${state.units}&appid=${CONFIG.API_KEY}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch forecast data.');
    return res.json();
}

async function fetchWeatherByCoords(lat, lon) {
    const url = `${CONFIG.BASE_URL}/weather?lat=${lat}&lon=${lon}&units=${state.units}&appid=${CONFIG.API_KEY}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch weather for your location.');
    return res.json();
}

async function fetchForecastByCoords(lat, lon) {
    const url = `${CONFIG.BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=${state.units}&appid=${CONFIG.API_KEY}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch forecast data.');
    return res.json();
}

// ===== UI State Management =====
function showLoading() {
    dom.loadingSection.classList.remove('hidden');
    dom.weatherContent.classList.add('hidden');
    dom.errorSection.classList.add('hidden');
    state.isLoading = true;
}

function hideLoading() {
    dom.loadingSection.classList.add('hidden');
    state.isLoading = false;
}

function showError(message) {
    hideLoading();
    dom.weatherContent.classList.add('hidden');
    dom.errorSection.classList.remove('hidden');
    dom.errorMessage.textContent = message;
}

function showWeather() {
    hideLoading();
    dom.errorSection.classList.add('hidden');
    dom.weatherContent.classList.remove('hidden');
}

// ===== Weather Data Rendering =====
function renderCurrentWeather(data) {
    state.weatherData = data;
    state.currentCity = data.name;
    state.currentCountry = data.sys.country;

    // Save last city
    localStorage.setItem(CONFIG.STORAGE_KEYS.LAST_CITY, data.name);

    const unitSymbol = state.units === 'metric' ? '°C' : '°F';
    const windUnit = state.units === 'metric' ? 'm/s' : 'mph';

    dom.cityName.textContent = `${data.name}, ${data.sys.country}`;
    dom.dateTime.textContent = formatDateTime(data.dt, data.timezone);
    dom.currentTemp.textContent = `${Math.round(data.main.temp)}${unitSymbol}`;
    dom.weatherDesc.textContent = data.weather[0].description;
    dom.feelsLike.textContent = `${Math.round(data.main.feels_like)}${unitSymbol}`;
    dom.humidity.textContent = `${data.main.humidity}%`;
    dom.windSpeed.textContent = `${data.wind.speed} ${windUnit}`;
    dom.pressure.textContent = `${data.main.pressure} hPa`;
    dom.visibility.textContent = data.visibility ? `${(data.visibility / 1000).toFixed(1)} km` : 'N/A';
    dom.uvIndex.textContent = 'N/A'; // UV requires One Call API

    // Weather icon
    const iconCode = data.weather[0].icon;
    dom.weatherIcon.src = `${CONFIG.ICON_URL}/${iconCode}@4x.png`;
    dom.weatherIcon.alt = data.weather[0].description;

    // Update background
    updateWeatherBackground(data.weather[0].id, iconCode);

    // Update favorites button state
    updateFavBtnState();

    // Check for severe weather alerts (based on condition codes)
    checkWeatherAlerts(data.weather[0].id, data.weather[0].description);
}

function renderForecast(data) {
    state.forecastData = data;

    // Aggregate 3-hour intervals into daily forecasts
    const dailyForecasts = aggregateDailyForecasts(data.list);
    const unitSymbol = state.units === 'metric' ? '°C' : '°F';

    dom.forecastGrid.innerHTML = dailyForecasts.slice(0, 5).map(day => `
        <div class="forecast-card">
            <div class="forecast-day">${formatDayName(day.dt)}</div>
            <img class="forecast-icon" src="${CONFIG.ICON_URL}/${day.icon}@2x.png" alt="${day.description}" width="52" height="52">
            <div class="forecast-temp-high">${Math.round(day.tempMax)}${unitSymbol}</div>
            <div class="forecast-temp-low">${Math.round(day.tempMin)}${unitSymbol}</div>
            <div class="forecast-desc">${day.description}</div>
        </div>
    `).join('');
}

function aggregateDailyForecasts(list) {
    const days = {};

    list.forEach(item => {
        const date = new Date(item.dt * 1000).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

        if (!days[date]) {
            days[date] = {
                dt: item.dt,
                tempMin: item.main.temp_min,
                tempMax: item.main.temp_max,
                icon: item.weather[0].icon,
                description: item.weather[0].description,
                count: 1
            };
        } else {
            days[date].tempMin = Math.min(days[date].tempMin, item.main.temp_min);
            days[date].tempMax = Math.max(days[date].tempMax, item.main.temp_max);
            days[date].count++;
            // Use midday icon if available
            const hour = new Date(item.dt * 1000).getHours();
            if (hour >= 11 && hour <= 14) {
                days[date].icon = item.weather[0].icon;
                days[date].description = item.weather[0].description;
            }
        }
    });

    // Skip today's partial data
    const entries = Object.values(days);
    return entries.slice(1);
}

// ===== Weather Background =====
function updateWeatherBackground(conditionId, iconCode) {
    const bg = dom.weatherBg;
    const isNight = iconCode.endsWith('n');

    // Remove all weather classes
    bg.className = 'weather-bg';

    // Clear particles
    dom.weatherParticles.innerHTML = '';

    // Map condition ID to background class
    if (conditionId >= 200 && conditionId < 300) {
        bg.classList.add('thunderstorm');
        createLightning();
        createRainParticles(30);
    } else if (conditionId >= 300 && conditionId < 400) {
        bg.classList.add('rainy');
        createRainParticles(20);
    } else if (conditionId >= 500 && conditionId < 600) {
        bg.classList.add('rainy');
        createRainParticles(50);
    } else if (conditionId >= 600 && conditionId < 700) {
        bg.classList.add('snowy');
        createSnowParticles(40);
    } else if (conditionId >= 700 && conditionId < 800) {
        bg.classList.add('misty');
    } else if (conditionId === 800) {
        bg.classList.add(isNight ? 'clear-night' : 'clear-day');
        if (!isNight) createSunRay();
    } else if (conditionId > 800) {
        bg.classList.add('cloudy');
    }
}

function createRainParticles(count) {
    for (let i = 0; i < count; i++) {
        const drop = document.createElement('div');
        drop.className = 'rain-drop';
        drop.style.left = `${Math.random() * 100}%`;
        drop.style.height = `${15 + Math.random() * 25}px`;
        drop.style.animationDuration = `${0.5 + Math.random() * 0.8}s`;
        drop.style.animationDelay = `${Math.random() * 2}s`;
        dom.weatherParticles.appendChild(drop);
    }
}

function createSnowParticles(count) {
    for (let i = 0; i < count; i++) {
        const flake = document.createElement('div');
        flake.className = 'snow-flake';
        flake.style.left = `${Math.random() * 100}%`;
        flake.style.width = `${3 + Math.random() * 6}px`;
        flake.style.height = flake.style.width;
        flake.style.opacity = `${0.4 + Math.random() * 0.6}`;
        flake.style.animationDuration = `${3 + Math.random() * 5}s`;
        flake.style.animationDelay = `${Math.random() * 5}s`;
        dom.weatherParticles.appendChild(flake);
    }
}

function createSunRay() {
    const ray = document.createElement('div');
    ray.className = 'sun-ray';
    dom.weatherParticles.appendChild(ray);
}

function createLightning() {
    const flash = document.createElement('div');
    flash.className = 'lightning';
    dom.weatherParticles.appendChild(flash);
}

// ===== Weather Alerts =====
function checkWeatherAlerts(conditionId, description) {
    let alertTitle = '';
    let alertDesc = '';

    if (conditionId >= 200 && conditionId < 300) {
        alertTitle = '⚡ Thunderstorm Warning';
        alertDesc = `Thunderstorm conditions detected: ${description}. Stay indoors and away from windows.`;
    } else if (conditionId >= 502 && conditionId < 600) {
        alertTitle = '🌧️ Heavy Rain Alert';
        alertDesc = `Heavy precipitation expected: ${description}. Possible flooding in low areas.`;
    } else if (conditionId >= 600 && conditionId < 700) {
        alertTitle = '❄️ Snow Advisory';
        alertDesc = `Snow conditions: ${description}. Roads may be slippery; drive carefully.`;
    } else if (conditionId === 781) {
        alertTitle = '🌪️ Tornado Warning';
        alertDesc = 'Tornado conditions detected! Seek shelter immediately.';
    } else if (conditionId >= 762 && conditionId < 770) {
        alertTitle = '🌫️ Air Quality Alert';
        alertDesc = `Atmospheric conditions: ${description}. Consider wearing a mask outdoors.`;
    }

    if (alertTitle) {
        dom.alertTitle.textContent = alertTitle;
        dom.alertDesc.textContent = alertDesc;
        dom.alertsSection.classList.remove('hidden');
    } else {
        dom.alertsSection.classList.add('hidden');
    }
}

// ===== Favorites =====
function renderFavorites() {
    if (state.favorites.length === 0) {
        dom.noFavorites.classList.remove('hidden');
        dom.favoritesList.innerHTML = '';
        dom.favoritesList.appendChild(dom.noFavorites);
        return;
    }

    dom.noFavorites.classList.add('hidden');
    dom.favoritesList.innerHTML = state.favorites.map(city => `
        <div class="fav-chip" data-city="${city}">
            <span class="fav-name">${city}</span>
            <button class="fav-remove" data-city="${city}" title="Remove ${city}" aria-label="Remove ${city}">&times;</button>
        </div>
    `).join('');

    // Re-add no-favorites element
    const noFav = document.createElement('p');
    noFav.className = 'no-favorites hidden';
    noFav.id = 'noFavorites';
    noFav.textContent = 'No favorite cities yet. Search for a city and add it!';
    dom.favoritesList.appendChild(noFav);
    dom.noFavorites = noFav;

    // Add click handlers
    dom.favoritesList.querySelectorAll('.fav-chip').forEach(chip => {
        chip.addEventListener('click', (e) => {
            if (e.target.classList.contains('fav-remove')) {
                removeFavorite(e.target.dataset.city);
            } else {
                loadWeather(chip.dataset.city);
            }
        });
    });
}

function addFavorite() {
    if (!state.currentCity) return;

    const city = state.currentCity;
    if (state.favorites.includes(city)) {
        removeFavorite(city);
        return;
    }

    state.favorites.push(city);
    saveFavorites();
    renderFavorites();
    updateFavBtnState();

    // Brief visual feedback
    dom.addFavBtn.classList.add('added');
    setTimeout(() => dom.addFavBtn.classList.remove('added'), 1200);
}

function removeFavorite(city) {
    state.favorites = state.favorites.filter(c => c !== city);
    saveFavorites();
    renderFavorites();
    updateFavBtnState();
}

function saveFavorites() {
    localStorage.setItem(CONFIG.STORAGE_KEYS.FAVORITES, JSON.stringify(state.favorites));
}

function updateFavBtnState() {
    const isFav = state.favorites.includes(state.currentCity);
    const btnSpan = dom.addFavBtn.querySelector('span');
    if (isFav) {
        btnSpan.textContent = 'Remove City';
        dom.addFavBtn.title = 'Remove current city from favorites';
    } else {
        btnSpan.textContent = 'Add City';
        dom.addFavBtn.title = 'Add current city to favorites';
    }
}

// ===== Theme =====
function initTheme() {
    // Check system preference if no saved preference
    if (!localStorage.getItem(CONFIG.STORAGE_KEYS.THEME)) {
        state.theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    applyTheme();
}

function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(CONFIG.STORAGE_KEYS.THEME, state.theme);
    applyTheme();
}

function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
}

// ===== Units =====
function toggleUnits() {
    state.units = state.units === 'metric' ? 'imperial' : 'metric';
    localStorage.setItem(CONFIG.STORAGE_KEYS.UNITS, state.units);
    dom.unitLabel.textContent = state.units === 'metric' ? '°C' : '°F';

    // Reload weather data in new units
    if (state.currentCity) {
        loadWeather(state.currentCity);
    }
}

// ===== Helpers =====
function formatDateTime(timestamp, timezoneOffset) {
    const date = new Date((timestamp + timezoneOffset) * 1000);
    const utcDate = new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(),
        date.getUTCHours(), date.getUTCMinutes());

    return utcDate.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

function formatDayName(timestamp) {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', { weekday: 'short' });
}

// ===== Main Load Function =====
async function loadWeather(city) {
    if (state.isLoading) return;

    showLoading();
    try {
        const [weather, forecast] = await Promise.all([
            fetchCurrentWeather(city),
            fetchForecast(city)
        ]);

        renderCurrentWeather(weather);
        renderForecast(forecast);
        showWeather();
    } catch (error) {
        console.error('Weather fetch error:', error);
        showError(error.message);
    }
}

async function loadWeatherByCoords(lat, lon) {
    if (state.isLoading) return;

    showLoading();
    try {
        const [weather, forecast] = await Promise.all([
            fetchWeatherByCoords(lat, lon),
            fetchForecastByCoords(lat, lon)
        ]);

        renderCurrentWeather(weather);
        renderForecast(forecast);
        showWeather();
    } catch (error) {
        console.error('Weather fetch error:', error);
        showError(error.message);
    }
}

function getLocation() {
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser.');
        return;
    }

    showLoading();
    navigator.geolocation.getCurrentPosition(
        (position) => {
            loadWeatherByCoords(position.coords.latitude, position.coords.longitude);
        },
        (error) => {
            let message = 'Unable to get your location.';
            switch (error.code) {
                case error.PERMISSION_DENIED:
                    message = 'Location access denied. Please search for a city manually.';
                    break;
                case error.POSITION_UNAVAILABLE:
                    message = 'Location information unavailable.';
                    break;
                case error.TIMEOUT:
                    message = 'Location request timed out.';
                    break;
            }
            // Fall back to last city or default
            const lastCity = localStorage.getItem(CONFIG.STORAGE_KEYS.LAST_CITY);
            if (lastCity) {
                loadWeather(lastCity);
            } else {
                showError(message + ' Try searching for a city.');
            }
        },
        { timeout: 10000 }
    );
}

// ===== Event Listeners =====
function initEventListeners() {
    // Search
    dom.searchBtn.addEventListener('click', () => {
        const city = dom.searchInput.value.trim();
        if (city) {
            loadWeather(city);
            dom.searchInput.value = '';
        }
    });

    dom.searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const city = dom.searchInput.value.trim();
            if (city) {
                loadWeather(city);
                dom.searchInput.value = '';
            }
        }
    });

    // Location
    dom.locationBtn.addEventListener('click', getLocation);

    // Theme
    dom.themeToggle.addEventListener('click', toggleTheme);

    // Units
    dom.unitToggle.addEventListener('click', toggleUnits);

    // Favorites
    dom.addFavBtn.addEventListener('click', addFavorite);

    // Alert dismiss
    dom.alertDismiss.addEventListener('click', () => {
        dom.alertsSection.classList.add('hidden');
    });

    // Retry
    dom.retryBtn.addEventListener('click', () => {
        if (state.currentCity) {
            loadWeather(state.currentCity);
        } else {
            getLocation();
        }
    });
}

// ===== Initialize App =====
function init() {
    initTheme();

    // Set unit label
    dom.unitLabel.textContent = state.units === 'metric' ? '°C' : '°F';

    initEventListeners();
    renderFavorites();

    // Load weather: try last city, then geolocation, then default city
    const lastCity = localStorage.getItem(CONFIG.STORAGE_KEYS.LAST_CITY);
    if (lastCity) {
        loadWeather(lastCity);
    } else {
        // Try geolocation first, but with a timeout fallback to a default city
        // (geolocation is blocked on file:// URLs)
        const DEFAULT_CITY = 'New Delhi';
        let geoResolved = false;

        if (navigator.geolocation) {
            // Show loading but don't set isLoading flag (loadWeather will handle it)
            dom.loadingSection.classList.remove('hidden');
            dom.weatherContent.classList.add('hidden');
            dom.errorSection.classList.add('hidden');

            const geoTimeout = setTimeout(() => {
                if (!geoResolved) {
                    geoResolved = true;
                    state.isLoading = false;
                    loadWeather(DEFAULT_CITY);
                }
            }, 3000);

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    if (!geoResolved) {
                        geoResolved = true;
                        clearTimeout(geoTimeout);
                        state.isLoading = false;
                        loadWeatherByCoords(position.coords.latitude, position.coords.longitude);
                    }
                },
                () => {
                    if (!geoResolved) {
                        geoResolved = true;
                        clearTimeout(geoTimeout);
                        state.isLoading = false;
                        loadWeather(DEFAULT_CITY);
                    }
                },
                { timeout: 3000 }
            );
        } else {
            loadWeather(DEFAULT_CITY);
        }
    }
}

// Start the app
document.addEventListener('DOMContentLoaded', init);
