import React, { Component } from 'react';
import './App.css';
import Header from './components/header';
import CoffeeMap from './components/map.js';
import CoffeeTable from './components/table';
import roasters from './data/roasters.json';
import cityCenters from './data/city-centers.json';

// Material-UI
import Paper from '@material-ui/core/Paper';
import Grid from '@material-ui/core/Grid';

class App extends Component {

  state = {
    dataMaps: roasters,
    dataHeader: [{ label: "Roaster" }, { label: "City" }],
    rowCount: roasters.length,
    cityCenters
  }

  render() {
    return (
      <div className="App">
        <Header rowCountProp={this.state.rowCount} />
        <Grid container spacing={2}>
          <Grid item xs={12} sm={8}>
            <Paper id="CoffeeMap" className="fadeIn">
              <CoffeeMap
                dataMapsProp={this.state.dataMaps}
                cityCentersProp={this.state.cityCenters}
              />
            </Paper>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Paper id="CoffeeTable">
              <CoffeeTable dataMapsProp={this.state.dataMaps} dataHeaderProp={this.state.dataHeader} />
            </Paper>
          </Grid>
        </Grid>
      </div>
    );
  }
}

export default App;
