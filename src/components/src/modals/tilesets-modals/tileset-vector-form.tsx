// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import React, {useCallback, useEffect, useState, useMemo, useRef} from 'react';
import {useIntl} from 'react-intl';
import styled from 'styled-components';

import {isPMTilesUrl} from '@kepler.gl/common-utils';
import {FormattedMessage} from '@kepler.gl/localization';
import {
  DatasetType,
  PMTilesType,
  RemoteTileFormat,
  TilesetPreset,
  VectorTileDatasetMetadata,
  REMOTE_TILE
} from '@kepler.gl/constants';
import {TileJSON} from '@loaders.gl/mvt';
import {PMTilesMetadata} from '@loaders.gl/pmtiles';
import {getMetaUrl, parseVectorMetadata, VectorTileMetadata} from '@kepler.gl/table';
import {Merge} from '@kepler.gl/types';
import {getApplicationConfig} from '@kepler.gl/utils';

import {default as useFetchVectorTileMetadata} from '../../hooks/use-fetch-vector-tile-metadata';
import {DatasetCreationAttributes, MetaResponse} from './common';
import {InputLight} from '../../common';
import TilesetPresetSelect from './tileset-preset-select';

const TilesetInputContainer = styled.div`
  display: grid;
  grid-template-rows: repeat(3, auto);
  row-gap: 18px;
  font-size: 12px;
`;

const TilesetInputDescription = styled.div`
  text-align: center;
  color: ${props => props.theme.AZURE200};
  font-size: 11px;
`;

export type VectorTilesetFormData = {
  name: string;
  dataUrl: string;
  metadataUrl?: string;
  /** Zoom levels served by the tile server, for tilesets without metadata */
  minZoom?: number;
  maxZoom?: number;
};

export type VectorTileDatasetCreationAttributes = Merge<
  DatasetCreationAttributes,
  {
    metadata: VectorTileDatasetMetadata;
  }
>;

export function getDatasetAttributesFromVectorTile({
  name,
  dataUrl,
  metadataUrl,
  minZoom,
  maxZoom
}: VectorTilesetFormData): VectorTileDatasetCreationAttributes {
  return {
    name,
    type: DatasetType.VECTOR_TILE,
    metadata: {
      type: REMOTE_TILE,
      remoteTileFormat: isPMTilesUrl(dataUrl) ? RemoteTileFormat.PMTILES : RemoteTileFormat.MVT,
      tilesetDataUrl: dataUrl,
      tilesetMetadataUrl: metadataUrl,
      ...(minZoom !== undefined ? {minZoom} : {}),
      ...(maxZoom !== undefined ? {maxZoom} : {})
    }
  };
}

type TilesetVectorFormProps = {
  setResponse: (response: MetaResponse) => void;
};

