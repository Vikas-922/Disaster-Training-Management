import { useEffect, useRef, useState } from "react";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import styles from "../styles/LocationMap.module.css";

const DEFAULT_POSITION = [20.5937, 78.9629];

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

function getPosition(lat, lng) {
  const latitude = lat === "" || lat == null ? NaN : Number(lat);
  const longitude = lng === "" || lng == null ? NaN : Number(lng);

  return Number.isFinite(latitude) && Number.isFinite(longitude)
    ? [latitude, longitude]
    : DEFAULT_POSITION;
}

function MapInteractionControl({ isActive }) {
  const map = useMap();

  useEffect(() => {
    [
      map.dragging,
      map.scrollWheelZoom,
      map.doubleClickZoom,
      map.touchZoom,
      map.boxZoom,
      map.keyboard,
    ].forEach((interaction) => {
      if (isActive) {
        interaction.enable();
      } else {
        interaction.disable();
      }
    });
  }, [isActive, map]);

  return null;
}

function LocationMarker({ position, onLocationSelect }) {
  useMapEvents({
    click: (event) => {
      onLocationSelect?.(event.latlng.lat, event.latlng.lng);
    },
  });

  return (
    <Marker position={position}>
      <Popup>
        Location: {position[0].toFixed(4)}, {position[1].toFixed(4)}
      </Popup>
    </Marker>
  );
}

export default function LocationMap({
  initialLat,
  initialLng,
  onLocationSelect,
  zoom = 5,
}) {
  const [isActive, setIsActive] = useState(false);
  const [position, setPosition] = useState(() =>
    getPosition(initialLat, initialLng),
  );
  const mapWrapperRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!mapWrapperRef.current?.contains(event.target)) {
        setIsActive(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    return () => document.removeEventListener("pointerdown", handleOutsideClick);
  }, []);

  useEffect(() => {
    setPosition(getPosition(initialLat, initialLng));
  }, [initialLat, initialLng]);

  const handleLocationSelect = (lat, lng) => {
    setPosition([lat, lng]);
    onLocationSelect?.(lat, lng);
  };

  return (
    <div className={styles.locationMapWrapper} ref={mapWrapperRef}>
      <MapContainer
        center={position}
        zoom={zoom}
        scrollWheelZoom={false}
        style={{ height: "300px", width: "100%", borderRadius: "8px" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapInteractionControl isActive={isActive} />
        <LocationMarker
          position={position}
          onLocationSelect={onLocationSelect ? handleLocationSelect : undefined}
        />
      </MapContainer>
      {!isActive && (
        <button
          type="button"
          className={styles.locationMapOverlay}
          aria-label="Activate location map"
          onClick={() => setIsActive(true)}
        />
      )}
    </div>
  );
}
