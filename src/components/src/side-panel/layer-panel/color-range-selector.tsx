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
  capitalizeFirstLetter,
  applyCustomPaletteToColorRange,
  canApplyCustomPalette,
  hasColorMap,
  toSavedCustomPalette
} from '@kepler.gl/utils';
import { PanelLabel } from '../../common/styled-components';
import { Add, ArrowLeft, Edit } from '../../common/icons';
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

const StyledPaletteSection = styled.div`
  padding: 12px 12px 4px 12px;

  .color-palette__section__label {
    margin-bottom: 0;
  }
`;

const StyledPaletteDivider = styled.div`
  height: 1px;
  margin-top: 8px;
  background-color: ${props => props.theme.dropdownListBorderTop};
`;

const StyledCustomPaletteRow = styled.div.attrs({
  className: 'color-palette__custom-row'
})`
  display: flex;
  align-items: center;
  padding-right: 8px;

  .color-palette-outer {
    flex: 1 1 auto;
    min-width: 0;
  }

  .color-palette-outer.disabled {
    opacity: 0.4;
    &:hover {
      background-color: transparent;
      cursor: not-allowed;
    }
  }
`;

const StyledPaletteIconButton = styled.button`
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 2px;
  background-color: transparent;
  color: ${props => props.theme.subtextColor};
  cursor: pointer;

  &:hover:not(:disabled) {
    color: ${props => props.theme.textColorHl};
    background-color: ${props => props.theme.panelBackgroundHover};
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

const StyledCustomPaletteHeader = styled.div`
  display: flex;
  align-items: center;
  padding: 8px 12px 0 4px;

  .color-palette__config__label {
    margin: 0 0 0 4px;
  }
`;

const StyledCreateCustomPalette = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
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

const hasSameColors = (a: ColorRange, b: ColorRange) =>
  a.colors.length === b.colors.length &&
  a.colors.every((color, i) => color.toLowerCase() === b.colors[i].toLowerCase());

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
    const intl = useIntl();
    const { customPalette, savedCustomPalette, showSketcher, colorRangeConfig } = colorPaletteUI;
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
      e => {
        // keep the confirmed palette, so that it stays a choice once a preset palette replaces it
        setColorPaletteUI({ savedCustomPalette: toSavedCustomPalette(customPalette) });
        onSelectColorRange(customPalette, e);
      },
      [customPalette, onSelectColorRange, setColorPaletteUI]
    );

    // the custom palette in use, or else the one kept from before a preset palette replaced it
    const keptCustomPalette =
      savedCustomPalette && savedCustomPalette.colors?.length ? savedCustomPalette : null;
    // a color range with custom breaks is a custom one whichever palette colors it,
    // so there the kept palette counts as in use only when its colors are the ones in use
    const isCustomSelected =
      selectedColorRange.category === customPalette.category &&
      (!keptCustomPalette ||
        !hasColorMap(selectedColorRange) ||
        hasSameColors(selectedColorRange, keptCustomPalette));
    const listedCustomPalette = isCustomSelected ? selectedColorRange : keptCustomPalette;
    // a color range with custom breaks only takes a palette with as many colors as classes
    const canApplyKept = Boolean(
      !isCustomSelected &&
        keptCustomPalette &&
        canApplyCustomPalette(selectedColorRange, keptCustomPalette)
    );
    const isKeptDisabled = Boolean(!isCustomSelected && keptCustomPalette && !canApplyKept);

    const _onSelectCustomPalette = useCallback(
      e => {
        e.stopPropagation();
        if (canApplyKept && keptCustomPalette) {
          onSelectColorRange(
            applyCustomPaletteToColorRange(selectedColorRange, keptCustomPalette),
            e
          );
        }
      },
      [canApplyKept, keptCustomPalette, selectedColorRange, onSelectColorRange]
    );

    const _onEditCustomPalette = useCallback(
      e => {
        e.stopPropagation();
        setColorPaletteUI(
          isCustomSelected || !keptCustomPalette
            ? // edit a copy of the palette in use
              { colorRangeConfig: { custom: true } }
            : // edit the kept palette, on the color map and legends of the palette in use
              {
                colorRangeConfig: { custom: true },
                customPalette: {
                  // name both, as this is merged into the palette that was edited before
                  colorMap: undefined,
                  colorLegends: undefined,
                  ...applyCustomPaletteToColorRange(selectedColorRange, keptCustomPalette)
                }
              }
        );
      },
      [isCustomSelected, keptCustomPalette, selectedColorRange, setColorPaletteUI]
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
            <StyledCustomPaletteHeader>
              <StyledPaletteIconButton
                type="button"
                className="color-palette__back"
                title={intl.formatMessage({ id: 'color.backToPaletteList' })}
                aria-label={intl.formatMessage({ id: 'color.backToPaletteList' })}
                onClick={_onCustomPaletteCancel}
              >
                <ArrowLeft height="14px" />
              </StyledPaletteIconButton>
              <PanelLabel className="color-palette__config__label">
                <FormattedMessage id="color.customPalette" />
              </PanelLabel>
            </StyledCustomPaletteHeader>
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
            <StyledPaletteSection className="color-palette__custom" onClick={e => e.stopPropagation()}>
              <PanelLabel className="color-palette__section__label">
                <FormattedMessage id="color.customPalette" />
              </PanelLabel>
            </StyledPaletteSection>
            {listedCustomPalette ? (
              <StyledCustomPaletteRow>
                <StyledColorRange
                  className={isKeptDisabled ? 'disabled' : ''}
                  title={
                    isKeptDisabled
                      ? intl.formatMessage(
                          { id: 'color.customPaletteStepMismatch' },
                          { steps: selectedColorRange.colors.length }
                        )
                      : undefined
                  }
                  onClick={_onSelectCustomPalette}
                >
                  <ColorPalettePanel
                    colors={listedCustomPalette.colors}
                    isSelected={isCustomSelected}
                  />
                </StyledColorRange>
                <StyledPaletteIconButton
                  type="button"
                  className="color-palette__edit-custom"
                  title={intl.formatMessage({ id: 'color.editCustomPalette' })}
                  aria-label={intl.formatMessage({ id: 'color.editCustomPalette' })}
                  disabled={isKeptDisabled}
                  onClick={_onEditCustomPalette}
                >
                  <Edit height="14px" />
                </StyledPaletteIconButton>
              </StyledCustomPaletteRow>
            ) : (
              <StyledCreateCustomPalette
                type="button"
                className="color-palette__create-custom"
                onClick={_onCreateCustomPalette}
              >
                <Add height="12px" />
                <FormattedMessage id="color.createCustomPalette" />
              </StyledCreateCustomPalette>
            )}
            <StyledPaletteDivider />
            <StyledColorConfig className="color-palette__config" onClick={e => e.stopPropagation()}>
              <PanelLabel className="color-palette__section__label">
                <FormattedMessage id="color.presetPalettes" />
              </PanelLabel>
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
            </div>
          </>
        )}
      </StyledColorRangeSelector>
    );
  };

  return ColorRangeSelector;
}

const StyledColorRange = styled.div.attrs<{ className?: string }>(props => ({
  className: `color-palette-outer ${props.className || ''}`.trim()
}))`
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
