// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import React, { MouseEvent, useCallback, useId, useMemo } from 'react';
import styled from 'styled-components';
import { KEPLER_COLOR_PALETTES, PALETTE_TYPES, ColorPalette } from '@kepler.gl/constants';
import { useIntl } from 'react-intl';
import { FormattedMessage } from '@kepler.gl/localization';
import { ColorRange, ColorUI, NestedPartial } from '@kepler.gl/types';
import {
  updateColorRangeBySelectedPalette,
  paletteIsSteps,
  paletteIsType,
  paletteIsColorBlindSafe,
  capitalizeFirstLetter
} from '@kepler.gl/utils';
import { PanelLabel } from '../../common/styled-components';
import Checkbox from '../../common/checkbox';
import ColorPalettePanel from './color-palette';
import CustomPaletteFactory from './custom-palette';

type ColorRangeSelectorProps = {
  colorPalettes?: ColorPalette[];
  colorPaletteUI: ColorUI;
  selectedColorRange: ColorRange;
  onSelectColorRange: (p: ColorRange, e: MouseEvent) => void;
  setColorPaletteUI: (newConfig: NestedPartial<ColorUI>) => void;
};

export const ALL_TYPES: string[] = [
  'all',
  PALETTE_TYPES.SEQ,
  PALETTE_TYPES.DIV,
  PALETTE_TYPES.QUA,
  PALETTE_TYPES.CYC
];

const StyledColorConfig = styled.div`
  padding: 12px 12px 4px 12px;

  .color-palette__config__colorblind {
    margin-top: 8px;
    display: flex;
    align-items: center;
    min-height: 20px;
    margin-left: 0;
  }

  .color-palette__config__colorblind .kg-checkbox__label {
    margin-bottom: 0;
    margin-left: 0;
  }
`;

const StyledColorRangeSelector = styled.div.attrs({
  className: 'color-range-selector'
})`
  padding-bottom: 12px;
`;
const StyledColorPalette = styled.div`
  padding: 0 8px 8px 8px;
`;

const StyledPaletteTypeTabs = styled.div.attrs({
  className: 'color-palette__type-tabs'
})`
  display: flex;
  flex-wrap: wrap;
  background-color: ${props => props.theme.secondaryInputBgd};
  border-radius: 2px;
  padding: 2px 1px;
`;

const StyledPaletteTypeTab = styled.button`
  flex: 1 0 auto;
  height: 24px;
  padding: 0 6px;
  border: 0;
  border-radius: 2px;
  background-color: transparent;
  color: ${props => props.theme.subtextColor};
  font-family: inherit;
  font-size: 11px;
  white-space: nowrap;
  cursor: pointer;

  &:hover {
    color: ${props => props.theme.textColorHl};
  }

  &.active {
    background-color: ${props => props.theme.panelBackgroundHover};
    color: ${props => props.theme.textColorHl};
  }
`;

const StyledCreateCustomPalette = styled.button`
  display: block;
  width: 100%;
  margin-top: 4px;
  padding: 8px 12px;
  border: 0;
  background-color: transparent;
  color: ${props => props.theme.subtextColor};
  font-family: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;

  &:hover {
    color: ${props => props.theme.textColorHl};
    background-color: ${props => props.theme.panelBackgroundHover};
  }
`;

const getTypeLabelId = (type: string) => `color.${type}`;

type PaletteTypeTabsProps = {
  value: string;
  onChange: (type: string) => void;
};

export const PaletteTypeTabs: React.FC<PaletteTypeTabsProps> = ({ value, onChange }) => {
  const intl = useIntl();
  return (
    <StyledPaletteTypeTabs role="tablist" aria-label={intl.formatMessage({ id: 'color.type' })}>
      {ALL_TYPES.map(type => {
        const label = intl.formatMessage({
          id: getTypeLabelId(type),
          defaultMessage: capitalizeFirstLetter(type)
        });
        return (
          <StyledPaletteTypeTab
            key={type}
            type="button"
            role="tab"
            title={label}
            aria-selected={value === type}
            className={value === type ? 'active' : ''}
            onClick={() => onChange(type)}
          >
            {label}
          </StyledPaletteTypeTab>
        );
      })}
    </StyledPaletteTypeTabs>
  );
};

const noop = () => {
  // do nothing
};

