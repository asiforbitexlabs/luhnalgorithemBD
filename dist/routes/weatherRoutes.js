"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const weatherControllers_js_1 = require("../controllers/weatherControllers.js");
const authMiddlewares_js_1 = require("../middlewares/authMiddlewares.js");
const router = (0, express_1.Router)();
// Only registered/authenticated users can query weather data
router.get('/', authMiddlewares_js_1.Auth, weatherControllers_js_1.getWeather);
// router.get('/search', Auth, getWeather);
router.get('/getweatherbycity', authMiddlewares_js_1.Auth, weatherControllers_js_1.getWeatherByCity);
router.get("/getWeather", authMiddlewares_js_1.Auth, weatherControllers_js_1.getWeather);
exports.default = router;
