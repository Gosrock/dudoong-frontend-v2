import { style } from '@vanilla-extract/css';

export const bell = style({ position: 'relative', display: 'inline-flex' });

/** 새 알림 점 — FIGMA-CUSTOM: 24 아이콘의 왼쪽 위에서 (20, -4), 8×8(GUI 햄버거 `1047:19428`) */
export const bellDot = style({ position: 'absolute', top: -4, left: 20 });
