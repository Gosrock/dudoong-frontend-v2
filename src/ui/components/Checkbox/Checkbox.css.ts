import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { vars } from '../../theme/tokens.css';
import { typography } from '../../theme/typography.css';

/**
 * Figma Checkbox `Box`(`120:1249`): 20, `type` round(모서리 16 `Space/4` — 20의 원형) · square(모서리 4 `Space/1`, 2026-11-01) ·
 * no fill(바운딩 없는 ✓만, 2026-11-29 #400 — 코드 `shape="none"`). 꺼짐은 2px 테두리 `text/primary-label`, 켜짐은 채움 `text/primary-label`(검정)
 * + 체크 `text/on-brand`(20 틀 전체에 그린 ✓ 7.5×6.75 · 선 2 — `490:265` · `751:1608`, 아이콘 `check` 20). disabled는 같은 자리에 `interaction/disabled`.
 */
export const root = recipe({
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: 20,
    height: 20,
    padding: 0,
    // 미선택 테두리 `interaction/inactive`(DS 2026-10-31T17:25Z 판 — 옛 `text/primary-label`), 선택은 아래 검정
    border: `2px solid ${vars.color.interaction.inactive}`,
    background: 'transparent',
    color: vars.color.text.onBrand,
    cursor: 'pointer',
    selectors: {
      '&[data-state="checked"]': {
        borderColor: vars.color.text.primaryLabel,
        background: vars.color.text.primaryLabel,
      },
      '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
      '&:disabled': { cursor: 'not-allowed', borderColor: vars.color.interaction.disabled },
      '&:disabled[data-state="checked"]': { background: vars.color.interaction.disabled },
    },
  },
  variants: {
    shape: {
      // Figma는 16(`Space/4`)이지만 20의 반을 넘어 원형과 같다 — design-system §4 "높이 절반 이상은 원형"
      round: { borderRadius: vars.radius.full },
      square: { borderRadius: vars.radius[1] },
      /**
       * Figma `type=no fill`(`1041:759` · `1041:838`, Design Sync #400 — 2026-11-29): 테두리 · 채움 없이 ✓만.
       * 꺼짐 ✓ `text/disabled-label`(#DDDCDA) · 켜짐 ✓ `text/primary-label`. Figma에는 `Status=disabled` 두 변형뿐 —
       * 🤖 켤 수 있는 상태도 같은 색(필수 체크리스트처럼 눌러서 켜는 칸이 아닌 곳에 쓴다)
       */
      none: {
        borderColor: 'transparent',
        borderRadius: vars.radius.full,
        color: vars.color.text.disabledLabel,
        selectors: {
          '&[data-state="checked"], &:disabled[data-state="checked"]': {
            borderColor: 'transparent',
            background: 'transparent',
            color: vars.color.text.primaryLabel,
          },
          '&:disabled': { borderColor: 'transparent' },
        },
      },
    },
    /**
     * 켜짐 색 — `default` 검정(DS `Box`) · `brand` 보라. FIGMA-CUSTOM: 공연 취소 확인 체크(gui 1913:37303 · 1913:37541 "Box" — 채움
     * #633EE7 덮어쓰기, Design Sync #326 · #332) 커스텀 → 화면대로(R1) 변형을 더했다. DS 후보(`Box` 보라 켜짐)
     */
    tone: {
      default: {},
      brand: {
        selectors: {
          '&[data-state="checked"]': {
            borderColor: vars.color.brand.primary,
            background: vars.color.brand.primary,
          },
        },
      },
    },
  },
  defaultVariants: { shape: 'round', tone: 'default' },
});

export const indicator = style({ display: 'inline-flex', flexShrink: 0 });

/** `CheckboxMark` — 입력이 아니라 손가락 모양을 풀고 상자 크기를 테두리 안으로 */
export const mark = style({ boxSizing: 'border-box', cursor: 'inherit' });

export const label = style([
  typography.bodyLg,
  {
    display: 'inline-flex',
    alignItems: 'center',
    gap: vars.space[2],
    color: vars.color.text.primaryLabel,
    cursor: 'pointer',
    selectors: {
      '&[data-disabled="true"]': {
        // FIGMA-CUSTOM: 잠긴 글자는 `text/primary-label` 40%(GUI 티켓 수정 `2448:9519` · `2448:9724` — 흰 바탕에서 #A1A1A1)
        color: `color-mix(in srgb, ${vars.color.text.primaryLabel} 40%, transparent)`,
        cursor: 'not-allowed',
      },
    },
  },
]);
