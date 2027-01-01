import type { Scenery, TimeChoice, WeatherChoice } from '../scenery/Scenery';
import { byId } from './dom';

const TIME_NAMES: Record<TimeChoice, string> = {
  auto: 'Theo giờ thật',
  dawn: 'Bình minh',
  day: 'Ban ngày',
  dusk: 'Hoàng hôn',
  night: 'Ban đêm',
};
const WEATHER_NAMES: Record<WeatherChoice, string> = { auto: 'Tự thay đổi', rain: 'Mưa', clear: 'Tạnh' };

const options = (names: Record<string, string>) => Object.entries(names).map(([id, name]) => new Option(name, id));

/** Connects the choice of the time of day and the weather. */
export function bindSceneryPicker(scenery: Scenery): void {
  const time = byId('scenery-time', HTMLSelectElement);
  const weather = byId('scenery-weather', HTMLSelectElement);
  time.replaceChildren(...options(TIME_NAMES));
  weather.replaceChildren(...options(WEATHER_NAMES));
  time.addEventListener('change', () => scenery.choose({ time: time.value as TimeChoice }));
  weather.addEventListener('change', () => scenery.choose({ weather: weather.value as WeatherChoice }));
  scenery.subscribe((choice) => {
    time.value = choice.time;
    weather.value = choice.weather;
  });
}
