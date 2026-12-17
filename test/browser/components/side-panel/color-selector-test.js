// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

/* eslint-disable max-statements, enzyme-deprecation/no-mount */
import {mount} from 'enzyme';
import cloneDeep from 'lodash/cloneDeep';
import React from 'react';
import sinon from 'sinon';
import test from 'tape';

import {appInjector, Button, ColorPalette} from '@kepler.gl/components';

import {
  AddColorStop,
  ArcLayerColorSelectorFactory,
  ColorBlock,
  ColorClassCountSelector,
  ColorSubHeading,
  ColorRangeSelectorFactory,
  ColorSelectorFactory,
  ColorSelectorInput,
  CustomPaletteFactory,
  CustomPicker,
  DeleteColorStop,
  EditableColorRange,
  getLayerConfiguratorProps,
  getVisConfiguratorProps,
  LayerColorRangeSelectorFactory,
  LayerColorSelectorFactory,
  PaletteTypeTabs,
  Portaled,
  SingleColorPalette
} from '@kepler.gl/components';

import {KEPLER_COLOR_PALETTES} from '@kepler.gl/constants';

import {hexToRgb} from '@kepler.gl/utils';
import {IntlWrapper, mountWithTheme} from 'test/helpers/component-utils';
import {StateWFilesFiltersLayerColor, StateWTrips} from 'test/helpers/mock-state';
import {clickItemSelector} from '../../../helpers/component-utils';
import {STYLED_COMPONENTS_DUPLICATED_ENTRIES} from '../../../helpers/utils';

const ColorSelector = appInjector.get(ColorSelectorFactory);
const LayerColorSelector = appInjector.get(LayerColorSelectorFactory);
const LayerColorRangeSelector = appInjector.get(LayerColorRangeSelectorFactory);
const ArcLayerColorSelector = appInjector.get(ArcLayerColorSelectorFactory);
const ColorRangeSelector = appInjector.get(ColorRangeSelectorFactory);
const CustomPalette = appInjector.get(CustomPaletteFactory);

test('Components -> ColorSelector.render', t => {
  t.doesNotThrow(() => {
    mount(<ColorSelector />);
  }, 'Should not fail without props');

  t.end();
});

test('Components -> LayerColorSelector.render -> render layer color', t => {
  const initialState = cloneDeep(StateWFilesFiltersLayerColor.visState);
  const {layers} = initialState;
  const pointLayer = layers[0];

  let wrapper;

  // create spies
  const updateLayerConfig = sinon.spy();
  const updateLayerVisConfig = sinon.spy();
  const updateLayerColorUI = sinon.spy();

  const mockProps = {
    layer: pointLayer,
    datasets: initialState.datasets,
    updateLayerConfig,
    updateLayerVisConfig,
    updateLayerColorUI
  };

  const layerConfiguratorProps = getLayerConfiguratorProps(mockProps);

  t.doesNotThrow(() => {
    wrapper = mountWithTheme(
      <IntlWrapper>
        <LayerColorSelector {...layerConfiguratorProps} />
      </IntlWrapper>
    );
  }, 'Should not fail with layers');
  const CSInstance = wrapper.find(ColorSelector);

  t.equal(CSInstance.length, 1, 'should render 1 ColorSelector');

  const cSProps = CSInstance.at(0).props();
  const expectedColorSets = [
    {
      selectedColor: pointLayer.config.color,
      setColor: () => {}
    }
  ];
  t.equal(cSProps.colorSets.length, expectedColorSets.length, 'should pass correct colorSets');
  t.deepEqual(
    Object.keys(cSProps.colorSets[0]),
    Object.keys(expectedColorSets[0]),
    'should pass correct colorSets[0]'
  );
  t.equal(
    cSProps.colorSets[0].selectedColor,
    expectedColorSets[0].selectedColor,
    'should pass correct colorSets.selectedColor'
  );

  // color block
  const cblk = wrapper.find(ColorBlock);
  t.equal(cblk.length, 1, 'should render 1 ColorBlock');

  const csInput = wrapper.find(ColorSelectorInput);
  t.equal(csInput.length, 1, 'should render 1 ColorSelectorInput');
  csInput.simulate('click');

  t.ok(updateLayerColorUI.calledOnce, 'should call updateLayerColorUI');
  t.ok(updateLayerVisConfig.notCalled, 'should not call updateLayerColorUI');
  t.ok(updateLayerConfig.notCalled, 'should not call updateLayerConfig');

  // should open dropdown
  t.ok(updateLayerColorUI.calledWith('color', {showDropdown: 0}));

  t.end();
});

test('Components -> LayerColorSelector.render -> render single color click', t => {
  const initialState = cloneDeep(StateWFilesFiltersLayerColor.visState);
  const {layers} = initialState;
  // should dropdown for layer color select
  const pointLayer = layers[0].updateLayerColorUI('color', {showDropdown: 0});

  let wrapper;

  // create spies
  const updateLayerConfig = sinon.spy();
  const updateLayerVisConfig = sinon.spy();
  const updateLayerColorUI = sinon.spy();

  const mockProps = {
    layer: pointLayer,
    datasets: initialState.datasets,
    updateLayerConfig,
    updateLayerVisConfig,
    updateLayerColorUI
  };

  const layerConfiguratorProps = getLayerConfiguratorProps(mockProps);

  t.doesNotThrow(() => {
    wrapper = mountWithTheme(
      <IntlWrapper>
        <LayerColorSelector {...layerConfiguratorProps} />
      </IntlWrapper>
    );
  }, 'Should not fail render color select');
  const CSInstance = wrapper.find(ColorSelector);

  t.equal(CSInstance.length, 1, 'should render 1 ColorSelector');

  // open color dropdown
  const scp = wrapper.find(SingleColorPalette);
  t.equal(scp.length, 1, 'should render 1 SingleColorPalette');

  t.ok(wrapper.find('.single-color-palette__block'), 'should render color blocks');

  // click color block
  wrapper.find('.single-color-palette__block').at(0).simulate('click');

  t.ok(updateLayerConfig.calledOnce, 'should call updateLayerConfig');
  t.ok(updateLayerConfig.calledWith({color: [255, 254, 230]}));

  t.end();
});

