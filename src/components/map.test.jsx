import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import CoffeeMap, { getTooltipPlacement } from './map.jsx';
import { getBrewedRoasterKey } from '../brewedRoasters';

vi.mock('../images/bean.svg', () => ({ default: 'bean.svg' }));
vi.mock('../images/bean_check.svg', () => ({ default: 'bean_check.svg' }));
vi.mock('react-leaflet', async () => {
  const ReactModule = await import('react');
  const mockMap = {
    on: () => {},
    off: () => {},
    setView: () => {},
    fitBounds: () => {},
    getBounds: () => ({ contains: () => true }),
  };
  return {
    MapContainer: ({ bounds, boundsOptions, center, children, zoom }) => ReactModule.createElement(
      'div',
      {
        'data-testid': 'map-container',
        'data-has-bounds': String(Boolean(bounds)),
        'data-bounds-padding': boundsOptions?.padding?.join(',') ?? '',
        'data-center': center?.join(',') ?? '',
        'data-zoom': zoom ?? '',
      },
      children
    ),
    Marker: ({ children, eventHandlers, icon }) => ReactModule.createElement(
      'div',
      {
        'data-testid': 'marker',
        'data-icon-url': icon.options.iconUrl,
        'data-icon-size': icon.options.iconSize.x,
        onClick: () => eventHandlers.click && eventHandlers.click(),
        onFocus: () => eventHandlers.focus && eventHandlers.focus(),
        onBlur: () => eventHandlers.blur && eventHandlers.blur(),
        onMouseEnter: () => eventHandlers.mouseover(),
        onMouseLeave: () => eventHandlers.mouseout(),
      },
      children
    ),
    TileLayer: () => null,
    Tooltip: ({ children, interactive }) => ReactModule.createElement(
      'div',
      { 'data-testid': 'tooltip', 'data-interactive': String(Boolean(interactive)) },
      children
    ),
    AttributionControl: () => null,
    useMap: () => mockMap,
  };
});
vi.mock('react-leaflet-markercluster', async () => {
  const ReactModule = await import('react');
  return {
    default: function MockMarkerClusterGroup({ children, onClusterClick, onSpiderfied }) {
      return ReactModule.createElement(
        'div',
        null,
        ReactModule.createElement('button', { onClick: onClusterClick }, 'Expand cluster'),
        ReactModule.createElement('button', { onClick: onSpiderfied }, 'Expansion complete'),
        children
      );
    },
  };
});

const roaster = {
  Roaster: 'Coava Coffee Roasters',
  URL: 'https://coavacoffee.com',
  City: 'Portland',
  State: 'Oregon',
  Street: '1300 SE Grand Ave',
  lat: 45.5133,
  lng: -122.6606,
};

test('places a marker tooltip on the opposite side of the nearest visible bean', () => {
  const markerElement = {
    getBoundingClientRect: () => ({ left: 200, top: 100, width: 36, height: 36 }),
  };
  const neighborElement = {
    getBoundingClientRect: () => ({ left: 150, top: 100, width: 36, height: 36 }),
  };
  const mapContainer = {
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 500, bottom: 400 }),
    querySelectorAll: () => [markerElement, neighborElement],
  };

  expect(getTooltipPlacement({ getElement: () => markerElement }, mapContainer)).toEqual({
    direction: 'right',
    offset: [24, 0],
  });
});

function renderMap(
  roasters = [roaster],
  brewedRoasterKeysProp = new Set(),
  onToggleBrewedRoasterProp = vi.fn()
) {
  return render(
    <CoffeeMap
      allRoastersProp={roasters}
      regionRoastersProp={roasters}
      cityCentersProp={{}}
      regionProp="pnw"
      onMapRegionChangeProp={vi.fn()}
      brewedRoasterKeysProp={brewedRoasterKeysProp}
      onToggleBrewedRoasterProp={onToggleBrewedRoasterProp}
    />
  );
}

