'use client';

import { useEffect, useRef } from 'react';

import { palette } from '../../theme/palette';
import * as s from './QrCode.css';

export type QrCodeProps = {
  /** 인코딩할 값 그대로(가공하지 않는다 — patterns §17) */
  value: string;
  /** 그림 해상도(px). 화면 크기는 부모 폭을 채운다 — 감싸는 쪽이 폭을 정한다 */
  size?: number;
  /** 스크린 리더 이름(예: "셀프 체크인 QR") */
  label: string;
  className?: string;
  'data-testid'?: string;
};

/**
 * QR 그림(`qr-code-styling`, plan §3 "QR 생성"). 라이브러리가 DOM을 써서 effect 안에서 불러온다(patterns §17).
 * 검정 모듈 · 바탕 없음 · 바깥 여백 없음 — 밝은 바탕과 둘레 여백(quiet zone)은 놓는 쪽이 둔다(티켓 QR은 카드 #F7F7F6 위,
 * gui `2313:1689`).
 * 디자인 시스템에 QR 컴포넌트는 없다(와이어 `108:4693`은 회색 자리만).
 */
export function QrCode({
  value,
  size = 240,
  label,
  className,
  'data-testid': testId,
}: QrCodeProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let disposed = false;
    const el = ref.current;
    if (!el) return;
    el.replaceChildren();
    void import('qr-code-styling').then(({ default: QRCodeStyling }) => {
      if (disposed) return;
      new QRCodeStyling({
        type: 'svg',
        width: size,
        height: size,
        margin: 0,
        data: value,
        qrOptions: { errorCorrectionLevel: 'M' },
        // roundSize를 끄면 칸이 자리에 꼭 맞는다 — 켜면 칸을 정수로 내림해 둘레에 여백이 남는다
        dotsOptions: { color: palette.common.black, type: 'square', roundSize: false },
        backgroundOptions: { color: 'transparent' },
      }).append(el);
    });
    return () => {
      disposed = true;
      el.replaceChildren();
    };
  }, [value, size]);
  return (
    <div
      ref={ref}
      role="img"
      aria-label={label}
      data-value={value}
      data-testid={testId}
      className={[s.root, className].filter(Boolean).join(' ')}
    />
  );
}
