// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import React, {useCallback} from 'react';
import styled from 'styled-components';
import {useIntl} from 'react-intl';

import {ColorRange} from '@kepler.gl/types';
import {FormattedMessage} from '@kepler.gl/localization';
import {Layer} from '@kepler.gl/layers';
import {NestedPartial, RGBColor, ColorUI} from '@kepler.gl/types';

import ColorSelectorFactory from './color-selector';
import {SwapHorizontal} from '../../common/icons';
import {SidePanelSection, Tooltip} from '../../common/styled-components';
import {
  ColorClassCountSelector,
  ColorSubHeading,
  hasColorClassification,
  updateColorRangeConfig
} from './color-classification';

type LayerColorSelectorProps = {
  layer: Layer;
  onChange: (v: Record<string, RGBColor>) => void;
  selectedColor?: RGBColor;
  property?: string;
  setColorUI: (prop: string, newConfig: NestedPartial<ColorUI>) => void;
};

type ArcLayerColorSelectorProps = {
  layer: Layer;
  onChangeConfig: (v: {color: RGBColor}) => void;
  onChangeVisConfig: (v: {targetColor: RGBColor}) => void;
  property?: string;
  setColorUI: (prop: string, newConfig: NestedPartial<ColorUI>) => void;
};

type LayerColorRangeSelectorProps = {
  layer: Layer;
  onChange: (v: Record<string, ColorRange>) => void;
  property?: string;
  setColorUI: (prop: string, newConfig: NestedPartial<ColorUI>) => void;
};

const StyledReverseButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${props => props.theme.inputBoxHeight};
  height: ${props => props.theme.inputBoxHeight};
  padding: 0;
  border: 0;
  border-radius: 2px;
  cursor: pointer;
  background-color: ${props => props.theme.secondaryInputBgd};
  color: ${props => props.theme.subtextColor};

  &:hover {
    color: ${props => props.theme.textColorHl};
  }

  &.active {
    color: ${props => props.theme.activeColor};
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.4;
    color: ${props => props.theme.subtextColor};
  }
`;

type ReverseColorRangeButtonProps = {
  layer: Layer;
  property: string;
  setColorUI: (prop: string, newConfig: NestedPartial<ColorUI>) => void;
};

const ReverseColorRangeButton = ({layer, property, setColorUI}: ReverseColorRangeButtonProps) => {
  const intl = useIntl();
  const reversed = Boolean(layer.config.visConfig[property]?.reversed);
  // the palette or the custom breaks are being edited, reversing would be overwritten by the edit
  const {custom, customBreaks} = layer.config.colorUI?.[property]?.colorRangeConfig || {};
  const disabled = Boolean(custom || customBreaks);
  const tooltipId = `color-range-reverse-${layer.id}-${property}`;
  const onClick = useCallback(
    e => {
      e.stopPropagation();
      if (disabled) {
        return;
      }
      updateColorRangeConfig(layer, property, setColorUI, {reversed: !reversed});
    },
    [layer, property, setColorUI, reversed, disabled]
  );

  return (
    <>
      <StyledReverseButton
        type="button"
        className={reversed ? 'color-range-reverse active' : 'color-range-reverse'}
        aria-label={intl.formatMessage({id: 'color.reversed'})}
        aria-pressed={reversed}
        disabled={disabled}
        data-tip
        data-for={tooltipId}
        onClick={onClick}
      >
        <SwapHorizontal height="16px" />
      </StyledReverseButton>
      <Tooltip id={tooltipId} place="top" effect="solid" delayShow={300}>
        <FormattedMessage id="color.reversed" />
      </Tooltip>
    </>
  );
};

LayerColorSelectorFactory.deps = [ColorSelectorFactory];
export function LayerColorSelectorFactory(ColorSelector) {
  const LayerColorSelector = ({
    layer,
    onChange,
    selectedColor,
    property = 'color',
    setColorUI
  }: LayerColorSelectorProps) => {
    const onSetColorUI = useCallback(
      newConfig => setColorUI(property, newConfig),
      [setColorUI, property]
    );

    return (
      <SidePanelSection>
        <ColorSelector
          colorSets={[
            {
              selectedColor: selectedColor || layer.config.color,
              setColor: (rgbValue: RGBColor) => onChange({[property]: rgbValue})
            }
          ]}
          colorUI={layer.config.colorUI[property]}
          setColorUI={onSetColorUI}
        />
      </SidePanelSection>
    );
  };
  return LayerColorSelector;
}

LayerColorRangeSelectorFactory.deps = [ColorSelectorFactory];
export function LayerColorRangeSelectorFactory(ColorSelector) {
  const LayerColorRangeSelector = ({
    layer,
    onChange,
    property = 'colorRange',
    setColorUI
  }: LayerColorRangeSelectorProps) => {
    const onSetColorUI = useCallback(
      newConfig => setColorUI(property, newConfig),
      [setColorUI, property]
    );

    return (
      <SidePanelSection>
        <ColorSubHeading>
          <FormattedMessage id="color.scheme" />
        </ColorSubHeading>
        <ColorSelector
          colorSets={[
            {
              selectedColor: layer.config.visConfig[property],
              isRange: true,
              setColor: (colorRange: ColorRange) => onChange({[property]: colorRange})
            }
          ]}
          colorUI={layer.config.colorUI[property]}
          setColorUI={onSetColorUI}
          inputSuffix={
            <ReverseColorRangeButton layer={layer} property={property} setColorUI={setColorUI} />
          }
        />
        {hasColorClassification(layer, property) ? null : (
          <ColorClassCountSelector
            layer={layer}
            property={property}
            setColorUI={setColorUI}
            labelId="color.steps"
          />
        )}
      </SidePanelSection>
    );
  };
  return LayerColorRangeSelector;
}

ArcLayerColorSelectorFactory.deps = [ColorSelectorFactory];
export function ArcLayerColorSelectorFactory(ColorSelector) {
  const ArcLayerColorSelector = ({
    layer,
    onChangeConfig,
    onChangeVisConfig,
    property = 'color',
    setColorUI
  }: ArcLayerColorSelectorProps) => {
    const onSetColorUI = useCallback(
      newConfig => setColorUI(property, newConfig),
      [setColorUI, property]
    );

    return (
      <SidePanelSection>
        <ColorSelector
          colorSets={[
            {
              selectedColor: layer.config.color,
              setColor: (rgbValue: RGBColor) => onChangeConfig({color: rgbValue}),
              label: 'Source'
            },
            {
              selectedColor: layer.config.visConfig.targetColor || layer.config.color,
              setColor: (rgbValue: RGBColor) => onChangeVisConfig({targetColor: rgbValue}),
              label: 'Target'
            }
          ]}
          colorUI={layer.config.colorUI[property]}
          setColorUI={onSetColorUI}
        />
      </SidePanelSection>
    );
  };
  return ArcLayerColorSelector;
}