test('Components -> ArcLayerColorSelector.render -> render single color', t => {
  const initialState = StateWTrips.visState;
  const {layers} = initialState;
  const arcLayer = layers.find(l => l.type === 'arc');
  const updateLayerConfig = sinon.spy();
  const updateLayerVisConfig = sinon.spy();
  const updateLayerColorUI = sinon.spy();

  const mockProps = {
    layer: arcLayer,
    datasets: initialState.datasets,
    updateLayerConfig,
    updateLayerVisConfig,
    updateLayerColorUI
  };

  const layerConfiguratorProps = getLayerConfiguratorProps(mockProps);
  const visConfiguratorProps = getVisConfiguratorProps(mockProps);

  let wrapper;
  t.doesNotThrow(() => {
    wrapper = mountWithTheme(
      <IntlWrapper>
        <ArcLayerColorSelector
          layer={arcLayer}
          setColorUI={layerConfiguratorProps.setColorUI}
          onChangeConfig={layerConfiguratorProps.onChange}
          onChangeVisConfig={visConfiguratorProps.onChange}
        />
      </IntlWrapper>
    );
  }, 'Should not fail render arc color select');

  const CSInstance = wrapper.find(ColorSelector);
  t.equal(CSInstance.length, 1, 'should render 1 ColorSelector');

  const cSProps = CSInstance.at(0).props();
  const expectedColorSets = [
    {
      selectedColor: arcLayer.config.color,
      setColor: () => {},
      label: 'Source'
    },
    {
      selectedColor: arcLayer.config.color,
      setColor: () => {},
      label: 'Target'
    }
  ];
  t.equal(cSProps.colorSets.length, expectedColorSets.length, 'should pass correct colorSets');
  t.deepEqual(
    Object.keys(cSProps.colorSets[0]),
    Object.keys(expectedColorSets[0]),
    'should pass correct colorSets[0]'
  );
  t.equal(
    cSProps.colorSets[0].selectedColor,
    expectedColorSets[0].selectedColor,
    'should pass correct colorSets.selectedColor'
  );

  // color block
  const cblk = wrapper.find(ColorBlock);
  t.equal(cblk.length, 2, 'should render 2 ColorBlocks');

  const csInput = wrapper.find(ColorSelectorInput);
  t.equal(csInput.length, 2, 'should render 2 ColorSelectorInput');
  csInput.at(1).simulate('click');

  t.ok(updateLayerColorUI.calledOnce, 'should call updateLayerColorUI when mousedown 2nd block');
  t.ok(
    updateLayerVisConfig.notCalled,
    'should not call updateLayerColorUI when mousedown 2nd block'
  );
  t.ok(updateLayerConfig.notCalled, 'should not call updateLayerConfig when mousedown 2nd block');

  // should open dropdown
  t.ok(updateLayerColorUI.calledWith('color', {showDropdown: 1}));

  t.end();
});

test('Components -> ArcLayerColorSelector.render -> render single color click', t => {
  const initialState = cloneDeep(StateWFilesFiltersLayerColor.visState);
  const {layers} = initialState;
  // should dropdown for arc layer target color select
  const arcLayer = layers[1].updateLayerColorUI('color', {showDropdown: 1});

  // create spies
  const updateLayerConfig = sinon.spy();
  const updateLayerVisConfig = sinon.spy();
  const updateLayerColorUI = sinon.spy();

  const mockProps = {
    layer: arcLayer,
    datasets: initialState.datasets,
    updateLayerConfig,
    updateLayerVisConfig,
    updateLayerColorUI
  };

  const layerConfiguratorProps = getLayerConfiguratorProps(mockProps);
  const visConfiguratorProps = getVisConfiguratorProps(mockProps);

  let wrapper;
  t.doesNotThrow(() => {
    wrapper = mountWithTheme(
      <IntlWrapper>
        <ArcLayerColorSelector
          layer={arcLayer}
          setColorUI={layerConfiguratorProps.setColorUI}
          onChangeConfig={layerConfiguratorProps.onChange}
          onChangeVisConfig={visConfiguratorProps.onChange}
        />
      </IntlWrapper>
    );
  }, 'Should not fail render arc color select');
  const CSInstance = wrapper.find(ColorSelector);
  t.equal(CSInstance.length, 1, 'should render 1 ColorSelector');

  // open color dropdown
  const scp = wrapper.find(SingleColorPalette);
  t.equal(scp.length, 1, 'should render 1 SingleColorPalette');

  t.ok(wrapper.find('.single-color-palette__block'), 'should render color blocks');

  // click color block
  wrapper.find('.single-color-palette__block').at(0).simulate('click');

  t.ok(updateLayerVisConfig.calledOnce, 'should call updateLayerVisConfig');
  t.ok(updateLayerVisConfig.calledWith({targetColor: [255, 254, 230]}));

  t.end();
});

