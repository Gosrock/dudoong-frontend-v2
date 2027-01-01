'use client';

import Link from 'next/link';

import type { MyEvent } from '@/api/event/schema';
import type { MyHost } from '@/api/host/schema';
import { splitByKeyword } from '@/features/hosting/home/model/hosting-home';
import {
  eventLinesOf,
  homeEventChipOf,
  roleChipOf,
  UNNAMED_HOST,
} from '@/features/hosting/shared/model/home-cards';
import { UNNAMED_EVENT } from '@/features/shared/event-labels';
import { Avatar } from '@/ui/components/Avatar/Avatar';
import { Chip } from '@/ui/components/Chip/Chip';
import { DropdownMenu } from '@/ui/components/DropdownMenu/DropdownMenu';
import { UploadedImage } from '@/ui/components/UploadedImage/UploadedImage';
import { Icon } from '@/ui/icons/Icon';
import { Illustration } from '@/ui/illustrations/Illustration';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import * as s from './HomeCards.css';

type EventItem = MyEvent & { href: string; canDelete: boolean };
type HostItem = MyHost & { href: string };

/**
 * 공연 카드 — DS `Card list`(GUI `2257:51624`, 공연준비_홈_공연있음_모바일 `2257:51614`). 바탕 없음 · 위아래 8 · 포스터 94×133 r4 + 16 +
 * 오른쪽 열(위 상태 칩 · 아래 공연명 16/700 + 호스트 · 날짜 · 시각 · 장소 13 — 접두어 없음, plan P10a 문구) + ⋮ 20.
 * ⋮는 준비중 + 매니저 이상(`canDelete`)일 때만 — 삭제(DE-9)는 확인 뒤 `onDelete`.
 * DS 컴포넌트에 맞는 `src/ui` 부품이 없어(Card list는 도메인 — design-system §3) 화면 css로 그린다.
 */
// FIGMA-CUSTOM: 공연 카드(gui 2257:51624 "Card list") 커스텀 → 커스텀 HomeCards.css.ts. DS 후보(design-system §3 Card list)
export function MyEventCard({
  event,
  deleting,
  onDelete,
  keyword = '',
}: {
  event: EventItem;
  deleting: boolean;
  onDelete: (event: EventItem) => void;
  /** 적용된 검색어 — 이름에서 그 부분만 보라(#509) */
  keyword?: string;
}) {
  // D-day · 준비중 칩은 화면 디자인 보라(DS Concert state chip은 옛것 — 디자이너 답 2026-12-12)
  const chip = homeEventChipOf(event);
  return (
    <li className={s.eventCard} data-testid="my-event" aria-busy={deleting || undefined}>
      {event.posterImageUrl ? (
        // 업로드 포스터(업로드 출처면 `/_next/image` 최적화 — P15). 고정 94×133 → 1x · 2x
        <UploadedImage
          className={s.poster}
          fallback={<Illustration name="poster-placeholder" width={94} className={s.poster} />}
          src={event.posterImageUrl}
          alt=""
          width={94}
          height={133}
          decoding="async"
        />
      ) : (
        <Illustration name="poster-placeholder" width={94} className={s.poster} />
      )}
      <div className={s.eventBody}>
        <div className={s.chipRow}>
          {chip ? (
            <Chip color={chip.color} theme={chip.theme}>
              {chip.label}
            </Chip>
          ) : (
            <span />
          )}
          {event.canDelete && (
            <DropdownMenu
              trigger={
                <button type="button" className={s.menuButton} aria-label="공연 메뉴">
                  <Icon name="more" size={20} />
                </button>
              }
              items={[
                {
                  label: '삭제',
                  danger: true,
                  disabled: deleting,
                  onSelect: () => onDelete(event),
                },
              ]}
            />
          )}
        </div>
        <div className={s.texts}>
          <Link href={event.href} className={s.titleLink}>
            <Txt
              as="span"
              typography="headingSmEmphasized"
              color={colors.textPrimaryLabel}
              lines={2}
              className={s.eventTitle}
            >
              {event.name ? <Highlighted text={event.name} keyword={keyword} /> : UNNAMED_EVENT}
            </Txt>
          </Link>
          <div>
            {eventLinesOf(event).map((line, i) => (
              <Txt
                key={i}
                as="p"
                typography="bodySm"
                color={colors.textSecondaryLabel}
                lines={1}
                className={s.eventLine}
              >
                {line}
              </Txt>
            ))}
          </div>
        </div>
      </div>
    </li>
  );
}

/**
 * 호스트 행 — DS `List`(호스트 행, GUI `300:3065` · `2245:32910` · `2245:32972`, 공연준비_홈_호스트있음_모바일 `39:1503`).
 * 바탕 없음 · 위아래 8 · 아바타 60(사진 없으면 "프로필 이미지 기본") + 12 + 이름 16/700 · "등록된 공연 n" 14(`Body/md`) + 내 역할 칩(large 네모 — 호스트마다 다르다, Design Sync #801).
 * PC는 행 960 · 칩이 960 칸 오른쪽 끝(GUI `2332:3526` · 검색 열림 `2332:3721` — Design Sync #569, #520 🤖 판단과 같음).
 */
// FIGMA-CUSTOM: 호스트 행(gui 300:3065 "List") 커스텀 → 커스텀 HomeCards.css.ts. DS 후보(design-system §3 List 호스트 행)
export function MyHostCard({ host, keyword = '' }: { host: HostItem; keyword?: string }) {
  const role = roleChipOf(host.myRole);
  return (
    <li className={s.hostCard} data-testid="my-host">
      <Avatar size={60} src={host.profileImageUrl} fallback="host" />
      <div className={s.body}>
        <Link href={host.href} className={s.titleLink}>
          <Txt as="span" typography="headingSmEmphasized" color={colors.textPrimaryLabel} lines={1}>
            {host.name ? <Highlighted text={host.name} keyword={keyword} /> : UNNAMED_HOST}
          </Txt>
        </Link>
        <Txt as="p" typography="bodyMd" color={colors.textSecondaryLabel}>
          등록된 공연 {host.eventCount}
        </Txt>
      </div>
      {role && (
        <span className={s.role} data-testid="my-role">
          <Chip size="lg" color={role.color} theme={role.theme}>
            {role.label}
          </Chip>
        </span>
      )}
    </li>
  );
}

/** 이름 안 검색어 부분만 primary 보라(GUI `2331:61300` 공연명 · `2331:61417` 호스트명 — `text/brand-label` #633EE7, Design Sync #509) */
function Highlighted({ text, keyword }: { text: string; keyword: string }) {
  return splitByKeyword(text, keyword).map((part, i) =>
    part.match ? (
      <mark key={i} className={s.match}>
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  );
}
