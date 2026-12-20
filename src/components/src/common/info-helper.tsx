// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import React from 'react';
import {useIntl} from 'react-intl';
import {FormattedMessage} from '@kepler.gl/localization';
import {Tooltip} from './styled-components';
import {Docs} from './icons';
import styled from 'styled-components';
import {camelize} from '@kepler.gl/utils';

interface StyledInfoHelperProps {
  width?: number;
}

const TOOLTIP_MAX_WIDTH = 220;
const TOOLTIP_EDGE_MARGIN = 8;
// react-tooltip chooses the placement by whether the tooltip fits in the window, so a tooltip
// that is wider than the distance from the icon to the window edge flips to the side of the icon.
// This offset keeps the tooltip above (or below) the icon, and overridePosition then pulls it back
// into the side panel.
const TOOLTIP_PLACEMENT_OFFSET = {right: TOOLTIP_MAX_WIDTH / 2};

/**
 * Keep a top or bottom tooltip inside the side panel (or the window) and move its arrow
 * so that it still points at the icon.
 */
function keepTooltipInContainer(
  position: {left: number; top: number},
  _currentEvent: Event,
  currentTarget: EventTarget,
  node: HTMLElement | null,
  place: string
): {left: number; top: number} {
  const target = currentTarget as HTMLElement;
  const extraX = TOOLTIP_PLACEMENT_OFFSET.right;
  if (!node || !target?.getBoundingClientRect) {
    return position;
  }
  if (place !== 'top' && place !== 'bottom') {
    // the placement offset only applies to top and bottom tooltips
    return {...position, left: position.left - extraX};
  }
  const container = target.closest('.side-bar') as HTMLElement | null;
  const bounds = container ? container.getBoundingClientRect() : null;
  const minLeft = (bounds ? bounds.left : 0) + TOOLTIP_EDGE_MARGIN;
  const maxRight = (bounds ? bounds.right : window.innerWidth) - TOOLTIP_EDGE_MARGIN;
  const width = node.getBoundingClientRect().width;
  const targetRect = target.getBoundingClientRect();
  const targetCenter = targetRect.left + targetRect.width / 2;

  const centeredLeft = targetCenter - width / 2;
  const left = Math.max(minLeft, Math.min(centeredLeft, maxRight - width));
  node.style.setProperty('--info-helper-arrow-shift', `${Math.round(centeredLeft - left)}px`);
  // react-tooltip computed position.left as centeredLeft + extraX
  return {...position, left: position.left + (left - (centeredLeft + extraX))};
}

const StyledInfoHelper = styled.div<StyledInfoHelperProps>`
  align-items: center;
  margin-left: 10px;
  color: ${props => props.theme.labelColor};
  display: inline-flex;
  .info-helper__content {
    width: ${props => (props.width ? `${props.width}px` : 'auto')};
    max-width: ${props => (props.width ? 'none' : `${TOOLTIP_MAX_WIDTH}px`)};
  }
  .__react_component_tooltip.place-top,
  .__react_component_tooltip.place-bottom {
    &::after {
      margin-left: calc(-6px + var(--info-helper-arrow-shift, 0px));
    }
    &::before {
      margin-left: calc(-11px + var(--info-helper-arrow-shift, 0px));
    }
  }
  &:hover {
    cursor: pointer;
    color: ${props => props.theme.textColorHl};
  }
`;

interface InfoHelperProps {
  description: string;
  containerClass?: string;
  width?: number;
  property?: string;
  id?: string;
}

function InfoHelperFactory() {
  const InfoHelper = ({description, property, containerClass, width, id}: InfoHelperProps) => {
    // TODO: move intl out
    const intl = useIntl();

    return (
      <StyledInfoHelper
        className={`info-helper ${containerClass || ''}`}
        width={width}
        data-tip
        data-for={id}
      >
        <Docs height="16px" />
        <Tooltip
          id={id}
          effect="solid"
          offset={TOOLTIP_PLACEMENT_OFFSET}
          overridePosition={keepTooltipInContainer}
        >
          <div className="info-helper__content">
            {description && (
              <FormattedMessage
                id={description}
                defaultValue={description}
                values={{
                  property: intl.formatMessage({
                    id: property ? `property.${camelize(property)}` : 'misc.empty'
                  })
                }}
              />
            )}
          </div>
        </Tooltip>
      </StyledInfoHelper>
    );
  };
  return InfoHelper;
}

export default InfoHelperFactory;
