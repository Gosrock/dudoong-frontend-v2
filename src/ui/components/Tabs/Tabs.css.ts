import { globalStyle, style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { media } from '../../theme/breakpoints';
import { vars } from '../../theme/tokens.css';
import { typography, typographySpecs } from '../../theme/typography.css';

/** Figma tab(`271:1234`): 탭 사이 24 */
export const list = style({
  display: 'flex',
  gap: vars.space[5],
});

const selectedWeight = (spec: { weight: number; lineHeight: string }) => ({
  fontWeight: spec.weight,
  lineHeight: spec.lineHeight,
});

/**
 * Figma tab item(`271:1227`, 2026-10-25 판).
 * - 미선택 `interaction/inactive` Regular, 선택 `text/primary-label`(검정) Bold + 아래 2px 같은 색.
 * - `md` = `type=모바일`: 16(`Label/lg` / `Label/lg-emphasized`), 44h(`271:1225`·`271:1226`).
 * - `lg` = `type=데스크탑`: 20(`Heading/md` / `Heading/md - emphasized`), 44h(GUI 공연 상세 PC `1989:28341` — DS는 선택 48h·미선택 44h).
 * - 미선택 대비(#B8B7B3 on 흰색 2.01:1)는 디자이너 확인 중(design-system §5) — Figma 값대로 둔다.
 */
export const tab = recipe({
  base: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    padding: 0,
    border: 'none',
    borderBottom: '2px solid transparent',
    background: 'transparent',
    color: vars.color.interaction.inactive,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'color 200ms ease',
    '@media': { '(prefers-reduced-motion: reduce)': { transition: 'none' } },
    selectors: {
      '&[data-state="active"]': { color: vars.color.text.primaryLabel },
      // 탭 줄이 가로 스크롤 상자라 바깥 테두리는 잘린다 — 안쪽으로 그린다. 누르거나 탭해서 온 포커스는 감춘다(GUI `1360:25654` 테두리 없음)
      '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: -2 },
      '&[data-quiet-focus]:focus-visible': { outline: 'none' },
      '&:disabled': { cursor: 'not-allowed', color: vars.color.interaction.disabledText },
    },
  },
  variants: {
    /**
     * 고른 탭 아래 2px — 투명한 아래 테두리 자리에 `::after`로 겹쳐 그린다(탭을 바꿀 때 `useTabLineMotion`이 움직인다).
     * false = 밑줄 없음(QR 체크인 GUI `1360:13500`) — `TabList` `underline`
     */
    underline: {
      true: {
        selectors: {
          '&[data-state="active"]::after': {
            content: '""',
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: -2,
            borderBottom: `2px solid ${vars.color.text.primaryLabel}`,
            transformOrigin: 'left',
            pointerEvents: 'none',
          },
        },
      },
      false: { borderBottom: 'none' },
    },
    size: {
      md: [
        typography.labelLg,
        {
          height: 44,
          selectors: {
            '&[data-state="active"]': selectedWeight(typographySpecs.labelLgEmphasized),
          },
        },
      ],
      lg: [
        typography.headingMd,
        {
          height: 44,
          selectors: {
            '&[data-state="active"]': selectedWeight(typographySpecs.headingMdEmphasized),
          },
        },
      ],
      /** 모바일 `md`, 1024부터 `lg` — 같은 DOM으로 폭에 따라 크기만 바꿀 때(2026-11-01 P5b-V 공연 상세 섹션 탭) */
      responsive: [
        typography.labelLg,
        {
          height: 44,
          selectors: {
            '&[data-state="active"]': selectedWeight(typographySpecs.labelLgEmphasized),
          },
          '@media': {
            [media.desktop]: {
              fontSize: typographySpecs.headingMd.size,
              fontWeight: typographySpecs.headingMd.weight,
              lineHeight: typographySpecs.headingMd.lineHeight,
              letterSpacing: typographySpecs.headingMd.letterSpacing,
              selectors: {
                '&[data-state="active"]': selectedWeight(typographySpecs.headingMdEmphasized),
              },
            },
          },
        },
      ],
    },
  },
  defaultVariants: { size: 'md', underline: true },
});

export const panel = style({ outline: 'none' });

/** `TabNav` 링크 목록 — `list`와 같은 사이 24. 넘치면 목록만 가로로 스크롤(스크롤바 숨김) */
export const navList = style([
  list,
  {
    margin: 0,
    padding: 0,
    listStyle: 'none',
    overflowX: 'auto',
    overflowY: 'hidden',
    scrollbarWidth: 'none',
    selectors: { '&::-webkit-scrollbar': { display: 'none' } },
  },
]);

/** 링크 탭은 줄지 않고 밑줄(글자 장식)을 쓰지 않는다 — 선택 밑줄은 `tab`의 `::after` */
export const navItem = style({ display: 'flex', flexShrink: 0 });
globalStyle(`${navItem} > a`, { textDecoration: 'none' });
