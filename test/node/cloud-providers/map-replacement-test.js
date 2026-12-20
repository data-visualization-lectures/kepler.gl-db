// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import test from 'tape';
import {ActionTypes, wrapTo} from '@kepler.gl/actions';
import {
  getDetachedLocation,
  getMapReplacementSource,
  mapReplacementMiddleware,
  setMapReplacedHandler
} from '../../../examples/demo-app/src/utils/map-replacement';
import {LOAD_REMOTE_DATASET_PROCESSED_SUCCESS} from '../../../examples/demo-app/src/actions';

const keplerJsonFile = {data: {}, info: {format: 'keplergl', label: 'map.json'}};
const csvFile = {data: {}, info: {format: 'row', label: 'a.csv'}};

const loadFilesSuccess = result => ({type: ActionTypes.LOAD_FILES_SUCCESS, result});
const sampleSuccess = payload => ({type: LOAD_REMOTE_DATASET_PROCESSED_SUCCESS, payload});

test('getMapReplacementSource: kepler.gl の JSON を含む LOAD_FILES_SUCCESS は import', t => {
  t.deepEqual(getMapReplacementSource(loadFilesSuccess([keplerJsonFile])), {sourceType: 'import'});
  t.deepEqual(
    getMapReplacementSource(loadFilesSuccess([csvFile, keplerJsonFile])),
    {sourceType: 'import'},
    'CSV と一緒でも import'
  );
  t.end();
});

test('getMapReplacementSource: CSV だけの LOAD_FILES_SUCCESS は null', t => {
  t.equal(getMapReplacementSource(loadFilesSuccess([csvFile])), null);
  t.equal(getMapReplacementSource(loadFilesSuccess([])), null, '空の結果');
  t.equal(getMapReplacementSource({type: ActionTypes.LOAD_FILES_SUCCESS}), null, 'result なし');
  t.end();
});

test('getMapReplacementSource: wrapTo で包まれた action も同じ結果', t => {
  t.deepEqual(getMapReplacementSource(wrapTo('map', loadFilesSuccess([keplerJsonFile]))), {
    sourceType: 'import'
  });
  t.equal(getMapReplacementSource(wrapTo('map', loadFilesSuccess([csvFile]))), null);
  t.end();
});

test('getMapReplacementSource: visState つき config のサンプルは sample', t => {
  const payload = {
    config: {config: {visState: {layers: []}}},
    options: {label: 'サンプル地図'}
  };
  t.deepEqual(getMapReplacementSource(sampleSuccess(payload)), {
    sourceType: 'sample',
    sourceName: 'サンプル地図'
  });
  t.deepEqual(
    getMapReplacementSource(sampleSuccess({config: {config: {visState: {}}}})),
    {sourceType: 'sample', sourceName: undefined},
    'label がなければ sourceName は undefined'
  );
  t.end();
});

test('getMapReplacementSource: config のないサンプルは null', t => {
  t.equal(getMapReplacementSource(sampleSuccess({options: {label: 'x'}})), null, 'config なし');
  t.equal(getMapReplacementSource(sampleSuccess({config: {config: {}}})), null, 'visState なし');
  t.equal(getMapReplacementSource(sampleSuccess(undefined)), null, 'payload なし');
  t.end();
});

test('getMapReplacementSource: 無関係な action・null・undefined は null', t => {
  t.equal(getMapReplacementSource({type: 'OTHER'}), null);
  t.equal(getMapReplacementSource(null), null);
  t.equal(getMapReplacementSource(undefined), null);
  t.end();
});

test('mapReplacementMiddleware: 対象の action で handler が1回呼ばれ、next の戻り値を返す', t => {
  const calls = [];
  setMapReplacedHandler(source => calls.push(source));
  const next = action => ({passedThrough: action});

  const action = loadFilesSuccess([keplerJsonFile]);
  const result = mapReplacementMiddleware({})(next)(action);
  t.deepEqual(result, {passedThrough: action}, 'next の戻り値をそのまま返す');
  t.deepEqual(calls, [{sourceType: 'import'}], 'handler が1回呼ばれる');

  mapReplacementMiddleware({})(next)(loadFilesSuccess([csvFile]));
  t.equal(calls.length, 1, '対象外の action では呼ばれない');

  setMapReplacedHandler(null);
  t.end();
});

test('mapReplacementMiddleware: handler が未登録でも例外にならない', t => {
  setMapReplacedHandler(null);
  const next = action => action;
  const action = loadFilesSuccess([keplerJsonFile]);
  t.doesNotThrow(() => mapReplacementMiddleware({})(next)(action));
  t.equal(mapReplacementMiddleware({})(next)(action), action);
  t.end();
});

test('mapReplacementMiddleware: handler は next の後に呼ばれる', t => {
  const order = [];
  setMapReplacedHandler(() => order.push('handler'));
  mapReplacementMiddleware({})(() => order.push('next'))(loadFilesSuccess([keplerJsonFile]));
  t.deepEqual(order, ['next', 'handler']);
  setMapReplacedHandler(null);
  t.end();
});

test('getDetachedLocation: /projects/<id> は / へ移動する', t => {
  t.deepEqual(getDetachedLocation('/projects/abc', ''), {pathname: '/', search: ''});
  t.deepEqual(getDetachedLocation('/projects/abc', '?lang=en'), {pathname: '/', search: '?lang=en'});
  t.end();
});

test('getDetachedLocation: ?projectId は外し、ほかのクエリは残す', t => {
  t.deepEqual(getDetachedLocation('/', '?projectId=abc&lang=en'), {
    pathname: '/',
    search: '?lang=en'
  });
  t.deepEqual(getDetachedLocation('/demo/earthquakes', '?projectId=abc'), {
    pathname: '/demo/earthquakes',
    search: ''
  });
  t.end();
});

test('getDetachedLocation: 値の無いクエリのキーは残る', t => {
  const result = getDetachedLocation('/projects/abc', '?auth_debug');
  t.equal(result.pathname, '/');
  t.ok(new URLSearchParams(result.search).has('auth_debug'), 'auth_debug のキーが残る');
  t.ok(result.search.startsWith('?'), '? で始まる');
  t.end();
});

test('getDetachedLocation: プロジェクトを指さない URL は null', t => {
  t.equal(getDetachedLocation('/demo/earthquakes', '?lang=en'), null);
  t.equal(getDetachedLocation('/', ''), null);
  t.end();
});