test('Components -> LayerColorRangeSelector.render -> ColorSelector', t => {
  const initialState = StateWTrips.visState;
  const {layers} = initialState;
  const pointLayer = layers.find(l => l.type === 'point');

  const updateLayerConfig = sinon.spy();
  const updateLayerVisConfig = sinon.spy();
  const updateLayerColorUI = sinon.spy();

  const mockProps = {
    layer: pointLayer,
    datasets: initialState.datasets,
    updateLayerConfig,
    updateLayerVisConfig,
    updateLayerColorUI
  };
  const visConfiguratorProps = getVisConfiguratorProps(mockProps);

  let wrapper;
  t.doesNotThrow(() => {
    wrapper = mountWithTheme(
      <IntlWrapper>
        <LayerColorRangeSelector {...visConfiguratorProps} />
      </IntlWrapper>
    );
  }, 'Should not fail render color range select');
  const CPInstance = wrapper.find(ColorPalette);
  t.equal(CPInstance.length, 1, 'should render 1 ColorPalette');

  // render color blocks
  const cblks = CPInstance.at(0).find('.color-range-palette__block');
  t.equal(cblks.length, 8, 'should render 8 ColorBlocks');

  const expectedColor = `rgb(${hexToRgb('#7F1941').join(', ')})`;
  const firstColor = cblks.at(0).getDOMNode().style.getPropertyValue('background-color');

  t.equal(firstColor, expectedColor, 'should render correct background color');

  // simulate click
  const csInput = wrapper.find(ColorSelectorInput);
  t.equal(csInput.length, 1, 'should render 2 ColorSelectorInput');
  csInput.at(0).simulate('click');

  t.ok(updateLayerColorUI.calledOnce, 'should call updateLayerColorUI when mousedown 2nd block');
  t.ok(
    updateLayerVisConfig.notCalled,
    'should not call updateLayerColorUI when mousedown 2nd block'
  );
  t.ok(updateLayerConfig.notCalled, 'should not call updateLayerConfig when mousedown 2nd block');

  // should open dropdown
  t.ok(updateLayerColorUI.calledWith('colorRange', {showDropdown: 0}));

  t.end();
});

test('Components -> LayerColorRangeSelector.render -> ColorSelector -> ColorRangeSelector -> select palette', t => {
  const initialState = StateWTrips.visState;
  const {layers} = initialState;

  // set showDropdown to true
  const pointLayer = layers
    .find(l => l.type === 'point')
    .updateLayerColorUI('colorRange', {showDropdown: 0});

  const updateLayerConfig = sinon.spy();
  const updateLayerVisConfig = sinon.spy();
  const updateLayerColorUI = sinon.spy();

  const mockProps = {
    layer: pointLayer,
    datasets: initialState.datasets,
    updateLayerConfig,
    updateLayerVisConfig,
    updateLayerColorUI
  };
  const visConfiguratorProps = getVisConfiguratorProps(mockProps);
  let wrapper;

  t.doesNotThrow(() => {
    wrapper = mountWithTheme(
      <IntlWrapper>
        <LayerColorRangeSelector {...visConfiguratorProps} />
      </IntlWrapper>
    );
  }, 'Should not fail render color range select');

  // open color dropdown
  t.equal(wrapper.find('.color-range-selector').length, 1, 'should render 1 color-range-selector');

  const crs = wrapper.find(ColorRangeSelector);
  t.equal(crs.length, 1, 'should render 1 ColorRangeSelector');

  const item = crs.find('ColorPaletteItem');
  t.equal(item.length, 65, `should render ${KEPLER_COLOR_PALETTES.length} Palettes`);

  t.equal(
    item.at(0).find(ColorPalette).find('.color-range-palette__block').length,
    8,
    'should render 8 color block'
  );

  const expectedColor = `rgb(${hexToRgb('#00939C').join(', ')})`;
  const firstColor = item
    .at(0)
    .find(ColorPalette)
    .find('.color-range-palette__block')
    .at(0)
    .getDOMNode()
    .style.getPropertyValue('background-color');

  t.equal(firstColor, expectedColor, 'should render correct background color');

  // click 1st item
  item.at(0).find('.color-palette-outer').simulate('click');
  t.ok(updateLayerVisConfig.calledOnce, 'should call updateLayerVisConfig');

  t.deepEqual(
    updateLayerVisConfig.args[0][0].colorRange,
    {
      name: 'Uber Viz Diverging',
      type: 'diverging',
      category: 'Uber',
      colors: [
        '#C22E00',
        '#D9653D',
        '#EB9373',
        '#F8C0AC',
        '#B9E0E1',
        '#8BC6C9',
        '#5AACB2',
        '#00939C'
      ],
      reversed: true
    },
    'should call updateLayerVisConfig with updated colorRange'
  );

  t.end();
});

