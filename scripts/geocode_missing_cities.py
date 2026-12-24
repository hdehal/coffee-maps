import json
import math
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
ROASTERS_PATH = ROOT / "src/data/roasters-bayarea.json"
PNW_ROASTERS_PATH = ROOT / "src/data/roasters-pnw.json"
CITY_CENTERS_PATH = ROOT / "src/data/city-centers.json"
NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
USER_AGENT = "CoffeeMaps/1.0 (+https://github.com/hdehal/coffee-maps)"
REQUEST_INTERVAL_SECONDS = 2.5


class GeocodingResultNotFound(RuntimeError):
    pass


def is_coordinates(value):
    return (
        isinstance(value, list)
        and len(value) == 2
        and all(isinstance(item, (int, float)) and math.isfinite(item) for item in value)
    )


def is_roaster_coordinates(roaster):
    latitude = roaster.get("lat")
    longitude = roaster.get("lng")
    return (
        isinstance(latitude, (int, float))
        and not isinstance(latitude, bool)
        and math.isfinite(latitude)
        and -90 <= latitude <= 90
        and isinstance(longitude, (int, float))
        and not isinstance(longitude, bool)
        and math.isfinite(longitude)
        and -180 <= longitude <= 180
    )


def coordinates_from_result(location, result):
    try:
        latitude = float(result["lat"])
        longitude = float(result["lon"])
    except (KeyError, TypeError, ValueError) as error:
        raise RuntimeError(f"Nominatim returned invalid coordinates for {location}") from error

    if (
        not math.isfinite(latitude)
        or not math.isfinite(longitude)
        or not -90 <= latitude <= 90
        or not -180 <= longitude <= 180
    ):
        raise RuntimeError(f"Nominatim returned invalid coordinates for {location}")

    return [latitude, longitude]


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
        raise GeocodingResultNotFound(
            f"Nominatim could not find a location for {city} in {state}"
        )

    return coordinates_from_result(city, result)


def coordinates_from_address_results(street, city, state, results):
    location = f"{street}, {city}, {state}"
    if not isinstance(results, list):
        raise RuntimeError(f"Nominatim returned an invalid response for {location}")

    state_results = [
        result
        for result in results
        if result.get("address", {}).get("state") == state
    ]
    if not state_results:
        raise GeocodingResultNotFound(f"Nominatim could not find {location}")

    return coordinates_from_result(location, state_results[0])


def nominatim_search(query, location):
    request = Request(
        f"{NOMINATIM_URL}?{query}",
        headers={"User-Agent": USER_AGENT},
    )

    try:
        with urlopen(request, timeout=20) as response:
            results = json.load(response)
    except (HTTPError, URLError, TimeoutError) as error:
        raise RuntimeError(f"Nominatim lookup failed for {location}: {error}") from error

    return results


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
    results = nominatim_search(query, f"{city}, {state}")
    return center_from_results(city, state, results)


def geocode_address(street, city, state):
    query = urlencode({
        "street": street,
        "city": city,
        "state": state,
        "country": "United States",
        "countrycodes": "us",
        "format": "jsonv2",
        "addressdetails": "1",
        "limit": "5",
    })
    results = nominatim_search(query, f"{street}, {city}, {state}")
    return coordinates_from_address_results(street, city, state, results)


def save_city_centers(city_centers):
    temporary_path = CITY_CENTERS_PATH.with_suffix(".json.tmp")
    temporary_path.write_text(
        json.dumps(city_centers, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    temporary_path.replace(CITY_CENTERS_PATH)


def json_array_item_spans(text):
    decoder = json.JSONDecoder()
    index = text.find("[")
    if index < 0:
        raise RuntimeError("PNW roaster data must be a JSON array")

    spans = []
    index += 1
    while index < len(text):
        while index < len(text) and (text[index].isspace() or text[index] == ","):
            index += 1
        if index >= len(text) or text[index] == "]":
            return spans

        start = index
        _, index = decoder.raw_decode(text, index)
        spans.append((start, index))

    raise RuntimeError("PNW roaster data contains an unterminated JSON array")


def save_pnw_roaster(pnw_roasters, index):
    text = PNW_ROASTERS_PATH.read_text(encoding="utf-8")
    spans = json_array_item_spans(text)
    if len(spans) != len(pnw_roasters) or index >= len(spans):
        raise RuntimeError("PNW roaster data changed while geocoding")

    start, end = spans[index]
    replacement = json.dumps(pnw_roasters[index], ensure_ascii=False, indent=2)
    replacement = replacement.replace("\n", "\n  ")
    updated_text = text[:start] + replacement + text[end:]
    temporary_path = PNW_ROASTERS_PATH.with_suffix(".json.tmp")
    temporary_path.write_text(updated_text, encoding="utf-8")
    temporary_path.replace(PNW_ROASTERS_PATH)


def get_city_center(city, state, city_centers):
    cache_key = f"{state}|{city}"
    if cache_key not in city_centers:
        time.sleep(REQUEST_INTERVAL_SECONDS)
        print(f"Looking up map center for {city}, {state}...")
        city_centers[cache_key] = geocode_city(city, state)
        save_city_centers(city_centers)

    return city_centers[cache_key]


def main():
    roasters = json.loads(ROASTERS_PATH.read_text(encoding="utf-8"))
    pnw_roasters = json.loads(PNW_ROASTERS_PATH.read_text(encoding="utf-8"))
    city_centers = json.loads(CITY_CENTERS_PATH.read_text(encoding="utf-8"))

    if (
        not isinstance(roasters, list)
        or not isinstance(pnw_roasters, list)
        or not isinstance(city_centers, dict)
    ):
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
    for state, city in missing_locations:
        get_city_center(city, state, city_centers)

    if not missing_locations:
        print("All Bay Area city centers are already cached.")

    geocoded_roasters = 0
    for index, roaster in enumerate(pnw_roasters):
        if is_roaster_coordinates(roaster):
            continue

        street = roaster.get("Street")
        city = roaster["City"]
        state = roaster["State"]
        coordinates = None
        if isinstance(street, str) and street.strip():
            time.sleep(REQUEST_INTERVAL_SECONDS)
            print(f"Looking up {street}, {city}, {state}...")
            try:
                coordinates = geocode_address(street, city, state)
            except GeocodingResultNotFound as error:
                print(f"Warning: {error}; using the {city} city center instead.")

        if coordinates is None:
            coordinates = get_city_center(city, state, city_centers)

        roaster["lat"], roaster["lng"] = coordinates
        save_pnw_roaster(pnw_roasters, index)
        geocoded_roasters += 1
        print(f"Saved coordinates for {roaster['Roaster']} in {city}, {state}.")

    print(
        f"Geocoded {geocoded_roasters} PNW roaster location(s) and "
        f"cached {len(missing_locations)} new Bay Area city center(s)."
    )


if __name__ == "__main__":
    main()
