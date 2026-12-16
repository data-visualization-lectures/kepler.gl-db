// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

/* eslint-disable max-statements */
import test from 'tape';
import {generateHashIdFromString} from '@kepler.gl/utils';
import {processFileData, readFileInBatches, csvWithNull, isTopoJson} from '@kepler.gl/processors';
import {dataWithNulls, testFields, parsedDataWithNulls} from 'test/fixtures/test-csv-data';
import geojsonString, {
  featureString,
  processedFeature,
  processedFeatureRows,
  processedFeatureFields,
  processedFields as geojsonFields,
  processedRows as geojsonRows
} from 'test/fixtures/geojson-style';
import rowDataString, {parsedFields, parsedRows} from 'test/fixtures/row-object';
import {
  savedStateV1InteractionCoordinate as keplerglMap,
  parsedFields as parsedKeplerMapFields
} from 'test/fixtures/state-saved-v1-7';

import {cmpField} from '../helpers/comparison-utils';

// Install polyfills required for loaders.gl
import {installFilePolyfills} from '@loaders.gl/polyfills';
installFilePolyfills();

test('#file-handler -> readFileInBatches.csv -> processFileData', async t => {
  const csvFile = new File([dataWithNulls], 'text-data.csv', {type: 'text/csv'});

  let gen = null;
  try {
    gen = await readFileInBatches({file: csvFile, fileList: []});
  } catch (e) {
    t.equal(true, false, 'Should read file correctly');
    t.end();
    return;
  }

  // metadata batch
  const batch1 = await gen.next();

  const expected1 = {
    value: {
      batchType: 'metadata',
      metadata: {_loader: {}, _context: {}},
      data: [],
      bytesUsed: 0,
      progress: {rowCount: 0, rowCountInBatch: 0, percent: 0},
      fileName: 'text-data.csv',
      shape: 'metadata'
    },
    done: false
  };
  t.deepEqual(
    Object.keys(batch1.value).sort(),
    Object.keys(expected1.value).sort(),
    'value should have same keys'
  );

  t.equal(batch1.value.batchType, expected1.value.batchType, 'batch1.batchType should be the same');
  t.equal(batch1.value.shape, expected1.value.shape, 'batch1.shape should be the same');
  t.equal(batch1.value.fileName, expected1.value.fileName, 'batch1.fileName should be the same');
  t.deepEqual(batch1.value.data, expected1.value.data, 'batch1.data should be the same');
  t.deepEqual(
    batch1.value.progress,
    expected1.value.progress,
    'batch1.progress should be the same'
  );

  // data batch
  const batch2 = await gen.next();

  const expected2 = {
    value: {
      batchType: 'metadata',
      bytesUsed: undefined,
      count: 0,
      cursor: 0,
      data: csvWithNull,
      fileName: 'text-data.csv',
      headers: [
        'gps_data.utc_timestamp',
        'gps_data.lat',
        'gps_data.lng',
        'gps_data.types',
        'epoch',
        'has_result',
        'uid',
        'time',
        'begintrip_ts_utc',
        'begintrip_ts_local',
        'date'
      ],
      length: 13,
      progress: {rowCount: 13, rowCountInBatch: 13},
      schema: {},
      shape: 'object-row-table'
    },
    done: false
  };

  t.deepEqual(
    Object.keys(batch2.value).sort(),
    Object.keys(expected2.value).sort(),
    'value should have same keys'
  );

  t.equal(batch2.value.fileName, expected2.value.fileName, 'batch2.fileName should be the same');
  // t.deepEqual(batch2.value.data, expected2.value.data, 'batch2.data should be the same');
  t.deepEqual(batch2.value.headers, expected2.value.headers, 'batch2.headers should be the same');
  t.deepEqual(
    batch2.value.progress,
    expected2.value.progress,
    'batch2.progress should be the same'
  );

  const batch3 = await gen.next();
  const expected3 = {value: undefined, done: true};
  t.deepEqual(batch3, expected3, 'batch3 should be the final batch');

  // go on to run processFileData
  const processed = await processFileData({content: batch2.value, fileCache: []});
  const expectedInfo = {
    id: generateHashIdFromString('text-data.csv'),
    label: 'text-data.csv',
    format: 'row'
  };

  t.equal(processed.length, 1, 'processFileData should return 1 result');
  t.ok(processed[0].info, 'processFileData should have info');
  t.ok(processed[0].data, 'processFileData should have data');
  t.deepEqual(processed[0].info, expectedInfo, 'info should be correct');

  const {fields, rows} = processed[0].data;

  fields.forEach((f, i) =>
    cmpField(t, testFields[i], f, `should process correct field ${testFields[i].name}`)
  );

  rows.forEach((r, i) => {
    t.deepEqual(r, parsedDataWithNulls[i], `should process row ${i} correctly`);
  });

  t.end();
});

