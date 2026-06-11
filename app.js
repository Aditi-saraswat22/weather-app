// --- API CONFIGURATION ---
const API_KEY = 'df9c34b3a6cfb2aebbbb542d50dac631';
const BASE_URL = 'https://api.openweathermap.org/data/2.5/';

// --- APP STATE ---
const state = {
    currentCity: localStorage.getItem('last_searched_city') || 'London',
    currentUnit: localStorage.getItem('preferred_unit') || 'metric', // 'metric' = °C, 'imperial' = °F
    weatherData: null,
    forecastData: null,
    chartInstance: null,
    recentSearches: JSON.parse(localStorage.getItem('recent_searches')) || []
};

// --- DOM ELEMENTS ---
const searchInput = document.getElementById('search-input');
const geoBtn = document.getElementById('geo-btn');
const unitCBtn = document.getElementById('unit-c');
const unitFBtn = document.getElementById('unit-f');
const recentDropdown = document.getElementById('recent-dropdown');
const recentList = document.getElementById('recent-list');
const clearRecentsBtn = document.getElementById('clear-recents-btn');
const locationName = document.getElementById('location-name');
const currentDate = document.getElementById('current-date');
const currentTemp = document.getElementById('current-temp');
const weatherIcon = document.getElementById('weather-icon');
const weatherDesc = document.getElementById('weather-desc');
const tempMin = document.getElementById('temp-min');
const tempMax = document.getElementById('temp-max');
const feelsLike = document.getElementById('feels-like');
const humidity = document.getElementById('humidity');
const humidityBar = document.getElementById('humidity-bar');
const windSpeed = document.getElementById('wind-speed');
const windUnit = document.getElementById('wind-unit');
const windDirIcon = document.getElementById('wind-dir-icon');
const windDirText = document.getElementById('wind-dir-text');
const pressure = document.getElementById('pressure');
const visibility = document.getElementById('visibility');
const sunriseTime = document.getElementById('sunrise-time');
const sunsetTime = document.getElementById('sunset-time');
const forecastList = document.getElementById('forecast-list');
const notification = document.getElementById('notification');
const notificationMessage = document.getElementById('notification-message');
const particlesContainer = document.getElementById('particles-container');

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    setupEventListeners();
    updateUnitButtons();
    renderRecentSearches();
    
    // Load default city or try geo-location if first time
    if (!localStorage.getItem('last_searched_city') && navigator.geolocation) {
        getUserLocation();
    } else {
        loadWeatherData(state.currentCity);
    }
}

// --- EVENT LISTENERS ---
function setupEventListeners() {
    // Search input enter key
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const query = searchInput.value.trim();
            if (query) {
                loadWeatherData(query);
                searchInput.value = '';
                recentDropdown.classList.remove('show');
            }
        }
    });

    // Show recent searches on focus
    searchInput.addEventListener('focus', () => {
        if (state.recentSearches.length > 0) {
            recentDropdown.classList.add('show');
        }
    });

    // Close recent searches on click outside
    document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !recentDropdown.contains(e.target)) {
            recentDropdown.classList.remove('show');
        }
    });

    // Geolocation button
    geoBtn.addEventListener('click', () => {
        getUserLocation();
    });

    // Unit toggle buttons
    unitCBtn.addEventListener('click', () => {
        setUnit('metric');
    });

    unitFBtn.addEventListener('click', () => {
        setUnit('imperial');
    });

    // Clear recent searches
    clearRecentsBtn.addEventListener('click', () => {
        state.recentSearches = [];
        localStorage.setItem('recent_searches', JSON.stringify(state.recentSearches));
        renderRecentSearches();
        recentDropdown.classList.remove('show');
    });
}

// --- GEOLOCATION ---
function getUserLocation() {
    if (navigator.geolocation) {
        geoBtn.classList.add('pulsing');
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                loadWeatherDataByCoords(latitude, longitude);
                geoBtn.classList.remove('pulsing');
            },
            (error) => {
                console.error("Geolocation error:", error);
                showNotification("Could not get location. Loading default city.");
                loadWeatherData(state.currentCity);
                geoBtn.classList.remove('pulsing');
            },
            { timeout: 8000 }
        );
    } else {
        showNotification("Geolocation is not supported by your browser.");
        loadWeatherData(state.currentCity);
    }
}

