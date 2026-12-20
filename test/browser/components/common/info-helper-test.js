// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import React from 'react';
import test from 'tape';
import sinon from 'sinon';
import ReactTooltip from 'react-tooltip';
import {IntlWrapper, mountWithTheme} from 'test/helpers/component-utils';
import {InfoHelper} from '@kepler.gl/components';

function mountInfoHelper(props) {
  return mountWithTheme(
    <IntlWrapper>
      <InfoHelper id="test-info" description="layerConfiguration.radiusDescription" {...props} />
    </IntlWrapper>
  );
}

test('Components -> InfoHelper -> tooltip width', t => {
  const wrapper = mountInfoHelper();
  const content = wrapper.find('.info-helper__content').hostNodes().getDOMNode();
  t.equal(
    window.getComputedStyle(content).maxWidth,
    '220px',
    'should wrap long descriptions at 220px instead of 100px'
  );
  t.equal(window.getComputedStyle(content).width, 'auto', 'should size short text to its content');

  const widthWrapper = mountInfoHelper({width: 300});
  const widthContent = widthWrapper.find('.info-helper__content').hostNodes().getDOMNode();
  t.equal(window.getComputedStyle(widthContent).width, '300px', 'should keep an explicit width');
  t.equal(
    window.getComputedStyle(widthContent).maxWidth,
    'none',
    'should not cap an explicit width'
  );
  t.end();
});

test('Components -> InfoHelper -> tooltip position', t => {
  const {overridePosition} = mountInfoHelper().find(ReactTooltip).at(0).props();
  t.equal(typeof overridePosition, 'function', 'should keep the tooltip inside its container');

  const rect = (left, width) => ({left, right: left + width, width});
  const container = {getBoundingClientRect: () => rect(12, 292)};
  // icon centered at x = 108 and a 258px wide tooltip: 21px would stick out of the window
  const target = {
    getBoundingClientRect: () => rect(100, 16),
    closest: selector => (selector === '.side-bar' ? container : null)
  };
  const setProperty = sinon.spy();
  const node = {getBoundingClientRect: () => rect(0, 258), style: {setProperty}};
  // react-tooltip centers the tooltip at the icon and adds the placement offset (110px)
  const position = overridePosition({left: 108 - 129 + 110, top: 50}, {}, target, node, 'top');
  t.equal(position.left, 12 + 8, 'should keep the tooltip inside the left edge of the side panel');
  t.equal(position.top, 50, 'should not change the vertical position');
  t.ok(
    setProperty.calledWith('--info-helper-arrow-shift', '-41px'),
    'should move the arrow back to the icon'
  );

  // icon centered at x = 191: the tooltip would end at 320, past the side panel (304)
  const rightTarget = {...target, getBoundingClientRect: () => rect(183, 16)};
  const rightPosition = overridePosition(
    {left: 191 - 129 + 110, top: 50},
    {},
    rightTarget,
    node,
    'top'
  );
  t.equal(
    rightPosition.left,
    304 - 8 - 258,
    'should keep the tooltip inside the right edge of the side panel'
  );

  // react-tooltip placed it at the side of the icon: only drop the placement offset
  t.equal(
    overridePosition({left: 300, top: 50}, {}, target, node, 'right').left,
    190,
    'should only remove the placement offset for left and right tooltips'
  );
  t.end();
});
