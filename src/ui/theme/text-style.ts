import { media } from './breakpoints';
import { vars } from './tokens.css';
import { type Typography, typographySpecs } from './typography.css';

/** 글자 스타일을 CSS 값으로(같은 DOM에서 PC만 크기를 바꿀 때 — 반응형은 CSS가 정한다, patterns §1) */
export const textOf = (t: Typography) => {
  const s = typographySpecs[t];
  return {
    fontFamily: vars.font[s.font],
    fontSize: s.size,
    fontWeight: s.weight,
    lineHeight: s.lineHeight,
    letterSpacing: s.letterSpacing,
  };
};

/**
 * PC(1024~)에서만 글자 스타일을 바꾼다 — `<Txt typography="모바일 값" className={style(desktopText('PC 값'))}>`.
 * `&&`로 Txt의 typography 클래스보다 특이도를 올려 CSS 파일 순서에 기대지 않는다.
 */
export const desktopText = (t: Typography) => ({
  '@media': { [media.desktop]: { selectors: { '&&': textOf(t) } } },
});
