//  if user loggeged in then he can see the weather of his location
import { Request, Response } from 'express';
import axios from 'axios';
const WEATHER_API_KEY = process.env.OPENWEATHER_API_KEY;
const BASE_URL = 'https://openweathermap.org';

// OpenWeather JSON response interface setup
interface OpenWeatherResponse {
  name: string;
  sys: {
    country: string;
  };
  main: {
    temp: number;
    humidity: number;
  };
  weather: Array<{
    description: string;
  }>;
  wind: {
    speed: number;
  };
}

export const getWeatherByCity = async (req: Request, res: Response): Promise<void> => {
  const { city } = req.query;

  if (!city) {
    res.status(400).json({ error: 'City query parameter is required' });
    return;
  }

  if (!WEATHER_API_KEY) {
    res.status(500).json({ error: 'API key is missing in environment configuration' });
    return;
  } 

  try {
    const response = await axios.get<OpenWeatherResponse>(BASE_URL, {
      params: {
        q: city,
        appid: WEATHER_API_KEY,
        units: 'metric', // Ensures temperature is fetched in Celsius
      },
    });

    const data = response.data;

    // Standardised formatted console output matching your blueprint
    console.log(`\n🌍 Weather in ${data.name}, ${data.sys.country}:`);
    console.log(`🌡️  Temperature: ${data.main.temp}°C`);
    console.log(`☁️  Condition: ${data.weather[0]?.description || 'N/A'}`);
    console.log(`💧 Humidity: ${data.main.humidity}%`);
    console.log(`💨 Wind Speed: ${data.wind.speed} m/s\n`);

    // Return payload to client
    res.status(200).json({
      location: { name: data.name, country: data.sys.country },
      current: {
        temp_c: data.main.temp,
        condition: { text: data.weather[0]?.description || 'N/A' },
        humidity: data.main.humidity,
        wind_kph: parseFloat((data.wind.speed * 3.6).toFixed(2)), // Convert m/s to km/h
      },
    });

  } catch (error: any) {
    if (error.response?.status === 404) {
      res.status(404).json({ error: 'City location not found' });
    } else {
      res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
  }
};

export const getWeather = async (req: Request, res: Response): Promise<void> => {
  const { lat, lon } = req.query;
  if (!lat || !lon) {
    res.status(400).json({ error: 'City query parameter is required' });
    return;
  }

  if (!WEATHER_API_KEY) {
    res.status(500).json({ error: 'API key is missing in environment configuration' });
    return;
  }

  try {
    const response = await axios.get<OpenWeatherResponse>(BASE_URL, {
      params: {
        lat: lat,
        lon: lon,
        appid: WEATHER_API_KEY,
        units: 'metric', // Ensures temperature is fetched in Celsius
      },
    });

    const data = response.data;

    // Standardised formatted console output matching your blueprint
    console.log(`\n🌍 Weather in ${data.name}, ${data.sys.country}:`);
    console.log(`🌡️  Temperature: ${data.main.temp}°C`);
    console.log(`☁️  Condition: ${data.weather[0]?.description || 'N/A'}`);
    console.log(`💧 Humidity: ${data.main.humidity}%`);
    console.log(`💨 Wind Speed: ${data.wind.speed} m/s\n`);

    // Return payload to client
    res.status(200).json({
      location: { name: data.name, country: data.sys.country },
      current: {
        temp_c: data.main.temp,
        condition: { text: data.weather[0]?.description || 'N/A' },
        humidity: data.main.humidity,
        wind_kph: parseFloat((data.wind.speed * 3.6).toFixed(2)), // Convert m/s to km/h
      },
    });

  } catch (error: any) {
    if (error.response?.status === 404) {
      res.status(404).json({ error: 'City location not found' });
    } else {
      res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
  }
};