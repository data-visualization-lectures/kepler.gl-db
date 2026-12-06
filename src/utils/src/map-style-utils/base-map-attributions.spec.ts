// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import {getBaseMapAttributions, parseSourceAttribution} from './mapbox-gl-style-editor';

describe('base map attributions', () => {
  it('parses plain text attributions', () => {
    expect(parseSourceAttribution('国土地理院最適化ベクトルタイル')).toEqual([
      {title: '国土地理院最適化ベクトルタイル', url: null}
    ]);
    expect(parseSourceAttribution('  ')).toEqual([]);
  });

  it('parses html attributions with links', () => {
    expect(
      parseSourceAttribution(
        '<a href="https://www.openmaptiles.org/" target="_blank">&copy; OpenMapTiles</a> <a href="https://www.openstreetmap.org/copyright" target="_blank">&copy; OpenStreetMap contributors</a>'
      )
    ).toEqual([
      {title: '© OpenMapTiles', url: 'https://www.openmaptiles.org/'},
      {title: '© OpenStreetMap contributors', url: 'https://www.openstreetmap.org/copyright'}
    ]);
  });

  it('collects unique attributions from style sources', () => {
    const attribution = '<a href="https://maps.gsi.go.jp/">国土地理院</a>';
    expect(
      getBaseMapAttributions({
        style: {
          sources: {
            a: {type: 'raster', attribution},
            b: {type: 'raster', attribution},
            c: {type: 'vector', url: 'https://example.com/tiles.json'}
          }
        }
      })
    ).toEqual([{title: '国土地理院', url: 'https://maps.gsi.go.jp/'}]);
  });

  it('prefers attributions set on the style', () => {
    const attributions = [{title: '© OpenStreetMap contributors', url: null}];
    expect(
      getBaseMapAttributions({attributions, style: {sources: {a: {attribution: 'other'}}}})
    ).toBe(attributions);
  });

  it('returns nothing for styles without attributions', () => {
    expect(getBaseMapAttributions(null)).toEqual([]);
    expect(getBaseMapAttributions({style: {version: 8, sources: {}, layers: []}})).toEqual([]);
    expect(getBaseMapAttributions({})).toEqual([]);
  });
});
