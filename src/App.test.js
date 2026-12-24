import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import App from './App';
import bayAreaRoasters from './data/roasters-bayarea.json';
import pnwRoasters from './data/roasters-pnw.json';

jest.mock('./components/map.js', () => {
  const React = require('react');
  return function MockCoffeeMap({ allRoastersProp, regionRoastersProp }) {
    return React.createElement(
      React.Fragment,
      null,
      React.createElement(
        'div',
        { 'data-testid': 'map-marker-count' },
        String(allRoastersProp.length)
      ),
      React.createElement(
        'div',
        { 'data-testid': 'map-view-count' },
        String(regionRoastersProp.length)
      )
    );
  };
});

let originalUrl;

beforeEach(() => {
  originalUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
});

afterEach(() => {
  cleanup();
  window.history.replaceState({}, '', originalUrl);
});

test('PNW view filters the table but keeps both datasets on the map', () => {
  window.history.pushState({}, '', `${window.location.pathname}?region=pnw`);

  render(<App />);

  const heading = screen.getByRole('heading', { name: /Coffee Roasters/ });
  expect(within(heading).getByRole('link', { name: 'View Bay Area' }).getAttribute('href'))
    .toBe('?region=bayarea');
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