test('#file-handler -> readFileInBatches.GeoJSON FeatureCollection -> processFileData', async t => {
  const geojsonFile = new File([geojsonString], 'text-data-1.geojson', {type: ''});

  let gen = null;
  try {
    gen = await readFileInBatches({file: geojsonFile, fileList: []});
  } catch (e) {
    t.equal(true, false, 'Should read file correctly');
    t.end();
    return;
  }

  // metadata batch
  const batch1 = await gen.next();

  const expected1 = {
    value: {
      batchType: 'metadata',
      metadata: {_loader: {}, _context: {}},
      data: [],
      bytesUsed: 0,
      progress: {rowCount: 0, rowCountInBatch: 0, percent: 0},
      fileName: 'text-data-1.geojson',
      shape: 'metadata'
    },
    done: false
  };

  t.deepEqual(
    Object.keys(batch1.value).sort(),
    Object.keys(expected1.value).sort(),
    'value should have same keys'
  );

  t.equal(batch1.value.batchType, expected1.value.batchType, 'batch1.batchType should be the same');
  t.equal(batch1.value.shape, expected1.value.shape, 'batch1.shape should be the same');
  t.equal(batch1.value.fileName, expected1.value.fileName, 'batch1.fileName should be the same');
  t.deepEqual(batch1.value.data, expected1.value.data, 'batch1.data should be the same');
  t.deepEqual(
    batch1.value.progress,
    expected1.value.progress,
    'batch1.progress should be the same'
  );

  // partial result batch
  const batch2 = await gen.next();

  const expected2 = {
    value: {
      shape: 'object-row-table',
      batchType: 'partial-result',
      container: {type: 'FeatureCollection', features: []},
      data: [],
      length: 0,
      bytesUsed: 0,
      jsonpath: '$.features',
      progress: {rowCount: 0, rowCountInBatch: 0, percent: 0},
      fileName: 'text-data-1.geojson'
    },
    done: false
  };
  t.deepEqual(batch2, expected2, 'batch2 should be partial-result');
  // data batch
  const batch3 = await gen.next();
  const expected3 = {
    value: {
      data: [], // 13 features
      schema: null,
      length: 26,
      cursor: 0,
      count: 0,
      bytesUsed: 4890,
      jsonpath: '$.features',
      progress: {rowCount: 26, rowCountInBatch: 26, percent: 1},
      fileName: 'text-data-1.geojson'
    },
    done: false
  };

  t.equal(batch3.value.data.length, 26, 'batch3 should data length 26');
  t.equal(batch3.value.jsonpath, expected3.value.jsonpath, 'batch3 should have jsonpath');
  t.deepEqual(batch3.value.progress, expected3.value.progress, 'batch3 should have progress');
  t.equal(batch3.value.fileName, expected3.value.fileName, 'batch3 should have fileName');
  t.equal(batch3.value.length, expected3.value.length, 'batch3 should have length');

  const batch4 = await gen.next();
  const expected4 = {
    value: {
      batchType: 'final-result',
      container: {type: 'FeatureCollection', features: []},
      jsonpath: '$.features',
      data: {type: 'FeatureCollection', features: []}, // feature should be length 26
      schema: null,
      progress: {rowCount: 26, rowCountInBatch: 0},
      fileName: 'text-data-1.geojson'
    },
    done: false
  };
  t.equal(
    batch4.value.data.type,
    'FeatureCollection',
    'batch4 should data be a geojson feature collection'
  );
  t.deepEqual(batch4.value.progress, expected4.value.progress, 'batch4 should have progress');
  t.equal(batch4.value.fileName, expected4.value.fileName, 'batch4 should have fileName');
  t.equal(batch4.value.data.features.length, 26, 'batch4 return 26 features');

  const batch5 = await gen.next();
  t.deepEqual(batch5, {value: undefined, done: true}, 'batch5 should be done');

  // process geojson data received
  const processed = await processFileData({content: batch4.value, fileCache: []});
  const expectedInfo = {
    id: generateHashIdFromString('text-data-1.geojson'),
    label: 'text-data-1.geojson',
    format: 'geojson'
  };

  t.equal(processed.length, 1, 'processFileData should return 1 result');
  t.ok(processed[0].info, 'processFileData should have info');
  t.ok(processed[0].data, 'processFileData should have data');
  t.deepEqual(processed[0].info, expectedInfo, 'info should be correct');
  const {fields, rows} = processed[0].data;
  fields.forEach((f, i) =>
    cmpField(
      t,
      geojsonFields[i],
      f,
      `should process correct geojson field ${geojsonFields[i].name}`
    )
  );
  rows.forEach((r, i) => {
    t.deepEqual(r, geojsonRows[i], `should process geojson row ${i} correctly`);
  });

  t.end();
});