test('Components -> LayerColorRangeSelector.render -> ColorSelector -> ColorRangeSelector -> select type', t => {
  const initialState = StateWTrips.visState;
  const {layers} = initialState;

  // set showDropdown to true
  const pointLayer = layers
    .find(l => l.type === 'point')
    .updateLayerColorUI('colorRange', {showDropdown: 0});
  // color range
  // {
  //   name: 'Ice And Fire 8',
  //   type: 'diverging',
  //   category: 'Uber',
  //   colors: [
  //     '#7F1941', '#D50255',
  //     '#FEAD54', '#FEEDB1',
  //     '#E8FEB5', '#49E3CE',
  //     '#0198BD', '#007A99'
  //   ],
  //   reversed: true
  // }
  const updateLayerConfig = sinon.spy();
  const updateLayerVisConfig = sinon.spy();
  const updateLayerColorUI = sinon.spy();

  const mockProps = {
    layer: pointLayer,
    datasets: initialState.datasets,
    updateLayerConfig,
    updateLayerVisConfig,
    updateLayerColorUI
  };
  const visConfiguratorProps = getVisConfiguratorProps(mockProps);
  let wrapper;

  t.doesNotThrow(() => {
    wrapper = mountWithTheme(
      <IntlWrapper>
        <LayerColorRangeSelector {...visConfiguratorProps} />
      </IntlWrapper>
    );
  }, 'Should not fail render color range select');

  // open color dropdown
  t.equal(wrapper.find('.color-range-selector').length, 1, 'should render 1 color-range-selector');

  const crs = wrapper.find(ColorRangeSelector);
  t.equal(crs.length, 1, 'should render 1 ColorRangeSelector');

  const cpg = crs.find('ColorPaletteItem');
  t.equal(cpg.length, 65, `should render ${KEPLER_COLOR_PALETTES.length} Palettes`);

  // palette type tabs
  const typeTabs = crs.find(PaletteTypeTabs);
  t.equal(typeTabs.length, 1, 'should render 1 PaletteTypeTabs');
  t.equal(
    typeTabs.find('[role="tablist"]').at(0).props()['aria-label'],
    'Palette type',
    'should label the tablist'
  );

  const tabs = typeTabs.find('button[role="tab"]');
  t.deepEqual(
    tabs.map(nd => nd.text()),
    ['All', 'Sequential', 'Diverging', 'Qualitative', 'Cyclical'],
    'should render all types as tabs'
  );
  t.deepEqual(
    tabs.map(nd => nd.props()['aria-selected']),
    [true, false, false, false, false],
    'should select the type in colorRangeConfig'
  );

  // click on diverging tab
  tabs.at(2).simulate('click');
  t.ok(updateLayerColorUI.calledOnce, 'updateLayerColorUI should be called');
  t.deepEqual(
    updateLayerColorUI.args[0],
    ['colorRange', {colorRangeConfig: {type: 'diverging'}}],
    'should call updateLayerColorUI with correct args'
  );

  // reversed and steps are not part of the dropdown anymore
  t.equal(
    crs.find('.color-palette__config').find('.item-selector__dropdown').length,
    0,
    'should not render selects'
  );
  t.equal(
    crs.find('.color-palette__config').find('input[type="checkbox"]').length,
    1,
    'should only render the colorblind safe checkbox'
  );

  const colorBlindCheckbox = crs.find('.color-palette__config__colorblind').hostNodes();
  t.equal(
    colorBlindCheckbox.find('.kg-checkbox__label').hostNodes().text(),
    'Colorblind safe only',
    'should render Colorblind safe only checkbox'
  );

  colorBlindCheckbox.find('input').at(0).simulate('change');

  t.ok(updateLayerColorUI.calledTwice, 'updateLayerColorUI should be called when click checkbox');
  t.deepEqual(
    updateLayerColorUI.args[1],
    ['colorRange', {colorRangeConfig: {colorBlindSafe: true}}],
    'should call updateLayerColorUI with colorBlindSafe: true'
  );

  // create custom palette link
  const createCustom = crs.find('.color-palette__create-custom').hostNodes();
  t.equal(createCustom.length, 1, 'should render create custom palette link');
  t.equal(createCustom.text(), 'Create custom palette…', 'should render link text');

  createCustom.simulate('click');

  t.ok(updateLayerColorUI.calledThrice, 'updateLayerColorUI should be called when click link');
  t.deepEqual(
    updateLayerColorUI.args[2],
    ['colorRange', {colorRangeConfig: {custom: true}}],
    'should call updateLayerColorUI with custom: true'
  );
  t.end();
});

test('Components -> LayerColorRangeSelector.render -> ColorSelector -> ColorRangeSelector -> CustomPalette.render', t => {
  const initialState = StateWTrips.visState;
  const {layers} = initialState;

  // set showDropdown to true
  const pointLayer = layers
    .find(l => l.type === 'point')
    .updateLayerColorUI('colorRange', {showDropdown: 0})
    .updateLayerColorUI('colorRange', {colorRangeConfig: {custom: true}});

  const updateLayerConfig = sinon.spy();
  const updateLayerVisConfig = sinon.spy();
  const updateLayerColorUI = sinon.spy();

  const mockProps = {
    layer: pointLayer,
    datasets: initialState.datasets,
    updateLayerConfig,
    updateLayerVisConfig,
    updateLayerColorUI
  };
  const visConfiguratorProps = getVisConfiguratorProps(mockProps);
  let wrapper;
  t.doesNotThrow(() => {
    wrapper = mountWithTheme(
      <IntlWrapper>
        <LayerColorRangeSelector {...visConfiguratorProps} />
      </IntlWrapper>
    );
  }, 'Should not fail render color range select');

  // open color dropdown
  t.equal(wrapper.find('.color-range-selector').length, 1, 'should render 1 color-range-selector');
  const crs = wrapper.find(ColorRangeSelector);
  t.equal(crs.length, 1, 'should render 1 ColorRangeSelector');

  t.equal(crs.find(PaletteTypeTabs).length, 0, 'should not render palette type tabs');
  t.equal(
    crs.find('.color-palette__config__label').hostNodes().text(),
    'Custom Palette',
    'should render custom palette heading'
  );

  const cp = crs.find(CustomPalette);
  t.equal(cp.length, 1, 'should render 1 CustomPalette');

  t.equal(
    cp.find('.custom-palette__sortable-items').length,
    pointLayer.config.colorUI.colorRange.customPalette.colors.length *
      STYLED_COMPONENTS_DUPLICATED_ENTRIES,
    'should render same number of custom palette swatch'
  );

  t.end();
});

