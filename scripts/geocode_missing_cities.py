import json
import math
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
ROASTERS_PATH = ROOT / "src/data/roasters-bayarea.json"
CITY_CENTERS_PATH = ROOT / "src/data/city-centers.json"
NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
USER_AGENT = "CoffeeMaps/1.0 (+https://github.com/hdehal/coffee-maps)"
REQUEST_INTERVAL_SECONDS = 1.1


def is_coordinates(value):
    return (
        isinstance(value, list)
        and len(value) == 2
        and all(isinstance(item, (int, float)) and math.isfinite(item) for item in value)
    )


def center_from_results(city, state, results):
    if not isinstance(results, list):
        raise RuntimeError(f"Nominatim returned an invalid response for {city}")

    state_results = [
        result
        for result in results
        if result.get("address", {}).get("state") == state
    ]
    result = next(
        (item for item in state_results if item.get("name", "").casefold() == city.casefold()),
        state_results[0] if state_results else None,
    )
    if result is None:
        raise RuntimeError(f"Nominatim could not find a location for {city} in {state}")

    try:
        latitude = float(result["lat"])
        longitude = float(result["lon"])
    except (KeyError, TypeError, ValueError) as error:
        raise RuntimeError(f"Nominatim returned invalid coordinates for {city}") from error

    if not math.isfinite(latitude) or not math.isfinite(longitude):
        raise RuntimeError(f"Nominatim returned invalid coordinates for {city}")

    return [latitude, longitude]


def geocode_city(city, state):
    query = urlencode({
        "city": city,
        "state": state,
        "country": "United States",
        "countrycodes": "us",
        "format": "jsonv2",
        "addressdetails": "1",
        "limit": "5",
    })
    request = Request(
        f"{NOMINATIM_URL}?{query}",
        headers={"User-Agent": USER_AGENT},
    )

    try:
        with urlopen(request, timeout=20) as response:
            results = json.load(response)
    except (HTTPError, URLError, TimeoutError) as error:
        raise RuntimeError(f"Nominatim lookup failed for {city}: {error}") from error

    return center_from_results(city, state, results)


def save_city_centers(city_centers):
    temporary_path = CITY_CENTERS_PATH.with_suffix(".json.tmp")
    temporary_path.write_text(
        json.dumps(city_centers, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    temporary_path.replace(CITY_CENTERS_PATH)


def main():
    roasters = json.loads(ROASTERS_PATH.read_text(encoding="utf-8"))
    city_centers = json.loads(CITY_CENTERS_PATH.read_text(encoding="utf-8"))

    if not isinstance(roasters, list) or not isinstance(city_centers, dict):
        raise RuntimeError("Roaster data or city-center cache has an invalid shape")

    for city, coordinates in city_centers.items():
        if not is_coordinates(coordinates):
            raise RuntimeError(f"Cached coordinates for {city} are invalid")

    locations = {
        (roaster["State"], roaster["City"])
        for roaster in roasters
    }
    missing_locations = sorted(
        (state, city)
        for state, city in locations
        if f"{state}|{city}" not in city_centers
    )
    if not missing_locations:
        print("All roaster cities already have cached map centers.")
        return

    for state, city in missing_locations:
        time.sleep(REQUEST_INTERVAL_SECONDS)
        print(f"Looking up map center for {city}, {state}...")
        city_centers[f"{state}|{city}"] = geocode_city(city, state)
        save_city_centers(city_centers)

    print(f"Cached map centers for {len(missing_locations)} new cities.")


if __name__ == "__main__":
    main()
