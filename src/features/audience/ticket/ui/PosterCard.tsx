'use client';

import { VisuallyHidden } from '@radix-ui/react-visually-hidden';

import { UploadedImage } from '@/ui/components/UploadedImage/UploadedImage';

import type { CardChip, TicketGroupView } from '../model/ticket-groups';
import { TicketStateChip } from './TicketChips';
import * as s from './TicketTab.css';

/**
 * 묶음(주문) 카드 앞면 — 공연 포스터(`2301:69515` "image 182-1" 294×416 · 모서리 16) + 오른쪽 위 상태 칩.
 * 한 주문에 티켓이 2장 이상이면 뒤에 기운 카드를 하나 겹친다(`2301:69515` — 회전 · 포스터 위 검정 40%).
 * 취소된 티켓은 포스터를 어둡게(`2569:28886` — 검정 30%, #697).
 * 포스터가 없거나 못 읽으면 빈 상자(`surface.imageBg` — Q26 기본안, 공연홈 ConcertCard와 같다).
 */
export function PosterCard({
  group,
  chip,
  stacked,
  canceled,
  label,
  onPress,
}: {
  group: TicketGroupView;
  /** 오른쪽 위 칩 하나 — 지금 페이저로 보는 티켓의 상태(`cardChip`). 옆 카드는 null(GUI `2301:69528` — 가운데 카드에만) */
  chip: CardChip | null;
  /** 여러 장이면 뒤에 기운 카드를 겹친다. 입장 QR 층이 열리면 끈다(GUI `2301:70430` 숨김 — 층 밖으로 비치지 않게) */
  stacked: boolean;
  /** 지금 페이저로 보는 티켓이 취소됨 — 칩과 같은 기준. 옆 카드여도 어둡다 */
  canceled: boolean;
  label: string;
  onPress: (el: HTMLElement) => void;
}) {
  const poster = group.group.event?.posterImageUrl ?? null;
  // FIGMA-CUSTOM: 티켓 카드(gui 2301:69515 "image 182-1") 커스텀 → 커스텀 TicketTab.css.ts. DS 후보(design-system §3)
  return (
    <button type="button" className={s.cardFrame} onClick={(e) => onPress(e.currentTarget)}>
      {/* 이름은 label + 보이는 상태 칩(aria-label로 덮으면 칩이 읽히지 않는다 — WCAG 2.5.3, P14 접근성) */}
      <VisuallyHidden>{`${label} `}</VisuallyHidden>
      {stacked && group.total > 1 && (
        <span className={s.stack} aria-hidden>
          <Poster key={poster ?? ''} src={poster} />
        </span>
      )}
      <span className={s.card} data-canceled={canceled}>
        <Poster key={poster ?? ''} src={poster} />
        <TicketStateChip chip={chip} />
      </span>
    </button>
  );
}

function Poster({ src }: { src: string | null }) {
  if (!src) return null;
  return (
    // 서버 이미지(업로드 출처면 `/_next/image` 최적화 — P15). 카드 폭 `CARD_WIDTH`(TicketTab.css)
    <UploadedImage
      className={s.posterImage}
      src={src}
      alt=""
      width={294}
      height={416}
      sizes="(min-width: 390px) 294px, 76vw"
      decoding="async"
    />
  );
}
