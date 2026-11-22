// GeoJSON stores [longitude, latitude]. Leaflet wants [latitude, longitude].
// Like DD/MM vs MM/DD dates: convert in ONE place so markers never land in the wrong country.
export const toLatLng = ([lng, lat]) => [lat, lng];
// Neutral starting view (India overview). Change for your market.
export const DEFAULT_MAP_CENTER = [20.5937, 78.9629];
export const DEFAULT_MAP_ZOOM = 5;