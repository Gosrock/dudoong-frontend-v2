'use client';

import { type IScannerError, Scanner } from '@yudiel/react-qr-scanner';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/ui/components/Button/Button';

import {
  CAMERA_SLOW_MS,
  type CameraProblem,
  cameraProblemOf,
  cameraWaitHint,
} from './camera-errors';
import { CameraNotice } from './CameraNotice';
import * as s from './QrCheckIn.css';
import { applySelfHostedZxing } from './zxing-wasm';

// 판독 엔진 wasm을 jsdelivr가 아니라 우리 출처에서 받는다(P14 보안 — CSP)
applySelfHostedZxing();

export type CameraPhase = 'starting' | 'live' | 'problem';

type Props = {
  /** 한 화면에서 읽은 값 모두 — 그대로 `submitFrame`에 넘긴다. **보이는 동안 0.5초마다 다시 부른다**(중복은 `useHostScan`이 거른다) */
  onScan: (values: string[]) => void;
  /** 카메라 단계 — 화면이 검정 바탕 · 가이드 · 안내 알약 · [전체화면 전환]을 영상이 나올 때(`live`)만 그린다 */
  onPhaseChange?: (phase: CameraPhase) => void;
};

/**
 * 카메라 스캐너(`@yudiel/react-qr-scanner`, plan P13b V). 뒤 카메라 · QR만 · 소리 없음 · 손전등·확대 버튼 없음 · 파인더 없음
 * (가이드는 화면이 Figma 모양으로 그린다).
 * 켜지 못하면(권한 거부·카메라 없음·사용 중·지원 안 함) 카메라 자리에 이유와 [다시 켜기](브라우저 미지원은 없음)를 그린다(GUI `1360:23457` 등, #226 · #230).
 * 영상이 나오기 전(권한 창 대기 등)에는 "켜는 중" 안내를 겹친다(`1349:713` · 오래 걸리면 `1360:23377`, #225 · #229) —
 * 라이브러리는 권한 답을 오류 없이 기다린다(이슈 #93 §5).
 * 카메라가 없는 곳(Playwright·CI)은 여기서 실패 화면이 되고, 판독 값은 `scan-injection`으로 들어온다.
 */
export function CameraScanner({ onScan, onPhaseChange }: Props) {
  const [problem, setProblem] = useState<CameraProblem | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [started, setStarted] = useState(false);
  const [slow, setSlow] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // 영상 재생 시작(`playing`)을 감싼 칸에서 캡처로 듣는다 — 미디어 이벤트는 거품이 일지 않지만 캡처 단계는 지난다
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || problem) return;
    setStarted(false);
    setSlow(false);
    const onPlaying = () => setStarted(true);
    el.addEventListener('playing', onPlaying, true);
    const timer = window.setTimeout(() => setSlow(true), CAMERA_SLOW_MS);
    return () => {
      el.removeEventListener('playing', onPlaying, true);
      window.clearTimeout(timer);
    };
  }, [attempt, problem]);

  const phase: CameraPhase = problem ? 'problem' : started ? 'live' : 'starting';
  useEffect(() => {
    onPhaseChange?.(phase);
  }, [phase, onPhaseChange]);

  if (problem) {
    return (
      <div className={s.cameraNotice} role="alert" data-testid="camera-problem">
        <CameraNotice
          icon="camera-disable-concept"
          title={problem.title}
          description={problem.description}
        />
        {problem.canRetry && (
          <div className={s.noticeAction}>
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                setProblem(null);
                setAttempt((n) => n + 1);
              }}
            >
              다시 켜기
            </Button>
          </div>
        )}
      </div>
    );
  }

  const hint = cameraWaitHint(slow);
  return (
    <div ref={wrapRef} className={s.scannerContainer}>
      {!started && (
        <div className={s.cameraNotice} role="status" data-testid="camera-waiting">
          <CameraNotice icon="camera-concept" title={hint.title} description={hint.description} />
        </div>
      )}
      <Scanner
        key={attempt}
        onScan={(codes) => onScan(codes.map((c) => c.rawValue))}
        // 라이브러리의 중복 제거를 끈다 — 마지막으로 읽은 값을 화면에서 사라진 뒤에도 기억해, 같은 QR을 다시 비추거나 같이 잡힌
        // 둘째 QR만 남기면 부르지 않는다(코드 전수 리뷰 6-1 · 6-2)
        allowMultiple
        onError={(e: IScannerError) => setProblem(cameraProblemOf(e.kind))}
        constraints={{ facingMode: 'environment' }}
        formats={['qr_code']}
        sound={false}
        components={{ finder: false, torch: false, zoom: false, onOff: false }}
        classNames={{ container: s.scannerContainer, video: s.scannerVideo }}
      />
    </div>
  );
}
