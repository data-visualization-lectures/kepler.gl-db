// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import {ActionTypes, unwrap} from '@kepler.gl/actions';
import {LOAD_REMOTE_DATASET_PROCESSED_SUCCESS} from '../actions';

/**
 * 地図全体を置き換える読込を見分ける。
 *
 * - kepler.gl の JSON の読込（LOAD_FILES_SUCCESS で `info.format === 'keplergl'` の要素がある）
 * - config つきのサンプルの読込（LOAD_REMOTE_DATASET_PROCESSED_SUCCESS で config に visState がある）
 *
 * CSV や GeoJSON などの読込は既存の地図にデータを足すだけなので対象にしない。
 */

export type MapReplacementSource = {
  sourceType: 'import' | 'sample';
  sourceName?: string;
};

export type MapReplacedHandler = (source: MapReplacementSource) => void;

export function getMapReplacementSource(action: any): MapReplacementSource | null {
  if (!action || typeof action !== 'object') {
    return null;
  }

  // モーダルから発行された action は wrapTo('map') で包まれている
  const inner: any = unwrap(action);
  if (!inner || typeof inner !== 'object') {
    return null;
  }

  if (inner.type === ActionTypes.LOAD_FILES_SUCCESS) {
    const result = Array.isArray(inner.result) ? inner.result : [];
    const hasKeplerMap = result.some((item: any) => item?.info?.format === 'keplergl');
    return hasKeplerMap ? {sourceType: 'import'} : null;
  }

  if (inner.type === LOAD_REMOTE_DATASET_PROCESSED_SUCCESS) {
    const payload = inner.payload;
    if (!payload?.config?.config?.visState) {
      return null;
    }
    const label = payload.options?.label;
    return {sourceType: 'sample', sourceName: typeof label === 'string' ? label : undefined};
  }

  return null;
}

let mapReplacedHandler: MapReplacedHandler | null = null;

export function setMapReplacedHandler(handler: MapReplacedHandler | null): void {
  mapReplacedHandler = handler;
}

export const mapReplacementMiddleware = () => (next: (action: any) => any) => (action: any) => {
  const result = next(action);
  const source = getMapReplacementSource(action);
  if (source && mapReplacedHandler) {
    mapReplacedHandler(source);
  }
  return result;
};

export type DetachedLocation = {pathname: string; search: string};

/**
 * 地図を置き換えたあとに移動する URL を返す。
 * プロジェクトを指す URL（パスが `/projects/` で始まる、またはクエリに `projectId` がある）でなければ null。
 * `projectId` 以外のクエリ（`lang` や `auth_debug` など）は残す。
 */
export function getDetachedLocation(pathname: string, search: string): DetachedLocation | null {
  const isProjectPath = pathname.startsWith('/projects/');
  const params = new URLSearchParams(search);
  if (!isProjectPath && !params.has('projectId')) {
    return null;
  }

  params.delete('projectId');
  const rest = params.toString();
  return {
    pathname: isProjectPath ? '/' : pathname,
    search: rest ? `?${rest}` : ''
  };
}
