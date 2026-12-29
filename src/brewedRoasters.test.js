import { beforeEach, expect, test, vi } from 'vitest';
import {
  getBrewedRoasterKey,
  loadBrewedRoasterKeys,
  saveBrewedRoasterKeys,
} from './brewedRoasters';

beforeEach(() => window.localStorage.clear());

test('brewed status keys stay stable when coordinates or street formatting change', () => {
  const roaster = {
    Roaster: 'Coava Coffee Roasters',
    State: 'Oregon',
    City: 'Portland',
    Street: '1300 SE Grand Ave',
    lat: 45.5,
    lng: -122.6,
  };

  expect(getBrewedRoasterKey(roaster)).toBe(
    getBrewedRoasterKey({
      ...roaster,
      Street: '1300 Southeast Grand Avenue',
      lat: 45.51,
      lng: -122.66,
    })
  );
  expect(getBrewedRoasterKey(roaster)).not.toBe(
    getBrewedRoasterKey({ ...roaster, City: 'Seattle' })
  );
});

test('persists and restores brewed roaster keys from local storage', () => {
  const keys = new Set(['["coava coffee roasters","oregon","portland"]']);

  saveBrewedRoasterKeys(keys);

  expect(loadBrewedRoasterKeys()).toEqual(keys);
});

test('ignores malformed stored data with a warning', () => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
  window.localStorage.setItem('coffee-maps:brewed-roasters:v1', '{invalid');

  expect(loadBrewedRoasterKeys()).toEqual(new Set());
  expect(warning).toHaveBeenCalled();
});
