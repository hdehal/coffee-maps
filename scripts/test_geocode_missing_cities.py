import io
import json
import tempfile
import unittest
from contextlib import ExitStack
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from unittest.mock import patch

from scripts import geocode_missing_cities
from scripts.geocode_missing_cities import (
    GeocodingResultNotFound,
    USER_AGENT,
    center_from_results,
    geocode_address,
    geocode_city,
)


class CenterFromResultsTests(unittest.TestCase):
    def test_selects_a_match_in_the_requested_state(self):
        results = [
            {"name": "Vancouver", "lat": "45.6", "lon": "-122.6", "address": {"state": "Washington"}},
            {"name": "Vancouver", "lat": "49.2", "lon": "-123.1", "address": {"state": "British Columbia"}},
        ]

        self.assertEqual(center_from_results("Vancouver", "Washington", results), [45.6, -122.6])

    def test_fails_when_no_match_exists_in_requested_state(self):
        with self.assertRaisesRegex(RuntimeError, "could not find a location for New City in Oregon"):
            center_from_results("New City", "Oregon", [])


class NominatimRequestTests(unittest.TestCase):
    def test_requests_a_city_in_the_requested_state_with_identifying_user_agent(self):
        response = io.BytesIO(json.dumps([
            {
                "name": "Portland",
                "lat": "45.5",
                "lon": "-122.7",
                "address": {"state": "Oregon"},
            }
        ]).encode("utf-8"))

        with patch("scripts.geocode_missing_cities.urlopen", return_value=response) as urlopen:
            coordinates = geocode_city("Portland", "Oregon")

        request = urlopen.call_args.args[0]
        query = parse_qs(urlsplit(request.full_url).query)
        self.assertEqual(coordinates, [45.5, -122.7])
        self.assertEqual(query["city"], ["Portland"])
        self.assertEqual(query["state"], ["Oregon"])
        self.assertEqual(request.get_header("User-agent"), USER_AGENT)

    def test_requests_a_street_address_in_the_requested_city_and_state(self):
        response = io.BytesIO(json.dumps([
            {
                "name": "10 Main St",
                "lat": "45.5",
                "lon": "-122.7",
                "address": {"state": "Oregon"},
            }
        ]).encode("utf-8"))

        with patch("scripts.geocode_missing_cities.urlopen", return_value=response) as urlopen:
            coordinates = geocode_address("10 Main St", "Portland", "Oregon")

        request = urlopen.call_args.args[0]
        query = parse_qs(urlsplit(request.full_url).query)
        self.assertEqual(coordinates, [45.5, -122.7])
        self.assertEqual(query["street"], ["10 Main St"])
        self.assertEqual(query["city"], ["Portland"])
        self.assertEqual(query["state"], ["Oregon"])
        self.assertEqual(request.get_header("User-agent"), USER_AGENT)


class MissingCityCacheTests(unittest.TestCase):
    def test_only_geocodes_and_caches_new_cities(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            roasters_path = root / "roasters.json"
            pnw_roasters_path = root / "roasters-pnw.json"
            centers_path = root / "city-centers.json"
            roasters_path.write_text(
                json.dumps([
                    {"City": "Existing City", "State": "California"},
                    {"City": "New City", "State": "California"},
                ]),
                encoding="utf-8",
            )
            centers_path.write_text(
                json.dumps({"California|Existing City": [37.0, -122.0]}),
                encoding="utf-8",
            )
            pnw_roasters_path.write_text("[]", encoding="utf-8")

            with ExitStack() as patches:
                patches.enter_context(patch.object(geocode_missing_cities, "ROASTERS_PATH", roasters_path))
                patches.enter_context(patch.object(
                    geocode_missing_cities,
                    "PNW_ROASTERS_PATH",
                    pnw_roasters_path,
                ))
                patches.enter_context(patch.object(geocode_missing_cities, "CITY_CENTERS_PATH", centers_path))
                lookup = patches.enter_context(patch.object(
                    geocode_missing_cities,
                    "geocode_city",
                    return_value=[38.0, -123.0],
                ))
                sleep = patches.enter_context(patch.object(
                    geocode_missing_cities.time,
                    "sleep",
                ))
                geocode_missing_cities.main()

            lookup.assert_called_once_with("New City", "California")
            sleep.assert_called_once_with(2.5)
            centers = json.loads(centers_path.read_text(encoding="utf-8"))
            self.assertEqual(centers["California|Existing City"], [37.0, -122.0])
            self.assertEqual(centers["California|New City"], [38.0, -123.0])


class MissingPnwCoordinatesTests(unittest.TestCase):
    def test_geocodes_addresses_and_falls_back_to_cached_city_centers(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            roasters_path = root / "roasters.json"
            pnw_roasters_path = root / "roasters-pnw.json"
            centers_path = root / "city-centers.json"
            roasters_path.write_text("[]", encoding="utf-8")
            pnw_roasters_path.write_text(
                json.dumps([
                    {
                        "Roaster": "Address Roaster",
                        "City": "Portland",
                        "State": "Oregon",
                        "Street": "10 Main St",
                        "lat": None,
                        "lng": None,
                    },
                    {
                        "Roaster": "Unmatched Address Roaster",
                        "City": "Portland",
                        "State": "Oregon",
                        "Street": "900 Unknown St",
                    },
                    {
                        "Roaster": "City Roaster",
                        "City": "Portland",
                        "State": "Oregon",
                        "Street": None,
                    },
                ], indent=2),
                encoding="utf-8",
            )
            centers_path.write_text("{}", encoding="utf-8")

            with ExitStack() as patches:
                patches.enter_context(patch.object(
                    geocode_missing_cities,
                    "ROASTERS_PATH",
                    roasters_path,
                ))
                patches.enter_context(patch.object(
                    geocode_missing_cities,
                    "PNW_ROASTERS_PATH",
                    pnw_roasters_path,
                ))
                patches.enter_context(patch.object(
                    geocode_missing_cities,
                    "CITY_CENTERS_PATH",
                    centers_path,
                ))
                address_lookup = patches.enter_context(patch.object(
                    geocode_missing_cities,
                    "geocode_address",
                    side_effect=[
                        [45.1, -122.1],
                        GeocodingResultNotFound("not found"),
                    ],
                ))
                city_lookup = patches.enter_context(patch.object(
                    geocode_missing_cities,
                    "geocode_city",
                    return_value=[45.5, -122.6],
                ))
                sleep = patches.enter_context(patch.object(
                    geocode_missing_cities.time,
                    "sleep",
                ))
                geocode_missing_cities.main()

            roasters = json.loads(pnw_roasters_path.read_text(encoding="utf-8"))
            self.assertEqual(roasters[0]["lat"], 45.1)
            self.assertEqual(roasters[0]["lng"], -122.1)
            self.assertEqual(roasters[1]["lat"], 45.5)
            self.assertEqual(roasters[1]["lng"], -122.6)
            self.assertEqual(roasters[2]["lat"], 45.5)
            self.assertEqual(roasters[2]["lng"], -122.6)
            self.assertEqual(
                json.loads(centers_path.read_text(encoding="utf-8"))["Oregon|Portland"],
                [45.5, -122.6],
            )
            self.assertEqual(address_lookup.call_count, 2)
            city_lookup.assert_called_once_with("Portland", "Oregon")
            self.assertEqual(sleep.call_count, 3)
            self.assertEqual(
                [call.args[0] for call in sleep.call_args_list],
                [2.5, 2.5, 2.5],
            )


if __name__ == "__main__":
    unittest.main()
