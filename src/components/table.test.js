import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import CoffeeTable from './table';

afterEach(() => jest.restoreAllMocks());

test('sorting keeps separate locations for roasters with the same name', () => {
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  const dataMapsProp = [
    {
      Roaster: 'Tellus Coffee',
      URL: 'https://telluscoffee.com',
      City: 'Walnut Creek',
      State: 'California',
      Street: '1410 North Main St',
    },
    {
      Roaster: 'Tellus Coffee',
      URL: 'https://telluscoffee.com',
      City: 'Walnut Creek',
      State: 'California',
      Street: '406 Sycamore Valley Rd',
    }
  ];

  render(
    <CoffeeTable
      dataMapsProp={dataMapsProp}
      dataHeaderProp={[{ label: 'Roaster' }, { label: 'City' }]}
    />
  );

  expect(screen.getByText('City').closest('.CitySortLabel')).toBeTruthy();

  fireEvent.click(screen.getByText('Roaster'));
  fireEvent.click(screen.getByText('Roaster'));
  fireEvent.click(screen.getByText('City'));
  fireEvent.click(screen.getByText('City'));

  expect(screen.getAllByRole('link', { name: 'Tellus Coffee' })).toHaveLength(2);
  expect(screen.getAllByText('Walnut Creek, CA')).toHaveLength(2);
  expect(consoleError.mock.calls.flat().join(' ')).not.toMatch(/same key/i);
});

test('renders rows with a null URL without creating a link', () => {
  const dataMapsProp = [
    {
      Roaster: 'Independent Coffee',
      URL: null,
      City: 'Portland',
      State: 'Oregon',
      Street: '100 Main St',
    },
  ];

  render(
    <CoffeeTable
      dataMapsProp={dataMapsProp}
      dataHeaderProp={[{ label: 'Roaster' }, { label: 'City' }]}
    />
  );

  expect(screen.getByText('Independent Coffee')).toBeTruthy();
  expect(screen.getByText('Portland, OR')).toBeTruthy();
  expect(screen.queryByRole('link', { name: 'Independent Coffee' })).toBeNull();
});

test('updates the displayed rows when the selected region changes', () => {
  const headers = [{ label: 'Roaster' }, { label: 'City' }];
  const bayAreaData = [{
    Roaster: 'Bay Area Coffee',
    URL: 'https://bay.example',
    City: 'Oakland',
    State: 'California',
    Street: '1 Market St',
  }];
  const pnwData = [{
    Roaster: 'PNW Coffee',
    URL: 'https://pnw.example',
    City: 'Portland',
    State: 'Oregon',
    Street: '2 Main St',
  }];

  const { rerender } = render(
    <CoffeeTable dataMapsProp={bayAreaData} dataHeaderProp={headers} />
  );
  expect(screen.getByText('Bay Area Coffee')).toBeTruthy();

  rerender(<CoffeeTable dataMapsProp={pnwData} dataHeaderProp={headers} />);

  expect(screen.getByText('PNW Coffee')).toBeTruthy();
  expect(screen.queryByText('Bay Area Coffee')).toBeNull();
});
