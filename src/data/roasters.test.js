import roasters from './roasters.json';

test('roaster records do not store GPS coordinates', () => {
    expect(roasters.every((roaster) => !Object.prototype.hasOwnProperty.call(roaster, 'Coordinates'))).toBe(true);
});
