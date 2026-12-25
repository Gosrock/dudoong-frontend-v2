import { describe, expect, it } from 'vitest';

import { cameraProblemOf, cameraWaitHint } from './camera-errors';

describe('카메라 안내(이슈 #93 §5)', () => {
  it('켜는 중에는 권한 창 [허용] 안내, 오래 걸리면 다른 방법까지', () => {
    expect(cameraWaitHint(false).description).toContain('[허용]');
    expect(cameraWaitHint(true).description).toContain('[관객이 스캔]');
  });

  it('[다시 켜기]는 브라우저 미지원만 없다(Q287 ①)', () => {
    expect(cameraProblemOf('permission-denied')).toMatchObject({
      title: '카메라 권한이 필요해요',
      canRetry: true,
    });
    for (const kind of ['no-camera', 'in-use', 'unknown'] as const) {
      expect(cameraProblemOf(kind).canRetry).toBe(true);
    }
    for (const kind of ['unsupported', 'insecure-context'] as const) {
      expect(cameraProblemOf(kind)).toMatchObject({
        title: '이 브라우저에서는 카메라를 쓸 수 없어요',
        canRetry: false,
      });
    }
  });
});
