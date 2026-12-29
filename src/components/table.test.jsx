import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import CoffeeTable from './table.jsx';
import { getBrewedRoasterKey } from '../brewedRoasters';

afterEach(() => vi.restoreAllMocks());

test('sorting keeps separate locations for roasters with the same name', () => {
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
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

  const citySortLabel = screen.getByText('City').closest('.CitySortLabel');
  expect(citySortLabel).toBeTruthy();
  expect(getComputedStyle(citySortLabel).flexDirection).toBe('row-reverse');
  expect(screen.getByText('City').closest('th').classList.contains('MuiTableCell-alignRight'))
    .toBe(true);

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

test('renders the shared brewed state and prevents the checkbox from opening a roaster link', () => {
  const open = vi.spyOn(window, 'open').mockImplementation(() => null);
  const onToggleBrewedRoaster = vi.fn();
  const roaster = {
    Roaster: 'Independent Coffee',
    URL: 'https://independent.example',
    City: 'Portland',
    State: 'Oregon',
  };

  render(
    <CoffeeTable
      dataMapsProp={[roaster]}
      dataHeaderProp={[{ label: 'Roaster' }, { label: 'City' }]}
      brewedRoasterKeysProp={new Set([getBrewedRoasterKey(roaster)])}
      onToggleBrewedRoasterProp={onToggleBrewedRoaster}
    />
  );

  const checkbox = screen.getByRole('checkbox', { name: 'Brewed: Independent Coffee' });
  expect(checkbox.checked).toBe(true);
  fireEvent.click(checkbox);

  expect(onToggleBrewedRoaster).toHaveBeenCalledWith(roaster);
  expect(open).not.toHaveBeenCalled();
});

test('updates the displayed rows when the selected region changes', () => {
  const headers = [{ label: 'Roaster' }, { label: 'City' }];
  const bayAreaData = [
    {
      Roaster: 'Zulu Bay Coffee',
      URL: 'https://zulu.example',
      City: 'Oakland',
      State: 'California',
      Street: '1 Market St',
    },
    {
      Roaster: 'alpha Bay Coffee',
      URL: 'https://alpha.example',
      City: 'Berkeley',
      State: 'California',
      Street: '2 Main St',
    },
  ];
  const pnwData = [
    {
      Roaster: 'Zulu PNW Coffee',
      URL: 'https://zulu-pnw.example',
      City: 'Portland',
      State: 'Oregon',
      Street: '3 Main St',
    },
    {
      Roaster: 'Alpha PNW Coffee',
      URL: 'https://alpha-pnw.example',
      City: 'Seattle',
      State: 'Washington',
      Street: '4 Main St',
    },
  ];

  const { rerender } = render(
    <CoffeeTable dataMapsProp={bayAreaData} dataHeaderProp={headers} />
  );
  expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
    'alpha Bay Coffee',
    'Zulu Bay Coffee',
  ]);

  rerender(<CoffeeTable dataMapsProp={pnwData} dataHeaderProp={headers} />);

  expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
    'Alpha PNW Coffee',
    'Zulu PNW Coffee',
  ]);
  expect(screen.queryByText('Zulu Bay Coffee')).toBeNull();
});
