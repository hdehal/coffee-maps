export function getRoasterKey(roaster) {
  return JSON.stringify([
    roaster.Roaster,
    roaster.URL,
    roaster.State,
    roaster.City,
    roaster.Street,
    roaster.lat,
    roaster.lng,
  ]);
}

export function getRoasterCoordinates(roaster, cityCenters) {
  if (Number.isFinite(roaster.lat) && Number.isFinite(roaster.lng)) {
    return [roaster.lat, roaster.lng];
  }

  const cacheKey = `${roaster.State}|${roaster.City}`;
  const coordinates = cityCenters[cacheKey];
  if (!coordinates) {
    throw new Error(`No map center is cached for ${roaster.City}, ${roaster.State}`);
  }

  return coordinates;
}
