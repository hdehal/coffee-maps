const STORAGE_KEY = 'coffee-maps:brewed-roasters:v1';

function normalize(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function getBrewedRoasterKey(roaster) {
  return JSON.stringify([
    normalize(roaster.Roaster),
    normalize(roaster.State),
    normalize(roaster.City),
  ]);
}

export function loadBrewedRoasterKeys() {
  let stored;
  try {
    stored = window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    console.warn('Could not read brewed roasters from local storage.', error);
    return new Set();
  }

  if (!stored) return new Set();

  let keys;
  try {
    keys = JSON.parse(stored);
  } catch (error) {
    console.warn('Brewed roaster data in local storage is invalid JSON.', error);
    return new Set();
  }

  if (!Array.isArray(keys) || !keys.every((key) => typeof key === 'string')) {
    console.warn('Brewed roaster data in local storage has an invalid format.');
    return new Set();
  }

  return new Set(keys);
}

export function saveBrewedRoasterKeys(keys) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...keys]));
  } catch (error) {
    console.warn('Could not save brewed roasters to local storage.', error);
  }
}
