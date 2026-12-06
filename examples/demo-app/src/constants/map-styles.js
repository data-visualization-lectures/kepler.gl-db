// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import {BASE_MAP_COLOR_MODES, DEFAULT_LAYER_GROUPS} from '@kepler.gl/constants';

const ICON_PREFIX = '/assets/basemap-';

const GSI_ATTRIBUTION =
  '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank">国土地理院</a>';

/**
 * Basemap style made of a single layer of XYZ image tiles.
 */
function createRasterMapStyle({id, label, tiles, minzoom, maxzoom, attribution}) {
  return {
    id,
    label,
    url: '',
    icon: `${ICON_PREFIX}${id}.png`,
    layerGroups: [],
    colorMode: BASE_MAP_COLOR_MODES.NONE,
    style: {
      version: 8,
      name: label,
      sources: {
        [id]: {type: 'raster', tiles, tileSize: 256, minzoom, maxzoom, attribution}
      },
      layers: [{id, type: 'raster', source: id}]
    }
  };
}

/**
 * Basemaps added to the kepler.gl defaults for dataviz.jp.
 */
export const DATAVIZ_MAP_STYLES = [
  {
    id: 'osm-bright-ja',
    label: 'OpenStreetMap Japan',
    url: 'https://tile.openstreetmap.jp/styles/osm-bright-ja/style.json',
    icon: `${ICON_PREFIX}osm-bright-ja.png`,
    layerGroups: DEFAULT_LAYER_GROUPS,
    colorMode: BASE_MAP_COLOR_MODES.LIGHT,
    // the attribution of this style is in its TileJSON, which kepler.gl doesn't read
    attributions: [
      {title: '© OpenMapTiles', url: 'https://www.openmaptiles.org/'},
      {title: '© OpenStreetMap contributors', url: 'https://www.openstreetmap.org/copyright'}
    ]
  },
  {
    id: 'gsi-optimal-bvmap-std',
    label: '地理院地図（ベクトル）',
    url: 'https://gsi-cyberjapan.github.io/optimal_bvmap/style/std.json',
    icon: `${ICON_PREFIX}gsi-optimal-bvmap-std.png`,
    layerGroups: DEFAULT_LAYER_GROUPS,
    colorMode: BASE_MAP_COLOR_MODES.LIGHT
  },
  createRasterMapStyle({
    id: 'gsi-std',
    label: '地理院タイル 標準地図',
    tiles: ['https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png'],
    minzoom: 2,
    maxzoom: 18,
    attribution: GSI_ATTRIBUTION
  }),
  createRasterMapStyle({
    id: 'gsi-pale',
    label: '地理院タイル 淡色地図',
    tiles: ['https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png'],
    minzoom: 2,
    maxzoom: 18,
    attribution: GSI_ATTRIBUTION
  }),
  createRasterMapStyle({
    id: 'gsi-seamlessphoto',
    label: '地理院タイル 空中写真',
    tiles: ['https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg'],
    minzoom: 2,
    maxzoom: 18,
    attribution: GSI_ATTRIBUTION
  })
];
