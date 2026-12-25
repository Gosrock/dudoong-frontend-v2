import type { ElementType } from 'react';

import { Icon } from '../../icons/Icon';
import { Txt } from '../../primitives/Txt';
import { Skeleton } from '../Skeleton/Skeleton';
import * as s from './EntranceCard.css';

export type EntranceCardProps = {
  /** 입장 수 */
  entered: number;
  /** 분모 — 발급 수(판매 장수가 아니다, plan P13a). 0이면 0/0 */
  total: number;
  /** 아래 링크("QR 체크인 열기") */
  action?: { href: string; label: string };
  /** 불러오는 중 — 제목만 글자, 숫자 · 막대 · 링크 자리는 스켈레톤(GUI `1887:2127`, Design Sync #629). 숫자 · `action`은 쓰지 않는다 */
  loading?: boolean;
  linkAs?: ElementType;
  title?: string;
  'data-testid'?: string;
};

/**
 * FIGMA-CUSTOM: 불러오는 중(gui 2523:7387 "입장 현황_스켈레톤") DS `입장 현황`에 없는 모양을 화면에 직접 그림 → 화면대로 `loading` 변형. DS 후보
 * 숫자 72×23 · 막대 전체 폭 10 · 링크 자리 102×17
 */
function LoadingBody({ testId }: { testId?: string }) {
  return (
    <div className={s.loading} data-testid={testId}>
      <div className={s.figure}>
        <span className={s.countSkeleton}>
          <Skeleton width={72} height={23} />
        </span>
        <Skeleton shape="circle" width="100%" height={10} />
      </div>
      <span className={s.actionSkeleton}>
        <Skeleton width={102} height={17} />
      </span>
    </div>
  );
}

/**
 * 대시보드 입장 현황 카드 — 디자인 시스템 `입장 현황`(`652:1902`). 숫자 "입장/발급" + 진행 막대 + "QR 체크인 열기 →".
 */
export function EntranceCard({
  entered,
  total,
  action,
  loading = false,
  linkAs: LinkTag = 'a',
  title = '입장 현황',
  'data-testid': testId,
}: EntranceCardProps) {
  const ratio = total === 0 ? 0 : Math.min(entered / total, 1);
  return (
    <section
      className={s.card}
      aria-label={title}
      aria-busy={loading || undefined}
      data-testid={testId}
    >
      <Txt as="h2" typography="headingMd2Emphasized" className={s.title}>
        {title}
      </Txt>
      {loading ? (
        <LoadingBody testId={testId && `${testId}-loading`} />
      ) : (
        <>
          <div className={s.figure}>
            <Txt typography="headingLgEmphasized" className={s.count}>
              {entered.toLocaleString('ko-KR')}/{total.toLocaleString('ko-KR')}
            </Txt>
            <div
              className={s.track}
              role="progressbar"
              aria-label={`${title} — 발급 ${total}장 중 ${entered}장 입장`}
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={entered}
            >
              <div className={s.fill} style={{ width: `${ratio * 100}%` }} />
            </div>
          </div>
          {action && (
            <LinkTag href={action.href} className={s.action}>
              <Txt typography="labelLgEmphasized" className={s.actionLabel}>
                {action.label}
              </Txt>
              <span className={s.actionIcon} aria-hidden>
                <Icon name="forward" />
              </span>
            </LinkTag>
          )}
        </>
      )}
    </section>
  );
}
