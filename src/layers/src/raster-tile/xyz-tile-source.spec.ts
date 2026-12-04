// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import {isXyzTileUrl} from '@kepler.gl/common-utils';

import {XYZTileSource} from './xyz-tile-source';

describe('XYZTileSource', () => {
  const GSI_STD = 'https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png';

  it('detects xyz url templates', () => {
    expect(isXyzTileUrl(GSI_STD)).toBe(true);
    expect(isXyzTileUrl('https://example.com/tiles/{z}/{x}.png')).toBe(false);
    expect(isXyzTileUrl('https://example.com/tiles.pmtiles')).toBe(false);
    expect(isXyzTileUrl(null)).toBe(false);
  });

  it('builds tile urls from the template', () => {
    const source = new XYZTileSource(GSI_STD);
    expect(source.getTileUrl({x: 909, y: 403, z: 10})).toBe(
      'https://cyberjapandata.gsi.go.jp/xyz/std/10/909/403.png'
    );
  });

  it('derives the mime type from the file extension', () => {
    expect(new XYZTileSource(GSI_STD).mimeType).toBe('image/png');
    expect(new XYZTileSource('https://example.com/{z}/{x}/{y}.jpg?key=1').mimeType).toBe(
      'image/jpeg'
    );
    expect(new XYZTileSource('https://example.com/{z}/{x}/{y}').mimeType).toBe('image/png');
  });

  it('resolves to null when the tile is missing', async () => {
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({ok: false, status: 404}) as any;
    try {
      const source = new XYZTileSource(GSI_STD);
      await expect(source.getTileData({index: {x: 0, y: 0, z: 19}})).resolves.toBeNull();
    } finally {
      global.fetch = originalFetch;
    }
  });
});
