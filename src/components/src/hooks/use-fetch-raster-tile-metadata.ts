// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import {fetch} from 'global';
import {useEffect, useState} from 'react';

import {PMTilesSource, PMTilesMetadata} from '@loaders.gl/pmtiles';

import {VectorTileMetadata} from '@kepler.gl/table';
import {JsonObjectOrArray, StacTypes} from '@kepler.gl/types';
import {RasterTileType} from '@kepler.gl/constants';

type RasterMetadataResponse = VectorTileMetadata | StacTypes.CompleteSTACObject | null;

export type FetchJsonProps = {
  url: string | null;
  rasterTileType: RasterTileType;
  options?: JsonObjectOrArray;
  process: (
    json: PMTilesMetadata | JsonObjectOrArray,
    options: {metadataUrl: string; rasterTileType: RasterTileType}
  ) => RasterMetadataResponse | Error;
};

export type UseFetchJsonReturn = {
  data: RasterMetadataResponse;
  loading: boolean;
  error: Error | null;
};

export default function useFetchJson({
  url,
  rasterTileType,
  options,
  process
}: FetchJsonProps): UseFetchJsonReturn {
  const [error, setError] = useState<Error | null>(null);
  const [data, setData] = useState<RasterMetadataResponse>(null);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    // ignore results of requests that were superseded by a newer url
    let cancelled = false;
    const getAndProcessMetadata = async () => {
      setError(null);
      setData(null);
      if (url) {
        setLoading(true);

        try {
          let rawMetadata: PMTilesMetadata | JsonObjectOrArray | null = null;
          if (rasterTileType === RasterTileType.PMTILES) {
            const tileSource = PMTilesSource.createDataSource(url, {});
            rawMetadata = await tileSource.metadata;
          } else {
            const response = await fetch(url, options);
            if (!response.ok) {
              throw new Error(`Failed Fetch ${url}`);
            }
            rawMetadata = await response.json();
          }

          if (cancelled) {
            return;
          }

          if (!rawMetadata) {
            throw new Error('Failed to fetch metadata');
          }

          const processedMetadata = process(rawMetadata, {rasterTileType, metadataUrl: url});
          if (processedMetadata instanceof Error) {
            setError(processedMetadata);
          } else {
            setError(null);
            setData(processedMetadata);
          }
        } catch (metadataError) {
          if (cancelled) {
            return;
          }
          setError(metadataError as Error);
        }
        setLoading(false);
      } else {
        // a request superseded by an empty url doesn't reset the loading state itself
        setLoading(false);
      }
    };

    getAndProcessMetadata();

    return () => {
      cancelled = true;
    };
  }, [url, rasterTileType, options, process]);

  return {data, loading, error};
}
