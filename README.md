# WeatherVue ☁️

A beautiful, feature-rich weather application built with vanilla HTML, CSS, and JavaScript.

![WeatherVue](https://img.shields.io/badge/WeatherVue-Live-blue?style=for-the-badge)

## ✨ Features

- **Current Weather** — Temperature, humidity, wind speed, pressure, visibility, feels-like
- **5-Day Forecast** — Daily high/low temperatures with weather icons
- **City Search** — Search any city worldwide
- **Geolocation** — Auto-detect your location on load
- **Dark / Light Mode** — Toggle with localStorage persistence
- **°C / °F Toggle** — Switch temperature units instantly
- **Favorite Cities** — Save cities for quick access
- **Weather Alerts** — Automatic warnings for severe conditions
- **Dynamic Backgrounds** — Animated backgrounds based on weather (rain, snow, sun, thunder)
- **Fully Responsive** — Works beautifully on mobile and desktop

## 🚀 Getting Started

### 1. Get an API Key
Sign up at [OpenWeatherMap](https://openweathermap.org/api) (free tier) and copy your API key.

### 2. Configure
Open `script.js` and replace the placeholder:
```javascript
const CONFIG = {
    API_KEY: 'YOUR_API_KEY_HERE', // ← Paste your key here
    ...
};
```

### 3. Run Locally
Simply open `index.html` in your browser. No build tools required!

## 📁 Project Structure
```
Weather_App/
├── index.html    # Main HTML layout
├── style.css     # Design system, themes, animations
├── script.js     # App logic + API integration
└── README.md     # This file
```

## 🌐 Deploy to GitHub Pages

1. Create a new GitHub repository
2. Push your code:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/weather-app.git
   git push -u origin main
   ```
3. Go to **Settings → Pages → Source: main branch** → Save
4. Your app will be live at `https://YOUR_USERNAME.github.io/weather-app/`

## 🛠 Tech Stack

- **HTML5** — Semantic markup
- **CSS3** — Custom properties, Grid, Flexbox, animations, glassmorphism
- **JavaScript** — Vanilla ES6+, Fetch API, Geolocation API
- **API** — [OpenWeatherMap](https://openweathermap.org/) (free tier)

## 📄 License

MIT License — use freely for personal or commercial projects.
