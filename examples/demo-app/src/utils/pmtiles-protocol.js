// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import {Protocol} from 'pmtiles';
import {getApplicationConfig} from '@kepler.gl/utils';

/**
 * Lets basemap styles read their tiles from a .pmtiles file with `pmtiles://` urls,
 * e.g. the GSI optimal_bvmap style.
 * The protocol has to be added to the MapLibre module kepler.gl renders the basemap with.
 */
export async function registerPMTilesProtocol() {
  const mapLib = await getApplicationConfig().baseMapLibraryConfig.maplibre.getMapLib();
  const maplibregl = mapLib.default || mapLib;
  maplibregl.addProtocol('pmtiles', new Protocol().tile);
}
