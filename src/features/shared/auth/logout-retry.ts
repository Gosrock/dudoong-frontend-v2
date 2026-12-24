import { delay } from 'es-toolkit';

import type { ConfirmOptions } from '@/ui/components/EasyOverlay/EasyOverlay';

import { leaveAfterLogout, type useLogout } from './model/useLogout';

/** 누른 뒤 창이 뜰 때까지 다시 누름을 막는다 — 요청이 빨리 실패하면 두 번 누르기의 둘째가 요청을 또 보내 창이 겹쳤다 */
let running = false;

/** 창이 뜨기를 기다리는 최대 시간(ms) — 뜨기 전에 경로 이동으로 사라지면 알림이 오지 않는다. 버튼이 영영 막히지 않게 푼다 */
const OPEN_WAIT_MS = 1000;

/**
 * [로그아웃] 버튼이 부르는 것 — 실패하면 아직 로그인 상태임을 알리는 확인 창을 띄우고 [다시 시도]로 다시 부른다.
 * 토스트(3초)만으로는 로그아웃된 줄 알고 자리를 뜰 수 있어 창으로 남긴다. 다시 실패하면 창은 열린 채 토스트만 다시 뜬다
 * (patterns §6 확인 창 계약). 디자인 없음 — DS `Popup` 그대로.
 *
 * 확인 창은 실패했을 때만 불러온다 — PC 상단 바가 이 파일을 쓰는데, 확인 창(vaul 포함)을 셸 첫 화면 번들에 넣지 않는다
 * (`openShellDrawer`와 같은 이유). 연결이 끊겨 불러오지 못하면 토스트만 남는다(버튼은 다시 누를 수 있다).
 */
export async function logoutOrRetry(logout: ReturnType<typeof useLogout>['logout']) {
  if (running) return;
  running = true;
  try {
    if (await logout()) return;
    const popup = await import('@/ui/components/EasyOverlay/EasyOverlay').catch(() => null);
    if (popup) await Promise.race([openRetry(popup.openConfirm, logout), delay(OPEN_WAIT_MS)]);
  } finally {
    // 창이 뜰 때까지만 막고 닫힐 때까지 기다리지 않는다 — 창이 뜨면 뒤의 버튼은 눌리지 않고, 경로 이동으로 사라진 창의 Promise는 끝나지 않는다
    running = false;
  }
}

/** 창이 뜨면 끝난다. 부르자마자 풀면 창이 그려지기 전의 둘째 누름이 요청을 또 보내 창이 겹친다 */
function openRetry(
  openConfirm: (options: ConfirmOptions) => Promise<boolean>,
  logout: ReturnType<typeof useLogout>['logout'],
) {
  return new Promise<void>((opened) => {
    void openConfirm({
      title: '로그아웃하지 못했어요',
      description: '아직 로그인된 상태예요. 함께 쓰는 기기라면 꼭 다시 시도해 주세요.',
      cancelLabel: '닫기',
      confirmLabel: '다시 시도',
      onConfirm: () => logout({ leave: false }),
      onOpened: opened,
    }).then((done) => {
      // 이동은 창이 닫힌 뒤에 — 먼저 이동하면 창이 기록을 되돌리며(`history.back`) 이동이 취소돼 앞사람 화면이 남는다(`useCloseOnBack` release)
      if (done) leaveAfterLogout();
    });
  });
}
