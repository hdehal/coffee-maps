[<img src="https://github.com/hdehal/coffee-maps/raw/master/public/app_screenshot2.png">](https://hdehal.github.io/coffee-maps)

## Support Local Business!
☕ View the SF Bay Area list here: [https://hdehal.github.io/coffee-maps/?region=bayarea](https://hdehal.github.io/coffee-maps/?region=bayarea)

☕ View the PNW list here: [https://hdehal.github.io/coffee-maps/?region=pnw](https://hdehal.github.io/coffee-maps/?region=pnw)

Fortunately, the west coast has an abundance of roasters and an exceedingly diverse coffee scene. Please consider purchasing from local coffee roasters to help support independently-run small businesses.

The term *third wave coffee* was originally coined by Trish Rothgeb (of Wrecking Ball) and succinctly summarized by the late and great Pulitzer Prize winning food critic Jonathan Gold:

> The first wave of American coffee culture was probably the 19th-century surge that put Folgers on every table, and the second was the proliferation, starting in the 1960s at Peet's and moving smartly through the Starbucks grande decaf latte, of espresso drinks and regionally labeled coffee. We are now in the third wave of coffee connoisseurship, where beans are sourced from farms instead of countries, roasting is about bringing out rather than incinerating the unique characteristics of each bean, and the flavor is clean and hard and pure.  
See also: [LA Times](https://www.latimes.com/food/story/2019-10-04/third-wave-coffee-trish-rothgeb) and [Wikipedia](https://en.wikipedia.org/wiki/Third_wave_of_coffee#Use_of_the_term)

## Add a Roaster to the List!
The map has separate datasets: [Bay Area roasters](https://github.com/hdehal/coffee-maps/edit/master/src/data/roasters-bayarea.json) and [PNW roasters](https://github.com/hdehal/coffee-maps/edit/master/src/data/roasters-pnw.json). Please feel free to add an entry to the appropriate file and submit a pull request.

For either region, contributors need to provide `Roaster`, `URL`, `City`, and `State`; use the full state name (`California`, `Oregon`, or `Washington`). `URL` may be `null` if no official website is known. `Street` is optional, but use a verified street address when available; please do not add multiple locations for the same roaster, and try to pick the "OG" address. Contributors do not need to provide `lat` or `lng`.

Bay Area entries use a cached city center for map placement, so contributors do not need to enter coordinates. The build script geocodes only uncached city/state pairs with [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/); their centers use `State|City` keys in `src/data/city-centers.json`.

For PNW entries, when either coordinate is missing, the build/start script geocodes the `Street`, `City`, and `State` address with Nominatim and saves the result back to `roasters-pnw.json`. If no street address is available or Nominatim cannot find it, the script uses the cached city center instead and logs a warning when falling back from an address.

Geocoding requests are sent one at a time, at least 2.5 seconds apart, with an identifying User-Agent, following the [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/). Normal builds and site visits make no geocoding requests when coordinates and city centers are cached. GitHub Actions commits newly generated coordinates; unresolved cities fail the build rather than deploy without markers.

The `?region=bayarea` and `?region=pnw` links select the initial map view and table region. The map keeps markers from both datasets loaded. Panning or zooming until markers from only one region are visible updates the table, count, heading, and URL to that region; if both regions (or neither) are visible, the current selection stays active.

Use the **Brewed?** checkbox in a roaster's map tooltip to mark it as tried. This preference is stored only in this browser's local storage and is not synced across devices.

## Analytics
This site uses Google Analytics 4 to measure page views. A page view is recorded on page load and when the selected region changes; roaster clicks are not tracked. See [Google's privacy policy](https://policies.google.com/privacy) for information about how Google handles collected data.

## Or Get Started as a Dev:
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
Node.js 24 and Python 3 are required. The development server starts at the `/coffee-maps/` base path. The geocoding script makes no network requests when every city is already cached.

Run the checks and production build with:
```
yarn test
yarn build
```

### General File Structure:
```
src/
├── components/
│   ├── header.jsx
│   ├── map.jsx
│   ├── table.jsx
│   └── tableCount.jsx
└── data/
    ├── city-centers.json
    ├── roasters-bayarea.json
    └── roasters-pnw.json
scripts/
└── geocode_missing_cities.py
```

### Deploy
The `Build and deploy to GitHub Pages` workflow builds and publishes the app when changes are pushed to `master`. In repository settings, configure **Pages → Build and deployment → Source** to **GitHub Actions**. The geocoding job requests `contents: write` to commit newly generated coordinates, so branch protection or rulesets must allow the Actions bot to push. The separate deployment job has only `contents: read`, `pages: write`, and `id-token: write`.