ColorRangeSelectorFactory.deps = [CustomPaletteFactory];
function ColorRangeSelectorFactory(
  CustomPalette: ReturnType<typeof CustomPaletteFactory>
): React.FC<ColorRangeSelectorProps> {
  const ColorRangeSelector: React.FC<ColorRangeSelectorProps> = ({
    colorPalettes = KEPLER_COLOR_PALETTES,
    colorPaletteUI,
    setColorPaletteUI = noop,
    onSelectColorRange = noop,
    selectedColorRange
  }) => {
    const { customPalette, showSketcher, colorRangeConfig } = colorPaletteUI;
    const { type, steps, colorBlindSafe, reversed } = colorRangeConfig;
    const colorBlindSafeId = `color-palette-colorblind-safe-${useId()}`;

    const filteredColorPalettes = useMemo(() => {
      return (
        colorPalettes?.filter(
          palette =>
            paletteIsType(palette, type) &&
            paletteIsSteps(palette, steps) &&
            paletteIsColorBlindSafe(palette, colorBlindSafe)
        ) ?? []
      );
    }, [colorPalettes, colorBlindSafe, steps, type]);

    const _updateConfig = useCallback(
      ({ key, value }) => {
        setColorPaletteUI({ colorRangeConfig: { [key]: value } });
      },
      [setColorPaletteUI]
    );

    const _onSelectType = useCallback(
      (value: string) => _updateConfig({ key: 'type', value }),
      [_updateConfig]
    );

    const _onToggleColorBlindSafe = useCallback(
      () => _updateConfig({ key: 'colorBlindSafe', value: !colorBlindSafe }),
      [_updateConfig, colorBlindSafe]
    );

    const _onCreateCustomPalette = useCallback(
      e => {
        e.stopPropagation();
        _updateConfig({ key: 'custom', value: true });
      },
      [_updateConfig]
    );

    const _onCustomPaletteCancel = useCallback(() => {
      setColorPaletteUI({
        showSketcher: false,
        colorRangeConfig: { custom: false }
      });
    }, [setColorPaletteUI]);

    const _onApply = useCallback(
      e => onSelectColorRange(customPalette, e),
      [customPalette, onSelectColorRange]
    );

    const _onSelectPalette = useCallback(
      (colorPalette, e) => {
        const newColorRange = updateColorRangeBySelectedPalette(selectedColorRange, colorPalette, {
          steps,
          reversed
        });

        onSelectColorRange(newColorRange, e);
      },
      [selectedColorRange, reversed, steps, onSelectColorRange]
    );
    return (
      <StyledColorRangeSelector>
        {colorRangeConfig.custom ? (
          <>
            <StyledColorConfig>
              <PanelLabel className="color-palette__config__label">
                <FormattedMessage id="color.customPalette" />
              </PanelLabel>
            </StyledColorConfig>
            <StyledColorPalette>
              <ColorPalettePanel colors={customPalette.colors} />
            </StyledColorPalette>
            <CustomPalette
              customPalette={customPalette}
              showSketcher={showSketcher}
              onApply={_onApply}
              setColorPaletteUI={setColorPaletteUI}
              onCancel={_onCustomPaletteCancel}
            />
          </>
        ) : (
          <>
            <StyledColorConfig className="color-palette__config" onClick={e => e.stopPropagation()}>
              <PaletteTypeTabs value={type} onChange={_onSelectType} />
              <Checkbox
                id={colorBlindSafeId}
                className="color-palette__config__colorblind"
                type="checkbox"
                checked={Boolean(colorBlindSafe)}
                onChange={_onToggleColorBlindSafe}
                label={<FormattedMessage id="color.colorBlindSafe" />}
              />
            </StyledColorConfig>
            <div className="color-palette__group">
              {filteredColorPalettes.map((colorPalette, i) => (
                <ColorPaletteItem
                  key={`${colorPalette.name}-${i}`}
                  colorPalette={colorPalette}
                  selectedColorRange={selectedColorRange}
                  onSelect={_onSelectPalette}
                  reversed={reversed}
                  steps={steps}
                />
              ))}
              <StyledCreateCustomPalette
                type="button"
                className="color-palette__create-custom"
                onClick={_onCreateCustomPalette}
              >
                <FormattedMessage id="color.createCustomPalette" />
              </StyledCreateCustomPalette>
            </div>
          </>
        )}
      </StyledColorRangeSelector>
    );
  };

  return ColorRangeSelector;
}

const StyledColorRange = styled.div.attrs({
  className: 'color-palette-outer'
})`
  padding: 0 8px;
  &:hover {
    background-color: ${props => props.theme.panelBackgroundHover};
    cursor: pointer;
  }
`;

type ColorPaletteItemProps = {
  reversed?: boolean;
  selected?: ColorRange;
  colorPalette: ColorPalette;
  selectedColorRange: ColorRange;
  onSelect: (colorPalette: ColorPalette, e: MouseEvent) => void;
  steps: number;
};

export const ColorPaletteItem: React.FC<ColorPaletteItemProps> = ({
  colorPalette,
  steps,
  selectedColorRange,
  onSelect,
  reversed
}) => {
  const colors = useMemo(() => colorPalette.colors(steps), [colorPalette, steps]);
  const onClick = useCallback(e => onSelect(colorPalette, e), [colorPalette, onSelect]);
  return (
    <StyledColorRange onClick={onClick}>
      <ColorPalettePanel
        colors={colors}
        isReversed={reversed}
        isSelected={colorPalette.name === selectedColorRange.name}
      />
    </StyledColorRange>
  );
};

export default ColorRangeSelectorFactory;