test('Components -> LayerColorRangeSelector.render -> ColorSelector -> ColorRangeSelector -> CustomPalette.update', t => {
  const initialState = StateWTrips.visState;
  const {layers} = initialState;

  // set showDropdown to true
  const pointLayer = layers
    .find(l => l.type === 'point')
    .updateLayerColorUI('colorRange', {showDropdown: 0})
    .updateLayerColorUI('colorRange', {colorRangeConfig: {custom: true}});

  const updateLayerConfig = sinon.spy();
  const updateLayerVisConfig = sinon.spy();
  const updateLayerColorUI = sinon.spy();

  const mockProps = {
    layer: pointLayer,
    datasets: initialState.datasets,
    updateLayerConfig,
    updateLayerVisConfig,
    updateLayerColorUI
  };

  const visConfiguratorProps = getVisConfiguratorProps(mockProps);
  let wrapper;
  t.doesNotThrow(() => {
    wrapper = mountWithTheme(
      <IntlWrapper>
        <LayerColorRangeSelector {...visConfiguratorProps} />
      </IntlWrapper>
    );
  }, 'Should not fail render color range select');
  // current colorRange
  // { name: 'Ice And Fire 8',
  // type: 'diverging',
  // category: 'Uber',
  // colors:
  //  [ '#7F1941',
  //    '#D50255',
  //    '#FEAD54',
  //    '#FEEDB1',
  //    '#E8FEB5',
  //    '#49E3CE',
  //    '#0198BD',
  //    '#007A99' ],
  // reversed: true }
  const cp = wrapper.find(CustomPalette);
  t.equal(cp.length, 1, 'should render 1 CustomPalette');
  t.equal(cp.find(EditableColorRange).length, 0, 'Should not render EditableColorRange');

  // add step
  t.equal(cp.find(Button).length, 2, 'should render 2 buttons');
  t.equal(cp.find(AddColorStop).length, 8, 'Should render 8 add color buttons');
  t.equal(cp.find(DeleteColorStop).length, 8, 'Should render 8 delete color buttons');

  // click add step
  cp.find(AddColorStop).at(0).simulate('click');

  t.deepEqual(
    updateLayerColorUI.args[0],
    [
      'colorRange',
      {
        customPalette: {
          name: 'color.customPalette',
          type: 'custom',
          category: 'Custom',
          reversed: true,
          colors: [
            '#7F1941',
            '#AA0E4B',
            '#D50255',
            '#FEAD54',
            '#FEEDB1',
            '#E8FEB5',
            '#49E3CE',
            '#0198BD',
            '#007A99'
          ]
        }
      }
    ],
    'should add color to custom palette when click add step'
  );

  // click delete step
  cp.find(DeleteColorStop).at(1).simulate('click');

  t.deepEqual(
    updateLayerColorUI.args[1],
    [
      'colorRange',
      {
        customPalette: {
          name: 'color.customPalette',
          type: 'custom',
          category: 'Custom',
          reversed: true,
          colors: ['#7F1941', '#FEAD54', '#FEEDB1', '#E8FEB5', '#49E3CE', '#0198BD', '#007A99']
        }
      }
    ],
    'should delete color to custom palette when click add step'
  );

  // click cancel
  cp.find(Button).at(0).simulate('click');

  t.deepEqual(
    updateLayerColorUI.args[2],
    [
      'colorRange',
      {
        colorRangeConfig: {custom: false},
        showSketcher: false
      }
    ],
    'should set custom: false when cancel'
  );

  // click apply
  cp.find(Button).at(1).simulate('click');

  t.deepEqual(
    updateLayerColorUI.args[2],
    [
      'colorRange',
      {
        colorRangeConfig: {custom: false},
        showSketcher: false
      }
    ],
    'should set custom to false when click apply'
  );

  t.deepEqual(
    updateLayerVisConfig.args[0],
    [
      {
        colorRange: {
          name: 'color.customPalette',
          type: 'custom',
          category: 'Custom',
          reversed: true,
          colors: [
            '#7F1941',
            '#D50255',
            '#FEAD54',
            '#FEEDB1',
            '#E8FEB5',
            '#49E3CE',
            '#0198BD',
            '#007A99'
          ]
        }
      }
    ],
    'should set colorRange to custom'
  );

  // click swatch
  wrapper.find('.custom-palette__swatch').at(3).simulate('click');

  t.ok(
    updateLayerColorUI.calledWith('colorRange', {
      showSketcher: 3
    }),
    'should set showSketcher to swatch index'
  );

  wrapper.update();

  t.end();
});

test('Components -> LayerColorRangeSelector.render -> ColorSelector -> ColorRangeSelector -> CustomPalette -> CustomPicker', t => {
  const initialState = StateWTrips.visState;
  const {layers} = initialState;

  // set showSketcher to true
  const pointLayer = layers
    .find(l => l.type === 'point')
    .updateLayerColorUI('colorRange', {showDropdown: 0})
    .updateLayerColorUI('colorRange', {colorRangeConfig: {custom: true}})
    .updateLayerColorUI('colorRange', {showSketcher: 2});

  const updateLayerConfig = sinon.spy();
  const updateLayerVisConfig = sinon.spy();
  const updateLayerColorUI = sinon.spy();

  const mockProps = {
    layer: pointLayer,
    datasets: initialState.datasets,
    updateLayerConfig,
    updateLayerVisConfig,
    updateLayerColorUI
  };

  const visConfiguratorProps = getVisConfiguratorProps(mockProps);
  let wrapper;
  t.doesNotThrow(() => {
    wrapper = mountWithTheme(
      <IntlWrapper>
        <LayerColorRangeSelector {...visConfiguratorProps} />
      </IntlWrapper>
    );
  }, 'Should not fail render color range select');

  const cp = wrapper.find(CustomPalette);
  t.equal(cp.length, 1, 'should render 1 CustomPalette');

  const picker = cp.find(CustomPicker);
  t.equal(picker.length, 1, 'should render 1 CustomPicker');

  // SecurityError (e.g. cross-origin error) should be handled in Portaled component
  t.doesNotThrow(() => {
    picker.simulateError({name: 'SecurityError', message: '', stack: []});
    t.equal(wrapper.find(Portaled).length, 1);
  }, 'Should not fail with SecurityError when close CustomPicker');

  t.end();
});

test('Components -> ColorSelector.opacity', t => {
  const setColor = sinon.spy();

  const colorSelectorProps = {
    colorSets: [
      {
        selectedColor: [128, 64, 32, 100],
        setColor
      }
    ],
    useOpacity: true
  };

  let wrapper;
  t.doesNotThrow(() => {
    wrapper = mountWithTheme(
      <IntlWrapper>
        <ColorSelector {...colorSelectorProps} />
      </IntlWrapper>
    );
  }, 'Mount should not fail');

  // show palette
  wrapper.find('.color-selector__selector').at(0).invoke('onClick')({
    preventDefault() {},
    stopPropagation() {}
  });

  // select color
  wrapper.find('.single-color-palette__block').at(67).simulate('click');
  t.ok(setColor.calledOnce, 'should call setColor once');
  t.ok(setColor.calledWith([228, 155, 0, 100]), 'setColor called with correct color and opacity');

  // change opacity via slider
  wrapper.find('RangeSlider').at(0).invoke('onChange')([0.5, 0.5]);
  t.ok(setColor.calledTwice, 'should call setColor twice');
  t.ok(setColor.calledWith([128, 64, 32, 128]), 'setColor called with correct color and opacity');

  t.end();
});

