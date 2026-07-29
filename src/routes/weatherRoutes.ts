import { Router } from 'express';
import { getWeather, getWeatherByCity } from '../controllers/weatherControllers.js';
import { Auth } from '../middlewares/authMiddlewares.js';

const router = Router();

// Only registered/authenticated users can query weather data
router.get('/', Auth, getWeather);
// router.get('/search', Auth, getWeather);
router.get('/getweatherbycity', Auth, getWeatherByCity);
router.get("/getWeather", Auth, getWeather)

export default router;