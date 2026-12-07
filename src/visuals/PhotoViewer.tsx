import { useEffect, useMemo, useRef, useState } from 'react';
import { controller as c } from '../app/controller';
import { photoById } from '../content/content';
import { placeholderFor } from './placeholderPhotos';

/**
 * Gallery treatment for real photographs: near-black matte, object-fit: contain
 * (never cropped or stretched), no overlays on the image. The projector
 * adjustment is a CSS filter on the displayed copy only; the file is untouched.
 */
export function PhotoViewer({ photoId, zoomReveal }: { photoId: string; zoomReveal: boolean }) {
  const photo = photoById(photoId);
  const imgWrap = useRef<HTMLDivElement>(null);
  const [labelVisible, setLabelVisible] = useState(true);
  // A present-but-undecodable file falls back to the labelled placeholder (no broken-image icon).
  const [failed, setFailed] = useState(false);
  const src = useMemo(() => (photo ? (photo.src && !failed ? photo.src : placeholderFor(photo)) : null), [photo, failed]);
  const isReal = !!photo?.src && !failed;

  // During the telescope zoom, opacity follows the zoom's dissolve progress.
  useEffect(() => {
    if (!zoomReveal) return;
    let raf = 0;
    const step = () => {
      const p = c.zoom.progress().photo;
      if (imgWrap.current) imgWrap.current.style.opacity = String(p);
      raf = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(raf);
  }, [zoomReveal]);

  useEffect(() => {
    setLabelVisible(true);
    if (!isReal) return;
    const t = setTimeout(() => setLabelVisible(false), 5000);
    return () => clearTimeout(t);
  }, [photoId, isReal]);

  if (!photo || !src) return null;
  const s = c.settings;
  const filter =
    s.photoBrightness !== 1 || s.photoContrast !== 1 ? `brightness(${s.photoBrightness}) contrast(${s.photoContrast})` : 'none';

  return (
    <div className={`photo-viewer ${zoomReveal ? 'zoom-reveal' : 'fade-in'}`} ref={imgWrap} data-testid="photo-viewer">
      <img src={src} alt={photo.alt ?? photo.title ?? ''} style={{ filter }} draggable={false} onError={() => setFailed(true)} />
      <div className={`photo-label ${isReal ? 'real' : 'placeholder'} ${labelVisible ? '' : 'hidden'}`} data-testid="photo-label">
        {isReal
          ? `Real photograph${photo.credit ? ` · ${photo.credit}` : ''}`
          : 'Placeholder — replace before presentation'}
      </div>
    </div>
  );
}