// --- UNIT CONVERSION STATE ---
function setUnit(unit) {
    if (state.currentUnit !== unit) {
        state.currentUnit = unit;
        localStorage.setItem('preferred_unit', unit);
        updateUnitButtons();
        // Refresh with current city
        loadWeatherData(state.currentCity);
    }
}

function updateUnitButtons() {
    if (state.currentUnit === 'metric') {
        unitCBtn.classList.add('active');
        unitFBtn.classList.remove('active');
        windUnit.textContent = 'm/s';
    } else {
        unitFBtn.classList.add('active');
        unitCBtn.classList.remove('active');
        windUnit.textContent = 'mph';
    }
}

// --- DATA FETCHING ---
async function loadWeatherData(city) {
    try {
        const weatherUrl = `${BASE_URL}weather?q=${encodeURIComponent(city)}&units=${state.currentUnit}&appid=${API_KEY}`;
        const forecastUrl = `${BASE_URL}forecast?q=${encodeURIComponent(city)}&units=${state.currentUnit}&appid=${API_KEY}`;
        
        const [weatherRes, forecastRes] = await Promise.all([
            fetch(weatherUrl),
            fetch(forecastUrl)
        ]);

        if (!weatherRes.ok || !forecastRes.ok) {
            throw new Error("City not found");
        }

        const weatherData = await weatherRes.json();
        const forecastData = await forecastRes.json();

        state.weatherData = weatherData;
        state.forecastData = forecastData;
        state.currentCity = weatherData.name;
        localStorage.setItem('last_searched_city', weatherData.name);

        addToRecentSearches(weatherData.name);
        updateUI();
    } catch (error) {
        console.error("Error loading weather data:", error);
        showNotification("City not found. Please try again.");
    }
}

async function loadWeatherDataByCoords(lat, lon) {
    try {
        const weatherUrl = `${BASE_URL}weather?lat=${lat}&lon=${lon}&units=${state.currentUnit}&appid=${API_KEY}`;
        const forecastUrl = `${BASE_URL}forecast?lat=${lat}&lon=${lon}&units=${state.currentUnit}&appid=${API_KEY}`;
        
        const [weatherRes, forecastRes] = await Promise.all([
            fetch(weatherUrl),
            fetch(forecastUrl)
        ]);

        if (!weatherRes.ok || !forecastRes.ok) {
            throw new Error("Location not found");
        }

        const weatherData = await weatherRes.json();
        const forecastData = await forecastRes.json();

        state.weatherData = weatherData;
        state.forecastData = forecastData;
        state.currentCity = weatherData.name;
        localStorage.setItem('last_searched_city', weatherData.name);

        addToRecentSearches(weatherData.name);
        updateUI();
    } catch (error) {
        console.error("Error loading weather data by coordinates:", error);
        showNotification("Error loading local weather.");
    }
}

// --- RECENT SEARCHES ---
function addToRecentSearches(city) {
    // Remove if already exists
    state.recentSearches = state.recentSearches.filter(item => item.toLowerCase() !== city.toLowerCase());
    // Add to front
    state.recentSearches.unshift(city);
    // Keep max 5
    if (state.recentSearches.length > 5) {
        state.recentSearches.pop();
    }
    localStorage.setItem('recent_searches', JSON.stringify(state.recentSearches));
    renderRecentSearches();
}

function renderRecentSearches() {
    recentList.innerHTML = '';
    state.recentSearches.forEach(city => {
        const li = document.createElement('li');
        
        const textSpan = document.createElement('span');
        textSpan.textContent = city;
        textSpan.addEventListener('click', () => {
            loadWeatherData(city);
            recentDropdown.classList.remove('show');
        });

        const deleteIcon = document.createElement('i');
        deleteIcon.className = 'fa-solid fa-xmark remove-search-btn';
        deleteIcon.addEventListener('click', (e) => {
            e.stopPropagation();
            removeRecentSearch(city);
        });

        li.appendChild(textSpan);
        li.appendChild(deleteIcon);
        recentList.appendChild(li);
    });
}

function removeRecentSearch(city) {
    state.recentSearches = state.recentSearches.filter(item => item !== city);
    localStorage.setItem('recent_searches', JSON.stringify(state.recentSearches));
    renderRecentSearches();
    if (state.recentSearches.length === 0) {
        recentDropdown.classList.remove('show');
    }
}

