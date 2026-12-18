// P1-B study thresholds, fixed before running the four exports. Not UI defaults.
export const limits = Object.freeze({
  desktopMs:15000, limitedMs:15000, repeatMs:2000, cancelMs:1000,
  gzipBytes:8*1024**2, wasmBytes:128*1024**2, stepBytes:16*1024**2,
  mm:0.0001, volumeAbsolute:0.001, volumeRelative:0.00001,
  // Independent, tessellated second opinion. Never relax the exact CAD checks.
  meshDeflection:0.0005, meshRelative:0.001,
});
