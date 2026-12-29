import { Component } from 'react';
import Header from './components/header';
import CoffeeMap from './components/map.jsx';
import CoffeeTable from './components/table';
import bayAreaRoasters from './data/roasters-bayarea.json';
import pnwRoasters from './data/roasters-pnw.json';
import cityCenters from './data/city-centers.json';
import { getRegionKey, getRoastersForRegion, REGIONS } from './regionConfig';
import { trackPageView } from './analytics';
import {
  getBrewedRoasterKey,
  loadBrewedRoasterKeys,
  saveBrewedRoasterKeys,
} from './brewedRoasters';

import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import './App.css';

const allRoasters = [...bayAreaRoasters, ...pnwRoasters];

class App extends Component {

  constructor(props) {
    super(props);

    const region = getRegionKey(window.location.search);
    const regionRoasters = getRoastersForRegion(allRoasters, region);

    this.state = {
      region,
      allRoasters,
      regionRoasters,
      dataHeader: [{ label: "Roaster" }, { label: "City" }],
      cityCenters,
      brewedRoasterKeys: loadBrewedRoasterKeys(),
    };
    this.handleMapRegionChange = this.handleMapRegionChange.bind(this);
    this.handleToggleBrewedRoaster = this.handleToggleBrewedRoaster.bind(this);
  }

  handleToggleBrewedRoaster(roaster) {
    const key = getBrewedRoasterKey(roaster);
    this.setState((prevState) => {
      const brewedRoasterKeys = new Set(prevState.brewedRoasterKeys);
      if (brewedRoasterKeys.has(key)) {
        brewedRoasterKeys.delete(key);
      } else {
        brewedRoasterKeys.add(key);
      }
      return { brewedRoasterKeys };
    }, () => saveBrewedRoasterKeys(this.state.brewedRoasterKeys));
  }

  handleMapRegionChange(region) {
    if (region === this.state.region) return;

    const url = new URL(window.location.href);
    url.searchParams.set('region', region);
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);

    this.setState({
      region,
      regionRoasters: getRoastersForRegion(this.state.allRoasters, region),
    }, () => {
      document.title = REGIONS[region].title;
      trackPageView(document.title);
    });
  }

  componentDidMount() {
    document.title = REGIONS[this.state.region].title;
    trackPageView(document.title);
  }

  render() {
    return (
      <div className="App">
        <Header
          regionProp={this.state.region}
          rowCountProp={this.state.regionRoasters.length}
        />
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 8 }}>
            <Paper id="CoffeeMap" className="fadeIn">
              <CoffeeMap
                allRoastersProp={this.state.allRoasters}
                regionRoastersProp={this.state.regionRoasters}
                cityCentersProp={this.state.cityCenters}
                regionProp={this.state.region}
                onMapRegionChangeProp={this.handleMapRegionChange}
                brewedRoasterKeysProp={this.state.brewedRoasterKeys}
                onToggleBrewedRoasterProp={this.handleToggleBrewedRoaster}
              />
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Paper id="CoffeeTable">
              <CoffeeTable
                dataMapsProp={this.state.regionRoasters}
                dataHeaderProp={this.state.dataHeader}
                brewedRoasterKeysProp={this.state.brewedRoasterKeys}
                onToggleBrewedRoasterProp={this.handleToggleBrewedRoaster}
              />
            </Paper>
          </Grid>
        </Grid>
      </div>
    );
  }
}

export default App;
