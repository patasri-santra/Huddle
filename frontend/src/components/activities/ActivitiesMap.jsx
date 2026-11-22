import { useEffect } from "react";
import L from "leaflet";
import { Link } from "react-router-dom";
import { Circle, CircleMarker, MapContainer, Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import OsmTileLayer from "./OsmTileLayer";
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, toLatLng } from "../../utils/geo";
import { markerIcon } from "../../utils/leafletIcon";
import { formatActivityDate } from "../../utils/formatDate";

const round = (n) => Number(n.toFixed(3)); // ~100 m is plenty for a search center

// Re-fits the view only when the RESULTS change (fitKey), never on every render,
// otherwise it would fight the user while they pan and zoom
function FitBounds({ fitKey, points, center, radiusKm }) {
  const map = useMap();

  useEffect(() => {
    const bounds = L.latLngBounds(points);
    if (center) bounds.extend(L.latLng(center.lat, center.lng).toBounds(radiusKm * 2000));
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, fitKey]);

  return null;
}

function PickHandler({ active, onPick }) {
  const map = useMap();

  useMapEvents({
    click: (event) => {
      if (active) onPick({ lat: round(event.latlng.lat), lng: round(event.latlng.lng) });
    },
  });

  useEffect(() => {
    map.getContainer().style.cursor = active ? "crosshair" : "";
  }, [map, active]);

  return null;
}

export default function ActivitiesMap({ activities, center, radiusKm, pickMode, onPick }) {
  const points = activities.map((activity) => toLatLng(activity.location.coordinates.coordinates));
  const fitKey = `${activities.map((a) => a._id).join(",")}|${center ? `${center.lat},${center.lng},${radiusKm}` : ""}`;

  return (
    <MapContainer
      center={DEFAULT_MAP_CENTER}
      zoom={DEFAULT_MAP_ZOOM}
      className="isolate h-[28rem] w-full rounded-2xl sm:h-[34rem]"
    >
      <OsmTileLayer />
      <FitBounds fitKey={fitKey} points={points} center={center} radiusKm={radiusKm} />
      <PickHandler active={pickMode} onPick={onPick} />

      {center && (
        <>
          <Circle
            center={[center.lat, center.lng]}
            radius={radiusKm * 1000}
            pathOptions={{ color: "#FF7058", fillColor: "#FF7058", fillOpacity: 0.08, weight: 2 }}
          />
          <CircleMarker
            center={[center.lat, center.lng]}
            radius={6}
            pathOptions={{ color: "#FF7058", fillColor: "#FF7058", fillOpacity: 1 }}
          />
        </>
      )}

      {activities.map((activity) => (
        <Marker
          key={activity._id}
          position={toLatLng(activity.location.coordinates.coordinates)}
          icon={markerIcon}
          title={activity.title}
        >
          <Popup>
            <div className="w-52 space-y-1">
              <Link to={`/activities/${activity._id}`} className="font-bold hover:underline">
                {activity.title}
              </Link>
              <div className="text-xs">{activity.category}</div>
              <div className="text-xs">{formatActivityDate(activity.date)}</div>
              <div className="text-xs">
                {activity.availableSlots > 0 ? `${activity.availableSlots} spots left` : "Full"}
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}