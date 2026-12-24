export const DEFAULT_REGION = 'bayarea';

export const REGIONS = {
  bayarea: {
    title: 'Bay Area Coffee Roasters',
    label: 'Bay Area',
    states: ['California'],
    dataFile: 'roasters-bayarea.json',
  },
  pnw: {
    title: 'PNW Coffee Roasters',
    label: 'PNW',
    states: ['Oregon', 'Washington'],
    dataFile: 'roasters-pnw.json',
  },
};

const stateAbbreviations = {
  California: 'CA',
  Oregon: 'OR',
  Washington: 'WA',
};

export function getRegionKey(search) {
  const requestedRegion = new URLSearchParams(search).get('region');
  return Object.prototype.hasOwnProperty.call(REGIONS, requestedRegion)
    ? requestedRegion
    : DEFAULT_REGION;
}

export function getRoastersForRegion(roasters, regionKey) {
  const region = REGIONS[regionKey] || REGIONS[DEFAULT_REGION];
  return roasters.filter((roaster) => region.states.includes(roaster.State));
}

export function getRegionForVisibleRoasters(roasters, currentRegion) {
  const visibleRegions = new Set(
    roasters
      .map((roaster) =>
        Object.keys(REGIONS).find((regionKey) =>
          REGIONS[regionKey].states.includes(roaster.State)
        )
      )
      .filter(Boolean)
  );

  return visibleRegions.size === 1 ? visibleRegions.values().next().value : currentRegion;
}

export function getStateAbbreviation(state) {
  return stateAbbreviations[state] || state;
}