// returns a copy of the first point layer, with its colorRange color ui config replaced.
// the layer has no color field by default, so that the classification block is not rendered for it
function getPointLayerWithColorRangeConfig(configUpdate = {}, config = {colorField: null}) {
  const layer = cloneDeep(StateWTrips.visState.layers.find(l => l.type === 'point'));
  layer.updateLayerConfig(config);
  const {colorUI} = layer.config;
  layer.updateLayerConfig({
    colorUI: {
      ...colorUI,
      colorRange: {
        ...colorUI.colorRange,
        showDropdown: false,
        showSketcher: false,
        colorRangeConfig: {
          ...colorUI.colorRange.colorRangeConfig,
          custom: false,
          customBreaks: false,
          ...configUpdate
        }
      }
    }
  });
  return layer;
}

function mountColorRange(layer) {
  const updateLayerConfig = sinon.spy();
  const updateLayerVisConfig = sinon.spy();
  const updateLayerColorUI = sinon.spy();
  const visConfiguratorProps = getVisConfiguratorProps({
    layer,
    datasets: {},
    updateLayerConfig,
    updateLayerVisConfig,
    updateLayerColorUI
  });
  const wrapper = mountWithTheme(
    <IntlWrapper>
      <LayerColorRangeSelector {...visConfiguratorProps} />
    </IntlWrapper>
  );
  return {wrapper, updateLayerColorUI, updateLayerVisConfig};
}

test('Components -> LayerColorRangeSelector.render -> color palette block', t => {
  // no color field: the classification block is not rendered
  const pointLayer = getPointLayerWithColorRangeConfig();
  const {colorRange} = pointLayer.config.visConfig;
  const {wrapper} = mountColorRange(pointLayer);

  t.equal(wrapper.find(ColorSubHeading).length, 1, 'should render 1 sub heading');
  t.equal(wrapper.find(ColorSubHeading).text(), 'Color palette', 'should render palette heading');

  const reverseButton = wrapper.find('button.color-range-reverse').hostNodes();
  t.equal(reverseButton.length, 1, 'should render reverse button');
  t.equal(reverseButton.props()['aria-label'], 'Reversed', 'should label reverse button');
  t.equal(
    reverseButton.props()['aria-pressed'],
    Boolean(colorRange.reversed),
    'should read reversed state from colorRange'
  );

  // without the classification block, the number of colors is rendered under the palette
  t.equal(wrapper.find(ColorClassCountSelector).length, 1, 'should render number of colors row');
  t.equal(
    wrapper.find('.color-class-count__label').hostNodes().text(),
    'Colors',
    'should label it Colors'
  );
  t.equal(
    wrapper.find('.color-class-count .item-selector__dropdown').hostNodes().text(),
    String(colorRange.colors.length),
    'should read number of colors from colorRange, not from colorRangeConfig'
  );
  t.end();
});

test('Components -> LayerColorRangeSelector.render -> with classification block', t => {
  // color field is set: number of classes is rendered by the classification block, only once
  const pointLayer = getPointLayerWithColorRangeConfig({}, {});
  t.ok(pointLayer.config.colorField, 'test layer has a color field');
  const {wrapper} = mountColorRange(pointLayer);

  t.equal(wrapper.find(ColorSubHeading).text(), 'Color palette', 'should render palette heading');
  t.equal(
    wrapper.find('button.color-range-reverse').hostNodes().length,
    1,
    'should render reverse'
  );
  t.equal(wrapper.find(ColorClassCountSelector).length, 0, 'should not render number of colors');
  t.end();
});

test('Components -> LayerColorRangeSelector.render -> reverse button', t => {
  // saved color range: 8 colors, reversed. colorRangeConfig still has default steps and reversed
  const unsyncedLayer = getPointLayerWithColorRangeConfig({steps: 6, reversed: false});
  t.ok(unsyncedLayer.config.visConfig.colorRange.reversed, 'test color range is reversed');
  t.equal(
    unsyncedLayer.config.visConfig.colorRange.colors.length,
    8,
    'test color range has 8 colors'
  );

  const unsynced = mountColorRange(unsyncedLayer);
  unsynced.wrapper.find('button.color-range-reverse').hostNodes().simulate('click');
  t.deepEqual(
    unsynced.updateLayerColorUI.args,
    [
      ['colorRange', {showDropdown: 0}],
      ['colorRange', {showDropdown: false, colorRangeConfig: {reversed: false}}]
    ],
    'should sync colorRangeConfig before toggling reversed'
  );

  const synced = mountColorRange(getPointLayerWithColorRangeConfig({steps: 8, reversed: true}));
  synced.wrapper.find('button.color-range-reverse').hostNodes().simulate('click');
  t.deepEqual(
    synced.updateLayerColorUI.args,
    [['colorRange', {colorRangeConfig: {reversed: false}}]],
    'should only toggle reversed'
  );
  t.end();
});

test('Components -> LayerColorRangeSelector.render -> number of colors', t => {
  const {wrapper, updateLayerColorUI} = mountColorRange(
    getPointLayerWithColorRangeConfig({steps: 8, reversed: true})
  );

  clickItemSelector(wrapper.find('.color-class-count'));
  wrapper.update();
  const options = wrapper.find('.color-class-count .list__item').hostNodes();
  t.equal(options.length, 19, 'should render 2 to 20');
  t.equal(options.at(0).text(), '2', 'should start from 2');
  t.equal(options.at(18).text(), '20', 'should end at 20');

  options.at(2).simulate('click');
  t.deepEqual(
    updateLayerColorUI.args,
    [['colorRange', {colorRangeConfig: {steps: 4}}]],
    'should set colorRangeConfig.steps'
  );
  t.end();
});