test('#file-handler -> readFileInBatches.GeoJSON Single Feature -> processFileData', async t => {
  const geojsonFile = new File([featureString], 'text-data-1.geojson', {type: ''});
  let gen = null;
  try {
    gen = await readFileInBatches({file: geojsonFile, fileList: []});
  } catch (e) {
    t.equal(true, false, 'Should read file correctly');
    t.end();
    return;
  }

  // metadata batch
  const batch1 = await gen.next();

  const expected1 = {
    value: {
      batchType: 'metadata',
      metadata: {_loader: {}, _context: {}},
      data: [],
      bytesUsed: 0,
      progress: {rowCount: 0, rowCountInBatch: 0, percent: 0},
      fileName: 'text-data-1.geojson',
      shape: 'metadata'
    },
    done: false
  };

  t.deepEqual(
    Object.keys(batch1.value).sort(),
    Object.keys(expected1.value).sort(),
    'value should have same keys'
  );

  t.equal(batch1.value.batchType, expected1.value.batchType, 'batch1.batchType should be the same');
  t.equal(batch1.value.shape, expected1.value.shape, 'batch1.shape should be the same');
  t.equal(batch1.value.fileName, expected1.value.fileName, 'batch1.fileName should be the same');
  t.deepEqual(batch1.value.data, expected1.value.data, 'batch1.data should be the same');
  t.deepEqual(
    batch1.value.progress,
    expected1.value.progress,
    'batch1.progress should be the same'
  );

  // final result batch
  const batch2 = await gen.next();
  const expected2 = {
    value: {
      batchType: 'final-result',
      container: processedFeature,
      jsonpath: null,
      data: processedFeature,
      schema: null,
      progress: {rowCount: 0, rowCountInBatch: 0},
      fileName: 'text-data-1.geojson'
    },
    done: false
  };

  t.deepEqual(
    batch2.value.batchType,
    expected2.value.batchType,
    'batch2 batchType should be a final-result'
  );
  t.deepEqual(
    batch2.value.data,
    expected2.value.data,
    'batch2 data should be a single geojson feature'
  );
  t.deepEqual(
    batch2.value.container,
    expected2.value.container,
    'batch2 container should be a single geojson feature'
  );
  t.equal(batch2.value.jsonpath, expected2.value.jsonpath, 'batch2 jsonpath should be null');
  t.deepEqual(batch2.value.progress, expected2.value.progress, 'batch2 progress should be correct');

  const batch3 = await gen.next();
  t.deepEqual(batch3, {value: undefined, done: true}, 'batch3 should be done');

  // process geojson data received
  const processed = await processFileData({content: batch2.value, fileCache: []});
  const expectedInfo = {
    id: generateHashIdFromString('text-data-1.geojson'),
    label: 'text-data-1.geojson',
    format: 'geojson'
  };

  t.equal(processed.length, 1, 'processFileData should return 1 result');
  t.ok(processed[0].info, 'processFileData should have info');
  t.ok(processed[0].data, 'processFileData should have data');
  t.deepEqual(processed[0].info, expectedInfo, 'info should be correct');
  const {fields, rows} = processed[0].data;

  fields.forEach((f, i) =>
    cmpField(
      t,
      processedFeatureFields[i],
      f,
      `should process correct geojson field ${processedFeatureFields[i].name}`
    )
  );
  rows.forEach((r, i) => {
    t.deepEqual(r, processedFeatureRows[i], `should process geojson row ${i} correctly`);
  });

  t.end();
});

