import { describe, expect, test } from 'vitest';
import {
  DEFAULT_REGION,
  getRegionForVisibleRoasters,
  getRegionKey,
  getRoastersForRegion,
} from './regionConfig';
import bayAreaRoasters from './data/roasters-bayarea.json';
import pnwRoasters from './data/roasters-pnw.json';

describe('region selection', () => {
  test('uses the requested region and defaults invalid values to Bay Area', () => {
    expect(getRegionKey('?region=pnw')).toBe('pnw');
    expect(getRegionKey('?region=bayarea')).toBe('bayarea');
    expect(getRegionKey('?region=unknown')).toBe(DEFAULT_REGION);
    expect(getRegionKey('')).toBe(DEFAULT_REGION);
  });

  test('filters table data by the selected region without changing the full collection', () => {
    const allRoasters = [
      { Roaster: 'California shop', State: 'California' },
      { Roaster: 'Oregon shop', State: 'Oregon' },
      { Roaster: 'Washington shop', State: 'Washington' },
    ];

    expect(getRoastersForRegion(allRoasters, 'bayarea')).toEqual([allRoasters[0]]);
    expect(getRoastersForRegion(allRoasters, 'pnw')).toEqual(allRoasters.slice(1));
    expect(allRoasters).toHaveLength(3);
  });

  test('changes region when only the other region has visible roasters', () => {
    expect(
      getRegionForVisibleRoasters([{ State: 'Oregon' }, { State: 'Washington' }], 'bayarea')
    ).toBe('pnw');
  });

  test('keeps the current region when the viewport is empty or spans both regions', () => {
    expect(getRegionForVisibleRoasters([], 'bayarea')).toBe('bayarea');
    expect(
      getRegionForVisibleRoasters(
        [{ State: 'California' }, { State: 'Oregon' }],
        'bayarea'
      )
    ).toBe('bayarea');
  });

  test('separates the committed datasets while keeping both available to the map', () => {
    const allRoasters = [...bayAreaRoasters, ...pnwRoasters];

    expect(getRoastersForRegion(allRoasters, 'bayarea')).toEqual(bayAreaRoasters);
    expect(getRoastersForRegion(allRoasters, 'pnw')).toEqual(pnwRoasters);
    expect(allRoasters).toHaveLength(bayAreaRoasters.length + pnwRoasters.length);
  });
});
