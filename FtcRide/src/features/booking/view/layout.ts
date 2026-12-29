import { CARD_RADIUS, TOP_INSET } from '../../../shared/theme';

/** Sizes shared by the map, the sheet and the footer, in dp. */
export const HEADER_BOTTOM = TOP_INSET + 46;
export const HANDLE_HEIGHT = 20;
export const SHEET_RADIUS = CARD_RADIUS;
export const FOOTER_HEIGHT = 84;

/** The part of the sheet that stays visible when it is closed. */
export const SHEET_PEEK = HANDLE_HEIGHT;
/** Map kept visible above the open sheet on short screens. */
export const MIN_MAP_WINDOW = 90;
