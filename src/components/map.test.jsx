import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import CoffeeMap from './map.jsx';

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
    MapContainer: ({ children }) => ReactModule.createElement('div', null, children),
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
    default: function MockMarkerClusterGroup({ children }) {
      return ReactModule.createElement('div', null, children);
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

function renderMap() {
  return render(
    <CoffeeMap
      allRoastersProp={[roaster]}
      regionRoastersProp={[roaster]}
      cityCentersProp={{}}
      regionProp="pnw"
      onMapRegionChangeProp={vi.fn()}
    />
  );
}

afterEach(() => {
  window.localStorage.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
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

test('stores brewed status, updates the bean icon, and closes without opening the roaster URL', () => {
  const open = vi.spyOn(window, 'open').mockImplementation(() => null);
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
