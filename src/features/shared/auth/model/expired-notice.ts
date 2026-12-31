/**
 * 로그인이 풀렸을 때 만료 화면(`/login/expired`)에 더할 안내(이슈 #783). 주소에는 **코드만** 싣고 문구는 여기서 고른다 —
 * 주소를 고쳐도 다른 글을 띄울 수 없다. 주소에 있으니 새로고침해도 남고, 다음 만료는 새 주소라 따라가지 않는다.
 */
export const EXPIRED_NOTICE_PARAM = 'notice';

const MESSAGES = {
  /** 주문이 만들어지지 않은 게 확실하다 */
  'order-not-placed': '주문이 아직 접수되지 않았어요. 다시 로그인한 뒤 주문을 마쳐 주세요.',
  /** 접수됐는지 모른다 — "접수되지 않았다"고 하면 두 번 주문 · 두 번 입금하게 된다 */
  'order-unknown':
    '주문이 이미 접수됐을 수 있어요. 다시 로그인한 뒤 주문내역에서 먼저 확인해 주세요.',
} as const;

export type ExpiredNotice = keyof typeof MESSAGES;

/** 주소의 값 → 문구. 모르는 값이면 `null` */
export const expiredNoticeMessage = (code: string | null): string | null =>
  code !== null && Object.hasOwn(MESSAGES, code) ? MESSAGES[code as ExpiredNotice] : null;

/** 만료 화면에 더할 것 */
export type SessionLostContext = {
  notice: ExpiredNotice;
  /** 로그인 뒤 돌아갈 곳. 없으면 지금 주소 */
  returnTo?: string;
};

let current: SessionLostContext | null = null;

/**
 * 돌려준 함수를 부를 때까지, **어느 요청에서든** 로그인이 풀리면 이 안내를 싣는다. 화면이 알아차리기 전에 이동이 시작되므로
 * (`onSessionLost`) 미리 걸어 둔다
 */
export function holdSessionLostContext(context: SessionLostContext): () => void {
  current = context;
  return () => {
    if (current === context) current = null;
  };
}

export const heldSessionLostContext = () => current;