test('#file-handler -> readFileInBatches.row -> processFileData', async t => {
  const fileName = 'row-data.json';
  const rowFile = new File([rowDataString], fileName, {type: ''});

  let gen = null;
  try {
    gen = await readFileInBatches({file: rowFile, fileList: []});
  } catch (e) {
    t.equal(true, false, 'Should read file correctly');
    t.end();
    return;
  }

  // metadata batch
  const batch1 = await gen.next();

  const expected1 = {
    value: {
      batchType: 'metadata',
      metadata: {_loader: {}, _context: {}},
      data: [],
      bytesUsed: 0,
      progress: {rowCount: 0, rowCountInBatch: 0, percent: 0},
      fileName,
      shape: 'metadata'
    },
    done: false
  };
  t.deepEqual(
    Object.keys(batch1.value).sort(),
    Object.keys(expected1.value).sort(),
    'value should have same keys'
  );

  t.equal(batch1.value.batchType, expected1.value.batchType, 'batch1.batchType should be the same');
  t.equal(batch1.value.shape, expected1.value.shape, 'batch1.shape should be the same');
  t.equal(batch1.value.fileName, expected1.value.fileName, 'batch1.fileName should be the same');
  t.deepEqual(batch1.value.data, expected1.value.data, 'batch1.data should be the same');
  t.deepEqual(
    batch1.value.progress,
    expected1.value.progress,
    'batch1.progress should be the same'
  );

  const batch2 = await gen.next();
  const expected2 = {
    value: {
      batchType: 'partial-result',
      container: {}, // do not test
      data: [],
      bytesUsed: 0,
      schema: null,
      jsonpath: '$',
      progress: {rowCount: 0, rowCountInBatch: 0, percent: 0},
      fileName
    },
    done: false
  };
  t.deepEqual(batch2.value.batchType, expected2.value.batchType, 'batch2 should be partial-result');
  t.deepEqual(batch2.value.jsonpath, expected2.value.jsonpath, 'batch2 should be partial-result');
  t.deepEqual(batch2.value.progress, expected2.value.progress, 'batch2 progress should be correct');

  const batch3 = await gen.next();
  const expected3 = {
    value: {
      data: [],
      schema: null,
      length: 8,
      cursor: 0,
      count: 0,
      bytesUsed: 4552,
      jsonpath: '$',
      progress: {rowCount: 8, rowCountInBatch: 8, percent: 1},
      fileName
    },
    done: false
  };
  t.equal(batch3.value.data.length, 8, 'batch3 should data length 26');
  t.deepEqual(batch3.value.progress, expected3.value.progress, 'batch3 should have progress');
  t.equal(batch3.value.fileName, expected3.value.fileName, 'batch3 should have fileName');
  t.equal(batch3.value.length, expected3.value.length, 'batch3 should have length');

  const batch4 = await gen.next();
  const expected4 = {
    value: {
      batchType: 'final-result',
      container: {}, // do not test
      jsonpath: '$',
      data: [], // do not test
      schema: null,
      progress: {rowCount: 8, rowCountInBatch: 0},
      fileName
    },
    done: false
  };

  t.deepEqual(batch4.value.progress, expected4.value.progress, 'batch4 should have progress');
  t.equal(batch4.value.fileName, expected4.value.fileName, 'batch4 should have fileName');
  t.equal(batch4.value.data.length, 8, 'batch4 return 8 rows');

  const batch5 = await gen.next();
  t.deepEqual(batch5, {value: undefined, done: true}, 'batch5 should be done');

  const processed = await processFileData({content: batch4.value, fileCache: []});
  const expectedFileCache = [
    {
      data: {
        fields: parsedFields,
        rows: parsedRows
      },
      info: {id: generateHashIdFromString(fileName), label: fileName, format: 'row'}
    }
  ];
  t.equal(processed.length, 1, 'processFileData should return 1 result');
  t.ok(processed[0].info, 'processFileData should have info');
  t.ok(processed[0].data, 'processFileData should have data');
  t.deepEqual(processed[0].info, expectedFileCache[0].info, 'info should be correct');

  const {fields, rows} = processed[0].data;
  fields.forEach((f, i) =>
    cmpField(
      t,
      expectedFileCache[0].data.fields[i],
      f,
      `should process correct row object field ${parsedFields[i].name}`
    )
  );
  rows.forEach((r, i) => {
    t.deepEqual(r, expectedFileCache[0].data.rows[i], `should process row ${i} correctly`);
  });

  t.end();
});