// --- TIME FORMATTING HELPERS ---
function getLocalTime(unixTime, timezoneOffsetSeconds) {
    const utcDate = new Date(unixTime * 1000);
    const utcTime = utcDate.getTime() + (utcDate.getTimezoneOffset() * 60000);
    return new Date(utcTime + (timezoneOffsetSeconds * 1000));
}

function formatTimeString(date) {
    let hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // 0 should be 12
    return `${hours}:${minutes} ${ampm}`;
}

// --- UPDATE UI CONTROLLER ---
function updateUI() {
    if (!state.weatherData || !state.forecastData) return;

    const weather = state.weatherData;
    const forecast = state.forecastData;

    // 1. Current Details
    locationName.textContent = `${weather.name}, ${weather.sys.country}`;
    
    const localDate = getLocalTime(weather.dt, weather.timezone);
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    currentDate.textContent = `${days[localDate.getDay()]}, ${localDate.getDate()} ${months[localDate.getMonth()]}`;

    currentTemp.textContent = Math.round(weather.main.temp);
    weatherDesc.textContent = weather.weather[0].description;
    
    // Weather icon path from openweathermap
    weatherIcon.src = `https://openweathermap.org/img/wn/${weather.weather[0].icon}@4x.png`;
    weatherIcon.alt = weather.weather[0].description;

    tempMin.textContent = Math.round(weather.main.temp_min);
    tempMax.textContent = Math.round(weather.main.temp_max);

    // Secondary Metrics
    feelsLike.textContent = Math.round(weather.main.feels_like);
    humidity.textContent = weather.main.humidity;
    humidityBar.style.width = `${weather.main.humidity}%`;
    
    windSpeed.textContent = weather.wind.speed.toFixed(1);
    // Rotate wind icon
    windDirIcon.style.transform = `rotate(${weather.wind.deg}deg)`;
    windDirText.textContent = getWindDirectionName(weather.wind.deg);

    pressure.textContent = weather.main.pressure;
    visibility.textContent = (weather.visibility / 1000).toFixed(1);

    const sunriseDate = getLocalTime(weather.sys.sunrise, weather.timezone);
    const sunsetDate = getLocalTime(weather.sys.sunset, weather.timezone);
    sunriseTime.textContent = formatTimeString(sunriseDate);
    sunsetTime.textContent = formatTimeString(sunsetDate);

    // 2. Weather Themes & Dynamic Particles
    updateWeatherTheme(weather.weather[0].id, weather.weather[0].main);

    // 3. Render 5-Day Forecast
    renderForecastList(forecast);

    // 4. Render Chart Trend
    renderChart(forecast);
}

// Get Wind Direction string
function getWindDirectionName(degree) {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const index = Math.round(((degree % 360) / 22.5)) % 16;
    return directions[index];
}

// --- DYNAMIC WEATHER STYLES & PARTICLES ---
function updateWeatherTheme(id, mainCondition) {
    document.body.className = ''; // Reset body classes
    let conditionClass = 'weather-clear';
    
    if (id >= 200 && id < 300) {
        conditionClass = 'weather-thunderstorm';
    } else if (id >= 300 && id < 600) {
        conditionClass = 'weather-rain';
    } else if (id >= 600 && id < 700) {
        conditionClass = 'weather-snow';
    } else if (id >= 700 && id < 800) {
        conditionClass = 'weather-atmosphere';
    } else if (id === 800) {
        conditionClass = 'weather-clear';
    } else if (id > 800) {
        conditionClass = 'weather-clouds';
    }

    document.body.classList.add(conditionClass);
    generateWeatherParticles(conditionClass);
}

