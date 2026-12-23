import React, { Component } from 'react';
import { MapContainer, Marker, TileLayer, Tooltip, AttributionControl } from "react-leaflet";
import L from 'leaflet';
import "leaflet/dist/leaflet.css";
import MarkerClusterGroup from 'react-leaflet-markercluster';
import "react-leaflet-markercluster/dist/styles.min.css";
import coffeeBean from '../images/bean.svg';

// Leaflet custom marker
const myIcon = new L.Icon({
    // Coffee bean attribution -- Thanks! https://commons.wikimedia.org/wiki/File:Coffee_bean_symbol.svg
    iconUrl: coffeeBean,
    iconSize: new L.Point(25, 25),
    className: 'leaflet-bean-icon',
});

class CoffeeMap extends Component {

    // Initial state
    constructor(props) {
        super(props);

        this.state = {
            dataMaps: []
        }
    }

    render() {

        // Render map default zoom based on mobile breakpoint
        const isMobile = window.innerWidth < 480;
        const screensizeZoom = isMobile ? 7.25 : 8.5;

        return (
            <div>
                <MapContainer
                    style={{ height: "89vh", width: "100%" }}
                    zoom={screensizeZoom}
                    maxZoom={20}
                    center={[37.69, -122.5]}
                    attributionControl={false}>
                    <TileLayer url="https://tiles.stadiamaps.com/tiles/outdoors/{z}/{x}/{y}{r}.png"
                        attribution="&copy; <a href='https://stadiamaps.com/' target='_blank'>Stadia Maps</a> | &copy; <a href='https://www.openstreetmap.org/copyright' target='_blank'>OpenStreetMap</a> contributors | Geocoding: <a href='https://nominatim.openstreetmap.org/' target='_blank'>Nominatim</a>"
                    />

                    <AttributionControl
                        position="bottomleft"
                        prefix={false}
                    />

                    <MarkerClusterGroup
                        spiderfyDistanceMultiplier={1}
                        showCoverageOnHover={false}
                        maxClusterRadius={35}
                    >
                        {this.props.dataMapsProp.map((dataItem, k) => {
                            let { City, Roaster, URL } = dataItem;
                            let mapCoords = this.props.cityCentersProp[City];
                            if (!mapCoords) {
                                throw new Error(`No map center is cached for ${City}`);
                            }
                            return (
                                <Marker
                                    eventHandlers={{
                                        click: (e) => { window.open(URL) }
                                    }}
                                    icon={myIcon}
                                    key={k}
                                    center={[mapCoords[0], mapCoords[1]]}
                                    position={[mapCoords[0], mapCoords[1]]}
                                >
                                    <Tooltip
                                        direction="auto"
                                        offset={[15, 0]}
                                        opacity={1}>
                                        <span><a href={URL}>{Roaster}</a></span>
                                        <span>{City}, CA</span>
                                    </Tooltip>
                                </Marker>);
                        })}
                    </MarkerClusterGroup>
                </MapContainer>
            </div>
        );
    }
}

export default CoffeeMap;