const TilesetVectorForm: React.FC<TilesetVectorFormProps> = ({setResponse}) => {
  const intl = useIntl();
  const [tileName, setTileName] = useState<string>('');
  const [tileUrl, setTileUrl] = useState<string>('');
  const [metadataUrl, setMetadataUrl] = useState<string | null>('');
  // the failed response is kept so the message is translated when the error is shown
  const [initialFetchError, setInitialFetchError] = useState<{
    status: number;
    statusText: string;
  } | null>(null);
  const [preset, setPreset] = useState<TilesetPreset | null>(null);
  // a preset comes with its own name, don't replace it with the name from the metadata
  const keepTileNameRef = useRef<boolean>(false);
  // only the latest metadata url check may update the form
  const requestIdRef = useRef<number>(0);

  const onTileNameChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      event.preventDefault();
      setTileName(event.target.value);
    },
    [setTileName]
  );

  const onPresetSelect = useCallback((newPreset: TilesetPreset | null) => {
    setPreset(newPreset);
    keepTileNameRef.current = Boolean(newPreset);
    if (newPreset) {
      requestIdRef.current++;
      const usePMTiles = isPMTilesUrl(newPreset.url);
      setInitialFetchError(null);
      setTileName(newPreset.name);
      setTileUrl(newPreset.url);
      // Presets without metadata are added as is, their fields aren't available for styling
      setMetadataUrl(newPreset.metadataUrl ?? (usePMTiles ? newPreset.url : ''));
    }
  }, []);

  const onTileMetaUrlChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      event.preventDefault();
      setMetadataUrl(event.target.value);
    },
    [setMetadataUrl]
  );

  const onTileUrlChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      event.preventDefault();
      const newTileUrl = event.target.value;
      const requestId = ++requestIdRef.current;
      // name and metadata url taken from a preset don't describe a manually entered url
      const currentMetadataUrl = preset ? '' : metadataUrl;
      const currentTileName = preset ? '' : tileName;
      if (preset) {
        setPreset(null);
        setMetadataUrl('');
      }
      keepTileNameRef.current = false;
      setTileUrl(newTileUrl);
      if (!currentTileName) {
        setTileName(newTileUrl.split('/').pop() || newTileUrl);
      }

      const usePMTiles = isPMTilesUrl(newTileUrl);
      const potentialMetadataUrl = usePMTiles ? newTileUrl : getMetaUrl(newTileUrl);
      if (!currentMetadataUrl && potentialMetadataUrl) {
        // check if URL exists before setting it as the metadata URL
        // Note: The {method: HEAD} request often fails, likely due to individual storage settings.
        const resp = usePMTiles ? ({ok: true} as Response) : await fetch(potentialMetadataUrl);
        if (requestId !== requestIdRef.current) {
          return;
        }
        if (resp.ok) {
          setInitialFetchError(null);
          setMetadataUrl(potentialMetadataUrl);
        } else {
          setInitialFetchError({status: resp.status, statusText: resp.statusText});
        }
      } else {
        setInitialFetchError(null);
      }
    },
    [setTileUrl, tileName, setMetadataUrl, metadataUrl, preset]
  );

  const process = useMemo(() => {
    return (value: PMTilesMetadata | TileJSON) =>
      parseVectorMetadata(value, {tileUrl: metadataUrl});
  }, [metadataUrl]);

  const {
    data: metadata,
    loading,
    error: metaError
  } = useFetchVectorTileMetadata({
    metadataUrl,
    tilesetUrl: tileUrl,
    remoteTileFormat: isPMTilesUrl(metadataUrl) ? RemoteTileFormat.PMTILES : RemoteTileFormat.MVT,
    process
  });

  // reset initial fetch error if the metadata is available
  if (metadata && initialFetchError) {
    setInitialFetchError(null);
  }

  useEffect(() => {
    const fetchError = initialFetchError
      ? new Error(intl.formatMessage({id: 'tilesetSetup.metadataLoadingFailed'}, initialFetchError))
      : null;
    if (tileName && tileUrl) {
      if (metadata?.pmtilesType === PMTilesType.RASTER) {
        return setResponse({
          metadata,
          dataset: null,
          loading,
          error: new Error(intl.formatMessage({id: 'tilesetSetup.useRasterForm'}))
        });
      }

      const dataset = getDatasetAttributesFromVectorTile({
        name: tileName,
        dataUrl: tileUrl,
        metadataUrl: metadataUrl ?? undefined,
        minZoom: preset?.minZoom,
        maxZoom: preset?.maxZoom
      });
      setResponse({
        metadata,
        dataset,
        loading,
        error: metaError || fetchError
      });
    } else {
      setResponse({
        metadata,
        dataset: null,
        loading,
        error: metaError || fetchError
      });
    }
  }, [
    intl,
    setResponse,
    metadata,
    loading,
    metaError,
    initialFetchError,
    tileUrl,
    tileName,
    metadataUrl,
    preset
  ]);

  useEffect(() => {
    if (metadata) {
      const name = (metadata as VectorTileMetadata).name;
      if (name && !keepTileNameRef.current) {
        setTileName(name);
      }
    }
  }, [metadata]);

  return (
    <TilesetInputContainer>
      <TilesetPresetSelect
        presets={getApplicationConfig().tilesetPresets?.vectorTile}
        selectedPreset={preset}
        onSelect={onPresetSelect}
      />
      <div>
        <label htmlFor="tileset-name">
          <FormattedMessage id="tilesetSetup.name" />
        </label>
        <InputLight
          id="tileset-name"
          placeholder={intl.formatMessage({id: 'tilesetSetup.namePlaceholder'})}
          value={tileName}
          onChange={onTileNameChange}
        />
      </div>
      <div>
        <label htmlFor="tile-url">
          <FormattedMessage id="tilesetSetup.url" />
        </label>
        <InputLight
          id="tile-url"
          placeholder={intl.formatMessage({id: 'tilesetSetup.url'})}
          value={tileUrl}
          onChange={onTileUrlChange}
        />
        <TilesetInputDescription>
          <FormattedMessage
            id="tilesetSetup.vectorDescription"
            values={{x: '{x}', y: '{y}', z: '{z}'}}
          />
        </TilesetInputDescription>
      </div>
      <div>
        <label htmlFor="tile-metadata">
          <FormattedMessage id="tilesetSetup.metadataUrl" />
        </label>
        <InputLight
          id="tile-metadata"
          placeholder={intl.formatMessage({id: 'tilesetSetup.metadataPlaceholder'})}
          value={metadataUrl ?? undefined}
          onChange={onTileMetaUrlChange}
        />
        <TilesetInputDescription>
          <FormattedMessage id="tilesetSetup.metadataDescription" />
        </TilesetInputDescription>
      </div>
    </TilesetInputContainer>
  );
};

export default TilesetVectorForm;
