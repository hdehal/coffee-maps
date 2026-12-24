import React, { Component, useEffect, useRef, useState } from 'react';
import { MapContainer, Marker, TileLayer, Tooltip, AttributionControl, useMap } from "react-leaflet";
import L from 'leaflet';
import "leaflet/dist/leaflet.css";
import MarkerClusterGroup from 'react-leaflet-markercluster';
import "react-leaflet-markercluster/dist/styles.min.css";
import coffeeBean from '../images/bean.svg';
import checkedCoffeeBean from '../images/bean_check.svg';
import { getRegionForVisibleRoasters, getStateAbbreviation } from '../regionConfig';
import { getRoasterCoordinates, getRoasterKey } from '../roasterUtils';
import {
    getBrewedRoasterKey,
    loadBrewedRoasterKeys,
    saveBrewedRoasterKeys,
} from '../brewedRoasters';

function createBeanIcon(iconUrl) {
    return new L.Icon({
        iconUrl,
        iconSize: new L.Point(36, 36),
        className: 'leaflet-bean-icon',
    });
}

const myIcon = createBeanIcon(coffeeBean);
const brewedIcon = createBeanIcon(checkedCoffeeBean);
const TOOLTIP_CLOSE_DELAY_MS = 1200;

function RoasterMarkers({ roasters, cityCenters }) {
    const [brewedRoasterKeys, setBrewedRoasterKeys] = useState(loadBrewedRoasterKeys);
    const [activeTooltipKey, setActiveTooltipKey] = useState(null);
    const tooltipCloseTimer = useRef(null);
    const tooltipContentRef = useRef(null);

    const cancelTooltipClose = () => {
        if (tooltipCloseTimer.current !== null) {
            window.clearTimeout(tooltipCloseTimer.current);
            tooltipCloseTimer.current = null;
        }
    };

    const scheduleTooltipClose = () => {
        cancelTooltipClose();
        tooltipCloseTimer.current = window.setTimeout(() => {
            setActiveTooltipKey(null);
            tooltipCloseTimer.current = null;
        }, TOOLTIP_CLOSE_DELAY_MS);
    };

    const closeTooltip = () => {
        cancelTooltipClose();
        setActiveTooltipKey(null);
    };

    useEffect(() => () => cancelTooltipClose(), []);

    useEffect(() => {
        if (tooltipContentRef.current) {
            L.DomEvent.disableClickPropagation(tooltipContentRef.current);
        }
    }, [activeTooltipKey]);

    const toggleBrewed = (key, event) => {
        event.stopPropagation();
        const nextKeys = new Set(brewedRoasterKeys);
        if (nextKeys.has(key)) {
            nextKeys.delete(key);
        } else {
            nextKeys.add(key);
        }
        setBrewedRoasterKeys(nextKeys);
        saveBrewedRoasterKeys(nextKeys);
        closeTooltip();
    };

    return (
        <MarkerClusterGroup
            spiderfyDistanceMultiplier={1}
            showCoverageOnHover={false}
            maxClusterRadius={35}
        >
            {roasters.map((roaster) => {
                const { City, State, Roaster, URL } = roaster;
                const brewedKey = getBrewedRoasterKey(roaster);
                const isBrewed = brewedRoasterKeys.has(brewedKey);
                const position = getRoasterCoordinates(roaster, cityCenters);
                const eventHandlers = {
                    mouseover: () => {
                        cancelTooltipClose();
                        setActiveTooltipKey(brewedKey);
                    },
                    mouseout: scheduleTooltipClose,
                    focus: () => {
                        cancelTooltipClose();
                        setActiveTooltipKey(brewedKey);
                    },
                    blur: scheduleTooltipClose,
                };
                if (URL) {
                    eventHandlers.click = () => {
                        window.open(URL, '_blank', 'noopener,noreferrer');
                    };
                }

                return (
                    <Marker
                        eventHandlers={eventHandlers}
                        icon={isBrewed ? brewedIcon : myIcon}
                        key={getRoasterKey(roaster)}
                        position={position}
                    >
                        {activeTooltipKey === brewedKey && (
                            <Tooltip
                                className="roaster-tooltip"
                                direction="auto"
                                offset={[15, 0]}
                                opacity={1}
                                permanent
                            >
                                <div
                                    className="roaster-tooltip-content"
                                    ref={tooltipContentRef}
                                    onClick={(event) => event.stopPropagation()}
                                    onFocus={cancelTooltipClose}
                                    onBlur={(event) => {
                                        if (!event.currentTarget.contains(event.relatedTarget)) {
                                            scheduleTooltipClose();
                                        }
                                    }}
                                    onMouseEnter={cancelTooltipClose}
                                    onMouseLeave={scheduleTooltipClose}
                                >
                                    <span className="roaster-tooltip-name">
                                        {URL
                                            ? <a href={URL} target="_blank" rel="noopener noreferrer">{Roaster}</a>
                                            : Roaster}
                                    </span>
                                    <div className="roaster-tooltip-details">
                                        <span className="roaster-location">
                                            {City}, {getStateAbbreviation(State)}
                                        </span>
                                        <label className="brewed-checkbox">
                                            <span>Brewed?</span>
                                            <input
                                                type="checkbox"
                                                checked={isBrewed}
                                                onChange={(event) => toggleBrewed(brewedKey, event)}
                                            />
                                        </label>
                                    </div>
                                </div>
                            </Tooltip>
                        )}
                    </Marker>
                );
            })}
        </MarkerClusterGroup>
    );
}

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
                    <TileLayer url="https://tiles.stadiamaps.com/tiles/osm_bright/{z}/{x}/{y}{r}.png"
                        attribution="&copy; <a href='https://stadiamaps.com/' target='_blank'>Stadia Maps</a> | &copy; <a href='https://www.openstreetmap.org/copyright' target='_blank'>OpenStreetMap</a> contributors | Geocoding: <a href='https://nominatim.openstreetmap.org/' target='_blank'>Nominatim</a>"
                    />

                    <AttributionControl
                        position="bottomleft"
                        prefix={false}
                    />

                    <RoasterMarkers
                        roasters={allRoastersProp}
                        cityCenters={cityCentersProp}
                    />
                </MapContainer>
            </div>
        );
    }
}

export default CoffeeMap;