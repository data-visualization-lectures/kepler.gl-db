// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import React, {useCallback, useEffect, useState, ComponentType} from 'react';
import {useIntl} from 'react-intl';
import copy from 'copy-to-clipboard';
import {useDismiss, useFloating, useInteractions} from '@floating-ui/react';
import classnames from 'classnames';
import styled from 'styled-components';

import {Layer} from '@kepler.gl/layers';
import {Filter} from '@kepler.gl/types';
import {Feature} from '@nebula.gl/edit-modes';
import {Datasets} from '@kepler.gl/table';
import {canApplyFeatureFilter} from '@kepler.gl/utils';

import ActionPanel, {ActionPanelItem} from '../common/action-panel';
import {Trash, Layers, Copy, Checkmark} from '../common/icons';

const LAYOVER_OFFSET = 4;
const ANNOTATION_LABEL_MAX_LENGTH = 60;

const StyledActionsLayer = styled.div`
  position: absolute;
  .layer-panel-item-disabled {
    color: ${props => props.theme.textColor};
  }
`;
const StyledLabelEditor = styled.label`
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  min-width: 220px;
  background-color: ${props => props.theme.dropdownListBgd};
  box-shadow: ${props => props.theme.dropdownListShadow};
  border-bottom: 1px solid ${props => props.theme.panelHeaderIcon};
  color: ${props => props.theme.textColor};
  font-size: 11px;

  input {
    ${props => props.theme.input};
  }
`;

const isPointFeature = (feature: Feature | null) => feature?.geometry?.type === 'Point';

const defaultActionIcons = {
  remove: Trash,
  layer: Layers,
  copy: Copy,
  copied: Checkmark
};
PureFeatureActionPanelFactory.deps = [];

export interface FeatureActionPanelProps {
  className?: string;
  datasets: Datasets;
  selectedFeature: Feature | null;
  position: {
    x: number;
    y: number;
  } | null;
  layers: Layer[];
  currentFilter?: Filter;
  onToggleLayer: (layer: Layer) => void;
  onDeleteFeature: () => void;
  onChangeLabel?: (label: string) => void;
  onClose?: () => void;
  children?: React.ReactNode;
  actionIcons?: {
    [id: string]: React.ElementType;
  };
}

export function PureFeatureActionPanelFactory(): React.FC<FeatureActionPanelProps> {
  const FeatureActionPanel = ({
    className,
    datasets,
    selectedFeature,
    position = null,
    layers,
    currentFilter,
    onToggleLayer,
    onDeleteFeature,
    onChangeLabel,
    actionIcons = defaultActionIcons,
    children,
    onClose
  }: FeatureActionPanelProps) => {
    const [copied, setCopied] = useState(false);
    const {layerId = []} = currentFilter || {};
    const intl = useIntl();

    const {refs, context} = useFloating({
      open: true,
      onOpenChange: v => {
        if (!v && onClose) {
          onClose();
        }
      }
    });
    const dismiss = useDismiss(context);

    const {getFloatingProps} = useInteractions([dismiss]);

    const isPoint = isPointFeature(selectedFeature);
    const selectedFeatureId = selectedFeature?.id;
    // typed text is kept here, so that text composed with an input method is not interrupted
    const [label, setLabel] = useState<string>(selectedFeature?.properties?.label ?? '');
    useEffect(() => {
      setLabel(selectedFeature?.properties?.label ?? '');
      // only reset when another feature is selected
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedFeatureId]);
    const onLabelChange = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => {
        setLabel(event.target.value);
        onChangeLabel?.(event.target.value);
      },
      [onChangeLabel]
    );
    const onLabelKeyDown = useCallback(
      (event: React.KeyboardEvent<HTMLInputElement>) => {
        // Enter confirms the label, except when it confirms text of an input method
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
          onClose?.();
        }
      },
      [onClose]
    );

    const copyGeometry = useCallback(() => {
      if (selectedFeature?.geometry) copy(JSON.stringify(selectedFeature.geometry));
      setCopied(true);
    }, [selectedFeature?.geometry]);

    if (!position) {
      return null;
    }

    const isFilterLayerDisabled = !canApplyFeatureFilter(selectedFeature as any);
    return (
      <StyledActionsLayer
        ref={refs.setFloating}
        {...getFloatingProps()}
        className={classnames('feature-action-panel', className)}
        style={{
          top: `${position.y + LAYOVER_OFFSET}px`,
          left: `${position.x + LAYOVER_OFFSET}px`
        }}
      >
        {isPoint ? (
          <StyledLabelEditor className="editor-label-editor">
            {intl.formatMessage({id: 'editor.label', defaultMessage: 'Label'})}
            <input
              type="text"
              className="editor-label-input"
              value={label}
              maxLength={ANNOTATION_LABEL_MAX_LENGTH}
              placeholder={intl.formatMessage({
                id: 'editor.labelPlaceholder',
                defaultMessage: 'Text shown next to the point'
              })}
              onChange={onLabelChange}
              onKeyDown={onLabelKeyDown}
              autoFocus
            />
          </StyledLabelEditor>
        ) : null}
        <ActionPanel>
          {isPoint ? null : (
            <ActionPanelItem
              className="editor-layers-list"
              label={intl.formatMessage({
                id: 'editor.filterLayer',
                defaultMessage: 'Filter layers'
              })}
              Icon={actionIcons.layer}
              isDisabled={isFilterLayerDisabled}
              tooltipText={
                isFilterLayerDisabled
                  ? intl.formatMessage({id: 'editor.filterLayerDisabled'})
                  : null
              }
            >
              {layers.length ? (
                layers.map((layer, index) => (
                  <ActionPanelItem
                    key={index}
                    label={layer.config.label}
                    // @ts-ignore
                    color={datasets[layer.config.dataId].color}
                    isSelection={true}
                    isActive={layerId.includes(layer.id)}
                    onClick={() => onToggleLayer(layer)}
                    className="layer-panel-item"
                  />
                ))
              ) : (
                <ActionPanelItem
                  key={'no-layers'}
                  label={intl.formatMessage({
                    id: 'editor.noLayersToFilter',
                    defaultMessage: 'No layers to filter'
                  })}
                  isSelection={false}
                  isActive={false}
                  className="layer-panel-item-disabled"
                />
              )}
            </ActionPanelItem>
          )}
          <ActionPanelItem
            label={intl.formatMessage({id: 'editor.copyGeometry', defaultMessage: 'Copy Geometry'})}
            className="delete-panel-item"
            Icon={copied ? actionIcons.copied : actionIcons.copy}
            onClick={copyGeometry}
          />
          {children}
          <ActionPanelItem
            label={intl.formatMessage({id: 'tooltip.delete', defaultMessage: 'Delete'})}
            className="delete-panel-item"
            Icon={actionIcons.remove}
            onClick={onDeleteFeature}
          />
        </ActionPanel>
      </StyledActionsLayer>
    );
  };

  FeatureActionPanel.displayName = 'FeatureActionPanel';

  return FeatureActionPanel;
}

FeatureActionPanelFactory.deps = PureFeatureActionPanelFactory.deps;

export default function FeatureActionPanelFactory(): ComponentType<FeatureActionPanelProps> {
  return PureFeatureActionPanelFactory();
}
