/**
 * Figma 테두리는 상자 안쪽에 그려져(strokeAlign INSIDE) 여백 값에 들어 있다. CSS `border`는 여백 밖에 더해지므로
 * 1px 테두리가 있는(투명 포함) 상자의 여백은 1을 뺀다 — 안 빼면 폭이 2 넓어진다(전수조사 a74 · a76 · h151, 2026-12-26).
 */
export const insideBorder = (padding: string) => `calc(${padding} - 1px)`;
