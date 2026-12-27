'use client';

import Link from 'next/link';
import { Fragment } from 'react';

import type { EventDetail } from '@/api/event/schema';
import { formatKstDotDateWeekday } from '@/api/shared/date';
import { eventSchedule, scheduleTimeRange } from '@/features/audience/event/model/event-schedule';
import { toHashtags } from '@/features/audience/event/model/hashtags';
import { IntermediaryNotice } from '@/features/audience/event/ui/IntermediaryNotice';
import { UNNAMED_EVENT } from '@/features/shared/event-labels';
import { hostHref } from '@/features/shared/routes';
import { UploadedImage } from '@/ui/components/UploadedImage/UploadedImage';
import { colors } from '@/ui/theme/colors';
import { kakaoMapLink } from '@/utils/kakao-map';

import * as s from './CheckoutEventSummary.css';

type Fact = {
  label: string;
  value: string;
  /** PC에서 다르게 적는 값(일자 — 모바일 "토요일" · PC "(토)", GUI `1989:31619` · `2301:45951`) */
  desktopValue?: string;
  desktopOnly?: boolean;
  /** 값 옆 회색 밑줄 링크 — PC에만(GUI `2301:45961` [호스트홈으로] · `2301:45966` [지도보기], Design Sync #463) */
  link?: { label: string; href: string; external?: boolean; ariaLabel?: string };
};

/**
 * 체크아웃 맨 위 공연 요약(GUI `1952:50087` — Design Sync #349 · #350~#352): 포스터 + 공연 이름 + 호스트 · 일자 · 시간 · 장소.
 * PC(GUI `2301:45947`, #463 — 공연 상세 `1989:28263`과 같은 요약 표)는 글자 묶음이 포스터의 세로 가운데이고, 호스트 옆 [호스트홈으로] · 장소 옆 [지도보기].
 * 공개 GP-3(헤더 제목에 쓰던 값)을 그대로 쓴다. 아직 못 읽었거나 실패하면 그리지 않는다 — 체크아웃은 이 값 없이도 된다.
 * 값이 없는 줄(장소 미정 등)은 뺀다.
 */
/** 값 글자 + (있으면) 회색 밑줄 링크 — 외부는 새 탭 */
function FactValue({ fact }: { fact: Fact }) {
  const { value, desktopValue, link } = fact;
  if (desktopValue) {
    return (
      <>
        <span className={`${s.factText} ${s.mobileOnly}`}>{value}</span>
        <span className={`${s.factText} ${s.desktopOnly}`}>{desktopValue}</span>
      </>
    );
  }
  if (!link) return <span className={s.factText}>{value}</span>;
  const anchor = link.external ? (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      className={s.subLink}
      aria-label={link.ariaLabel}
    >
      {link.label}
    </a>
  ) : (
    <Link href={link.href} className={s.subLink}>
      {link.label}
    </Link>
  );
  return (
    <span className={s.valueWithLink}>
      <span className={s.factText}>{value}</span>
      {anchor}
    </span>
  );
}

export function CheckoutEventSummary({ event }: { event: EventDetail }) {
  const mapHref = event.place?.name ? kakaoMapLink(event.place) : null;
  const schedule = eventSchedule(event);
  const rows: (Omit<Fact, 'value'> & { value: string | null })[] = [
    {
      label: '호스트',
      value: event.host.name,
      link: { label: '호스트홈으로', href: hostHref(event.host.hostId) },
    },
    {
      label: '일자',
      value: event.startAt ? formatKstDotDateWeekday(event.startAt) : null,
      desktopValue: schedule?.date,
    },
    { label: '시간', value: schedule && scheduleTimeRange(schedule) },
    {
      label: '장소',
      value: event.place?.name ?? null,
      // 공연 상세 [지도보기]와 같은 목적지(카카오맵 새 탭)
      link: mapHref
        ? {
            label: '지도보기',
            href: mapHref,
            external: true,
            ariaLabel: `${event.place?.name ?? ''} 지도보기`,
          }
        : undefined,
    },
    // 태그는 PC에만(GUI `1989:31681`)
    {
      label: '태그',
      value:
        toHashtags(event.tags)
          .map((t) => t.label)
          .join(' ') || null,
      desktopOnly: true,
    },
  ];
  const facts = rows.filter((f): f is Fact => Boolean(f.value));
  return (
    <section className={s.summary} aria-label="공연 정보">
      <span className={s.poster}>
        {event.posterImageUrl && (
          <UploadedImage
            src={event.posterImageUrl}
            alt=""
            width={386}
            height={546}
            sizes="(min-width: 1024px) 193px, 107px"
            className={s.posterImage}
          />
        )}
      </span>
      <div className={s.text}>
        <p className={s.title}>{event.name ?? UNNAMED_EVENT}</p>
        {facts.length > 0 && (
          <dl className={s.facts}>
            {facts.map((f) => (
              <Fragment key={f.label}>
                <dt className={`${s.factLabel} ${f.desktopOnly ? s.desktopOnly : ''}`}>
                  {f.label}
                </dt>
                <dd className={`${s.factValue} ${f.desktopOnly ? s.desktopOnly : ''}`}>
                  <FactValue fact={f} />
                </dd>
              </Fragment>
            ))}
          </dl>
        )}
        {/* 예매 안내 문구(PC만 — GUI `2657:21622`, 코멘트 `2059269688`). 공연 상세 PC와 같이 Figma 견본이 아니라 legal-copy A-1 원문 */}
        <div className={s.notice}>
          <IntermediaryNotice typography="bodySm" color={colors.textTertiary} />
        </div>
      </div>
    </section>
  );
}
