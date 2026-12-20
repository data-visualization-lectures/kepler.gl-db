// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import React, {useCallback, useEffect, useRef, useState} from 'react';
import {useIntl} from 'react-intl';
import styled from 'styled-components';
import {WMSCapabilities} from '@loaders.gl/wms';

import {validateUrl} from '@kepler.gl/common-utils';
import {FormattedMessage} from '@kepler.gl/localization';
import {
  DatasetType,
  REMOTE_TILE,
  RemoteTileFormat,
  TilesetPreset,
  WMSDatasetMetadata
} from '@kepler.gl/constants';
import {getWMSCapabilities, wmsCapabilitiesToDatasetMetadata} from '@kepler.gl/table';
import {getApplicationConfig} from '@kepler.gl/utils';

import {MetaResponse} from './common';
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

type WMSTileFormProps = {
  setResponse: (response: MetaResponse) => void;
};

type WMSData = {
  metadata: WMSCapabilities | null;
  layers: WMSDatasetMetadata['layers'];
  version: string;
};

const TilesetWMSForm: React.FC<WMSTileFormProps> = ({setResponse}) => {
  const intl = useIntl();
  const [layerName, setLayerName] = useState<string>('');
  const [wmsUrl, setWmsUrl] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  // 'unknown' is translated when the error is shown
  const [error, setError] = useState<Error | 'unknown' | null>(null);
  const [wmsData, setWMSData] = useState<WMSData | null>(null);
  const [preset, setPreset] = useState<TilesetPreset | null>(null);
  // only the latest GetCapabilities request may update the form
  const requestIdRef = useRef<number>(0);

  const onLayerNameChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      event.preventDefault();
      setLayerName(event.target.value);
    },
    [setLayerName]
  );

  const updateWmsUrl = useCallback(async (newWmsUrl: string, currentLayerName: string) => {
    const requestId = ++requestIdRef.current;
    setWmsUrl(newWmsUrl);

    if (!validateUrl(newWmsUrl)) {
      setWMSData(null);
      setLoading(false);
      return;
    }

    // Fetch WMS GetCapabilities
    try {
      setLoading(true);
      setError(null);

      const data = await getWMSCapabilities(newWmsUrl);
      if (requestId !== requestIdRef.current) {
        return;
      }

      const datasetMetadata = wmsCapabilitiesToDatasetMetadata(data);

      // Extract name or title from GetCapabilities response
      const serviceTitle = data?.title || data?.name;
      if (serviceTitle && !currentLayerName) {
        setLayerName(serviceTitle);
      }

      setWMSData({
        metadata: data,
        layers: datasetMetadata.layers,
        version: datasetMetadata.version
      });
    } catch (err) {
      if (requestId !== requestIdRef.current) {
        return;
      }
      setError(err instanceof Error ? err : 'unknown');
      setWMSData(null);
    }
    setLoading(false);
  }, []);

  const onWmsUrlChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      event.preventDefault();
      // a name taken from a preset doesn't describe a manually entered url
      const currentLayerName = preset ? '' : layerName;
      if (preset) {
        setPreset(null);
        setLayerName('');
      }
      updateWmsUrl(event.target.value, currentLayerName);
    },
    [layerName, preset, updateWmsUrl]
  );

  const onPresetSelect = useCallback(
    (newPreset: TilesetPreset | null) => {
      setPreset(newPreset);
      if (newPreset) {
        setLayerName(newPreset.name);
        updateWmsUrl(newPreset.url, newPreset.name);
      }
    },
    [updateWmsUrl]
  );

  useEffect(() => {
    const responseError =
      error === 'unknown'
        ? new Error(intl.formatMessage({id: 'tilesetSetup.unknownError'}))
        : error;
    if (layerName && wmsUrl) {
      const dataset = {
        name: layerName,
        type: DatasetType.WMS_TILE,
        metadata: {
          type: REMOTE_TILE,
          remoteTileFormat: RemoteTileFormat.WMS,
          tilesetDataUrl: wmsUrl,
          tilesetMetadataUrl: `${wmsUrl}?service=WMS&request=GetCapabilities`,
          layers: wmsData?.layers || [],
          wmsVersion: wmsData?.version || '1.3.0'
        }
      };
      setResponse({
        metadata: wmsData?.metadata ?? null,
        dataset,
        loading,
        error: responseError
      });
    } else {
      setResponse({
        metadata: null,
        dataset: null,
        loading,
        error: responseError
      });
    }
  }, [intl, setResponse, layerName, wmsUrl, wmsData, loading, error]);

  return (
    <TilesetInputContainer>
      <TilesetPresetSelect
        presets={getApplicationConfig().tilesetPresets?.wms}
        selectedPreset={preset}
        onSelect={onPresetSelect}
      />
      <div>
        <label htmlFor="layer-name">
          <FormattedMessage id="tilesetSetup.name" />
        </label>
        <InputLight
          id="layer-name"
          placeholder={intl.formatMessage({id: 'tilesetSetup.wmsNamePlaceholder'})}
          value={layerName}
          onChange={onLayerNameChange}
        />
      </div>
      <div>
        <label htmlFor="wms-url">
          <FormattedMessage id="tilesetSetup.wmsUrl" />
        </label>
        <InputLight
          id="wms-url"
          placeholder={intl.formatMessage({id: 'tilesetSetup.wmsUrlPlaceholder'})}
          value={wmsUrl}
          onChange={onWmsUrlChange}
        />
        <TilesetInputDescription>
          <FormattedMessage id="tilesetSetup.wmsDescription" />
        </TilesetInputDescription>
      </div>
    </TilesetInputContainer>
  );
};

export default TilesetWMSForm;
