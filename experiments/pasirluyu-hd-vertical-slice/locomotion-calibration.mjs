// Experimental phase policy for the existing offline lab only.
export function calibratedPhase({distancePx, elapsedSeconds, duration, strideGroundPx, direction, mode, legacyStridePx}) {
  const projection = ['front','back'].includes(direction) ? Math.sin(25*Math.PI/180) : 1;
  if (!(duration>0 && strideGroundPx>0 && legacyStridePx>0) || distancePx<0 || elapsedSeconds<0) throw Error('Invalid locomotion units');
  if (mode==='source') return elapsedSeconds/duration;
  if (mode==='existing' || mode==='distance') return distancePx/legacyStridePx;
  if (mode==='calibrated') return distancePx/(strideGroundPx*projection);
  throw Error('Unknown locomotion policy');
}
