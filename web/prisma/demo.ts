// Keep legacy imports in sync with the printed restaurant menu.
import menu from './menu.json';
export const MENU = menu;
export const CATS = [...new Set(menu.map(item => item.cat))];
