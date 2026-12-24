[<img src="https://github.com/hdehal/coffee-maps/raw/master/public/app_screenshot2.png">](https://hdehal.github.io/coffee-maps)

## Support Local Business!
☕ View the list here: [https://hdehal.github.io/coffee-maps](https://hdehal.github.io/coffee-maps)

Fortunately, the San Francisco Bay Area has an abundance of roasters and an exceedingly diverse coffee scene. Please consider purchasing from local coffee roasters to help support independently-run small businesses.

The term *third wave coffee* was originally coined by Trish Rothgeb (of Wrecking Ball) and succinctly summarized by the late and great Pulitzer Prize winning food critic Jonathan Gold:

> The first wave of American coffee culture was probably the 19th-century surge that put Folgers on every table, and the second was the proliferation, starting in the 1960s at Peet's and moving smartly through the Starbucks grande decaf latte, of espresso drinks and regionally labeled coffee. We are now in the third wave of coffee connoisseurship, where beans are sourced from farms instead of countries, roasting is about bringing out rather than incinerating the unique characteristics of each bean, and the flavor is clean and hard and pure.  
See also: [LA Times](https://www.latimes.com/food/story/2019-10-04/third-wave-coffee-trish-rothgeb) and [Wikipedia](https://en.wikipedia.org/wiki/Third_wave_of_coffee#Use_of_the_term)

## Add a Roaster to the List!
If you see a coffee roaster missing from the list, [edit the roaster data](https://github.com/hdehal/coffee-maps/edit/master/src/data/roasters.json) and submit a pull request. Each entry has `Roaster`, `URL`, and `City` fields. `Street` is a verified street address when available; use `null` when the official site does not provide one or lists multiple possible locations.

Add a roaster's city in California to the JSON; contributors do not need to enter coordinates. Before starting or building, a script looks for uncached cities and geocodes only those with [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/). Their centers are saved in `src/data/city-centers.json`, so normal builds and site visits make no geocoding requests. GitHub Actions updates this cache after a new city is merged.

The geocoding script sends requests one at a time, at least 1.1 seconds apart, identifies the app with a User-Agent, and caches each successful result. This follows the [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/); if a city cannot be resolved, the build fails instead of deploying a map with missing markers.

## Or Get Started as a Developer:
If you would like to roll your own maps for your region or city, please feel free to clone or fork the code!

1. Clone the repo:
```
git clone https://github.com/hdehal/coffee-maps.git
```

2. Install and run:
```
yarn install
yarn start
```
Python 3 is required for city geocoding. The script makes no network requests when every city is already cached.

### General File Structure:
```
src/
├── components/
│   ├── header.js
│   ├── map.js
│   ├── table.js
│   └── tableCount.js
└── data/
    ├── city-centers.json
    └── roasters.json
scripts/
└── geocode_missing_cities.py
```

### Deploy
The `Build and deploy to GitHub Pages` workflow builds and publishes the app when changes are pushed to `master`. In repository settings, configure **Pages → Build and deployment → Source** to **GitHub Actions**. The workflow needs permission to write contents, and the default branch must allow the Actions bot to commit newly geocoded city centers.