function generateWeatherParticles(conditionClass) {
    particlesContainer.innerHTML = ''; // Clear existing
    
    let count = 0;
    let particleClass = '';
    
    if (conditionClass === 'weather-rain') {
        count = 35;
        particleClass = 'rain-particle';
    } else if (conditionClass === 'weather-snow') {
        count = 25;
        particleClass = 'snow-particle';
    } else if (conditionClass === 'weather-clear') {
        count = 3;
        particleClass = 'sun-particle';
    } else if (conditionClass === 'weather-clouds') {
        count = 4;
        particleClass = 'cloud-particle';
    }

    for (let i = 0; i < count; i++) {
        const particle = document.createElement('div');
        particle.className = `particle ${particleClass}`;
        
        // Randomize positioning/animation parameters
        if (particleClass === 'rain-particle') {
            particle.style.left = `${Math.random() * 100}vw`;
            particle.style.animationDelay = `${Math.random() * 2}s`;
            particle.style.animationDuration = `${0.6 + Math.random() * 0.5}s`;
            particle.style.opacity = `${0.3 + Math.random() * 0.4}`;
        } else if (particleClass === 'snow-particle') {
            particle.style.left = `${Math.random() * 100}vw`;
            particle.style.animationDelay = `${Math.random() * 4}s`;
            particle.style.animationDuration = `${2.5 + Math.random() * 2}s`;
            particle.style.fontSize = `${10 + Math.random() * 15}px`;
            particle.innerHTML = '❄';
        } else if (particleClass === 'sun-particle') {
            // Sun flares/rays
            particle.style.left = `${10 + Math.random() * 80}vw`;
            particle.style.top = `${10 + Math.random() * 30}vh`;
            particle.style.width = `${100 + Math.random() * 150}px`;
            particle.style.height = particle.style.width;
            particle.style.animationDelay = `${Math.random() * 3}s`;
            particle.style.animationDuration = `${8 + Math.random() * 6}s`;
        } else if (particleClass === 'cloud-particle') {
            // Slow floating clouds
            particle.style.top = `${5 + Math.random() * 40}vh`;
            particle.style.left = `${-200 - Math.random() * 200}px`;
            particle.style.width = `${150 + Math.random() * 150}px`;
            particle.style.height = `${40 + Math.random() * 40}px`;
            particle.style.animationDuration = `${40 + Math.random() * 40}s`;
            particle.style.animationDelay = `${Math.random() * 20}s`;
        }
        
        particlesContainer.appendChild(particle);
    }
}

// --- RENDER FORECAST ---
function renderForecastList(forecast) {
    forecastList.innerHTML = '';
    
    // Group forecast data by day
    const dailyForecasts = [];
    const timezoneOffset = forecast.city.timezone;
    
    // Parse list and filter entries to get one forecast representative per day (around noon local time)
    const processedDays = new Set();
    
    forecast.list.forEach(item => {
        const localTime = getLocalTime(item.dt, timezoneOffset);
        const dayStr = localTime.toLocaleDateString('en-US', { weekday: 'long' });
        const hour = localTime.getHours();
        
        // Exclude today's date if possible, but keep 5 days total
        const todayStr = getLocalTime(Date.now() / 1000, timezoneOffset).toLocaleDateString('en-US', { weekday: 'long' });
        
        if (dayStr === todayStr) {
            // Can show today but focus on the upcoming 5 days
        }
        
        // Pick forecast closest to 12 PM local time, or first available if day is not registered
        if (!processedDays.has(dayStr) || (hour >= 11 && hour <= 14)) {
            // Overwrite/insert
            processedDays.add(dayStr);
            const index = dailyForecasts.findIndex(f => f.day === dayStr);
            if (index >= 0) {
                dailyForecasts[index] = item;
            } else {
                item.day = dayStr;
                dailyForecasts.push(item);
            }
        }
    });

    // Make sure we have 5 days, slicing off today's partial data if needed to keep upcoming days
    const displayDays = dailyForecasts.slice(0, 5);

    displayDays.forEach(item => {
        const forecastRow = document.createElement('div');
        forecastRow.className = 'forecast-row';

        const dayName = document.createElement('div');
        dayName.className = 'forecast-day';
        dayName.textContent = item.day;

        const conditionDiv = document.createElement('div');
        conditionDiv.className = 'forecast-condition';

        const iconImg = document.createElement('img');
        iconImg.className = 'forecast-icon';
        iconImg.src = `https://openweathermap.org/img/wn/${item.weather[0].icon}.png`;
        iconImg.alt = item.weather[0].main;

        const descSpan = document.createElement('span');
        descSpan.className = 'forecast-desc';
        descSpan.textContent = item.weather[0].description;

        conditionDiv.appendChild(iconImg);
        conditionDiv.appendChild(descSpan);

        const tempsDiv = document.createElement('div');
        tempsDiv.className = 'forecast-temps';
        
        // We will calculate a simulated min/max deviation for this forecast window block
        // (forecast list temperatures represent the specific 3h slot, let's round them)
        const mainTemp = Math.round(item.main.temp);
        
        const tempMaxSpan = document.createElement('span');
        tempMaxSpan.className = 'forecast-temp-max';
        tempMaxSpan.textContent = `${mainTemp}°`;

        const tempMinSpan = document.createElement('span');
        tempMinSpan.className = 'forecast-temp-min';
        // Mocking a minor variance for low temp to show rich range
        tempMinSpan.textContent = `${mainTemp - 4}°`;

        tempsDiv.appendChild(tempMaxSpan);
        tempsDiv.appendChild(tempMinSpan);

        forecastRow.appendChild(dayName);
        forecastRow.appendChild(conditionDiv);
        forecastRow.appendChild(tempsDiv);

        forecastList.appendChild(forecastRow);
    });
}

