// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import React, {useCallback} from 'react';
import {useIntl} from 'react-intl';
import styled from 'styled-components';

import {TilesetPreset} from '@kepler.gl/constants';
import {FormattedMessage} from '@kepler.gl/localization';

const PresetContainer = styled.div`
  font-size: 12px;
`;

const PresetSelect = styled.select`
  ${props => props.theme.inputLT};
  cursor: pointer;
`;

const PresetAttribution = styled.div`
  margin-top: 4px;
  color: ${props => props.theme.AZURE200};
  font-size: 11px;

  a {
    color: inherit;
    text-decoration: underline;
  }
`;

type TilesetPresetSelectProps = {
  presets?: TilesetPreset[];
  selectedPreset: TilesetPreset | null;
  onSelect: (preset: TilesetPreset | null) => void;
};

/** Picker that fills a tileset form with one of the ready-made tilesets. */
const TilesetPresetSelect: React.FC<TilesetPresetSelectProps> = ({
  presets,
  selectedPreset,
  onSelect
}) => {
  const intl = useIntl();

  const onChange = useCallback(
    (event: React.ChangeEvent<HTMLSelectElement>) => {
      onSelect(presets?.find(preset => preset.id === event.target.value) ?? null);
    },
    [presets, onSelect]
  );

  if (!presets?.length) {
    return null;
  }

  return (
    <PresetContainer>
      <label htmlFor="tileset-preset">
        <FormattedMessage id="tilesetSetup.preset" />
      </label>
      <PresetSelect
        id="tileset-preset"
        className="tileset-preset-select"
        value={selectedPreset?.id ?? ''}
        onChange={onChange}
      >
        <option value="">{intl.formatMessage({id: 'tilesetSetup.presetPlaceholder'})}</option>
        {presets.map(preset => (
          <option key={preset.id} value={preset.id}>
            {preset.name}
          </option>
        ))}
      </PresetSelect>
      {selectedPreset?.attribution ? (
        <PresetAttribution className="tileset-preset-attribution">
          <FormattedMessage id="tilesetSetup.presetAttribution" />
          {': '}
          {selectedPreset.attributionUrl ? (
            <a href={selectedPreset.attributionUrl} target="_blank" rel="noopener noreferrer">
              {selectedPreset.attribution}
            </a>
          ) : (
            selectedPreset.attribution
          )}
        </PresetAttribution>
      ) : null}
    </PresetContainer>
  );
};

export default TilesetPresetSelect;
