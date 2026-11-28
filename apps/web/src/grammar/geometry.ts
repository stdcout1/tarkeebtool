import {
  GRAPH_AR_LINE,
  GRAPH_EN_LINE,
  GRAPH_EN_PX,
  GRAPH_GROUP_AR_PX,
  GRAPH_GROUP_TITLE,
  GRAPH_LABEL_LINE,
  GRAPH_LABEL_PX,
  GRAPH_PAD_X,
  GRAPH_PAD_Y,
  GRAPH_SUB_LINE,
  GRAPH_SUB_PX,
} from '@tarkeeb/core';
import type { CSSProperties } from 'react';

/**
 * Core's node geometry as custom properties (Graph.module.css reads them), so an HTML node fills
 * the box ELK laid out for it, like the diagram's numbers come from core/layout.
 */
export const GEOMETRY = {
  '--g-pad-x': `${GRAPH_PAD_X}px`,
  '--g-pad-y': `${GRAPH_PAD_Y}px`,
  '--g-ar-line': GRAPH_AR_LINE,
  '--g-en': `${GRAPH_EN_PX}px`,
  '--g-en-line': GRAPH_EN_LINE,
  '--g-sub': `${GRAPH_SUB_PX}px`,
  '--g-sub-line': GRAPH_SUB_LINE,
  '--g-group-ar': `${GRAPH_GROUP_AR_PX}px`,
  '--g-group-title': `${GRAPH_GROUP_TITLE}px`,
  '--g-label': `${GRAPH_LABEL_PX}px`,
  '--g-label-line': GRAPH_LABEL_LINE,
} as CSSProperties;
