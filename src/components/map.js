import React, { Component, useEffect, useRef } from 'react';
import { MapContainer, Marker, TileLayer, Tooltip, AttributionControl, useMap } from "react-leaflet";
import L from 'leaflet';
import "leaflet/dist/leaflet.css";
import MarkerClusterGroup from 'react-leaflet-markercluster';
import "react-leaflet-markercluster/dist/styles.min.css";
import coffeeBean from '../images/bean.svg';
import { getRegionForVisibleRoasters, getStateAbbreviation } from '../regionConfig';
import { getRoasterCoordinates, getRoasterKey } from '../roasterUtils';

// Leaflet custom marker
const myIcon = new L.Icon({
    // Coffee bean attribution -- Thanks! https://commons.wikimedia.org/wiki/File:Coffee_bean_symbol.svg
    iconUrl: coffeeBean,
    iconSize: new L.Point(25, 25),
    className: 'leaflet-bean-icon',
});

function RegionViewport({
    allRoasters,
    cityCenters,
    currentRegion,
    onRegionChange,
    positions,
}) {
    const map = useMap();
    const hasInitializedView = useRef(false);

    useEffect(() => {
        const handleMoveEnd = () => {
            const bounds = map.getBounds();
            const visibleRoasters = allRoasters.filter((roaster) =>
                bounds.contains(getRoasterCoordinates(roaster, cityCenters))
            );
            const visibleRegion = getRegionForVisibleRoasters(visibleRoasters, currentRegion);
            if (visibleRegion !== currentRegion) onRegionChange(visibleRegion);
        };

        map.on('moveend', handleMoveEnd);
        return () => map.off('moveend', handleMoveEnd);
    }, [allRoasters, cityCenters, currentRegion, map, onRegionChange]);

    useEffect(() => {
        if (hasInitializedView.current || positions.length === 0) return;
        hasInitializedView.current = true;

        if (positions.length === 1) {
            map.setView(positions[0], 13);
        } else if (positions.length > 1) {
            map.fitBounds(L.latLngBounds(positions), { padding: [20, 20] });
        }
    }, [map, positions]);

    return null;
}

class CoffeeMap extends Component {

    render() {
        const {
            allRoastersProp,
            regionRoastersProp,
            cityCentersProp,
            onMapRegionChangeProp,
            regionProp,
        } = this.props;
        const regionPositions = regionRoastersProp.map((roaster) =>
            getRoasterCoordinates(roaster, cityCentersProp)
        );

        return (
            <div>
                <MapContainer
                    style={{ height: "89vh", width: "100%" }}
                    zoom={4}
                    maxZoom={20}
                    center={[40, -123]}
                    attributionControl={false}>
                    <RegionViewport
                        allRoasters={allRoastersProp}
                        cityCenters={cityCentersProp}
                        currentRegion={regionProp}
                        onRegionChange={onMapRegionChangeProp}
                        positions={regionPositions}
                    />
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
                        {allRoastersProp.map((dataItem) => {
                            const { City, State, Roaster, URL } = dataItem;
                            const position = getRoasterCoordinates(dataItem, cityCentersProp);
                            return (
                                <Marker
                                    eventHandlers={URL ? {
                                        click: () => { window.open(URL, '_blank', 'noopener,noreferrer'); }
                                    } : undefined}
                                    icon={myIcon}
                                    key={getRoasterKey(dataItem)}
                                    position={position}
                                >
                                    <Tooltip
                                        direction="auto"
                                        offset={[15, 0]}
                                        opacity={1}>
                                        <span>
                                            {URL
                                                ? <a href={URL} target="_blank" rel="noopener noreferrer">{Roaster}</a>
                                                : Roaster}
                                        </span>
                                        <span>{City}, {getStateAbbreviation(State)}</span>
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