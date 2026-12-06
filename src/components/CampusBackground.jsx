import { useEffect, useState } from "react";
import { CAMPUS_PHOTOS } from "../utils/campusPhotos";

export default function CampusBackground({ variant = "portal" }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % CAMPUS_PHOTOS.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className={`campus-bg campus-bg-${variant}`} aria-hidden="true">
      {CAMPUS_PHOTOS.map((photo, i) => (
        <div
          key={photo.id}
          className={`campus-bg-slide ${i === index ? "active" : ""}`}
          style={{ backgroundImage: `url(${photo.src})` }}
        />
      ))}
      <div className="campus-bg-overlay" />
    </div>
  );
}