test('#file-handler -> readFileInBatches.keplerMap -> processFileData', async t => {
  const fileName = 'keplergl.json';
  const keplerGlMap = new File([JSON.stringify(keplerglMap)], fileName, {type: ''});

  let gen = null;
  try {
    gen = await readFileInBatches({file: keplerGlMap, fileList: []});
  } catch (e) {
    t.equal(true, false, 'Should read file correctly');
    t.end();
    return;
  }

  // metadata batch
  const batch1 = await gen.next();

  const expected1 = {
    value: {
      batchType: 'metadata',
      metadata: {_loader: {}, _context: {}},
      data: [],
      bytesUsed: 0,
      progress: {rowCount: 0, rowCountInBatch: 0, percent: 0},
      fileName,
      shape: 'metadata'
    },
    done: false
  };
  t.deepEqual(
    Object.keys(batch1.value).sort(),
    Object.keys(expected1.value).sort(),
    'value should have same keys'
  );

  t.equal(batch1.value.batchType, expected1.value.batchType, 'batch1.batchType should be the same');
  t.equal(batch1.value.shape, expected1.value.shape, 'batch1.shape should be the same');
  t.equal(batch1.value.fileName, expected1.value.fileName, 'batch1.fileName should be the same');
  t.deepEqual(batch1.value.data, expected1.value.data, 'batch1.data should be the same');
  t.deepEqual(
    batch1.value.progress,
    expected1.value.progress,
    'batch1.progress should be the same'
  );

  const batch2 = await gen.next();
  const expected2 = {
    value: {
      batchType: 'partial-result',
      container: {}, // do not test
      data: [],
      bytesUsed: 0,
      jsonpath: '$.datasets',
      progress: {rowCount: 0, rowCountInBatch: 0, percent: 0},
      fileName
    },
    done: false
  };
  t.deepEqual(batch2.value.batchType, expected2.value.batchType, 'batch2 should be partial-result');
  t.deepEqual(batch2.value.jsonpath, expected2.value.jsonpath, 'batch2 jsonapth should be correct');
  t.deepEqual(batch2.value.schema, expected2.value.schema, 'batch2 schema should be correct');
  t.deepEqual(batch2.value.progress, expected2.value.progress, 'batch2 progress should be correct');

  const batch3 = await gen.next();
  const expected3 = {
    value: {
      data: [],
      length: 1,
      cursor: 0,
      count: 0,
      bytesUsed: 4552,
      jsonpath: '$.datasets',
      progress: {rowCount: 1, rowCountInBatch: 1, percent: 1},
      fileName
    },
    done: false
  };
  t.equal(batch3.value.data.length, 1, 'batch3 should data length 1');
  t.deepEqual(batch3.value.progress, expected3.value.progress, 'batch3 should have progress');
  t.equal(batch3.value.fileName, expected3.value.fileName, 'batch3 should have fileName');
  t.equal(batch3.value.length, expected3.value.length, 'batch3 should have length');

  const batch4 = await gen.next();
  const expected4 = {
    value: {
      batchType: 'final-result',
      container: {}, // do not test
      jsonpath: '$.datasets',
      data: [], // do not test
      progress: {rowCount: 1, rowCountInBatch: 0},
      fileName
    },
    done: false
  };

  t.deepEqual(batch4.value.progress, expected4.value.progress, 'batch4 should have progress');
  t.deepEqual(batch4.value.batchType, expected4.value.batchType, 'batch4 should have batchType');
  t.equal(batch4.value.fileName, expected4.value.fileName, 'batch4 should have fileName');
  t.deepEqual(batch4.value.data, keplerglMap, 'batch4 should return saved kepler.gl map json');

  const batch5 = await gen.next();
  t.deepEqual(batch5, {value: undefined, done: true}, 'batch5 should be done');

  // process file
  const processed = await processFileData({content: batch4.value, fileCache: []});
  const expectedInfo = {
    id: generateHashIdFromString(fileName),
    label: fileName,
    format: 'keplergl'
  };

  const expectedFileCache = [
    {
      data: {
        datasets: [
          {
            data: {
              fields: parsedKeplerMapFields,
              rows: keplerglMap.datasets[0].data.allData
            },
            info: {id: 'a5ybmwl2d', label: 'geojson_as_string_small.csv', color: [53, 92, 125]}
          }
        ],
        config: keplerglMap.config
      },
      info: expectedInfo
    }
  ];

  t.equal(processed.length, 1, 'processFileData should return 1 result');
  t.ok(processed[0].info, 'processFileData should have info');
  t.ok(processed[0].data, 'processFileData should have data');
  t.deepEqual(processed[0].info, expectedInfo, 'info should be correct');

  t.deepEqual(
    Object.keys(processed[0].data),
    ['datasets', 'config'],
    'processFileData of keplergl json should have datasets and config'
  );
  t.deepEqual(
    Object.keys(processed[0].data.datasets[0].data),
    ['fields', 'rows'],
    'dataset should have fields and rows'
  );

  t.deepEqual(
    processed[0].data.datasets[0].data.rows,
    expectedFileCache[0].data.datasets[0].data.rows,
    'should load datasets rows'
  );

  t.deepEqual(
    processed[0].data.datasets[0].data.fields,
    expectedFileCache[0].data.datasets[0].data.fields,
    'should load and analyze datasets'
  );

  t.deepEqual(
    processed[0].data.datasets[0].info,
    expectedFileCache[0].data.datasets[0].info,
    'should load correct file info'
  );
  t.deepEqual(
    Object.keys(processed[0].data.config),
    ['visState', 'mapStyle', 'mapState'],
    'should prepare parsed config'
  );

  t.end();
});

