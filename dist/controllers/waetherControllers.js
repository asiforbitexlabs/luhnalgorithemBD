"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWeather = void 0;
const WEATHER_API_KEY = process.env.WEATHER_API_KEY || process.env.OPENWEATHER_API_KEY;
const getWeather = async (req, res) => {
    const { city, lat, lon } = req.query;
    if (!city && (!lat || !lon)) {
        res.status(400).json({ error: 'Please provide either a city or both lat and lon coordinates' });
        return;
    }
    if (!WEATHER_API_KEY) {
        res.status(500).json({ error: 'API key is missing in environment configuration' });
        return;
    }
    try {
        let url = '';
        if (city) {
            url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${WEATHER_API_KEY}&units=metric`;
        }
        else {
            url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=metric`;
        }
        const response = await fetch(url);
        if (!response.ok) {
            if (response.status === 404) {
                res.status(404).json({ error: 'Location not found' });
                return;
            }
            throw new Error(`OpenWeather API error: ${response.statusText}`);
        }
        const data = await response.json();
        // Return payload to client (No console logs per user request)
        res.status(200).json({
            location: { name: data.name, country: data.sys?.country || '' },
            current: {
                temp_c: data.main.temp,
                condition: { text: data.weather[0]?.description || 'N/A' },
                humidity: data.main.humidity,
                wind_kph: parseFloat((data.wind.speed * 3.6).toFixed(2)), // Convert m/s to km/h
            },
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
};
exports.getWeather = getWeather;
