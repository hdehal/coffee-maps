import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import CoffeeTable from './table';

afterEach(() => jest.restoreAllMocks());

test('sorting keeps separate locations for roasters with the same name', () => {
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  const dataMapsProp = [
    { Roaster: 'Tellus Coffee', URL: 'https://telluscoffee.com', City: 'Walnut Creek' },
    { Roaster: 'Tellus Coffee', URL: 'https://telluscoffee.com', City: 'Danville' }
  ];

  render(
    <CoffeeTable
      dataMapsProp={dataMapsProp}
      dataHeaderProp={[{ label: 'Roaster' }, { label: 'City' }]}
    />
  );

  fireEvent.click(screen.getByText('Roaster'));
  fireEvent.click(screen.getByText('Roaster'));
  fireEvent.click(screen.getByText('City'));
  fireEvent.click(screen.getByText('City'));

  expect(screen.getAllByRole('link', { name: 'Tellus Coffee' })).toHaveLength(2);
  expect(screen.getByText('Walnut Creek, CA')).toBeTruthy();
  expect(screen.getByText('Danville, CA')).toBeTruthy();
  expect(consoleError.mock.calls.flat().join(' ')).not.toMatch(/same key/i);
});
