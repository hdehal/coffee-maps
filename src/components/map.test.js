import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import CoffeeMap from './map';

jest.mock('../images/bean.svg', () => 'bean.svg');
jest.mock('../images/bean_check.svg', () => 'bean_check.svg');
jest.mock('react-leaflet', () => {
  const React = require('react');
  const mockMap = {
    on: jest.fn(),
    off: jest.fn(),
    setView: jest.fn(),
    fitBounds: jest.fn(),
    getBounds: () => ({ contains: () => true }),
  };
  return {
    MapContainer: ({ children }) => React.createElement('div', null, children),
    Marker: ({ children, eventHandlers, icon }) => React.createElement(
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
    Tooltip: ({ children, interactive }) => React.createElement(
      'div',
      { 'data-testid': 'tooltip', 'data-interactive': String(Boolean(interactive)) },
      children
    ),
    AttributionControl: () => null,
    useMap: () => mockMap,
  };
});
jest.mock('react-leaflet-markercluster', () => {
  const React = require('react');
  return function MockMarkerClusterGroup({ children }) {
    return React.createElement('div', null, children);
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

function renderMap() {
  return render(
    <CoffeeMap
      allRoastersProp={[roaster]}
      regionRoastersProp={[roaster]}
      cityCentersProp={{}}
      regionProp="pnw"
      onMapRegionChangeProp={jest.fn()}
    />
  );
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('keeps the tooltip open for 1.2 seconds after mouseout and while it is hovered', () => {
  jest.useFakeTimers();
  renderMap();

  expect(screen.getByTestId('marker').getAttribute('data-icon-size')).toBe('36');
  fireEvent.mouseEnter(screen.getByTestId('marker'));
  expect(screen.getByTestId('tooltip')).toBeTruthy();
  expect(screen.getByTestId('tooltip').getAttribute('data-interactive')).toBe('false');

  fireEvent.mouseLeave(screen.getByTestId('marker'));
  act(() => jest.advanceTimersByTime(1199));
  expect(screen.getByTestId('tooltip')).toBeTruthy();
  const tooltipContent = screen.getByText('Brewed?').closest('.roaster-tooltip-content');
  fireEvent.mouseEnter(tooltipContent);
  act(() => jest.advanceTimersByTime(3000));
  expect(screen.getByTestId('tooltip')).toBeTruthy();

  fireEvent.mouseLeave(tooltipContent);
  act(() => jest.advanceTimersByTime(1199));
  expect(screen.getByTestId('tooltip')).toBeTruthy();
  act(() => jest.advanceTimersByTime(1));
  expect(screen.queryByTestId('tooltip')).toBeNull();
});

test('stores brewed status, updates the bean icon, and closes without opening the roaster URL', () => {
  const open = jest.spyOn(window, 'open').mockImplementation(() => null);
  const { unmount } = renderMap();

  fireEvent.mouseEnter(screen.getByTestId('marker'));
  const checkbox = screen.getByRole('checkbox', { name: 'Brewed?' });
  fireEvent.click(checkbox);

  expect(screen.queryByTestId('tooltip')).toBeNull();
  expect(screen.getByTestId('marker').getAttribute('data-icon-url')).toBe('bean_check.svg');
  expect(screen.getByTestId('marker').getAttribute('data-icon-size')).toBe('36');
  expect(window.localStorage.getItem('coffee-maps:brewed-roasters:v1')).toContain('coava coffee roasters');
  expect(open).not.toHaveBeenCalled();

  unmount();
  renderMap();
  expect(screen.getByTestId('marker').getAttribute('data-icon-url')).toBe('bean_check.svg');
});
