import type { Scenery, SeasonChoice, TimeChoice, WeatherChoice } from '../scenery/Scenery';
import { byId } from './dom';

const TIME_NAMES: Record<TimeChoice, string> = {
  auto: 'Theo giờ thật',
  dawn: 'Bình minh',
  day: 'Ban ngày',
  dusk: 'Hoàng hôn',
  night: 'Ban đêm',
};
const WEATHER_NAMES: Record<WeatherChoice, string> = {
  auto: 'Tự thay đổi',
  rain: 'Mưa',
  snow: 'Tuyết',
  clear: 'Tạnh',
};
const SEASON_NAMES: Record<SeasonChoice, string> = {
  auto: 'Theo lịch',
  spring: 'Xuân',
  summer: 'Hạ',
  autumn: 'Thu',
  winter: 'Đông',
  tet: 'Tết',
  christmas: 'Giáng sinh',
};

const options = (names: Record<string, string>) => Object.entries(names).map(([id, name]) => new Option(name, id));

/** Connects the choice of the time of day, the weather and the season. */
export function bindSceneryPicker(scenery: Scenery): void {
  const time = byId('scenery-time', HTMLSelectElement);
  const weather = byId('scenery-weather', HTMLSelectElement);
  const season = byId('scenery-season', HTMLSelectElement);
  time.replaceChildren(...options(TIME_NAMES));
  weather.replaceChildren(...options(WEATHER_NAMES));
  season.replaceChildren(...options(SEASON_NAMES));
  time.addEventListener('change', () => scenery.choose({ time: time.value as TimeChoice }));
  weather.addEventListener('change', () => scenery.choose({ weather: weather.value as WeatherChoice }));
  season.addEventListener('change', () => scenery.choose({ season: season.value as SeasonChoice }));
  scenery.subscribe((choice) => {
    time.value = choice.time;
    weather.value = choice.weather;
    season.value = choice.season;
  });
}
