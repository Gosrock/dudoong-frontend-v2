import { type QueryKey, useQueryClient } from '@tanstack/react-query';

import { hostingAccessOfError } from './hosting-access';

/** 권한을 잃었거나 없어진 리소스인지(403 · 404). 5xx · 네트워크 · 세션 상실은 아니다 */
const isAccessLost = (error: unknown) => hostingAccessOfError(error) !== 'error';

/**
 * 접근을 정하는 조회(GE-3 · GH-6)의 배경 재조회가 403 · 404면 경계로 던진다. `useSuspenseQuery`는 데이터가 있으면 던지지 않아
 * 권한을 잃은 뒤에도 받은 예매자 정보가 화면에 남았다(보안 전수 검토 I7).
 */
export function throwIfAccessLost(error: unknown) {
  if (error && isAccessLost(error)) throw error;
}

/** `<HostingBoundary onError>` — 접근을 잃었으면 `queryKey` 아래 받은 값을 비운다 */
export function usePurgeOnAccessLost(queryKey: QueryKey) {
  const queryClient = useQueryClient();
  return (error: unknown) => {
    if (isAccessLost(error)) queryClient.removeQueries({ queryKey });
  };
}
