"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWeatherByCity = exports.getWeather = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
// Initialize dotenv in case this module is loaded before server.ts setup
dotenv_1.default.config();
/**
 * Helper to determine if an IP address is a local/loopback/private IP.
 */
const isLocalIp = (ip) => {
    return (ip === '::1' ||
        ip === '127.0.0.1' ||
        ip === '::ffff:127.0.0.1' ||
        ip.startsWith('10.') ||
        ip.startsWith('192.168.') ||
        /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(ip));
};
/**
 * Gets the current weather for a city or specific coordinates.
 * Requires either query parameter 'city' or both 'lat' and 'lon'.
 * If none are provided, attempts to auto-detect the user's location via IP geolocation.
 */
const getWeather = async (req, res) => {
    const { city, lat, lon } = req.query;
    let cityParam = city;
    let latParam = lat;
    let lonParam = lon;
    let locationSource = 'query_parameters';
    // Auto-detect location if parameters are missing
    if (!cityParam && (!latParam || !lonParam)) {
        try {
            const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
            let clientIp = typeof ip === 'string' ? ip.split(',')[0].trim() : '';
            // Normalize IPv6 representation of loopback
            if (clientIp === '::') {
                clientIp = '127.0.0.1';
            }
            if (clientIp.startsWith('::ffff:')) {
                clientIp = clientIp.substring(7);
            }
            // If loopback or private network, use empty path to geolocate server's public IP
            let geoUrl = 'http://ip-api.com/json/';
            if (clientIp && !isLocalIp(clientIp)) {
                geoUrl = `http://ip-api.com/json/${clientIp}`;
            }
            const geoResponse = await fetch(geoUrl);
            if (geoResponse.ok) {
                const geoData = await geoResponse.json();
                if (geoData && geoData.status === 'success') {
                    latParam = geoData.lat.toString();
                    lonParam = geoData.lon.toString();
                    locationSource = `auto_detected_ip (${clientIp || 'local_server'})`;
                }
            }
        }
        catch (geoError) {
            console.warn('IP geolocation failed:', geoError.message);
        }
        // Fallback if IP detection failed
        if (!cityParam && (!latParam || !lonParam)) {
            cityParam = 'London';
            locationSource = 'default_fallback';
        }
    }
    // Validation: If city is provided, ensure it is not empty
    if (cityParam && cityParam.trim() === '') {
        res.status(400).json({
            success: false,
            message: 'City parameter cannot be empty.'
        });
        return;
    }
    // Validation: If lat/lon are provided, ensure they are valid numbers and within range
    if (!cityParam && latParam && lonParam) {
        const latNum = parseFloat(latParam);
        const lonNum = parseFloat(lonParam);
        if (isNaN(latNum) || isNaN(lonNum)) {
            res.status(400).json({
                success: false,
                message: 'Latitude and longitude must be valid numbers.'
            });
            return;
        }
        if (latNum < -90 || latNum > 90) {
            res.status(400).json({
                success: false,
                message: 'Latitude must be between -90 and 90 degrees.'
            });
            return;
        }
        if (lonNum < -180 || lonNum > 180) {
            res.status(400).json({
                success: false,
                message: 'Longitude must be between -180 and 180 degrees.'
            });
            return;
        }
    }
    const apiKey = process.env.WEATHER_API_KEY || process.env.OPENWEATHER_API_KEY;
    // Configuration check
    if (!apiKey) {
        res.status(500).json({
            success: false,
            message: 'Weather service configuration is incomplete (API key missing).'
        });
        return;
    }
    try {
        let url = '';
        if (cityParam) {
            url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cityParam)}&appid=${apiKey}&units=metric`;
        }
        else {
            url = `https://api.openweathermap.org/data/2.5/weather?lat=${latParam}&lon=${lonParam}&appid=${apiKey}&units=metric`;
        }
        const response = await fetch(url);
        if (!response.ok) {
            if (response.status === 404) {
                res.status(404).json({
                    success: false,
                    message: 'Location not found.'
                });
                return;
            }
            throw new Error(`OpenWeather API error: ${response.statusText} (${response.status})`);
        }
        const data = await response.json();
        res.status(200).json({
            success: true,
            location_source: locationSource,
            location: {
                name: data.name,
                country: data.sys?.country || 'N/A'
            },
            current: {
                temp_c: data.main.temp,
                condition: {
                    text: data.weather[0]?.description || 'N/A'
                },
                humidity: data.main.humidity,
                wind_kph: parseFloat((data.wind.speed * 3.6).toFixed(2)) // Convert m/s to km/h
            }
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || 'Internal Server Error while fetching weather data.'
        });
    }
};
exports.getWeather = getWeather;
/**
 * Gets the current weather specifically by city name.
 * Expects 'city' query parameter.
 */
const getWeatherByCity = async (req, res) => {
    const city = req.query.city || req.params.city || req.body.city;
    if (!city) {
        res.status(400).json({
            success: false,
            message: 'Please provide a city name.'
        });
        return;
    }
    // Set the query parameter to ensure compatibility with getWeather
    req.query.city = city;
    return (0, exports.getWeather)(req, res);
};
exports.getWeatherByCity = getWeatherByCity;
