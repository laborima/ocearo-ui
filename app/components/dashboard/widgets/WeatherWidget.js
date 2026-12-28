'use client';
import React, { useMemo } from 'react';
import BaseWidget from './BaseWidget';
import configService from '../../settings/ConfigService';
import { convertSpeedUnit, getSpeedUnitLabel, convertTemperatureUnit, getTemperatureUnitLabel, convertPressure, toDegrees, finite, knotsToMs, toKelvin } from '../../utils/UnitConversions';
import { useWeather } from '../../context/WeatherContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faCloudSun, 
  faSun, 
  faCloud, 
  faCloudRain, 
  faCloudShowersHeavy,
  faSnowflake,
  faWind,
  faSync
} from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import { vesselNow } from '../../utils/VesselClock';
import { dailyForecast } from './dailyForecast';

export default function WeatherWidget() {
  const { t } = useTranslation();
  const debugMode = configService.get('debugMode');
  
  // Use centralized WeatherContext — single fetch shared with Ocean3D and other consumers
  const { forecasts, isLoading: isFetchingForecast, weatherApiAvailable, fetchWeatherForecast, getCurrentWeather } = useWeather();

  const weatherData = useMemo(() => {
    const weather = getCurrentWeather();
    
    // Convert from SignalK raw units to display units
    // `!= null` used to let NaN through, which is how "NaN kn" reached the widget.
    const tempDisplay = convertTemperatureUnit(weather.temperature);
    const humidityDisplay = finite(weather.humidity) !== null ? Math.round(weather.humidity * 100) : null;
    const pressureDisplay = convertPressure(weather.pressure) !== null ? Math.round(weather.pressure / 100) : null;
    const windSpeedDisplay = convertSpeedUnit(weather.windSpeed);
    const windDirDisplay = toDegrees(weather.windDirection);
    const description = weather.description;
    let dataSource = weather.source;

    // Check if we have any data now
    const hasData = tempDisplay !== null || humidityDisplay !== null || pressureDisplay !== null || windSpeedDisplay !== null;
    
    if (!hasData && !debugMode) {
      return { hasData: false, dataSource: null };
    }

    // Use defaults in debug mode if still no data
    let finalTemp = tempDisplay;
    let finalHumidity = humidityDisplay;
    let finalPressure = pressureDisplay;
    let finalWindSpeed = windSpeedDisplay;
    let finalWindDir = windDirDisplay;
    if (!hasData && debugMode) {
      finalTemp = 15;
      finalHumidity = 65;
      finalPressure = 1013;
      finalWindSpeed = 5.2;
      finalWindDir = 120;
      dataSource = 'debug';
    }
    
    // Determine weather condition
    let condition = 'sunny';
    if (description) {
      const desc = description.toLowerCase();
      if (desc.includes('rain') || desc.includes('shower')) condition = 'rainy';
      else if (desc.includes('snow')) condition = 'snow';
      // Before the generic 'cloud' test, which "partly cloudy" also matches
      else if (desc.includes('partly') || desc.includes('few clouds') || desc.includes('scattered')) condition = 'partly-cloudy';
      else if (desc.includes('cloud') || desc.includes('overcast')) condition = 'cloudy';
      else if (desc.includes('clear') || desc.includes('sun')) condition = 'sunny';
    } else if (finalPressure) {
      if (finalPressure < 1000) {
        if (finalHumidity && finalHumidity > 80) condition = 'rainy';
        else condition = 'cloudy';
      } else if (finalPressure > 1020) {
        condition = 'sunny';
      } else {
        condition = 'partly-cloudy';
      }
    }
    
    return {
      hasData: true,
      dataSource,
      description,
      temperature: finalTemp,
      humidity: finalHumidity,
      pressure: finalPressure,
      windSpeed: finalWindSpeed,
      windDirection: finalWindDir,
      condition,
      forecast: dailyForecast(forecasts, vesselNow())
    };
  }, [getCurrentWeather, forecasts, debugMode]);

  const getWeatherIcon = (condition) => {
    switch (condition) {
      case 'sunny': return faSun;
      case 'partly-cloudy': return faCloudSun;
      case 'cloudy': return faCloud;
      case 'rainy': return faCloudRain;
      case 'heavy-rain': return faCloudShowersHeavy;
      case 'snow': return faSnowflake;
      default: return faCloudSun;
    }
  };

  const getWeatherColor = (condition) => {
    switch (condition) {
      case 'sunny': return 'text-oYellow';
      case 'partly-cloudy': return 'text-oBlue';
      case 'cloudy': return 'text-hud-muted';
      case 'rainy': return 'text-oBlue';
      case 'heavy-rain': return 'text-oBlue';
      case 'snow': return 'text-hud-main';
      default: return 'text-oBlue';
    }
  };

  const getWeatherDescription = (condition) => {
    switch (condition) {
      case 'sunny': return t('widgets.clearSkies');
      case 'partly-cloudy': return t('widgets.partlyCloudy');
      case 'cloudy': return t('widgets.overcast');
      case 'rainy': return t('widgets.lightRain');
      case 'heavy-rain': return t('widgets.heavyRain');
      case 'snow': return t('widgets.snow');
      default: return t('widgets.variable');
    }
  };


  const getWindDirection = (degrees) => {
    if (finite(degrees) === null) return '';
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return directions[((Math.round(degrees / 22.5) % 16) + 16) % 16];
  };


  // Get data source label
  const getDataSourceLabel = () => {
    switch (weatherData.dataSource) {
      case 'sensors': return t('widgets.dataSourceLive');
      case 'forecast': return t('widgets.dataSourceForecast');
      case 'debug': return t('widgets.dataSourceDemo');
      default: return '';
    }
  };

  return (
    <BaseWidget
      title={t('widgets.meteorologicalData')}
      icon={getWeatherIcon(weatherData.condition)}
      hasData={weatherData.hasData}
      noDataMessage={isFetchingForecast ? t('widgets.acquiringSatellite') : t('widgets.signalLossWeather')}
    >
      {/* Header Actions */}
      <div className="absolute top-4 right-4 z-10 flex items-center space-x-3">
        {weatherData.dataSource && (
          <span className={`text-caption px-2 py-0.5 rounded-sm uppercase font-semibold tracking-widest text-hud-main shadow-soft ${
            weatherData.dataSource === 'sensors' ? 'bg-oGreen/40 border border-oGreen/30' :
            weatherData.dataSource === 'forecast' ? 'bg-oBlue/40 border border-oBlue/30' :
            'bg-hud-elevated border border-hud'
          }`}>
            {getDataSourceLabel()}
          </span>
        )}
        {weatherApiAvailable !== false && (
          <button 
            onClick={fetchWeatherForecast}
            disabled={isFetchingForecast}
            className="w-7 h-7 rounded-full bg-hud-elevated flex items-center justify-center text-hud-secondary hover:text-hud-main transition-all duration-500 tesla-hover"
            title={t('widgets.updateForecast')}
          >
            <FontAwesomeIcon 
              icon={faSync} 
              className={`text-xs ${isFetchingForecast ? 'animate-spin' : ''}`} 
            />
          </button>
        )}
      </div>
      
      {/* Content */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* Main weather display - centered */}
        <div className="flex-1 flex flex-col justify-center">
          <div className="text-center mb-6 group">
            <div className={`text-hero mb-4 transition-transform duration-700 group-hover:scale-110 ${getWeatherColor(weatherData.condition)}`}>
              <FontAwesomeIcon 
                icon={getWeatherIcon(weatherData.condition)} 
                className={weatherData.condition !== 'sunny' ? 'animate-soft-pulse' : ''}
              />
            </div>
            <div className="text-hero font-medium text-hud-main leading-none gliding-value tracking-tight">
              {weatherData.temperature !== null ? `${weatherData.temperature}${getTemperatureUnitLabel()}` : t('common.na')}
            </div>
            <div className="text-caption font-semibold text-hud-secondary uppercase tracking-[0.3em] mt-3 opacity-60">
              {weatherData.description || getWeatherDescription(weatherData.condition)}
            </div>
          </div>

        </div>

        {/* 3-day wind + weather forecast */}
        {weatherData.forecast?.length > 0 && (
          <div className="space-y-2 shrink-0">
            {weatherData.forecast.map((day, idx) => {
              const dayName = new Date(day.date).toLocaleDateString('en-GB', { weekday: 'short' });
              const dayCondition = day.description ? (
                day.description.toLowerCase().includes('rain') ? 'rainy' :
                day.description.toLowerCase().includes('cloud') ? 'cloudy' :
                day.description.toLowerCase().includes('snow') ? 'snow' : 'sunny'
              ) : 'partly-cloudy';
              // The forecast comes in knots and °C
              const dayTemperature = convertTemperatureUnit(toKelvin(day.temperature));
              const dayWindSpeed = convertSpeedUnit(knotsToMs(day.wind?.speed));
              const dayWindDir = getWindDirection(day.wind?.direction) || null;
              return (
                <div key={idx} className="flex items-center justify-between py-1.5 border-b border-hud/30 last:border-0">
                  <div className="flex items-center space-x-3">
                    <span className="text-hud-muted text-caption font-semibold uppercase tracking-widest w-8">{dayName}</span>
                    <FontAwesomeIcon icon={getWeatherIcon(dayCondition)} className={`text-sm w-5 ${getWeatherColor(dayCondition)}`} />
                    <span className="text-hud-main text-label font-semibold gliding-value w-8">
                      {dayTemperature !== null ? `${Math.round(dayTemperature)}°` : '--'}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <FontAwesomeIcon icon={faWind} className="text-oBlue text-xs opacity-50" />
                    <span className="text-hud-main text-caption font-semibold gliding-value">
                      {dayWindSpeed !== null ? `${dayWindSpeed} ${getSpeedUnitLabel()}` : '--'}
                    </span>
                    {dayWindDir && (
                      <span className="text-hud-muted text-caption font-semibold tracking-widest opacity-60">{dayWindDir}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Current wind row */}
        <div className="flex items-center justify-between shrink-0 mt-2">
          <div className="flex items-center space-x-2">
            <FontAwesomeIcon icon={faWind} className="text-oBlue text-sm opacity-50" />
            <span className="text-hud-secondary text-caption uppercase font-semibold tracking-widest">{t('widgets.now')}</span>
          </div>
          <div className="text-right">
            <span className="text-hud-main text-label font-semibold gliding-value tracking-tight">
              {weatherData.windSpeed !== null ? `${weatherData.windSpeed} ${getSpeedUnitLabel()}` : t('common.na')}
            </span>
            <span className="text-hud-muted text-caption uppercase font-semibold tracking-widest ml-2 opacity-60">
              {weatherData.windDirection !== null ? getWindDirection(weatherData.windDirection) : ''}
            </span>
          </div>
        </div>
      </div>
    </BaseWidget>
  );
}
