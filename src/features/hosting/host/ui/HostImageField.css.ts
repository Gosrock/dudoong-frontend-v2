import { style, styleVariants } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { insideBorder } from '@/ui/theme/inset';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 제목 → 상자 8 · 상자 → 안내 8 · 안내 → [기본 이미지로] 8(GUI `1456:4744` · `1524:13302` 간격 8).
 * PC는 제목 → 상자 16(`1522:104351` 간격 16), 나머지 8
 */
export const root = style({ display: 'flex', flexDirection: 'column', gap: vars.space[2] });

export const title = style({
  '@media': { [media.desktop]: { marginBottom: vars.space[2] } },
});

/** 미리보기 상자 — 채움 `surface/container` · 테두리 `surface/default-border` · 모서리 12(GUI `1456:4746` · `1456:4767`). 실패면 빨간 테두리(`1524:13417`) */
const box = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden',
  border: `1px solid ${vars.color.surface.defaultBorder}`,
  borderRadius: vars.radius[4],
  background: vars.color.surface.container,
  selectors: { '&[data-error]': { borderColor: vars.color.status.error } },
});

/** 프로필 160 정사각 · 커버 폭 가득 × 171(모바일 342×171 = 2:1 — #278, PC 960×171 `1496:12788`) */
export const preview = styleVariants({
  PROFILE: [box, { width: 160, height: 160 }],
  COVER: [box, { width: '100%', height: 171 }],
});

export const photo = style({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
});

/** 올리는 중 덮개 — 흰 60%(GUI `1524:13356` #ffffff 60%, 변수 없는 값) */
export const uploadingCover = style({
  position: 'absolute',
  inset: 0,
  background: `color-mix(in srgb, ${vars.color.background.normal} 60%, transparent)`,
});

/** 상자 가운데 [이미지 업로드] — 올리는 중에는 사진 · 덮개 위 */
export const upload = style({
  position: 'relative',
  // 올리는 중 폭 — 모바일 97(`1524:13308`), PC는 버튼 기본 92(`1556:15393`)
  '@media': {
    [media.belowDesktop]: {
      selectors: { '[aria-busy="true"] > &&': { minWidth: 97 } },
    },
  },
});

/** 사진 오른쪽 위 연필 — 상자 바깥 모서리에서 8(`2649:69308` · `2649:69303`). 테두리 1 안쪽부터 재므로 7 */
export const edit = style({
  position: 'absolute',
  top: insideBorder(vars.space[2]),
  right: insideBorder(vars.space[2]),
});

/** 아이콘은 글자(#5F5E5A)와 달리 `text/primary-label`(`1496:12782`). 꺼지면 버튼의 비활성 색을 따른다 */
export const uploadIcon = style({
  selectors: { ':enabled > &': { color: vars.color.text.primaryLabel } },
});

/** 올리는 중 — 글자 · 아이콘 없이 최소 폭만 남는다(`upload`, 높이 48). 이름은 버튼의 `aria-label`이 전한다 */
export const uploadingLabel = style({ display: 'none' });

/** 버튼 자리 가운데 스피너 20 — `brand/primary`(`1524:13364` track · arc #633ee7) */
export const spinner = style({
  color: vars.color.brand.primary,
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  pointerEvents: 'none',
});

/** 칸 아래 안내 · 오류 한 줄 */
export const note = style({ display: 'flex' });

export const actions = style({ display: 'flex', gap: vars.space[2] });
