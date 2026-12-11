// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import { CHANNEL_SCALES, SCALE_TYPE_NAMES, SCALE_TYPES } from '@kepler.gl/constants';
import { FormattedMessage } from '@kepler.gl/localization';
import { ColorUI, LayerVisConfig, NestedPartial } from '@kepler.gl/types';
import { camelize } from '@kepler.gl/utils';
import { Layer, VisualChannel } from '@kepler.gl/layers';
import { default as React, useCallback } from 'react';
import { injectIntl, WrappedComponentProps } from 'react-intl';
import { Field } from '@kepler.gl/types';
import ItemSelector from '../../common/item-selector/item-selector';
import { PanelLabel, SidePanelSection } from '../../common/styled-components';
import ColorScaleSelectorFactory from './color-scale-selector';
import { ColorClassCountSelector, ColorSubHeading } from './color-classification';
import { KeplerTable } from '@kepler.gl/table';

const SizeScaleSelector = ({ ...dropdownSelectProps }: any) => (
  <ItemSelector {...dropdownSelectProps} />
);

export type DimensionScaleSelectorProps = {
  layer: Layer;
  channel: VisualChannel;
  label?: string;
  dataset: KeplerTable | undefined;
  onChange: (
    newConfig: { [key: string]: Field | null | string },
    key: string,
    newVisConfig?: Partial<LayerVisConfig>
  ) => void;
  setColorUI: (range: string, newConfig: NestedPartial<ColorUI>) => void;
};

type DimensionScaleSelectorInternalProps = DimensionScaleSelectorProps & WrappedComponentProps;

DimensionScaleSelectorFactory.deps = [ColorScaleSelectorFactory];

function DimensionScaleSelectorFactory(
  ColorScaleSelector: ReturnType<typeof ColorScaleSelectorFactory>
): React.FC<DimensionScaleSelectorProps> {
  const DimensionScaleSelector: React.FC<DimensionScaleSelectorInternalProps> = ({
    layer,
    channel,
    dataset,
    label,
    onChange,
    setColorUI,
    intl
  }) => {
    const { channelScaleType, domain, field, key, range, scale } = channel;
    const scaleType = scale ? layer.config[scale] : null;
    const layerScaleOptions = layer.getScaleOptions(key);
    const scaleOptions = layerScaleOptions.map(op => {
      // radius scale is sqrt, which makes the circle area (not the radius) proportional to the value
      const isRadiusSqrt = channelScaleType === CHANNEL_SCALES.radius && op === SCALE_TYPES.sqrt;
      const messageId = isRadiusSqrt ? 'scale.sqrtRadius' : `scale.${op}`;
      const defaultMessage = SCALE_TYPE_NAMES[op] || op;
      return {
        label: intl ? intl.formatMessage({ id: messageId, defaultMessage }) : defaultMessage,
        value: op
      };
    });
    const disabled = scaleOptions.length < 2;
    const isColorScale =
      channelScaleType === CHANNEL_SCALES.color ||
      (layer.config.aggregatedBins && channelScaleType === CHANNEL_SCALES.colorAggr);
    // color channels render the classification block: classification method + number of classes
    const isColorChannel =
      channelScaleType === CHANNEL_SCALES.color || channelScaleType === CHANNEL_SCALES.colorAggr;

    const onSelect = useCallback(
      (val, newRange) => onChange({ [scale]: val }, key, newRange ? { [range]: newRange } : undefined),
      [onChange, range, scale, key]
    );
    const _setColorUI = useCallback(newConfig => setColorUI(range, newConfig), [range, setColorUI]);

    const dropdownSelectProps = {
      disabled,
      selectedItems: scaleOptions.filter(op => op.value === scaleType),
      options: scaleOptions,
      multiSelect: false,
      searchable: false,
      onChange: onSelect,
      displayOption: 'label',
      getOptionValue: 'value',
      channelKey: key
    };

    return (
      <>
        <SidePanelSection>
          {isColorChannel ? (
            <ColorSubHeading>
              <FormattedMessage id="color.classification" />
            </ColorSubHeading>
          ) : null}
          <PanelLabel>
            <FormattedMessage
              id={label ? `scale.${camelize(label)}` : 'misc.scale'}
              defaultMessage={label}
            />
          </PanelLabel>
          {isColorScale && dataset ? (
            <ColorScaleSelector
              {...dropdownSelectProps}
              layer={layer}
              field={layer.config[field]}
              dataset={dataset}
              onSelect={onSelect}
              scaleType={scaleType}
              domain={layer.config[domain]}
              aggregatedBins={layer.config.aggregatedBins}
              range={layer.config.visConfig[range]}
              setColorUI={_setColorUI}
              colorUIConfig={layer.config.colorUI?.[range]}
            />
          ) : (
            <SizeScaleSelector {...dropdownSelectProps} />
          )}
        </SidePanelSection>
        {isColorChannel ? (
          <ColorClassCountSelector layer={layer} property={range} setColorUI={setColorUI} />
        ) : null}
      </>
    );
  };
  return injectIntl(DimensionScaleSelector);
}

export default DimensionScaleSelectorFactory;