test('Components -> LayerColorRangeSelector.render -> reverse button while editing', t => {
  const layers = [
    ['custom palette', getPointLayerWithColorRangeConfig({custom: true})],
    ['custom breaks', getPointLayerWithColorRangeConfig({customBreaks: true})],
    ['no edit', getPointLayerWithColorRangeConfig({})]
  ];
  layers.forEach(([name, layer], i) => {
    const {wrapper, updateLayerColorUI} = mountColorRange(layer);
    const button = wrapper.find('button.color-range-reverse').hostNodes();
    t.equal(button.props().disabled, i < 2, `reverse button disabled state while ${name}`);
    button.simulate('click');
    t.equal(
      updateLayerColorUI.callCount > 0,
      i === 2,
      `reverse button should ${i < 2 ? 'not ' : ''}update color ui while ${name}`
    );
  });
  t.end();
});

test('Components -> LayerColorRangeSelector.render -> number of colors of custom palette', t => {
  const customLayer = getPointLayerWithColorRangeConfig({});
  const {colorRange} = customLayer.config.visConfig;
  customLayer.updateLayerVisConfig({
    colorRange: {...colorRange, name: 'color.customPalette', category: 'Custom', type: 'custom'}
  });
  const {wrapper, updateLayerColorUI} = mountColorRange(customLayer);

  t.equal(
    wrapper.find('.color-class-count .list__item__anchor.disabled').hostNodes().length,
    1,
    'should disable the number of colors of a custom palette'
  );
  clickItemSelector(wrapper.find('.color-class-count'));
  wrapper.update();
  t.equal(
    wrapper.find('.color-class-count .list__item').hostNodes().length,
    0,
    'should not open the options of a custom palette'
  );
  t.equal(updateLayerColorUI.callCount, 0, 'should not change the color ui');

  const preset = mountColorRange(getPointLayerWithColorRangeConfig({})).wrapper;
  t.equal(
    preset.find('.color-class-count .list__item__anchor.disabled').hostNodes().length,
    0,
    'should enable the number of colors of a preset palette'
  );
  t.end();
});

