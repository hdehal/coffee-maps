import { expect, test } from 'vitest';
import { getRoasterCoordinates, getRoasterKey } from './roasterUtils';

test('uses per-location coordinates when provided', () => {
  expect(
    getRoasterCoordinates(
      { City: 'Seattle', State: 'Washington', lat: 47.6, lng: -122.3 },
      {}
    )
  ).toEqual([47.6, -122.3]);
});

test('uses a state-qualified city center when per-location coordinates are absent', () => {
  expect(
    getRoasterCoordinates(
      { City: 'Oakland', State: 'California' },
      { 'California|Oakland': [37.8, -122.3] }
    )
  ).toEqual([37.8, -122.3]);
});

test('reports missing city centers explicitly', () => {
  expect(() =>
    getRoasterCoordinates({ City: 'New City', State: 'Oregon' }, {})
  ).toThrow('No map center is cached for New City, Oregon');
});

test('distinguishes separate branches of the same roaster in one city', () => {
  const first = {
    Roaster: 'Caffe Vita',
    URL: 'https://caffevita.com',
    State: 'Washington',
    City: 'Seattle',
    Street: '1001 E Pike St',
    lat: 47.614,
    lng: -122.319,
  };
  const second = { ...first, Street: '813 5th Ave', lat: 47.605, lng: -122.331 };

  expect(getRoasterKey(first)).not.toBe(getRoasterKey(second));
});
