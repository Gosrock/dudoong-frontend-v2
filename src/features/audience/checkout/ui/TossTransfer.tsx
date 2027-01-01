'use client';

import { useEffect, useRef } from 'react';

import { button } from '@/ui/components/Button/Button.css';
import { QrCode } from '@/ui/components/QrCode/QrCode';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';
import { trackOncePerScreen } from '@/utils/analytics/gtag';

import { takeTossAutoOpen } from '../model/toss-transfer';
import { useCanOpenTossApp } from '../model/useCanOpenTossApp';
import * as s from './TossTransfer.css';

/**
 * 토스로 송금하는 자리 — 휴대폰은 [토스 앱에서 송금하기], PC는 같은 링크를 담은 QR. 주문 완료 화면과 주문상세(승인 대기)가 같이 쓴다.
 * 디자인 없음(🤖 design-requests Q341). 토스가 열렸는지 · 입금했는지는 알 수 없어 상태를 말하지 않고, 안 열릴 때의 길(계좌 복사)을 늘 적는다.
 * 링크(계좌 · 금액)는 로그에 남기지 않는다.
 *
 * `autoOpenOrderUuid` — 방금 만든 주문이면 마운트 때 한 번 누른 것처럼 토스를 연다(`reserveTossAutoOpen`). 응답을 기다린 뒤라
 * 브라우저가 막을 수 있다 — 막혀도 버튼이 그대로 있다
 */
export function TossTransfer({
  link,
  autoOpenOrderUuid,
}: {
  link: string;
  autoOpenOrderUuid?: string;
}) {
  const canOpenApp = useCanOpenTossApp();
  const appLink = useRef<HTMLAnchorElement>(null);
  /** 아래 `click()`이 부른 onClick인지 — 사람이 누른 것과 가른다 */
  const opening = useRef(false);
  useEffect(() => {
    // 예약은 PC에서도 비운다 — 나중에 터치로 바뀌어도 저절로 열리지 않게
    if (!autoOpenOrderUuid || !takeTossAutoOpen(autoOpenOrderUuid)) return;
    opening.current = true;
    appLink.current?.click();
    opening.current = false;
  }, [autoOpenOrderUuid]);
  useEffect(() => {
    if (canOpenApp === false) trackOncePerScreen('view_toss_qr', {});
  }, [canOpenApp]);

  if (canOpenApp === null) return null;
  if (canOpenApp) {
    return (
      <Flex direction="column" gap={2} fullWidth>
        <a
          ref={appLink}
          href={link}
          data-testid="toss-link"
          onClick={() => {
            const method = opening.current ? 'auto' : 'button';
            trackOncePerScreen('open_toss', { method }, method);
          }}
          className={button({ variant: 'primary', size: 'lg', fullWidth: true })}
        >
          토스 앱에서 송금하기
        </a>
        <Txt as="p" typography="labelSm" color={colors.textSecondaryLabel} align="center">
          토스가 열리지 않으면 계좌번호를 복사해 은행 앱에서 입금해 주세요.
        </Txt>
      </Flex>
    );
  }
  return (
    <Flex direction="column" align="center" gap={4} fullWidth className={s.qrCard}>
      <div className={s.qr}>
        <QrCode value={link} size={200} label="토스 송금 QR" data-testid="toss-qr" />
      </div>
      <Flex direction="column" align="center" gap={1}>
        <Txt as="p" typography="labelMdEmphasized" color={colors.textPrimaryLabel} align="center">
          휴대폰 카메라로 QR을 찍어 토스로 송금해 주세요
        </Txt>
        <Txt as="p" typography="labelSm" color={colors.textSecondaryLabel} align="center">
          토스가 열리지 않으면 계좌번호를 복사해 입금해 주세요.
        </Txt>
      </Flex>
    </Flex>
  );
}
