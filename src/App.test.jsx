import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import App from './App.jsx';
import bayAreaRoasters from './data/roasters-bayarea.json';
import pnwRoasters from './data/roasters-pnw.json';

vi.mock('./components/map.jsx', async () => {
  const ReactModule = await import('react');
  const { getBrewedRoasterKey } = await import('./brewedRoasters');
  return {
    default: function MockCoffeeMap({
      allRoastersProp,
      brewedRoasterKeysProp,
      onToggleBrewedRoasterProp,
      onMapRegionChangeProp,
      regionRoastersProp,
    }) {
      const mapRoaster = allRoastersProp[0];
      return ReactModule.createElement(
        ReactModule.Fragment,
        null,
        ReactModule.createElement(
          'div',
          { 'data-testid': 'map-marker-count' },
          String(allRoastersProp.length)
        ),
        ReactModule.createElement(
          'div',
          { 'data-testid': 'map-view-count' },
          String(regionRoastersProp.length)
        ),
        ReactModule.createElement(
          'button',
          { onClick: () => onMapRegionChangeProp('pnw') },
          'Map shows PNW'
        ),
        ReactModule.createElement(
          'button',
          { onClick: () => onMapRegionChangeProp('bayarea') },
          'Map shows Bay Area'
        ),
        ReactModule.createElement('input', {
          type: 'checkbox',
          'aria-label': `Map brewed: ${mapRoaster.Roaster}`,
          checked: brewedRoasterKeysProp.has(getBrewedRoasterKey(mapRoaster)),
          onChange: () => onToggleBrewedRoasterProp(mapRoaster),
        })
      );
    },
  };
});

let originalUrl;
let originalTitle;
let originalGtag;

beforeEach(() => {
  window.localStorage.clear();
  originalUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  originalTitle = document.title;
  originalGtag = window.gtag;
});

afterEach(() => {
  window.history.replaceState({}, '', originalUrl);
  document.title = originalTitle;
  if (originalGtag === undefined) {
    delete window.gtag;
  } else {
    window.gtag = originalGtag;
  }
});

test('PNW view filters the table but keeps both datasets on the map', () => {
  window.history.pushState({}, '', `${window.location.pathname}?region=pnw`);

  render(<App />);

  const heading = screen.getByRole('heading', { name: /Coffee Roasters/ });
  expect(within(heading).getByRole('link', { name: 'View Bay Area' }).getAttribute('href'))
    .toBe('?region=bayarea');
  expect(screen.getByRole('link', { name: '+Add Roaster' }).getAttribute('href'))
    .toBe('https://github.com/hdehal/coffee-maps/tree/master#add-a-roaster-to-the-list');
  expect(screen.getAllByText('Seattle, WA').length).toBeGreaterThan(0);
  expect(screen.queryByText('Walnut Creek, CA')).toBeNull();
  expect(screen.getByText(`TOTAL IN REGION: ${pnwRoasters.length}`)).toBeTruthy();
  expect(screen.getByTestId('map-marker-count').textContent).toBe(
    String(bayAreaRoasters.length + pnwRoasters.length)
  );
  expect(screen.getByTestId('map-view-count').textContent).toBe(
    String(pnwRoasters.length)
  );
});

test('Bay Area view is the default and does not show PNW table rows', () => {
  window.history.pushState({}, '', window.location.pathname);

  render(<App />);

  const heading = screen.getByRole('heading', { name: /Coffee Roasters/ });
  expect(within(heading).getByRole('link', { name: 'View PNW' }).getAttribute('href'))
    .toBe('?region=pnw');
  expect(screen.getByRole('link', { name: '+Add Roaster' }).getAttribute('href'))
    .toBe('https://github.com/hdehal/coffee-maps/tree/master#add-a-roaster-to-the-list');
  expect(screen.getAllByText('Walnut Creek, CA').length).toBeGreaterThan(0);
  expect(screen.queryByText('Seattle, WA')).toBeNull();
  expect(screen.getByText(`TOTAL IN REGION: ${bayAreaRoasters.length}`)).toBeTruthy();
  expect(screen.getByTestId('map-marker-count').textContent).toBe(
    String(bayAreaRoasters.length + pnwRoasters.length)
  );
  expect(screen.getByTestId('map-view-count').textContent).toBe(
    String(bayAreaRoasters.length)
  );
});

test('updates the table and URL when the map viewport switches regions', () => {
  window.history.pushState({}, '', window.location.pathname);

  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Map shows PNW' }));

  expect(window.location.search).toBe('?region=pnw');
  expect(document.title).toBe('PNW Coffee Roasters');
  expect(screen.getAllByText('Seattle, WA').length).toBeGreaterThan(0);
  expect(screen.queryByText('Walnut Creek, CA')).toBeNull();
  expect(screen.getByText(`TOTAL IN REGION: ${pnwRoasters.length}`)).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Map shows Bay Area' }));

  expect(window.location.search).toBe('?region=bayarea');
  expect(document.title).toBe('Bay Area Coffee Roasters');
  expect(screen.getAllByText('Walnut Creek, CA').length).toBeGreaterThan(0);
  expect(screen.queryByText('Seattle, WA')).toBeNull();
  expect(screen.getByText(`TOTAL IN REGION: ${bayAreaRoasters.length}`)).toBeTruthy();
});

test('tracks initial and region-change page views', () => {
  const gtag = vi.fn();
  window.gtag = gtag;
  window.history.pushState({}, '', `${window.location.pathname}?region=pnw`);

  render(<App />);

  expect(gtag).toHaveBeenCalledWith('event', 'page_view', {
    page_title: 'PNW Coffee Roasters',
    page_location: window.location.href,
    page_path: `${window.location.pathname}?region=pnw`,
  });

  fireEvent.click(screen.getByRole('button', { name: 'Map shows Bay Area' }));

  expect(gtag).toHaveBeenLastCalledWith('event', 'page_view', {
    page_title: 'Bay Area Coffee Roasters',
    page_location: window.location.href,
    page_path: `${window.location.pathname}?region=bayarea`,
  });
  expect(gtag).toHaveBeenCalledTimes(2);
});

test('synchronizes and persists brewed status between the table and map controls', () => {
  window.history.pushState({}, '', window.location.pathname);
  const roaster = bayAreaRoasters[0];
  const open = vi.spyOn(window, 'open').mockImplementation(() => null);

  render(<App />);

  const roasterRow = screen.getAllByRole('row').find((row) =>
    row.textContent.includes(roaster.Roaster) && row.textContent.includes(roaster.City)
  );
  const tableCheckbox = within(roasterRow).getByRole('checkbox', {
    name: `Brewed: ${roaster.Roaster}`,
  });
  const mapCheckbox = screen.getByRole('checkbox', {
    name: `Map brewed: ${roaster.Roaster}`,
  });

  fireEvent.click(tableCheckbox);
  expect(tableCheckbox.checked).toBe(true);
  expect(mapCheckbox.checked).toBe(true);
  expect(window.localStorage.getItem('coffee-maps:brewed-roasters:v1'))
    .toContain(roaster.Roaster.toLowerCase());
  expect(open).not.toHaveBeenCalled();

  fireEvent.click(mapCheckbox);
  expect(tableCheckbox.checked).toBe(false);
  expect(mapCheckbox.checked).toBe(false);
  expect(JSON.parse(window.localStorage.getItem('coffee-maps:brewed-roasters:v1')))
    .toEqual([]);
});