const SHIFT_JIS_CSV_BYTES = Uint8Array.from([
  110, 97, 109, 101, 44, 108, 97, 116, 44, 108, 110, 103, 10, 147, 140, 139, 158, 137, 119, 44, 51,
  53, 46, 54, 56, 49, 50, 51, 54, 44, 49, 51, 57, 46, 55, 54, 55, 49, 50, 53, 10, 145, 229, 141, 227,
  137, 119, 44, 51, 52, 46, 55, 48, 50, 52, 56, 53, 44, 49, 51, 53, 46, 52, 57, 53, 57, 53, 49, 10
]);

const SHIFT_JIS_GEOJSON_BYTES = Uint8Array.from([
  123, 34, 116, 121, 112, 101, 34, 58, 34, 70, 101, 97, 116, 117, 114, 101, 67, 111, 108, 108, 101,
  99, 116, 105, 111, 110, 34, 44, 34, 102, 101, 97, 116, 117, 114, 101, 115, 34, 58, 91, 123, 34,
  116, 121, 112, 101, 34, 58, 34, 70, 101, 97, 116, 117, 114, 101, 34, 44, 34, 112, 114, 111, 112,
  101, 114, 116, 105, 101, 115, 34, 58, 123, 34, 110, 97, 109, 101, 34, 58, 34, 147, 140, 139, 158,
  137, 119, 34, 125, 44, 34, 103, 101, 111, 109, 101, 116, 114, 121, 34, 58, 123, 34, 116, 121, 112,
  101, 34, 58, 34, 80, 111, 110, 116, 34, 44, 34, 99, 111, 111, 114, 100, 105, 110, 97, 116, 101,
  115, 34, 58, 91, 49, 51, 57, 46, 55, 54, 55, 49, 50, 53, 44, 51, 53, 46, 54, 56, 49, 50, 51, 54,
  93, 125, 125, 93, 125
]);

const UTF8_JAPANESE_CSV =
  'name,lat,lng\n東京駅,35.681236,139.767125\n大阪駅,34.702485,135.495951\n';

async function collectLastBatch(file) {
  const gen = await readFileInBatches({file, fileList: []});
  let last = null;
  let batch = await gen.next();
  while (!batch.done) {
    last = batch.value;
    batch = await gen.next();
  }
  return last;
}

