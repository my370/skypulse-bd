import React, { useState, useEffect } from 'react';

// --- MAIN REACT WEATHER HUB APPLICATION ---
export default function App() {
  // --- CORE STATES ---
  const [theme, setTheme] = useState(() => localStorage.getItem('weather-theme') || 'dark');
  const [unit, setUnit] = useState(() => localStorage.getItem('weather-unit') || 'metric'); // 'metric' (°C) or 'imperial' (°F)
  const [searchQuery, setSearchQuery] = useState('');
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('weather-api-key') || '');
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard', 'forecast', 'charts', 'radar', 'favorites'
  
  // Localized Bangladesh stations preset lists
  const [favorites, setFavorites] = useState(() => {
    const saved = localStorage.getItem('weather-favorites');
    return saved ? JSON.parse(saved) : ['Chattogram', 'Dhaka', 'Sylhet', 'Cox\'s Bazar'];
  });
  
  const [history, setHistory] = useState(() => {
    const saved = localStorage.getItem('weather-history');
    return saved ? JSON.parse(saved) : ['Chattogram', 'Dhaka', 'Sylhet', 'Cox\'s Bazar', 'Rajshahi', 'Khulna', 'Barishal', 'Rangpur'];
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentCity, setCurrentCity] = useState('Chattogram');
  
  // Live / Sim Meteorological parameters
  const [weatherData, setWeatherData] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [mapLayer, setMapLayer] = useState('rain'); // 'rain', 'wind', 'temp'
  const [isLiveMode, setIsLiveMode] = useState(false);

  // Sync state modifications directly to LocalStorage
  useEffect(() => {
    localStorage.setItem('weather-theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('weather-unit', unit);
  }, [unit]);

  useEffect(() => {
    localStorage.setItem('weather-favorites', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem('weather-history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('weather-api-key', apiKey);
    if (apiKey) {
      setIsLiveMode(true);
    } else {
      setIsLiveMode(false);
    }
  }, [apiKey]);

  // --- MONSOON-OPTIMIZED BANGLADESH CLIMATE GENERATOR ---
  // Seeded logic to mimic precise tropical monsoon trends for July 2026
  const generateMockWeatherData = (cityName) => {
    const seed = cityName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    
    // Bangladesh Monsoon bounds: Warm (27°C - 35°C), Extreme relative humidity (80% - 98%)
    const baseTemp = 28 + (seed % 6); 
    const baseHumidity = 80 + (seed % 17);
    const baseWind = 5 + (seed % 11); // Persistent wind vectors from southwest bay
    const basePressure = 998 + (seed % 12); // Monsoon depression lows (hectopascals)
    const aqi = (seed % 4) + 1; // 1 to 5 Regional Air Index
    const clouds = 70 + (seed % 31); // Dense dark stratocumulus banks
    
    let condition = 'Rain';
    if (clouds > 92) condition = 'Thunderstorm';
    else if (clouds < 75) condition = 'Clouds';
    else if (seed % 9 === 0) condition = 'Clear'; // Rare sweltering sunshine breaks

    const temp = Math.round(baseTemp);
    const feelsLike = Math.round(baseTemp + (baseHumidity > 85 ? 4.5 : 2.5)); // Sweltering real feel
    const tempMin = Math.round(baseTemp - 3 - (seed % 2));
    const tempMax = Math.round(baseTemp + 4 + (seed % 2));

    // Hourly intervals (24 Hours cycle)
    const hourly = [];
    const now = new Date();
    for (let i = 0; i < 24; i += 3) {
      const time = new Date(now.getTime() + i * 60 * 60 * 1000);
      const hourString = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const hourOffset = Math.sin((time.getHours() - 6) / 24 * Math.PI * 2) * 1.8;
      const hourTemp = Math.round(baseTemp + hourOffset);
      
      let hrCondition = condition;
      if (i > 9 && i < 18) hrCondition = seed % 3 === 0 ? 'Thunderstorm' : 'Rain';

      hourly.push({
        time: hourString,
        temp: hourTemp,
        feelsLike: Math.round(hourTemp + 3),
        humidity: Math.min(100, Math.max(75, Math.round(baseHumidity - hourOffset))),
        pressure: basePressure + Math.round(hourOffset / 2),
        windSpeed: Math.max(2, Math.round(baseWind + Math.sin(i) * 3)),
        condition: hrCondition,
        rainProb: hrCondition === 'Thunderstorm' ? 95 : hrCondition === 'Rain' ? 85 : 45,
      });
    }

    // Daily Forecast cycle
    const daily = [];
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    for (let i = 0; i < 7; i++) {
      const nextDate = new Date();
      nextDate.setDate(now.getDate() + i);
      const dayName = i === 0 ? 'Today' : days[nextDate.getDay()];
      
      const dayOffset = Math.cos(i) * 1.2;
      const minT = Math.round(tempMin + dayOffset);
      const maxT = Math.round(tempMax + dayOffset);
      
      let dayCondition = 'Rain';
      if (i % 3 === 0) dayCondition = 'Thunderstorm';
      if (i % 5 === 0) dayCondition = 'Clouds';

      daily.push({
        day: dayName,
        date: nextDate.toLocaleDateString([], { month: 'short', day: 'numeric' }),
        tempMin: minT,
        tempMax: maxT,
        condition: dayCondition,
        rainProb: dayCondition === 'Thunderstorm' ? 98 : dayCondition === 'Rain' ? 85 : 30,
        snowProb: 0
      });
    }

    return {
      cityName: cityName,
      current: {
        temp,
        feelsLike,
        tempMin,
        tempMax,
        humidity: baseHumidity,
        pressure: basePressure,
        windSpeed: baseWind,
        windDeg: 195 + (seed % 45), // Persistent South-Westerly monsoon breezes
        uvIndex: Math.min(11, Math.max(2, (seed % 5) + 3)),
        visibility: Math.round(7500 - (clouds * 25)),
        clouds: clouds,
        condition: condition,
        sunrise: '05:22 AM',
        sunset: '06:44 PM',
        aqi: aqi,
        description: condition === 'Thunderstorm' ? 'Intense convective thunderstorms rolling in from the Bay' :
                     condition === 'Rain' ? 'Continuous monsoon rain showers' :
                     condition === 'Clouds' ? 'Heavy tropical stratocumulus overcast skies' : 'Warm tropical day break'
      },
      hourly,
      daily
    };
  };

  // --- REGIONAL API AND EXPONENTIALLY BACKED UP DATA QUERIES ---
  const fetchWeather = async (query) => {
    if (!query) return;
    setLoading(true);
    setError(null);
    
    setHistory(prev => {
      const cleaned = prev.filter(c => c.toLowerCase() !== query.toLowerCase());
      return [query, ...cleaned].slice(0, 10);
    });

    try {
      if (isLiveMode && apiKey) {
        // Resolve BD region via Geo Endpoint
        const geoUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(query + ',BD')}&limit=1&appid=${apiKey}`;
        const geoResponse = await fetch(geoUrl);
        if (!geoResponse.ok) throw new Error('Could not contact regional location index server.');
        const geoData = await geoResponse.json();
        
        if (geoData.length === 0) {
          throw new Error('Bangladesh weather station not found. Check query spelling (e.g., Dhaka, Chattogram, Sylhet).');
        }

        const { lat, lon, name: formattedName } = geoData[0];
        setCurrentCity(formattedName);

        // Exponential backoff network fetch helper
        const fetchWithRetry = async (url, retries = 5, delay = 1000) => {
          for (let i = 0; i < retries; i++) {
            try {
              const res = await fetch(url);
              if (res.ok) return await res.json();
              if (res.status === 429) {
                await new Promise(r => setTimeout(r, delay * Math.pow(2, i)));
                continue;
              }
            } catch (err) {
              if (i === retries - 1) throw err;
            }
          }
          throw new Error('Data sync stream timed out.');
        };

        const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
        const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
        const aqiUrl = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`;

        const [weatherRes, forecastRes, aqiRes] = await Promise.all([
          fetchWithRetry(weatherUrl),
          fetchWithRetry(forecastUrl),
          fetchWithRetry(aqiUrl).catch(() => null)
        ]);

        const cleanCondition = weatherRes.weather[0].main;
        
        const hourlyData = forecastRes.list.slice(0, 8).map(item => {
          const date = new Date(item.dt * 1000);
          return {
            time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            temp: Math.round(item.main.temp),
            feelsLike: Math.round(item.main.feels_like),
            humidity: item.main.humidity,
            pressure: item.main.pressure,
            windSpeed: item.wind.speed,
            condition: item.weather[0].main,
            rainProb: Math.round((item.pop || 0) * 100)
          };
        });

        const dailyMap = {};
        forecastRes.list.forEach(item => {
          const date = new Date(item.dt * 1000);
          const dayName = date.toLocaleDateString([], { weekday: 'long' });
          if (!dailyMap[dayName]) {
            dailyMap[dayName] = { temps: [], conditions: [], rainProbs: [] };
          }
          dailyMap[dayName].temps.push(item.main.temp);
          dailyMap[dayName].conditions.push(item.weather[0].main);
          dailyMap[dayName].rainProbs.push(item.pop || 0);
        });

        const cleanDaily = Object.keys(dailyMap).slice(0, 7).map((dayName, idx) => {
          const temps = dailyMap[dayName].temps;
          const minT = Math.round(Math.min(...temps));
          const maxT = Math.round(Math.max(...temps));
          const date = new Date();
          date.setDate(date.getDate() + idx);
          
          return {
            day: idx === 0 ? 'Today' : dayName,
            date: date.toLocaleDateString([], { month: 'short', day: 'numeric' }),
            tempMin: minT,
            tempMax: maxT,
            condition: dailyMap[dayName].conditions[0],
            rainProb: Math.round(Math.max(...dailyMap[dayName].rainProbs) * 100),
            snowProb: 0
          };
        });

        setWeatherData({
          cityName: formattedName,
          current: {
            temp: Math.round(weatherRes.main.temp),
            feelsLike: Math.round(weatherRes.main.feels_like),
            tempMin: Math.round(weatherRes.main.temp_min),
            tempMax: Math.round(weatherRes.main.temp_max),
            humidity: weatherRes.main.humidity,
            pressure: weatherRes.main.pressure,
            windSpeed: weatherRes.wind.speed,
            windDeg: weatherRes.wind.deg,
            uvIndex: 7, // Summer center index for South Asia
            visibility: weatherRes.visibility,
            clouds: weatherRes.clouds.all,
            condition: cleanCondition,
            sunrise: new Date(weatherRes.sys.sunrise * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            sunset: new Date(weatherRes.sys.sunset * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            aqi: aqiRes ? aqiRes.list[0].main.aqi : 2,
            description: weatherRes.weather[0].description
          },
          hourly: hourlyData,
          daily: cleanDaily
        });
      } else {
        // Trigger Climate Simulator Mode with pre-calibrated regional weather parameters
        setTimeout(() => {
          setCurrentCity(query);
          setWeatherData(generateMockWeatherData(query));
        }, 400);
      }
    } catch (err) {
      setError(err.message || 'Trouble syncing with local weather grid database.');
    } finally {
      setLoading(false);
    }
  };

  // Initial load default
  useEffect(() => {
    fetchWeather(currentCity);
  }, []);

  // Geolocation lookup bindings
  const detectLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation services are disabled or unavailable in this client.');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          if (isLiveMode && apiKey) {
            const reverseGeoUrl = `https://api.openweathermap.org/geo/1.0/reverse?lat=${latitude}&lon=${longitude}&limit=1&appid=${apiKey}`;
            const res = await fetch(reverseGeoUrl);
            const data = await res.json();
            if (data && data[0]) {
              fetchWeather(data[0].name);
            } else {
              fetchWeather(`Location (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`);
            }
          } else {
            setTimeout(() => {
              const geoCity = "Chattogram Coast";
              setCurrentCity(geoCity);
              setWeatherData(generateMockWeatherData(geoCity));
              setLoading(false);
            }, 600);
          }
        } catch (e) {
          setError('Failed to reverse lookup your geolocation coords.');
          setLoading(false);
        }
      },
      () => {
        setError('Location search timed out. Displaying standard Chattogram grid.');
        setLoading(false);
      }
    );
  };

  const toggleFavorite = (city) => {
    if (favorites.includes(city)) {
      setFavorites(favorites.filter(c => c !== city));
    } else {
      setFavorites([...favorites, city]);
    }
  };

  const formatTemp = (celsius) => {
    if (unit === 'imperial') {
      return `${Math.round((celsius * 9) / 5 + 32)}°F`;
    }
    return `${celsius}°C`;
  };

  const convertSpeed = (ms) => {
    if (unit === 'imperial') {
      return `${Math.round(ms * 2.23694)} mph`;
    }
    return `${ms} m/s`;
  };

  // Light vs Dark shift calculations depending on regional weather patterns
  const getDynamicGradient = () => {
    if (!weatherData) return 'from-slate-900 to-slate-950 text-white';
    const condition = weatherData.current.condition;
    
    if (theme === 'light') {
      switch (condition) {
        case 'Clear': return 'from-amber-100 via-orange-50 to-teal-50 text-slate-800';
        case 'Clouds': return 'from-slate-200 via-teal-50 to-slate-150 text-slate-800';
        case 'Rain': return 'from-teal-100 via-sky-50 to-slate-300 text-slate-800';
        case 'Thunderstorm': return 'from-indigo-100 via-purple-50 to-zinc-250 text-slate-800';
        default: return 'from-slate-100 to-slate-200 text-slate-800';
      }
    } else {
      switch (condition) {
        case 'Clear': return 'from-slate-950 via-slate-900 to-amber-950/20 text-slate-100';
        case 'Clouds': return 'from-slate-950 via-teal-950/10 to-zinc-900 text-slate-100';
        case 'Rain': return 'from-slate-950 via-teal-950/45 to-slate-900 text-slate-100';
        case 'Thunderstorm': return 'from-slate-950 via-purple-950/40 to-slate-900 text-slate-100';
        default: return 'from-slate-950 to-slate-900 text-slate-100';
      }
    }
  };

  return (
    <div className={`min-h-screen transition-all duration-700 ease-in-out bg-gradient-to-br ${getDynamicGradient()} p-4 md:p-8 font-sans`}>
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* --- HEADER BAR --- */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-4 md:p-6 shadow-2xl transition-all duration-300">
          <div className="flex items-center gap-3">
            <div className="bg-teal-500/20 p-2.5 rounded-2xl border border-teal-400/30">
              <svg className="w-8 h-8 text-teal-400 animate-spin" style={{ animationDuration: '18s' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="5" />
                <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight flex items-center gap-2">
                SkyPulse BD <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-400">Monsoon Tracker</span>
              </h1>
              <p className="text-xs opacity-60">High-Fidelity Regional Climate Station</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-grow max-w-xl md:justify-end">
            <form onSubmit={(e) => { e.preventDefault(); fetchWeather(searchQuery); }} className="relative flex-grow flex items-center">
              <input
                type="text"
                placeholder="Search Bangladesh division (e.g. Dhaka)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl outline-none text-sm transition-all bg-white/15 dark:bg-black/40 border border-white/20 dark:border-white/10 focus:border-teal-400 dark:focus:border-teal-400 text-inherit placeholder-current/50"
              />
              <svg className="absolute left-3 w-4 h-4 opacity-60" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
              </svg>
              <button type="submit" className="hidden" />
            </form>

            <button
              onClick={detectLocation}
              title="Detect Local Coordinates"
              className="p-3 rounded-2xl bg-white/15 dark:bg-black/40 border border-white/20 dark:border-white/10 hover:bg-white/25 dark:hover:bg-black/60 transition-all active:scale-95"
            >
              <svg className="w-4 h-4 text-teal-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" /><path d="m16.2 7.8-2 4.9-4.9 2-2.9-4.9h4.9Z" />
              </svg>
            </button>

            <button
              onClick={() => setUnit(unit === 'metric' ? 'imperial' : 'metric')}
              className="px-3.5 py-2.5 rounded-2xl bg-white/15 dark:bg-black/40 border border-white/20 dark:border-white/10 font-bold text-xs hover:bg-white/25 dark:hover:bg-black/60 transition-all active:scale-95"
            >
              {unit === 'metric' ? '°C' : '°F'}
            </button>

            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-3 rounded-2xl bg-white/15 dark:bg-black/40 border border-white/20 dark:border-white/10 hover:bg-white/25 dark:hover:bg-black/60 transition-all active:scale-95"
            >
              {theme === 'dark' ? (
                <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-indigo-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
              )}
            </button>

            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-3 rounded-2xl bg-teal-500/10 border border-teal-400/30 text-teal-400 hover:bg-teal-500/20 transition-all active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
              </svg>
            </button>
          </div>
        </header>

        {/* --- SETTINGS EXPANDABLE PANEL --- */}
        {showSettings && (
          <div className="backdrop-blur-2xl bg-white/10 dark:bg-black/50 border border-teal-400/30 rounded-3xl p-6 shadow-2xl space-y-4 animate-fadeIn">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <svg className="w-5 h-5 text-teal-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" /></svg>
                Bangladesh API Node Configuration
              </h3>
              <button onClick={() => setShowSettings(false)} className="text-sm hover:opacity-75">Close</button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-semibold opacity-70 block">OpenWeatherMap API Key (Needed for live BD data)</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Paste your OWM key here..."
                  className="w-full px-4 py-2.5 rounded-xl bg-white/5 dark:bg-black/30 border border-white/20 dark:border-white/10 outline-none focus:border-teal-400 text-sm text-inherit"
                />
                <p className="text-xs opacity-60">
                  {apiKey ? "✅ Syncing with Live Bangladesh telemetry" : "ℹ️ Running in Simulated Monsoon Mode."}
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold opacity-70 block">Radar Operation Mode</label>
                <div className="flex gap-2">
                  <button 
                    onClick={() => { setIsLiveMode(false); }} 
                    className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${!isLiveMode ? 'bg-teal-500/20 border-teal-400 text-teal-400' : 'bg-transparent border-white/10 opacity-60'}`}
                  >
                    BD Climate Simulator
                  </button>
                  <button 
                    disabled={!apiKey}
                    onClick={() => { setIsLiveMode(true); }} 
                    className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${isLiveMode ? 'bg-teal-500/20 border-teal-400 text-teal-400' : 'bg-transparent border-white/10 opacity-30 cursor-not-allowed'}`}
                  >
                    Live OWM Connection
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- ERROR MESSAGE DISPLAY --- */}
        {error && (
          <div className="flex items-center justify-between p-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400 text-sm backdrop-blur-md animate-fadeIn">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="m10.29 3.86 7.82 13.42a2 2 0 0 1-1.73 3H3a2 2 0 0 1-1.73-3l7.82-13.42a2 2 0 0 1 3.48 0zm1.71 11.14v.01M12 9v4" />
              </svg>
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-xs font-bold opacity-75 hover:opacity-100 uppercase tracking-wider">Dismiss</button>
          </div>
        )}

        {/* --- LOADING LAYER --- */}
        {loading && (
          <div className="flex flex-col items-center justify-center p-12 backdrop-blur-xl bg-white/5 dark:bg-black/20 border border-white/10 rounded-3xl gap-4 animate-pulse">
            <svg className="w-12 h-12 text-teal-400 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
            </svg>
            <p className="text-sm font-semibold tracking-wide text-teal-400 uppercase">Awaiting Bangladesh Local Telemetry...</p>
          </div>
        )}

        {/* --- MAIN WEATHER WORKSPACE --- */}
        {weatherData && !loading && (
          <div className="space-y-6">
            
            {/* TABS INTERFACE */}
            <div className="flex overflow-x-auto gap-2 p-1.5 backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/10 rounded-2xl scrollbar-none">
              {[
                { id: 'dashboard', label: 'BD Dashboard', icon: 'M4 5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5Zm10 0a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5ZM4 15a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4Zm10-2a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-6Z' },
                { id: 'forecast', label: '7-Day Monsoon Forecast', icon: 'M8 2v3m8-3v3M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z' },
                { id: 'charts', label: 'Monsoon Trends', icon: 'M3 3v18h18M18.7 8l-5.1 5.2-2.8-2.7L7 14.3' },
                { id: 'radar', label: 'Bay Doppler Radar', icon: 'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10Z M12 12m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0' },
                { id: 'favorites', label: 'Favorite BD Cities', icon: 'M12 4.419C12.443 3.972 13.929 3 16 3c2.75 0 5 2.25 5 5 0 5.25-9 12-9 12s-9-6.75-9-12c0-2.75 2.25-5 5-5 2.071 0 3.557.972 4 1.419Z' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-300 ${activeTab === tab.id ? 'bg-teal-500 text-white shadow-lg shadow-teal-500/20' : 'hover:bg-white/10 dark:hover:bg-black/20 text-inherit opacity-75 hover:opacity-100'}`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d={tab.icon} />
                  </svg>
                  {tab.label}
                </button>
              ))}
            </div>

            {/* --- DASHBOARD VIEW --- */}
            {activeTab === 'dashboard' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* HERO STAT CARD */}
                <div className="lg:col-span-2 backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-6 md:p-8 flex flex-col justify-between shadow-2xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-teal-400/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
                  
                  <div className="flex justify-between items-start z-10">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h2 className="text-3xl font-black tracking-tight">{weatherData.cityName}, BD</h2>
                        <button 
                          onClick={() => toggleFavorite(weatherData.cityName)} 
                          className="hover:scale-110 active:scale-95 transition-all"
                        >
                          {favorites.includes(weatherData.cityName) ? (
                            <svg className="w-6 h-6 text-yellow-400 fill-current" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                          ) : (
                            <svg className="w-6 h-6 text-current opacity-60 hover:opacity-100" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                          )}
                        </button>
                      </div>
                      <p className="text-xs opacity-75 font-semibold mt-1 uppercase tracking-widest">{weatherData.current.description}</p>
                    </div>
                    <span className="text-xs font-bold bg-white/10 dark:bg-black/40 border border-white/10 rounded-full px-3.5 py-1.5 uppercase tracking-wide">
                      {weatherData.current.condition}
                    </span>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 my-8 z-10">
                    <div className="flex items-baseline">
                      <span className="text-7xl md:text-8xl font-black tracking-tighter">{formatTemp(weatherData.current.temp)}</span>
                      <div className="ml-4 space-y-0.5">
                        <p className="text-xs opacity-75 font-bold flex items-center gap-1">
                          <svg className="w-3.5 h-3.5 text-red-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="m5 12 7-7 7 7M12 5v14"/></svg>
                          {formatTemp(weatherData.current.tempMax)} Max
                        </p>
                        <p className="text-xs opacity-75 font-bold flex items-center gap-1">
                          <svg className="w-3.5 h-3.5 text-blue-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="m19 12-7 7-7-7M12 19V5"/></svg>
                          {formatTemp(weatherData.current.tempMin)} Min
                        </p>
                      </div>
                    </div>

                    {/* Highly dynamic custom vector meteorological representations */}
                    <div className="w-32 h-32 md:w-40 md:h-40 flex items-center justify-center bg-white/5 rounded-full border border-white/10 shadow-inner animate-float">
                      {weatherData.current.condition === 'Clear' && (
                        <svg className="w-24 h-24 text-amber-400 animate-spin" style={{ animationDuration: '24s' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="5" fill="currentColor" fillOpacity="0.1" />
                          <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                        </svg>
                      )}
                      {weatherData.current.condition === 'Clouds' && (
                        <svg className="w-24 h-24 text-slate-300 animate-pulse" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path fill="currentColor" fillOpacity="0.1" d="M17.5 19A4.5 4.5 0 0 0 22 14.5c0-2.22-1.61-4.07-3.75-4.43A6.002 6.002 0 0 0 6.5 11c0 .28.02.56.06.83A4 4 0 0 0 3 15.5c0 2.22 1.78 4 4 4h10.5Z" />
                        </svg>
                      )}
                      {weatherData.current.condition === 'Rain' && (
                        <div className="relative">
                          <svg className="w-24 h-24 text-teal-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M17.5 19A4.5 4.5 0 0 0 22 14.5c0-2.22-1.61-4.07-3.75-4.43A6.002 6.002 0 0 0 6.5 11c0 .28.02.56.06.83A4 4 0 0 0 3 15.5c0 2.22 1.78 4 4 4h10.5Z" />
                          </svg>
                          <div className="absolute bottom-1 left-6 right-6 flex justify-between px-2 animate-bounce">
                            <span className="w-1.5 h-3 bg-teal-300 rounded-full animate-pulse" />
                            <span className="w-1.5 h-3 bg-teal-300 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
                            <span className="w-1.5 h-3 bg-teal-300 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }} />
                          </div>
                        </div>
                      )}
                      {weatherData.current.condition === 'Thunderstorm' && (
                        <div className="relative">
                          <svg className="w-24 h-24 text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M17.5 19A4.5 4.5 0 0 0 22 14.5c0-2.22-1.61-4.07-3.75-4.43A6.002 6.002 0 0 0 6.5 11c0 .28.02.56.06.83A4 4 0 0 0 3 15.5c0 2.22 1.78 4 4 4h10.5Z" />
                          </svg>
                          <svg className="absolute bottom-0 left-10 w-8 h-8 text-yellow-400 animate-pulse" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                          </svg>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-t border-white/10 pt-4 z-10 text-xs">
                    <span className="opacity-75 font-semibold">
                      Standard Synoptic Time: {new Date().toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })} at {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="font-bold text-teal-400 flex items-center gap-1.5 bg-teal-500/10 px-3 py-1 rounded-full border border-teal-500/20 animate-pulse-subtle">
                      <span className="w-2 h-2 rounded-full bg-teal-400 animate-ping" />
                      Steady Monsoon Flow Tracking Active
                    </span>
                  </div>
                </div>

                {/* 24-HOUR FORECAST SCROLL ELEMENT */}
                <div className="backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-6 shadow-2xl flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold tracking-wider uppercase opacity-75 border-b border-white/10 pb-3 flex items-center gap-2">
                      <svg className="w-4 h-4 text-teal-400" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
                      24-Hour Timeline
                    </h3>
                    <div className="flex flex-col gap-3.5 mt-4 max-h-[300px] overflow-y-auto pr-1">
                      {weatherData.hourly.map((hour, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 transition-all border border-white/5">
                          <span className="text-xs font-semibold">{hour.time}</span>
                          <div className="flex items-center gap-2">
                            {hour.condition === 'Clear' && <span className="text-amber-400 text-xs">☀️</span>}
                            {hour.condition === 'Clouds' && <span className="text-slate-300 text-xs">☁️</span>}
                            {hour.condition === 'Rain' && <span className="text-teal-400 text-xs">🌧️</span>}
                            {hour.condition === 'Thunderstorm' && <span className="text-indigo-400 text-xs">🌩️</span>}
                            <span className="text-xs font-medium opacity-85">{hour.condition}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-bold">{formatTemp(hour.temp)}</span>
                            {hour.rainProb > 0 && (
                              <p className="text-[10px] text-teal-400 font-extrabold">{hour.rainProb}% Precipitation</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* --- CORE GRID METRICS PANEL --- */}
            {activeTab === 'dashboard' && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-fadeIn">
                
                {/* Wind direction card */}
                <div className="backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-5 shadow-xl flex flex-col justify-between">
                  <div className="flex justify-between items-start opacity-75">
                    <span className="text-xs font-bold uppercase tracking-wider">Monsoon Wind</span>
                    <svg className="w-5 h-5 text-teal-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/></svg>
                  </div>
                  <div className="my-3 flex items-center justify-between gap-2">
                    <span className="text-2xl font-black">{convertSpeed(weatherData.current.windSpeed)}</span>
                    <div className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center bg-white/5 relative" title={`Angle: ${weatherData.current.windDeg}°`}>
                      <span className="absolute text-[8px] top-0.5 font-bold text-teal-400">N</span>
                      <svg 
                        className="w-4 h-4 text-teal-400 transform transition-transform duration-500" 
                        style={{ transform: `rotate(${weatherData.current.windDeg}deg)` }} 
                        fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"
                      >
                        <path d="M12 19V5M5 12l7-7 7 7" />
                      </svg>
                    </div>
                  </div>
                  <span className="text-[10px] opacity-60">SW Bay Monsoon Flow ({weatherData.current.windDeg}°)</span>
                </div>

                {/* Humidity card */}
                <div className="backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-5 shadow-xl flex flex-col justify-between">
                  <div className="flex justify-between items-start opacity-75">
                    <span className="text-xs font-bold uppercase tracking-wider">Relative Humidity</span>
                    <svg className="w-5 h-5 text-teal-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>
                  </div>
                  <div className="my-3">
                    <span className="text-2xl font-black">{weatherData.current.humidity}%</span>
                    <div className="w-full bg-white/15 dark:bg-black/30 h-1.5 rounded-full mt-2.5 overflow-hidden">
                      <div className="bg-teal-400 h-full rounded-full transition-all duration-500" style={{ width: `${weatherData.current.humidity}%` }} />
                    </div>
                  </div>
                  <span className="text-[10px] opacity-60">Heat Real Feel Index: {formatTemp(weatherData.current.feelsLike)}</span>
                </div>

                {/* AQI Indicator */}
                <div className="backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-5 shadow-xl flex flex-col justify-between">
                  <div className="flex justify-between items-start opacity-75">
                    <span className="text-xs font-bold uppercase tracking-wider">Air Quality</span>
                    <svg className="w-5 h-5 text-teal-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/></svg>
                  </div>
                  <div className="my-3">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black">Level {weatherData.current.aqi}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase ${
                        weatherData.current.aqi === 1 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                        weatherData.current.aqi === 2 ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                        weatherData.current.aqi === 3 ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' :
                        'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                      }`}>
                        {weatherData.current.aqi === 1 ? 'Optimal' :
                         weatherData.current.aqi === 2 ? 'Moderate' :
                         weatherData.current.aqi === 3 ? 'Fair' : 'Hazy'}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1 mt-3">
                      {[1, 2, 3, 4, 5].map((idx) => (
                        <div 
                          key={idx} 
                          className={`h-1.5 rounded-full ${
                            idx <= weatherData.current.aqi 
                              ? (weatherData.current.aqi <= 2 ? 'bg-emerald-400' : 'bg-yellow-400') 
                              : 'bg-white/10'
                          }`} 
                        />
                      ))}
                    </div>
                  </div>
                  <span className="text-[10px] opacity-60">Regional sensor tracking matrix</span>
                </div>

                {/* Solar UV indices */}
                <div className="backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-5 shadow-xl flex flex-col justify-between">
                  <div className="flex justify-between items-start opacity-75">
                    <span className="text-xs font-bold uppercase tracking-wider">Solar UV Index</span>
                    <svg className="w-5 h-5 text-teal-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
                  </div>
                  <div className="my-3">
                    <span className="text-2xl font-black">{weatherData.current.uvIndex} <span className="text-xs font-normal">of 11</span></span>
                    <div className="w-full bg-white/15 dark:bg-black/30 h-1.5 rounded-full mt-2.5 overflow-hidden">
                      <div className="bg-orange-500 h-full rounded-full" style={{ width: `${(weatherData.current.uvIndex / 11) * 100}%` }} />
                    </div>
                  </div>
                  <span className="text-[10px] opacity-60">
                    {weatherData.current.uvIndex <= 5 ? 'Moderate Sun Exposure' : 'Extreme Equatorial Exposure'}
                  </span>
                </div>

                {/* Line of sight visibility parameters */}
                <div className="backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-5 shadow-xl flex flex-col justify-between">
                  <div className="flex justify-between items-start opacity-75">
                    <span className="text-xs font-bold uppercase tracking-wider">Visibility Index</span>
                    <svg className="w-5 h-5 text-teal-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  </div>
                  <div className="my-3">
                    <span className="text-2xl font-black">{(weatherData.current.visibility / 1000).toFixed(1)} km</span>
                    <p className="text-[10px] mt-1 text-teal-400 font-bold">Rainfall limits vision lines</p>
                  </div>
                  <span className="text-[10px] opacity-60">Pressure Index: {weatherData.current.pressure} hPa</span>
                </div>

                {/* Cloud Density percentages */}
                <div className="backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-5 shadow-xl flex flex-col justify-between">
                  <div className="flex justify-between items-start opacity-75">
                    <span className="text-xs font-bold uppercase tracking-wider">Overcast Density</span>
                    <svg className="w-5 h-5 text-teal-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17.5 19A4.5 4.5 0 0 0 22 14.5c0-2.22-1.61-4.07-3.75-4.43A6.002 6.002 0 0 0 6.5 11c0 .28.02.56.06.83A4 4 0 0 0 3 15.5c0 2.22 1.78 4 4 4h10.5Z"/></svg>
                  </div>
                  <div className="my-3">
                    <span className="text-2xl font-black">{weatherData.current.clouds}%</span>
                    <p className="text-[10px] mt-1 opacity-60">Overhead atmosphere density</p>
                  </div>
                  <span className="text-[10px] opacity-60">Dense Cumulonimbus layer</span>
                </div>

                {/* Sunrise parameters */}
                <div className="backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-5 shadow-xl flex flex-col justify-between">
                  <div className="flex justify-between items-start opacity-75">
                    <span className="text-xs font-bold uppercase tracking-wider">BD Sunrise</span>
                    <svg className="w-5 h-5 text-teal-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17 18a5 5 0 0 0-10 0M12 2v7M4.22 10.22l1.42 1.42M18.36 11.64l1.42-1.42"/></svg>
                  </div>
                  <div className="my-3">
                    <span className="text-2xl font-black">{weatherData.current.sunrise}</span>
                    <p className="text-[10px] mt-1 text-amber-400 font-bold">First light breaking</p>
                  </div>
                  <span className="text-[10px] opacity-60">BD Standard Horizon</span>
                </div>

                {/* Sunset parameters */}
                <div className="backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-5 shadow-xl flex flex-col justify-between">
                  <div className="flex justify-between items-start opacity-75">
                    <span className="text-xs font-bold uppercase tracking-wider">BD Sunset</span>
                    <svg className="w-5 h-5 text-teal-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17 18a5 5 0 0 0-10 0M12 9v9M4.22 15.78l1.42-1.42M18.36 14.36l1.42 1.42"/></svg>
                  </div>
                  <div className="my-3">
                    <span className="text-2xl font-black">{weatherData.current.sunset}</span>
                    <p className="text-[10px] mt-1 text-indigo-400 font-bold">Bay horizon twilight</p>
                  </div>
                  <span className="text-[10px] opacity-60">Astrological twilight following</span>
                </div>

              </div>
            )}

            {/* --- 7-DAY MONSOON FORECAST VIEW --- */}
            {activeTab === 'forecast' && (
              <div className="backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-6 shadow-2xl animate-fadeIn">
                <h3 className="text-lg font-bold tracking-tight border-b border-white/10 pb-4 mb-6 flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-teal-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                    7-Day Meteorological Monsoon Outlook
                  </span>
                  <span className="text-xs opacity-70">Calculated delta ranges included</span>
                </h3>

                <div className="space-y-4">
                  {weatherData.daily.map((day, idx) => (
                    <div key={idx} className="grid grid-cols-1 md:grid-cols-4 items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all">
                      <div>
                        <p className="font-extrabold text-sm">{day.day}</p>
                        <p className="text-[10px] opacity-60 font-semibold">{day.date}</p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-white/5 border border-white/10">
                          {day.condition === 'Clear' && <span className="text-2xl">☀️</span>}
                          {day.condition === 'Clouds' && <span className="text-2xl">☁️</span>}
                          {day.condition === 'Rain' && <span className="text-2xl">🌧️</span>}
                          {day.condition === 'Thunderstorm' && <span className="text-2xl">🌩️</span>}
                        </div>
                        <div>
                          <p className="text-xs font-bold">{day.condition}</p>
                          {day.rainProb > 0 && (
                            <p className="text-[10px] text-teal-400 font-bold">
                              {day.rainProb}% Precipitation Probability
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="hidden md:flex items-center gap-3 flex-grow col-span-2">
                        <span className="text-xs opacity-70 w-8 text-right font-bold">{formatTemp(day.tempMin)}</span>
                        <div className="flex-grow bg-white/10 dark:bg-black/30 h-2 rounded-full relative overflow-hidden">
                          <div 
                            className="absolute bg-gradient-to-r from-teal-400 to-orange-400 h-full rounded-full"
                            style={{ 
                              left: '25%', 
                              right: '25%' 
                            }} 
                          />
                        </div>
                        <span className="text-xs font-bold w-8">{formatTemp(day.tempMax)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* --- TREND VISUALIZATION CHARTS VIEW --- */}
            {activeTab === 'charts' && (
              <div className="backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-6 shadow-2xl space-y-8 animate-fadeIn">
                <div className="border-b border-white/10 pb-4">
                  <h3 className="text-lg font-bold">Bangladesh Tropical Temp Curves</h3>
                  <p className="text-xs opacity-60">Visual temperature progression path mapped dynamically for the 24-hour cycle.</p>
                </div>

                {/* Dynamic Inline Responsive SVG Temperature Line Chart */}
                <div className="space-y-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-teal-400 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-teal-400 inline-block" />
                    Hourly Temperature Curve (°C)
                  </h4>
                  
                  <div className="w-full bg-white/5 border border-white/5 rounded-2xl p-4">
                    <svg viewBox="0 0 600 240" className="w-full h-auto overflow-visible">
                      <line x1="30" y1="40" x2="570" y2="40" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="4" />
                      <line x1="30" y1="100" x2="570" y2="100" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="4" />
                      <line x1="30" y1="160" x2="570" y2="160" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="4" />
                      
                      {(() => {
                        const temps = weatherData.hourly.map(h => h.temp);
                        const min = Math.min(...temps) - 1;
                        const max = Math.max(...temps) + 1;
                        const range = (max - min) || 1;
                        
                        const coords = weatherData.hourly.map((h, i) => {
                          const x = 30 + (i * (540 / (weatherData.hourly.length - 1)));
                          const y = 200 - ((h.temp - min) / range * 140);
                          return { x, y, temp: h.temp, time: h.time };
                        });

                        const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
                        const areaPath = `${linePath} L ${coords[coords.length-1].x} 200 L ${coords[0].x} 200 Z`;

                        return (
                          <>
                            <path d={areaPath} fill="url(#chart-grad-bd-core)" opacity="0.15" />
                            <path d={linePath} fill="none" stroke="#2dd4bf" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                            
                            <defs>
                              <linearGradient id="chart-grad-bd-core" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#2dd4bf" />
                                <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0" />
                              </linearGradient>
                            </defs>

                            {coords.map((c, i) => (
                              <g key={i}>
                                <circle cx={c.x} cy={c.y} r="5" fill="#2dd4bf" stroke="currentColor" strokeWidth="1.5" />
                                <text x={c.x} y={c.y - 12} textAnchor="middle" fontSize="10" fontWeight="bold" fill="currentColor">
                                  {c.temp}°
                                </text>
                                <text x={c.x} y="220" textAnchor="middle" fontSize="9" opacity="0.6" fill="currentColor">
                                  {c.time}
                                </text>
                              </g>
                            ))}
                          </>
                        );
                      })()}
                    </svg>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                    <h5 className="text-xs font-bold uppercase opacity-70 mb-2">Moisture Vectors</h5>
                    <div className="space-y-2">
                      {weatherData.hourly.slice(0, 4).map((h, i) => (
                        <div key={i} className="flex justify-between items-center text-xs">
                          <span>{h.time}</span>
                          <div className="w-1/2 bg-white/10 h-2 rounded-full overflow-hidden">
                            <div className="bg-teal-400 h-full" style={{ width: `${h.humidity}%` }} />
                          </div>
                          <span className="font-bold">{h.humidity}%</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                    <h5 className="text-xs font-bold uppercase opacity-70 mb-2">Bay Wind Velocity</h5>
                    <div className="space-y-2">
                      {weatherData.hourly.slice(0, 4).map((h, i) => (
                        <div key={i} className="flex justify-between items-center text-xs">
                          <span>{h.time}</span>
                          <div className="w-1/2 bg-white/10 h-2 rounded-full overflow-hidden">
                            <div className="bg-teal-400 h-full" style={{ width: `${(h.windSpeed / 18) * 100}%` }} />
                          </div>
                          <span className="font-bold">{h.windSpeed} m/s</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                    <h5 className="text-xs font-bold uppercase opacity-70 mb-2">Regional Low Barometer</h5>
                    <div className="space-y-2">
                      {weatherData.hourly.slice(0, 4).map((h, i) => (
                        <div key={i} className="flex justify-between text-xs">
                          <span>{h.time}</span>
                          <span className="font-extrabold text-teal-400">{h.pressure} hPa</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* --- INTERACTIVE BAY RADAR VIEW --- */}
            {activeTab === 'radar' && (
              <div className="backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-6 shadow-2xl animate-fadeIn">
                <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-white/10 pb-4 mb-6 gap-4">
                  <div>
                    <h3 className="text-lg font-bold flex items-center gap-2">
                      <span className="w-2.5 h-2.5 bg-teal-500 rounded-full animate-ping" />
                      Bay of Bengal Doppler Sweep Simulator
                    </h3>
                    <p className="text-xs opacity-60">Continuous radar waves tracking delta coastlines and flood basins.</p>
                  </div>
                  
                  <div className="flex gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
                    {[
                      { id: 'rain', label: 'Precipitation Doppler' },
                      { id: 'wind', label: 'Wind Vector flow' },
                      { id: 'temp', label: 'Thermal Profile' }
                    ].map((layer) => (
                      <button
                        key={layer.id}
                        onClick={() => setMapLayer(layer.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${mapLayer === layer.id ? 'bg-teal-500 text-white shadow-md' : 'opacity-70 hover:opacity-100 hover:bg-white/5'}`}
                      >
                        {layer.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative w-full aspect-video rounded-3xl overflow-hidden bg-slate-950 border border-white/10 flex items-center justify-center min-h-[300px]">
                  <div className="absolute inset-0 bg-radar-grid opacity-25" />
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-teal-500/10 to-transparent w-1/2 h-full animate-radar-sweep border-r border-teal-500/20" />
                  
                  <div className="absolute top-1/4 left-1/3 text-center space-y-1">
                    <span className="w-3.5 h-3.5 bg-teal-400 rounded-full inline-block animate-ping" />
                    <p className="text-[10px] font-black uppercase tracking-widest text-teal-400">Station Active</p>
                  </div>
                  
                  <div className="absolute bottom-1/3 right-1/4 text-center space-y-1">
                    <span className="w-3 h-3 bg-red-400 rounded-full inline-block animate-ping" style={{ animationDelay: '1.2s' }} />
                    <p className="text-[10px] font-bold uppercase tracking-widest text-red-400">Low Depression Cell</p>
                  </div>

                  <div className="absolute bottom-4 left-4 z-10 p-3 rounded-2xl backdrop-blur-md bg-black/60 border border-white/10 text-xs text-white max-w-xs space-y-1.5">
                    <p className="font-extrabold flex items-center gap-1.5 uppercase tracking-wider text-teal-400">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21V9.75M12 9.75a3.375 3.375 0 0 1 3.375-3.375h1.5m-8.25 0h1.5a3.375 3.375 0 0 1 3.375 3.375" /></svg>
                      {mapLayer === 'rain' ? 'Rain Doppler Active' : mapLayer === 'wind' ? 'Wind Velocity Active' : 'Thermal Active'}
                    </p>
                    <p className="opacity-70 text-[10px]">
                      {mapLayer === 'rain' ? 'Tracking cloud density blocks migrating in northward from Cox\'s Bazar coordinates.' : 
                       mapLayer === 'wind' ? 'Strong Southwesterly gale streamlines blowing steady over Chittagong Port.' : 
                       'Moderate thermal index over central Dhaka division.'}
                    </p>
                  </div>

                  <div className="text-center space-y-4 max-w-md p-6 z-10 bg-black/40 backdrop-blur-md rounded-2xl border border-white/10">
                    <h4 className="text-sm font-bold tracking-wider text-teal-400">METEOROLOGICAL SATELLITE DOWNLINK</h4>
                    <p className="text-xs opacity-75 leading-relaxed">
                      Tracking continuous live telemetry vectors for <strong className="text-white">{weatherData.cityName}</strong>. Tap filter toggles above to analyze monsoon fronts.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* --- FAVORITE BD CITIES TABS --- */}
            {activeTab === 'favorites' && (
              <div className="backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-6 shadow-2xl animate-fadeIn">
                <div className="border-b border-white/10 pb-4 mb-6">
                  <h3 className="text-lg font-bold">Monitored Bangladesh Divisions</h3>
                  <p className="text-xs opacity-60">Tap any division card below to sync its localized real feel weather telemetry.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {favorites.map((city, idx) => (
                    <div 
                      key={idx}
                      className="backdrop-blur-md bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between hover:bg-white/10 transition-all cursor-pointer group"
                      onClick={() => fetchWeather(city)}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-extrabold text-sm group-hover:text-teal-400 transition-colors">{city}</h4>
                          <p className="text-[10px] opacity-60 uppercase font-semibold">Bangladesh Division</p>
                        </div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); toggleFavorite(city); }}
                          className="text-yellow-400 hover:scale-110 active:scale-95 transition-all"
                        >
                          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                        </button>
                      </div>
                      <div className="mt-6 flex justify-between items-baseline">
                        <span className="text-xs font-bold text-teal-400 uppercase tracking-widest group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                          Query Station
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"/></svg>
                        </span>
                        <span className="text-xl font-black">--</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* --- RECENT SEARCHES PANEL --- */}
            <div className="backdrop-blur-xl bg-white/10 dark:bg-black/30 border border-white/20 dark:border-white/5 rounded-3xl p-5 shadow-2xl space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider opacity-70 flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-teal-400" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6H0m12 0h12M12 6V0m0 12v12" /></svg>
                Recent Search Tracks
              </h4>
              <div className="flex flex-wrap gap-2">
                {history.map((city, idx) => (
                  <button
                    key={idx}
                    onClick={() => fetchWeather(city)}
                    className="text-xs px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 text-inherit hover:border-teal-400/50 transition-all font-semibold"
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* --- FOOTER --- */}
        <footer className="text-center py-6 text-xs opacity-60 space-y-1">
          <p>© 2026 SkyPulse Bangladesh Meteorological Wave Portal.</p>
          <p>Tuned for Bay of Bengal Synoptic Weather Cycles.</p>
        </footer>

      </div>
    </div>
  );
}


