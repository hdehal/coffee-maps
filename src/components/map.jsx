import { Component, useEffect, useRef, useState } from 'react';
import { MapContainer, Marker, TileLayer, Tooltip, AttributionControl, useMap } from "react-leaflet";
import L from 'leaflet';
import "leaflet/dist/leaflet.css";
import MarkerClusterGroup from 'react-leaflet-markercluster';
import "react-leaflet-markercluster/dist/styles.min.css";
import coffeeBean from '../images/bean.svg';
import checkedCoffeeBean from '../images/bean_check.svg';
import { getRegionForVisibleRoasters, getStateAbbreviation } from '../regionConfig';
import { getRoasterCoordinates, getRoasterKey } from '../roasterUtils';
import { getBrewedRoasterKey } from '../brewedRoasters';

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
const TOOLTIP_EXPANSION_SUPPRESSION_MS = 300;
const DEFAULT_TOOLTIP_PLACEMENT = { direction: 'auto', offset: [15, 0] };
const TOOLTIP_MARKER_CLEARANCE = 24;

export function getTooltipPlacement(marker, mapContainer) {
    const markerElement = marker?.getElement?.();
    if (!markerElement || !mapContainer) return DEFAULT_TOOLTIP_PLACEMENT;

    const markerBounds = markerElement.getBoundingClientRect();
    const markerCenter = {
        x: markerBounds.left + markerBounds.width / 2,
        y: markerBounds.top + markerBounds.height / 2,
    };
    const mapBounds = mapContainer.getBoundingClientRect();
    let nearestMarker = null;
    let nearestDistance = Infinity;

    mapContainer.querySelectorAll('.leaflet-bean-icon').forEach((element) => {
        if (element === markerElement) return;

        const bounds = element.getBoundingClientRect();
        if (
            bounds.right <= mapBounds.left
            || bounds.left >= mapBounds.right
            || bounds.bottom <= mapBounds.top
            || bounds.top >= mapBounds.bottom
        ) {
            return;
        }

        const dx = bounds.left + bounds.width / 2 - markerCenter.x;
        const dy = bounds.top + bounds.height / 2 - markerCenter.y;
        const distance = Math.hypot(dx, dy);
        if (distance < nearestDistance) {
            nearestDistance = distance;
            nearestMarker = { dx, dy };
        }
    });

    if (!nearestMarker || nearestDistance === 0) return DEFAULT_TOOLTIP_PLACEMENT;
    if (Math.abs(nearestMarker.dx) >= Math.abs(nearestMarker.dy)) {
        const direction = nearestMarker.dx > 0 ? 'left' : 'right';
        return {
            direction,
            offset: [direction === 'left' ? -TOOLTIP_MARKER_CLEARANCE : TOOLTIP_MARKER_CLEARANCE, 0],
        };
    }

    const direction = nearestMarker.dy > 0 ? 'top' : 'bottom';
    return {
        direction,
        offset: [0, direction === 'top' ? -TOOLTIP_MARKER_CLEARANCE : TOOLTIP_MARKER_CLEARANCE],
    };
}

function RoasterMarkers({
    roasters,
    cityCenters,
    brewedRoasterKeys,
    onToggleBrewedRoaster,
}) {
    const map = useMap();
    const [activeTooltipKey, setActiveTooltipKey] = useState(null);
    const [tooltipPlacement, setTooltipPlacement] = useState(DEFAULT_TOOLTIP_PLACEMENT);
    const tooltipCloseTimer = useRef(null);
    const tooltipSuppressedUntil = useRef(0);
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

    const suppressTooltipsDuringExpansion = () => {
        closeTooltip();
        tooltipSuppressedUntil.current = Date.now() + TOOLTIP_EXPANSION_SUPPRESSION_MS;
    };

    const handleSpiderfied = () => {
        tooltipSuppressedUntil.current = Date.now();
    };

    const showTooltip = (key, event) => {
        if (Date.now() < tooltipSuppressedUntil.current) return;
        cancelTooltipClose();
        setTooltipPlacement(getTooltipPlacement(event?.target, map.getContainer?.()));
        setActiveTooltipKey(key);
    };

    useEffect(() => () => cancelTooltipClose(), []);

    useEffect(() => {
        if (tooltipContentRef.current) {
            L.DomEvent.disableClickPropagation(tooltipContentRef.current);
        }
    }, [activeTooltipKey, tooltipPlacement]);

    const toggleBrewed = (roaster, event) => {
        event.stopPropagation();
        onToggleBrewedRoaster(roaster);
        closeTooltip();
    };

    return (
        <MarkerClusterGroup
            spiderfyDistanceMultiplier={1.2}
            spiderLegPolylineOptions={{weight: 1.8, color: '#000',opacity: 0.5}}
            showCoverageOnHover={false}
            maxClusterRadius={30}
            onClusterClick={suppressTooltipsDuringExpansion}
            onSpiderfied={handleSpiderfied}
        >
            {roasters.map((roaster) => {
                const { City, State, Roaster, URL } = roaster;
                const brewedKey = getBrewedRoasterKey(roaster);
                const isBrewed = brewedRoasterKeys.has(brewedKey);
                const position = getRoasterCoordinates(roaster, cityCenters);
                const eventHandlers = {
                    mouseover: (event) => showTooltip(brewedKey, event),
                    mouseout: scheduleTooltipClose,
                    focus: (event) => showTooltip(brewedKey, event),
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
                                key={`${brewedKey}-${tooltipPlacement.direction}`}
                                className="roaster-tooltip"
                                direction={tooltipPlacement.direction}
                                offset={tooltipPlacement.offset}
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
                                                onChange={(event) => toggleBrewed(roaster, event)}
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
}) {
    const map = useMap();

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
            brewedRoasterKeysProp,
            onToggleBrewedRoasterProp,
        } = this.props;
        const regionPositions = regionRoastersProp.map((roaster) =>
            getRoasterCoordinates(roaster, cityCentersProp)
        );
        const initialMapView = regionPositions.length > 1
            ? {
                bounds: L.latLngBounds(regionPositions),
                boundsOptions: { padding: [20, 20] },
            }
            : {
                center: regionPositions[0] ?? [40, -123],
                zoom: regionPositions.length === 1 ? 13 : 4,
            };

        return (
            <div>
                <MapContainer
                    {...initialMapView}
                    style={{ height: "89vh", width: "100%" }}
                    maxZoom={20}
                    attributionControl={false}>
                    <RegionViewport
                        allRoasters={allRoastersProp}
                        cityCenters={cityCentersProp}
                        currentRegion={regionProp}
                        onRegionChange={onMapRegionChangeProp}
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
                        brewedRoasterKeys={brewedRoasterKeysProp}
                        onToggleBrewedRoaster={onToggleBrewedRoasterProp}
                    />
                </MapContainer>
            </div>
        );
    }
}

export default CoffeeMap;