test('#file-handler -> Shift JIS CSV decodes to UTF-8 rows', async t => {
  const file = new File([SHIFT_JIS_CSV_BYTES], 'tokyo-sjis.csv', {type: 'text/csv'});
  const content = await collectLastBatch(file);
  const processed = await processFileData({content, fileCache: []});
  const {fields, rows} = processed[0].data;
  const nameIndex = fields.findIndex(field => field.name === 'name');

  t.ok(nameIndex >= 0, 'should keep the name column');
  t.equal(rows.length, 2, 'should load two rows');
  t.equal(rows[0][nameIndex], '東京駅', 'first row should be 東京駅');
  t.equal(rows[1][nameIndex], '大阪駅', 'second row should be 大阪駅');
  t.end();
});

test('#file-handler -> Shift JIS GeoJSON decodes to UTF-8 properties', async t => {
  const file = new File([SHIFT_JIS_GEOJSON_BYTES], 'tokyo-sjis.geojson', {type: ''});
  const content = await collectLastBatch(file);
  const processed = await processFileData({content, fileCache: []});
  const {fields, rows} = processed[0].data;
  const nameIndex = fields.findIndex(field => field.name === 'name');

  t.ok(nameIndex >= 0, 'should keep the name property');
  t.equal(rows[0][nameIndex], '東京駅', 'GeoJSON name should be 東京駅');
  t.end();
});

test('#file-handler -> UTF-8 Japanese CSV still loads as UTF-8', async t => {
  const file = new File([UTF8_JAPANESE_CSV], 'tokyo-utf8.csv', {type: 'text/csv'});
  const content = await collectLastBatch(file);
  const processed = await processFileData({content, fileCache: []});
  const {fields, rows} = processed[0].data;
  const nameIndex = fields.findIndex(field => field.name === 'name');

  t.equal(rows[0][nameIndex], '東京駅', 'UTF-8 CSV should still load 東京駅');
  t.equal(rows[1][nameIndex], '大阪駅', 'UTF-8 CSV should still load 大阪駅');
  t.end();
});

// Two squares sharing one edge (arc 0), stored as two TopoJSON objects
const TOPOJSON_MULTI_OBJECTS = JSON.stringify({
  type: 'Topology',
  objects: {
    prefectures: {
      type: 'GeometryCollection',
      geometries: [{type: 'Polygon', arcs: [[0, 1]], properties: {name: 'West', population: 100}}]
    },
    cities: {
      type: 'GeometryCollection',
      geometries: [
        {type: 'Polygon', arcs: [[-1, 2]], properties: {city: 'East'}},
        {type: 'Point', coordinates: [139.7, 35.6], properties: {city: 'Tokyo'}}
      ]
    },
    empty: {type: 'GeometryCollection', geometries: []}
  },
  arcs: [
    [
      [139.0, 35.0],
      [139.0, 36.0]
    ],
    [
      [139.0, 36.0],
      [138.0, 36.0],
      [138.0, 35.0],
      [139.0, 35.0]
    ],
    [
      [139.0, 35.0],
      [140.0, 35.0],
      [140.0, 36.0],
      [139.0, 36.0]
    ]
  ]
});

const TOPOJSON_SINGLE_OBJECT = JSON.stringify({
  type: 'Topology',
  objects: {
    regions: {
      type: 'GeometryCollection',
      geometries: [{type: 'Polygon', arcs: [[0, 1]], properties: {name: 'West'}}]
    }
  },
  arcs: JSON.parse(TOPOJSON_MULTI_OBJECTS).arcs.slice(0, 2)
});

test('#file-handler -> isTopoJson', t => {
  t.equal(isTopoJson(JSON.parse(TOPOJSON_SINGLE_OBJECT)), true, 'should detect a Topology');
  t.equal(
    isTopoJson({type: 'FeatureCollection', features: []}),
    false,
    'should not detect GeoJSON as TopoJSON'
  );
  t.equal(isTopoJson({type: 'Topology', objects: {}}), false, 'should require arcs');
  t.equal(isTopoJson(TOPOJSON_SINGLE_OBJECT), false, 'should not detect a json string');
  t.end();
});

