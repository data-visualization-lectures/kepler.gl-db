// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import test from 'tape';
import {getOverwritableProjectId} from '../../../examples/demo-app/src/utils/project-overwrite';

test('getOverwritableProjectId: canOverwrite が true で id があれば id を返す', t => {
  t.equal(getOverwritableProjectId({projectId: 'abc', canOverwrite: true}), 'abc');
  t.equal(
    getOverwritableProjectId({projectId: '  abc  ', canOverwrite: true}),
    'abc',
    '前後の空白を除いた値を返す'
  );
  t.end();
});

test('getOverwritableProjectId: canOverwrite が true 以外なら null', t => {
  t.equal(getOverwritableProjectId({projectId: 'abc', canOverwrite: false}), null);
  t.equal(getOverwritableProjectId({projectId: 'abc'}), null, 'canOverwrite が未定義');
  t.equal(getOverwritableProjectId({projectId: 'abc', canOverwrite: 'true'}), null);
  t.equal(getOverwritableProjectId({projectId: 'abc', canOverwrite: 1}), null);
  t.end();
});

test('getOverwritableProjectId: id が不正なら null', t => {
  t.equal(getOverwritableProjectId({projectId: '', canOverwrite: true}), null, '空文字');
  t.equal(getOverwritableProjectId({projectId: '   ', canOverwrite: true}), null, '空白だけ');
  t.equal(getOverwritableProjectId({projectId: 123, canOverwrite: true}), null, '数値');
  t.equal(getOverwritableProjectId({projectId: null, canOverwrite: true}), null, 'null');
  t.equal(getOverwritableProjectId({projectId: {}, canOverwrite: true}), null, 'オブジェクト');
  t.equal(getOverwritableProjectId({canOverwrite: true}), null, 'id なし');
  t.end();
});

test('getOverwritableProjectId: source が null / undefined なら null', t => {
  t.equal(getOverwritableProjectId(null), null);
  t.equal(getOverwritableProjectId(undefined), null);
  t.end();
});

test('getOverwritableProjectId: expectedProjectId との照合', t => {
  const source = {projectId: 'abc', canOverwrite: true};
  t.equal(getOverwritableProjectId(source, 'abc'), 'abc', '一致すれば id を返す');
  t.equal(getOverwritableProjectId(source, 'xyz'), null, '一致しなければ null');
  t.equal(
    getOverwritableProjectId({projectId: 'abc', canOverwrite: false}, 'abc'),
    null,
    '一致しても canOverwrite が false なら null'
  );
  t.end();
});
