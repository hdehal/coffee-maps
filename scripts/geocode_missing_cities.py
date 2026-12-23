import json
import math
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
ROASTERS_PATH = ROOT / "src/data/roasters.json"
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


def center_from_results(city, results):
    if not isinstance(results, list):
        raise RuntimeError(f"Nominatim returned an invalid response for {city}")

    california_results = [
        result
        for result in results
        if result.get("address", {}).get("state") == "California"
    ]
    result = next(
        (item for item in california_results if item.get("name", "").casefold() == city.casefold()),
        california_results[0] if california_results else None,
    )
    if result is None:
        raise RuntimeError(f"Nominatim could not find a California location for {city}")

    try:
        latitude = float(result["lat"])
        longitude = float(result["lon"])
    except (KeyError, TypeError, ValueError) as error:
        raise RuntimeError(f"Nominatim returned invalid coordinates for {city}") from error

    if not math.isfinite(latitude) or not math.isfinite(longitude):
        raise RuntimeError(f"Nominatim returned invalid coordinates for {city}")

    return [latitude, longitude]


def geocode_city(city):
    query = urlencode({
        "city": city,
        "state": "California",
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

    return center_from_results(city, results)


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

    cities = {roaster["City"] for roaster in roasters}
    missing_cities = sorted(cities - city_centers.keys())
    if not missing_cities:
        print("All roaster cities already have cached map centers.")
        return

    for city in missing_cities:
        time.sleep(REQUEST_INTERVAL_SECONDS)
        print(f"Looking up map center for {city}...")
        city_centers[city] = geocode_city(city)
        save_city_centers(city_centers)

    print(f"Cached map centers for {len(missing_cities)} new cities.")


if __name__ == "__main__":
    main()
