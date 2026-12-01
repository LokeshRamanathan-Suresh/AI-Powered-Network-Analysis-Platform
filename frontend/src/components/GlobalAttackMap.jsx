// frontend/src/components/GlobalAttackMap.jsx
import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import styles from "./GlobalAttackMap.module.css";

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || "YOUR_MAPBOX_TOKEN";

export default function GlobalAttackMap({ attacks = [] }) {
  const mapContainer = useRef(null);
  const mapInstance = useRef(null);

  useEffect(() => {
    if (!mapInstance.current && mapContainer.current) {
      mapInstance.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: "mapbox://styles/mapbox/dark-v11",
        center: [0, 20],
        zoom: 1.2,
      });
    }
    if (!mapInstance.current) return;
    const map = mapInstance.current;
    map.on("load", () => {
      map.addSource("attacks", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: attacks.map((a) => ({
            type: "Feature",
            geometry: { type: "LineString", coordinates: [[a.originLon, a.originLat], [a.targetLon, a.targetLat]] },
            properties: { intensity: a.intensity || 1 },
          })),
        },
      });
      map.addLayer({
        id: "attack-lines",
        type: "line",
        source: "attacks",
        layout: {},
        paint: {
          "line-color": "#ff006e",
          "line-width": ["interpolate", ["linear"], ["get", "intensity"], 0, 1, 10, 6],
          "line-opacity": 0.8,
          "line-dasharray": [2, 4],
        },
      });
    });
    return () => {
      if (map.getLayer("attack-lines")) map.removeLayer("attack-lines");
      if (map.getSource("attacks")) map.removeSource("attacks");
    };
  }, [attacks]);

  return <div ref={mapContainer} className={styles.container} />;
}
