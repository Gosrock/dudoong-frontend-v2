/**
 * iOS WebKit(Safari · 카카오톡 안 · iOS Chrome)에만 걸리는 `@supports` 조건 — `-webkit-touch-callout`은 iOS만 안다.
 * iOS는 글자가 16px보다 작은 입력칸에 포커스가 가면 화면을 확대한다(실기기 2026-12-31). 확대를 막는 `maximum-scale` · `user-scalable=no`는
 * 손가락 확대까지 막아 쓰지 않는다(접근성) — 입력칸 글자를 iOS에서만 16으로 올린다. 다른 기기는 시안 그대로 14
 */
export const IOS_ONLY = '(-webkit-touch-callout: none)';
export const IOS_INPUT_FONT_SIZE = 16;