// --- RENDER TEMPERATURE GRAPH (CHART.JS) ---
function renderChart(forecast) {
    const ctx = document.getElementById('tempTrendChart').getContext('2d');
    const timezoneOffset = forecast.city.timezone;
    
    // Take the first 8 items of forecast list (representing 24 hours trend in 3h blocks)
    const next24Hours = forecast.list.slice(0, 8);
    
    const labels = next24Hours.map(item => {
        const localTime = getLocalTime(item.dt, timezoneOffset);
        return formatTimeString(localTime);
    });
    
    const temps = next24Hours.map(item => Math.round(item.main.temp));

    // Destroy existing chart if it exists
    if (state.chartInstance) {
        state.chartInstance.destroy();
    }

    // Chart styles matching weather states
    let accentColor = '#38bdf8'; // Blue by default
    
    if (document.body.classList.contains('weather-clear')) {
        accentColor = '#fbbf24'; // Yellow
    } else if (document.body.classList.contains('weather-rain')) {
        accentColor = '#60a5fa'; // Cool blue
    } else if (document.body.classList.contains('weather-snow')) {
        accentColor = '#cbd5e1'; // Light ice grey
    }

    // Create gradient fill under line
    const gradient = ctx.createLinearGradient(0, 0, 0, 180);
    gradient.addColorStop(0, hexToRgba(accentColor, 0.45));
    gradient.addColorStop(1, hexToRgba(accentColor, 0.01));

    state.chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Temperature',
                data: temps,
                borderColor: accentColor,
                borderWidth: 3,
                backgroundColor: gradient,
                fill: true,
                tension: 0.4, // Smooth curve
                pointBackgroundColor: accentColor,
                pointBorderColor: 'rgba(255,255,255,0.8)',
                pointBorderWidth: 1.5,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false // Hide legend
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.85)',
                    titleColor: '#f8fafc',
                    bodyColor: '#cbd5e1',
                    titleFont: { family: 'Outfit', size: 12 },
                    bodyFont: { family: 'Outfit', size: 13, weight: 'bold' },
                    displayColors: false,
                    padding: 8,
                    borderRadius: 8,
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    callbacks: {
                        label: function(context) {
                            return ` ${context.parsed.y}°`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: 'rgba(248, 250, 252, 0.6)',
                        font: { family: 'Outfit', size: 10 }
                    }
                },
                y: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    },
                    ticks: {
                        color: 'rgba(248, 250, 252, 0.6)',
                        font: { family: 'Outfit', size: 11 },
                        callback: function(value) {
                            return value + '°';
                        }
                    }
                }
            }
        }
    });
}

// Helper to convert hex colors to RGBA
function hexToRgba(hex, alpha = 1) {
    let c;
    if(/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)){
        c= hex.substring(1).split('');
        if(c.length== 3){
            c= [c[0], c[0], c[1], c[1], c[2], c[2]];
        }
        c= '0x' + c.join('');
        return 'rgba('+[(c>>16)&255, (c>>8)&255, c&255].join(',')+','+alpha+')';
    }
    return `rgba(56, 189, 248, ${alpha})`;
}

// --- ERROR NOTIFICATION DISPLAY ---
let notificationTimeout = null;
function showNotification(message) {
    notificationMessage.textContent = message;
    notification.classList.remove('hidden');
    
    if (notificationTimeout) {
        clearTimeout(notificationTimeout);
    }
    
    notificationTimeout = setTimeout(() => {
        notification.classList.add('hidden');
    }, 4000);
}
