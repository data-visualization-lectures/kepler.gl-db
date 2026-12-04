// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

/**
 * A ready-made tileset that can be picked in the "Add Data > Tileset" forms.
 */
export type TilesetPreset = {
  id: string;
  /** Name shown in the preset list, also used as the dataset name */
  name: string;
  /** Tileset URL: `{z}/{x}/{y}` template, .pmtiles file or WMS endpoint */
  url: string;
  /** Vector tiles only: TileJSON url. Leave empty to detect it from the tileset url. */
  metadataUrl?: string;
  /** Data provider, shown below the preset list */
  attribution?: string;
  attributionUrl?: string;
  /** Zoom levels served by the tile server, for tilesets without metadata */
  minZoom?: number;
  maxZoom?: number;
};

export type TilesetPresets = {
  vectorTile: TilesetPreset[];
  rasterTile: TilesetPreset[];
  wms: TilesetPreset[];
};

const GSI_ATTRIBUTION = {
  attribution: '国土地理院',
  attributionUrl: 'https://maps.gsi.go.jp/development/ichiran.html'
};

export const DEFAULT_TILESET_PRESETS: TilesetPresets = {
  vectorTile: [
    {
      id: 'gsi-optimal-bvmap',
      name: '地理院 最適化ベクトルタイル',
      url: 'https://cyberjapandata.gsi.go.jp/xyz/optimal_bvmap-v1/{z}/{x}/{y}.pbf',
      minZoom: 4,
      maxZoom: 16,
      attribution: '国土地理院',
      attributionUrl: 'https://github.com/gsi-cyberjapan/optimal_bvmap'
    },
    {
      id: 'moj-amx',
      name: '法務省 登記所備付地図',
      url: 'https://habs.rad.naro.go.jp/spatial_data/amx/a.pmtiles',
      attribution: '法務省 登記所備付地図データ（amx-project）',
      attributionUrl: 'https://github.com/amx-project/a'
    },
    {
      id: 'plateau-lod2',
      name: 'PLATEAU 建物 LOD2',
      url: 'https://indigo-lab.github.io/plateau-lod2-mvt/{z}/{x}/{y}.pbf',
      metadataUrl: 'https://indigo-lab.github.io/plateau-lod2-mvt/metadata.json',
      attribution: '国土交通省 Project PLATEAU（indigo-lab）',
      attributionUrl: 'https://github.com/indigo-lab/plateau-lod2-mvt'
    },
    {
      id: 'osm-japan',
      name: 'OpenStreetMap Japan',
      url: 'https://tile.openstreetmap.jp/data/planet/{z}/{x}/{y}.pbf',
      metadataUrl: 'https://tile.openstreetmap.jp/data/planet.json',
      attribution: '© OpenStreetMap contributors',
      attributionUrl: 'https://tile.openstreetmap.jp/'
    }
  ],
  rasterTile: [
    {
      id: 'gsi-std',
      name: '地理院タイル 標準地図',
      url: 'https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png',
      minZoom: 2,
      maxZoom: 18,
      ...GSI_ATTRIBUTION
    },
    {
      id: 'gsi-pale',
      name: '地理院タイル 淡色地図',
      url: 'https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',
      minZoom: 2,
      maxZoom: 18,
      ...GSI_ATTRIBUTION
    },
    {
      id: 'gsi-seamlessphoto',
      name: '地理院タイル 空中写真',
      url: 'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',
      minZoom: 2,
      maxZoom: 18,
      ...GSI_ATTRIBUTION
    },
    {
      id: 'gsi-relief',
      name: '地理院タイル 色別標高図',
      url: 'https://cyberjapandata.gsi.go.jp/xyz/relief/{z}/{x}/{y}.png',
      minZoom: 5,
      maxZoom: 15,
      ...GSI_ATTRIBUTION
    },
    {
      id: 'gsi-hillshademap',
      name: '地理院タイル 陰影起伏図',
      url: 'https://cyberjapandata.gsi.go.jp/xyz/hillshademap/{z}/{x}/{y}.png',
      minZoom: 2,
      maxZoom: 16,
      ...GSI_ATTRIBUTION
    },
    {
      id: 'usgs-mt-whitney',
      name: 'USGS Mt. Whitney (PMTiles)',
      url: 'https://pmtiles.io/usgs-mt-whitney-8-15-webp-512.pmtiles',
      attribution: 'USGS',
      attributionUrl: 'https://pmtiles.io/'
    }
  ],
  wms: [
    {
      id: 'terrestris-osm',
      name: 'terrestris OpenStreetMap WMS',
      url: 'https://ows.terrestris.de/osm/service',
      attribution: '© OpenStreetMap contributors / terrestris',
      attributionUrl: 'https://www.terrestris.de/en/openstreetmap-wms/'
    },
    {
      id: 'nasa-gibs',
      name: 'NASA GIBS',
      url: 'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi',
      attribution: 'NASA EOSDIS GIBS',
      attributionUrl: 'https://nasa-gibs.github.io/gibs-api-docs/'
    }
  ]
};