test('Components -> ColorRangeSelector -> custom palette next to the preset palettes', t => {
  const presetRange = {
    name: 'Uber Viz Diverging',
    type: 'diverging',
    category: 'Uber',
    colors: ['#00939C', '#8BC6C9', '#EB9373', '#C22E00']
  };
  const customRange = {
    name: 'color.customPalette',
    type: 'custom',
    category: 'Custom',
    colors: ['#111111', '#222222', '#333333']
  };
  const keptPalette = {...customRange, colors: ['#AA0000', '#00AA00', '#0000AA'], reversed: false};
  const colorPaletteUI = {
    customPalette: {name: 'color.customPalette', type: 'custom', category: 'Custom', colors: []},
    showSketcher: false,
    showDropdown: 0,
    showColorChart: false,
    colorRangeConfig: {
      type: 'all',
      steps: 4,
      reversed: false,
      colorBlindSafe: false,
      custom: false,
      customBreaks: false
    }
  };
  const render = (selectedColorRange, ui = colorPaletteUI) => {
    const onSelectColorRange = sinon.spy();
    const setColorPaletteUI = sinon.spy();
    const wrapper = mountWithTheme(
      <IntlWrapper>
        <ColorRangeSelector
          selectedColorRange={selectedColorRange}
          colorPaletteUI={ui}
          onSelectColorRange={onSelectColorRange}
          setColorPaletteUI={setColorPaletteUI}
        />
      </IntlWrapper>
    );
    return {wrapper, onSelectColorRange, setColorPaletteUI};
  };
  const rowColors = wrapper =>
    wrapper
      .find('.color-palette__custom-row')
      .hostNodes()
      .find('.color-range-palette__block')
      .hostNodes()
      .map(n => n.getDOMNode().style.backgroundColor);
  const toRgb = hex => `rgb(${hexToRgb(hex).join(', ')})`;
  const selectedPalettes = wrapper =>
    wrapper.find(ColorPalette).filterWhere(n => n.props().isSelected).length;

  // 1. no custom palette yet
  let r = render(presetRange);
  t.equal(
    r.wrapper.find('.color-palette__custom-row').hostNodes().length,
    0,
    'should not render a custom palette row without a custom palette'
  );
  const createCustom = r.wrapper.find('.color-palette__create-custom').hostNodes();
  t.equal(createCustom.length, 1, 'should render the create custom palette button');
  const listHtml = r.wrapper.find('.color-range-selector').hostNodes().html();
  t.ok(
    listHtml.indexOf('color-palette__create-custom') < listHtml.indexOf('color-palette__type-tabs'),
    'should render the create button above the preset palettes'
  );
  t.equal(selectedPalettes(r.wrapper), 1, 'should mark the preset palette in use');

  // 2. a custom palette in use
  r = render(customRange, {...colorPaletteUI, savedCustomPalette: keptPalette});
  t.equal(
    r.wrapper.find('.color-palette__create-custom').hostNodes().length,
    0,
    'should not render the create button with a custom palette'
  );
  t.deepEqual(
    rowColors(r.wrapper),
    customRange.colors.map(toRgb),
    'should list the custom palette in use, not the kept one'
  );
  t.equal(selectedPalettes(r.wrapper), 1, 'should mark one palette as in use');
  t.equal(
    r.wrapper.find('.color-palette__custom-row').hostNodes().find(ColorPalette).props().isSelected,
    true,
    'should mark the custom palette as in use'
  );
  r.wrapper.find('.color-palette__custom-row .color-palette-outer').hostNodes().simulate('click');
  t.ok(r.onSelectColorRange.notCalled, 'should not select the palette already in use');
  r.wrapper.find('.color-palette__edit-custom').hostNodes().simulate('click');
  t.deepEqual(
    r.setColorPaletteUI.args,
    [[{colorRangeConfig: {custom: true}}]],
    'should edit a copy of the custom palette in use'
  );

  // 3. a preset palette in use, the custom palette is kept
  r = render(presetRange, {...colorPaletteUI, savedCustomPalette: keptPalette});
  t.deepEqual(rowColors(r.wrapper), keptPalette.colors.map(toRgb), 'should list the kept palette');
  t.equal(
    r.wrapper.find('.color-palette__custom-row').hostNodes().find(ColorPalette).props().isSelected,
    false,
    'should not mark the kept palette as in use'
  );
  t.equal(selectedPalettes(r.wrapper), 1, 'should mark the preset palette in use');
  r.wrapper.find('.color-palette__custom-row .color-palette-outer').hostNodes().simulate('click');
  t.deepEqual(
    r.onSelectColorRange.args[0][0],
    keptPalette,
    'should select the kept custom palette when clicking its row'
  );
  r.wrapper.find('.color-palette__edit-custom').hostNodes().simulate('click');
  t.deepEqual(
    r.setColorPaletteUI.args,
    [
      [
        {
          colorRangeConfig: {custom: true},
          customPalette: {...keptPalette, colorMap: undefined, colorLegends: undefined}
        }
      ]
    ],
    'should edit the kept custom palette'
  );

  // 4. custom breaks: the kept palette keeps the breaks
  const colorMap = [
    [1, '#00939C'],
    [2, '#8BC6C9'],
    [null, '#C22E00']
  ];
  const presetWithBreaks = {
    ...presetRange,
    colors: ['#00939C', '#8BC6C9', '#C22E00'],
    colorMap
  };
  r = render(presetWithBreaks, {...colorPaletteUI, savedCustomPalette: keptPalette});
  r.wrapper.find('.color-palette__custom-row .color-palette-outer').hostNodes().simulate('click');
  t.deepEqual(
    r.onSelectColorRange.args[0][0],
    {
      ...keptPalette,
      colorMap: [
        [1, '#AA0000'],
        [2, '#00AA00'],
        [null, '#0000AA']
      ]
    },
    'should keep the breaks when selecting the kept custom palette'
  );

  // 5. custom breaks with another number of classes
  r = render(
    {...presetWithBreaks, colors: ['#00939C', '#C22E00'], colorMap: colorMap.slice(1)},
    {...colorPaletteUI, savedCustomPalette: keptPalette}
  );
  const disabledRow = r.wrapper.find('.color-palette__custom-row .color-palette-outer').hostNodes();
  t.ok(disabledRow.hasClass('disabled'), 'should disable the kept palette');
  t.ok(
    disabledRow.props().title.includes('(2)'),
    'should tell the number of classes the palette needs'
  );
  disabledRow.simulate('click');
  t.ok(r.onSelectColorRange.notCalled, 'should not select a palette that does not fit the breaks');
  t.equal(
    r.wrapper.find('.color-palette__edit-custom').hostNodes().props().disabled,
    true,
    'should disable editing the kept palette'
  );

  // 5b. a color range made by custom breaks: custom, yet not the palette the user made
  const customWithBreaks = {
    ...presetWithBreaks,
    name: 'color.customPalette.quantile.value',
    type: 'custom',
    category: 'Custom'
  };
  r = render(customWithBreaks, {...colorPaletteUI, savedCustomPalette: keptPalette});
  t.deepEqual(
    rowColors(r.wrapper),
    keptPalette.colors.map(toRgb),
    'should list the kept palette while custom breaks use other colors'
  );
  t.equal(
    r.wrapper.find('.color-palette__custom-row').hostNodes().find(ColorPalette).props().isSelected,
    false,
    'should not mark the kept palette as in use while custom breaks use other colors'
  );
  r.wrapper.find('.color-palette__custom-row .color-palette-outer').hostNodes().simulate('click');
  const keptOnBreaks = {
    ...keptPalette,
    colorMap: [
      [1, '#AA0000'],
      [2, '#00AA00'],
      [null, '#0000AA']
    ]
  };
  t.deepEqual(
    r.onSelectColorRange.args[0][0],
    keptOnBreaks,
    'should color the custom breaks with the kept palette'
  );

  r = render(keptOnBreaks, {...colorPaletteUI, savedCustomPalette: keptPalette});
  t.equal(
    r.wrapper.find('.color-palette__custom-row').hostNodes().find(ColorPalette).props().isSelected,
    true,
    'should mark the kept palette as in use once it colors the custom breaks'
  );

  r = render(customWithBreaks);
  t.deepEqual(
    rowColors(r.wrapper),
    customWithBreaks.colors.map(toRgb),
    'should list the colors of the custom breaks when no palette is kept'
  );

  // 6. the editor
  const editingUI = {
    ...colorPaletteUI,
    customPalette: customRange,
    colorRangeConfig: {...colorPaletteUI.colorRangeConfig, custom: true}
  };
  r = render(presetRange, editingUI);
  r.wrapper.find('.color-palette__back').hostNodes().simulate('click');
  t.deepEqual(
    r.setColorPaletteUI.args,
    [[{showSketcher: false, colorRangeConfig: {custom: false}}]],
    'should go back to the palette list'
  );
  t.ok(r.onSelectColorRange.notCalled, 'should not select a palette when going back');

  r = render(presetRange, editingUI);
  r.wrapper.find('.confirm-apply__button').hostNodes().simulate('click');
  t.ok(
    r.setColorPaletteUI.calledWith({savedCustomPalette: {...customRange, reversed: false}}),
    'should keep the confirmed custom palette'
  );
  t.deepEqual(
    r.onSelectColorRange.args[0][0],
    customRange,
    'should select the confirmed custom palette'
  );

  t.end();
});
