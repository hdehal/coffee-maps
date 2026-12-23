import io
import json
import tempfile
import unittest
from contextlib import ExitStack
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from unittest.mock import patch

from scripts import geocode_missing_cities
from scripts.geocode_missing_cities import USER_AGENT, center_from_results, geocode_city


class CenterFromResultsTests(unittest.TestCase):
    def test_selects_a_california_match(self):
        results = [
            {"name": "Oakland", "lat": "37.8", "lon": "-122.2", "address": {"state": "California"}},
            {"name": "Oakland", "lat": "42.4", "lon": "-83.4", "address": {"state": "Michigan"}},
        ]

        self.assertEqual(center_from_results("Oakland", results), [37.8, -122.2])

    def test_fails_when_no_california_match_exists(self):
        with self.assertRaisesRegex(RuntimeError, "could not find a California location"):
            center_from_results("New City", [])


class NominatimRequestTests(unittest.TestCase):
    def test_requests_a_california_city_with_an_identifying_user_agent(self):
        response = io.BytesIO(json.dumps([
            {
                "name": "Oakland",
                "lat": "37.8",
                "lon": "-122.2",
                "address": {"state": "California"},
            }
        ]).encode("utf-8"))

        with patch("scripts.geocode_missing_cities.urlopen", return_value=response) as urlopen:
            coordinates = geocode_city("Oakland")

        request = urlopen.call_args.args[0]
        query = parse_qs(urlsplit(request.full_url).query)
        self.assertEqual(coordinates, [37.8, -122.2])
        self.assertEqual(query["city"], ["Oakland"])
        self.assertEqual(query["state"], ["California"])
        self.assertEqual(request.get_header("User-agent"), USER_AGENT)


class MissingCityCacheTests(unittest.TestCase):
    def test_only_geocodes_and_caches_new_cities(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            roasters_path = root / "roasters.json"
            centers_path = root / "city-centers.json"
            roasters_path.write_text(
                json.dumps([{"City": "Existing City"}, {"City": "New City"}]),
                encoding="utf-8",
            )
            centers_path.write_text(
                json.dumps({"Existing City": [37.0, -122.0]}),
                encoding="utf-8",
            )

            with ExitStack() as patches:
                patches.enter_context(patch.object(geocode_missing_cities, "ROASTERS_PATH", roasters_path))
                patches.enter_context(patch.object(geocode_missing_cities, "CITY_CENTERS_PATH", centers_path))
                lookup = patches.enter_context(patch.object(
                    geocode_missing_cities,
                    "geocode_city",
                    return_value=[38.0, -123.0],
                ))
                patches.enter_context(patch.object(geocode_missing_cities.time, "sleep"))
                geocode_missing_cities.main()

            lookup.assert_called_once_with("New City")
            centers = json.loads(centers_path.read_text(encoding="utf-8"))
            self.assertEqual(centers["Existing City"], [37.0, -122.0])
            self.assertEqual(centers["New City"], [38.0, -123.0])


if __name__ == "__main__":
    unittest.main()