test('#file-handler -> readFileInBatches.TopoJSON single object -> processFileData', async t => {
  const file = new File([TOPOJSON_SINGLE_OBJECT], 'regions.topojson', {type: ''});
  const content = await collectLastBatch(file);
  t.equal(content.data.type, 'Topology', 'should read the whole Topology object');

  const processed = await processFileData({content, fileCache: []});
  t.equal(processed.length, 1, 'should create 1 dataset');
  t.deepEqual(
    processed[0].info,
    {
      id: generateHashIdFromString('regions.topojson'),
      label: 'regions.topojson',
      format: 'geojson'
    },
    'info should use the file name'
  );

  const {fields, rows} = processed[0].data;
  const geojsonIndex = fields.findIndex(f => f.name === '_geojson');
  const nameIndex = fields.findIndex(f => f.name === 'name');
  t.equal(rows.length, 1, 'should have 1 row');
  t.equal(rows[0][nameIndex], 'West', 'should keep properties as columns');
  t.deepEqual(
    rows[0][geojsonIndex].geometry,
    {
      type: 'Polygon',
      coordinates: [
        [
          [139.0, 35.0],
          [139.0, 36.0],
          [138.0, 36.0],
          [138.0, 35.0],
          [139.0, 35.0]
        ]
      ]
    },
    'should convert arcs to GeoJSON coordinates'
  );
  t.end();
});

test('#file-handler -> readFileInBatches.TopoJSON multiple objects -> processFileData', async t => {
  const file = new File([TOPOJSON_MULTI_OBJECTS], 'japan.json', {type: ''});
  const content = await collectLastBatch(file);
  const processed = await processFileData({content, fileCache: []});

  t.equal(processed.length, 2, 'should create 1 dataset per non-empty object');
  t.deepEqual(
    processed.map(p => p.info),
    [
      {
        id: generateHashIdFromString('japan.json-prefectures'),
        label: 'japan.json (prefectures)',
        format: 'geojson'
      },
      {
        id: generateHashIdFromString('japan.json-cities'),
        label: 'japan.json (cities)',
        format: 'geojson'
      }
    ],
    'should label each dataset with the object name'
  );
  t.notEqual(processed[0].info.id, processed[1].info.id, 'dataset ids should be unique');

  const [prefectures, cities] = processed.map(p => p.data);
  t.equal(prefectures.rows.length, 1, 'prefectures should have 1 row');
  t.equal(cities.rows.length, 2, 'cities should have 2 rows');
  t.ok(
    prefectures.fields.some(f => f.name === 'population'),
    'prefectures should have its own columns'
  );
  t.notOk(
    cities.fields.some(f => f.name === 'population'),
    'cities should not have prefecture columns'
  );

  const cityGeojson = cities.fields.findIndex(f => f.name === '_geojson');
  t.deepEqual(
    cities.rows[0][cityGeojson].geometry.coordinates[0][0],
    [139.0, 36.0],
    'reversed arc should be decoded in reverse order'
  );
  t.deepEqual(
    cities.rows[1][cityGeojson].geometry,
    {type: 'Point', coordinates: [139.7, 35.6]},
    'should keep point geometries'
  );

  const fileCache = [{data: {}, info: {id: 'a', label: 'a.csv', format: 'row'}}];
  const appended = await processFileData({content, fileCache});
  t.equal(appended.length, 3, 'should append to the existing file cache');
  t.end();
});

test('#file-handler -> processFileData TopoJSON without features', async t => {
  const content = {
    fileName: 'empty.topojson',
    data: {
      type: 'Topology',
      objects: {empty: {type: 'GeometryCollection', geometries: []}},
      arcs: []
    }
  };
  try {
    await processFileData({content, fileCache: []});
    t.fail('should throw');
  } catch (e) {
    t.ok(e.message.includes('TopoJSON contains no features'), 'should throw a clear error');
  }
  t.end();
});

test('#file-handler -> processFileData invalid TopoJSON arcs', async t => {
  const content = {
    fileName: 'broken.topojson',
    data: {
      type: 'Topology',
      objects: {broken: {type: 'GeometryCollection', geometries: [{type: 'Polygon', arcs: [[5]]}]}},
      arcs: []
    }
  };
  try {
    await processFileData({content, fileCache: []});
    t.fail('should throw');
  } catch (e) {
    t.ok(e.message.startsWith('Can not process uploaded file'), 'should wrap conversion errors');
  }
  t.end();
});
