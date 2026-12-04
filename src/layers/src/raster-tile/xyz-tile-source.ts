// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

const MIME_TYPES_BY_EXTENSION: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif'
};

/** Default tile size in pixels of XYZ image tiles */
export const XYZ_TILE_SIZE = 256;

/** Zoom levels assumed when the tileset doesn't declare them */
export const XYZ_DEFAULT_MIN_ZOOM = 0;
export const XYZ_DEFAULT_MAX_ZOOM = 18;

export type XYZTileParams = {
  index: {x: number; y: number; z: number};
  signal?: AbortSignal;
};

/**
 * Tile source for plain image tiles served from a `{z}/{x}/{y}` url template.
 * Exposes the subset of the PMTilesTileSource interface used by the raster tile layer,
 * so XYZ tiles are rendered through the same code path as raster .pmtiles.
 */
export class XYZTileSource {
  /** Url template, used to tell whether a tile source can be reused */
  data: string;
  mimeType: string;

  constructor(urlTemplate: string) {
    this.data = urlTemplate;
    const extension = urlTemplate.split('?')[0].split('.').pop()?.toLowerCase() || '';
    // The exact image format is detected by the browser, the type is only used to enable rendering
    this.mimeType = MIME_TYPES_BY_EXTENSION[extension] || 'image/png';
    this.getTileData = this.getTileData.bind(this);
  }

  getTileUrl({x, y, z}: {x: number; y: number; z: number}): string {
    return this.data
      .replace(/\{z\}/g, String(z))
      .replace(/\{x\}/g, String(x))
      .replace(/\{y\}/g, String(y));
  }

  /** Loads a tile image. Resolves to null when the server has no tile at the given index. */
  async getTileData({index, signal}: XYZTileParams): Promise<ImageBitmap | null> {
    const response = await fetch(this.getTileUrl(index), {signal});
    if (!response.ok) {
      return null;
    }
    return await createImageBitmap(await response.blob());
  }
}
