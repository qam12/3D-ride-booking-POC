import { TOP_INSET } from '../../../shared/theme';

/** Sizes shared by the map, the sheet and the footer, in dp. */
export const ROUTE_CARD_HEIGHT = 84;
export const HEADER_BOTTOM = TOP_INSET + ROUTE_CARD_HEIGHT;
export const HANDLE_HEIGHT = 20;
export const SHEET_RADIUS = 28;
export const FOOTER_HEIGHT = 92;

/** The part of the sheet that stays visible when it is closed. */
export const SHEET_PEEK = HANDLE_HEIGHT;
/** Map kept visible above the open sheet on short screens. */
export const MIN_MAP_WINDOW = 90;