afterEach(() => {
  window.localStorage.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('initializes the map directly at the regional bounds', () => {
  const secondRoaster = {
    ...roaster,
    Roaster: 'Heart Coffee',
    City: 'Portland',
    lat: 45.5225,
    lng: -122.6857,
  };
  renderMap([roaster, secondRoaster]);

  const mapContainer = screen.getByTestId('map-container');
  expect(mapContainer.getAttribute('data-has-bounds')).toBe('true');
  expect(mapContainer.getAttribute('data-bounds-padding')).toBe('20,20');
  expect(mapContainer.getAttribute('data-center')).toBe('');
  expect(mapContainer.getAttribute('data-zoom')).toBe('');
});

test('initializes a single-roaster region at the roaster coordinates', () => {
  renderMap();

  const mapContainer = screen.getByTestId('map-container');
  expect(mapContainer.getAttribute('data-has-bounds')).toBe('false');
  expect(mapContainer.getAttribute('data-center')).toBe('45.5133,-122.6606');
  expect(mapContainer.getAttribute('data-zoom')).toBe('13');
});

test('uses the default view when a region has no roasters', () => {
  renderMap([]);

  const mapContainer = screen.getByTestId('map-container');
  expect(mapContainer.getAttribute('data-has-bounds')).toBe('false');
  expect(mapContainer.getAttribute('data-center')).toBe('40,-123');
  expect(mapContainer.getAttribute('data-zoom')).toBe('4');
});

test('keeps the tooltip open for 1.2 seconds after mouseout and while it is hovered', () => {
  vi.useFakeTimers();
  renderMap();

  expect(screen.getByTestId('marker').getAttribute('data-icon-size')).toBe('36');
  fireEvent.mouseEnter(screen.getByTestId('marker'));
  expect(screen.getByTestId('tooltip')).toBeTruthy();
  expect(screen.getByTestId('tooltip').getAttribute('data-interactive')).toBe('false');

  fireEvent.mouseLeave(screen.getByTestId('marker'));
  act(() => vi.advanceTimersByTime(1199));
  expect(screen.getByTestId('tooltip')).toBeTruthy();
  const tooltipContent = screen.getByText('Brewed?').closest('.roaster-tooltip-content');
  fireEvent.mouseEnter(tooltipContent);
  act(() => vi.advanceTimersByTime(3000));
  expect(screen.getByTestId('tooltip')).toBeTruthy();

  fireEvent.mouseLeave(tooltipContent);
  act(() => vi.advanceTimersByTime(1199));
  expect(screen.getByTestId('tooltip')).toBeTruthy();
  act(() => vi.advanceTimersByTime(1));
  expect(screen.queryByTestId('tooltip')).toBeNull();
});

test('does not open a tooltip from marker movement during cluster expansion', () => {
  renderMap();

  fireEvent.click(screen.getByRole('button', { name: 'Expand cluster' }));
  fireEvent.mouseEnter(screen.getByTestId('marker'));
  expect(screen.queryByTestId('tooltip')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Expansion complete' }));
  expect(screen.queryByTestId('tooltip')).toBeNull();
  fireEvent.mouseLeave(screen.getByTestId('marker'));
  fireEvent.mouseEnter(screen.getByTestId('marker'));
  expect(screen.getByTestId('tooltip')).toBeTruthy();
});

test('allows a new hover after the cluster zoom fallback delay', () => {
  vi.useFakeTimers();
  renderMap();

  fireEvent.click(screen.getByRole('button', { name: 'Expand cluster' }));
  fireEvent.mouseEnter(screen.getByTestId('marker'));
  act(() => vi.advanceTimersByTime(300));
  expect(screen.queryByTestId('tooltip')).toBeNull();

  fireEvent.mouseLeave(screen.getByTestId('marker'));
  fireEvent.mouseEnter(screen.getByTestId('marker'));
  expect(screen.getByTestId('tooltip')).toBeTruthy();
});

test('reflects shared brewed status and requests toggles without opening the roaster URL', () => {
  const open = vi.spyOn(window, 'open').mockImplementation(() => null);
  const onToggleBrewedRoaster = vi.fn();
  renderMap([roaster], new Set([getBrewedRoasterKey(roaster)]), onToggleBrewedRoaster);

  fireEvent.mouseEnter(screen.getByTestId('marker'));
  const checkbox = screen.getByRole('checkbox', { name: 'Brewed?' });
  expect(checkbox.checked).toBe(true);
  expect(screen.getByTestId('marker').getAttribute('data-icon-url')).toBe('bean_check.svg');
  fireEvent.click(checkbox);

  expect(screen.queryByTestId('tooltip')).toBeNull();
  expect(onToggleBrewedRoaster).toHaveBeenCalledWith(roaster);
  expect(open).not.toHaveBeenCalled();
});
