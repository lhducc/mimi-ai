import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { MAP_CONFIG, type LatLng } from '../../lib/geo';

const icon = L.divIcon({ className: '', html: '<span class="cinestar-pin cinestar-pin--selected"><span></span></span>', iconSize: [34, 44], iconAnchor: [17, 42] });

function ClickToPlace({ onChange }: { onChange: (p: LatLng) => void }) {
  useMapEvents({ click: (e) => onChange({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

function Recenter({ value }: { value: LatLng | null }) {
  const map = useMap();
  useEffect(() => { if (value) map.setView([value.lat, value.lng], Math.max(map.getZoom(), 15)); }, [value?.lat, value?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Admin: click the map or drag the marker to set a cinema location. */
export default function LocationPicker({ value, onChange }: { value: LatLng | null; onChange: (p: LatLng) => void }) {
  return (
    <div className="h-72 overflow-hidden rounded-lg border border-white/15" data-testid="location-picker">
      <MapContainer center={value ? [value.lat, value.lng] : [16, 106.5]} zoom={value ? 15 : 5} className="h-full w-full">
        <TileLayer url={MAP_CONFIG.tileUrl} attribution={MAP_CONFIG.attribution} maxZoom={19} />
        <ClickToPlace onChange={onChange} />
        <Recenter value={value} />
        {value && (
          <Marker position={[value.lat, value.lng]} icon={icon} draggable
            eventHandlers={{ dragend: (e) => { const p = (e.target as L.Marker).getLatLng(); onChange({ lat: p.lat, lng: p.lng }); } }} />
        )}
      </MapContainer>
    </div>
  );
}
