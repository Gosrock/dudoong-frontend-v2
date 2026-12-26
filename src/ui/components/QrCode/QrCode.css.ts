import { globalStyle, style } from '@vanilla-extract/css';

/** QR 그림 자리 — 부모 폭을 채우는 정사각형. 그림(svg)이 자리를 채운다 */
export const root = style({
  display: 'flex',
  width: '100%',
  alignItems: 'center',
  justifyContent: 'center',
  aspectRatio: '1 / 1',
  flexShrink: 0,
});

globalStyle(`${root} > svg`, {
  display: 'block',
  width: '100%',
  height: '100%',
  // 칸마다 따로 그린 네모 사이로 바탕이 비치지 않게 가장자리를 화면 점에 맞춘다
  shapeRendering: 'crispEdges',
});
