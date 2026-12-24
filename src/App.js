import React, { Component } from 'react';
import './App.css';
import Header from './components/header';
import CoffeeMap from './components/map.js';
import CoffeeTable from './components/table';
import bayAreaRoasters from './data/roasters-bayarea.json';
import pnwRoasters from './data/roasters-pnw.json';
import cityCenters from './data/city-centers.json';
import { getRegionKey, getRoastersForRegion, REGIONS } from './regionConfig';

// Material-UI
import Paper from '@material-ui/core/Paper';
import Grid from '@material-ui/core/Grid';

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
    };
  }

  componentDidMount() {
    document.title = REGIONS[this.state.region].title;
  }

  render() {
    return (
      <div className="App">
        <Header
          regionProp={this.state.region}
          rowCountProp={this.state.regionRoasters.length}
        />
        <Grid container spacing={2}>
          <Grid item xs={12} sm={8}>
            <Paper id="CoffeeMap" className="fadeIn">
              <CoffeeMap
                allRoastersProp={this.state.allRoasters}
                regionRoastersProp={this.state.regionRoasters}
                cityCentersProp={this.state.cityCenters}
              />
            </Paper>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Paper id="CoffeeTable">
              <CoffeeTable
                dataMapsProp={this.state.regionRoasters}
                dataHeaderProp={this.state.dataHeader}
              />
            </Paper>
          </Grid>
        </Grid>
      </div>
    );
  }
}

export default App;
