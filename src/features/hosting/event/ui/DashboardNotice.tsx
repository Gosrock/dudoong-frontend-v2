'use client';

import type { ReactNode } from 'react';

import { Icon } from '@/ui/icons/Icon';
import { Txt } from '@/ui/primitives/Txt';

import * as s from './DashboardNotice.css';

/** 대시보드 맨 아래 안내 칸(유의사항 · 공연 취소) — 느낌표 아이콘 + 제목 + 본문, 필요하면 아래 버튼 */
export function DashboardNotice({
  title,
  titleId,
  children,
  action,
}: {
  title: string;
  titleId?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={action ? `${s.notice} ${s.withAction}` : s.notice}>
      <span className={s.icon} aria-hidden>
        <Icon name="circle-request" />
      </span>
      <Txt as="h2" typography="labelLgEmphasized" className={s.title} id={titleId}>
        {title}
      </Txt>
      <Txt as="p" typography="bodySm" className={s.body}>
        {children}
      </Txt>
      {action && <div className={s.action}>{action}</div>}
    </div>
  );
}
