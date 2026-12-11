// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import React, {useCallback, useMemo} from 'react';
import styled from 'styled-components';
import {range} from 'd3-array';

import {CHANNEL_SCALES, SCALE_TYPES} from '@kepler.gl/constants';
import {FormattedMessage} from '@kepler.gl/localization';
import {Layer, VisualChannel} from '@kepler.gl/layers';
import {ColorUI, NestedPartial} from '@kepler.gl/types';
import {hasColorMap} from '@kepler.gl/utils';

import ItemSelector from '../../common/item-selector/item-selector';
import {PanelLabel, SidePanelSection, Tooltip} from '../../common/styled-components';

export const MAX_COLOR_STEPS = 20;
const COLOR_STEP_OPTIONS = range(2, MAX_COLOR_STEPS + 1, 1);

type SetColorUI = (prop: string, newConfig: NestedPartial<ColorUI>) => void;

export const ColorSubHeading = styled.div.attrs({
  className: 'color-subheading'
})`
  color: ${props => props.theme.textColor};
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.3px;
  margin-bottom: 8px;
`;

const StyledClassCount = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;

  .color-class-count__label {
    flex: 1 1 auto;
  }

  .color-class-count__select {
    flex: 0 0 40%;
    min-width: 0;
  }

  .color-class-count__select .item-selector {
    width: 100%;
  }
`;

const getOptionValue = d => d;
const displayOption = d => String(d);

function isColorChannel(channel?: VisualChannel): channel is VisualChannel {
  return Boolean(
    channel &&
      (channel.channelScaleType === CHANNEL_SCALES.color ||
        channel.channelScaleType === CHANNEL_SCALES.colorAggr)
  );
}

/**
 * Find the color channel which draws with the color range stored at visConfig[rangeProp]
 */
export function getColorChannelByRange(layer: Layer, rangeProp: string): VisualChannel | undefined {
  return Object.values(layer.visualChannels || {}).find(
    channel => channel.range === rangeProp && isColorChannel(channel)
  );
}

/**
 * Whether the "classification" block (classification method + number of classes) is rendered
 * for this color range, by ChannelByValueSelector or AggrScaleSelector.
 * When it is not, the color palette block renders the number of colors by itself.
 */
export function hasColorClassification(layer: Layer, rangeProp: string): boolean {
  const channel = getColorChannelByRange(layer, rangeProp);
  if (!channel) {
    return false;
  }
  if (layer.isAggregated) {
    const scaleOptions = layer.getScaleOptions(channel.key);
    return Array.isArray(scaleOptions) && scaleOptions.length > 1;
  }
  return Boolean(layer.config[channel.scale] && layer.config[channel.field]);
}

/**
 * colorRangeConfig.steps and colorRangeConfig.reversed are only synced with the actual
 * color range when the palette dropdown is opened (showDropdown is set to an index).
 * Layers restored from a saved state or edited by other controls can be out of sync,
 * and changing a stale config would rebuild the palette with stale values.
 * Opening the dropdown state for a moment syncs them, then the change is applied.
 */
export function updateColorRangeConfig(
  layer: Layer,
  property: string,
  setColorUI: SetColorUI,
  change: {steps?: number; reversed?: boolean}
): void {
  const colorRange = layer.config.visConfig[property];
  const colorUI = layer.config.colorUI?.[property];
  if (!colorRange || !colorUI) {
    return;
  }
  const {showDropdown, colorRangeConfig} = colorUI;
  const isSynced =
    colorRangeConfig.steps === colorRange.colors.length &&
    colorRangeConfig.reversed === Boolean(colorRange.reversed);

  if (isSynced || typeof showDropdown === 'number') {
    setColorUI(property, {colorRangeConfig: change});
    return;
  }

  // This has to stay two calls, and the second call relies on the first one having been applied
  // to the same layer instance:
  // - Layer.updateColorUIByColorRange copies steps/reversed from the color range into colorUI
  //   only when newConfig.showDropdown is a number, and it does so after the merge of newConfig,
  //   so a single call with showDropdown: 0 would overwrite `change` with the current values.
  // - Layer.updateColorRangeByColorUI only rebuilds the palette when a key of
  //   newConfig.colorRangeConfig differs from the stored (stale) colorUI value. A single call
  //   that carries the synced values plus `change` skips the rebuild when `change` equals the
  //   stale value, e.g. a saved layer with 5 colors and the default colorUI steps 6, asking for 6.
  // - The second call passes the same `layer` object as the first one (LayerPanel hands over
  //   this.props.layer, which is not re-rendered in between). Layer.updateLayerColorUI mutates
  //   that instance in place, so layerColorUIChangeUpdater sees the synced colorUI.
  setColorUI(property, {showDropdown: 0});
  setColorUI(property, {showDropdown: false, colorRangeConfig: change});
}

type ColorClassCountSelectorProps = {
  layer: Layer;
  // key of the color range in layer.config.visConfig, e.g. colorRange, strokeColorRange
  property: string;
  setColorUI: SetColorUI;
  // label of the row, derived from the scale of the color channel when omitted
  labelId?: 'color.steps' | 'color.classes';
};

/**
 * Number of classes (number of colors) of the color range. Keeps the current palette.
 */
export const ColorClassCountSelector: React.FC<ColorClassCountSelectorProps> = ({
  layer,
  property,
  setColorUI,
  labelId
}) => {
  const colorRange = layer.config.visConfig[property];
  const hasBreaks = Boolean(colorRange && hasColorMap(colorRange));
  // a custom palette without color map keeps its own colors only while its number of colors is
  // unchanged, any other number would replace it with a preset palette
  const isCustomPalette = Boolean(colorRange && !hasBreaks && colorRange.category === 'Custom');
  const disabled = hasBreaks || isCustomPalette;
  const disableReasonId = isCustomPalette
    ? 'color.disableCustomPaletteStepReason'
    : 'color.disableStepReason';

  const channel = getColorChannelByRange(layer, property);
  const scaleType = channel ? layer.config[channel.scale] : null;
  const isOrdinal = scaleType === SCALE_TYPES.ordinal || scaleType === SCALE_TYPES.customOrdinal;
  const label = labelId || (isOrdinal ? 'color.steps' : 'color.classes');

  const onChange = useCallback(
    value => {
      if (typeof value === 'number') {
        updateColorRangeConfig(layer, property, setColorUI, {steps: value});
      }
    },
    [layer, property, setColorUI]
  );

  const tooltipId = useMemo(
    () => `color-class-count-${layer.id}-${property}`,
    [layer.id, property]
  );

  if (!colorRange) {
    return null;
  }

  return (
    <SidePanelSection>
      <StyledClassCount className="color-class-count" onClick={e => e.stopPropagation()}>
        <PanelLabel className="color-class-count__label">
          <FormattedMessage id={label} />
        </PanelLabel>
        <div className="color-class-count__select" data-tip data-for={tooltipId}>
          <ItemSelector
            selectedItems={colorRange.colors.length}
            options={COLOR_STEP_OPTIONS}
            multiSelect={false}
            searchable={false}
            onChange={onChange}
            disabled={disabled}
            displayOption={displayOption}
            getOptionValue={getOptionValue}
          />
        </div>
        {disabled ? (
          <Tooltip id={tooltipId} place="top" effect="solid">
            <div style={{maxWidth: '214px'}}>
              <FormattedMessage id={disableReasonId} />
            </div>
          </Tooltip>
        ) : null}
      </StyledClassCount>
    </SidePanelSection>
  );
};
