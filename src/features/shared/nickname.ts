import { NICKNAME_MAX, NICKNAME_MIN, NOT_BLANK } from '@/api/me/schema';

export type NicknameIssue = 'required' | 'length';

/**
 * 닉네임 판정 — 가입(5b)과 마이페이지(PM-2)가 같이 쓴다(#274, Backend #1070 "길이 기준은 마이페이지와 같다"). 문구는 화면이 정한다.
 * 보낼 값(앞뒤 공백을 지운 것)으로 본다. 길이는 서버(Kotlin `String.length`)와 같은 UTF-16 길이다 — 이모지는 2 이상으로 센다.
 */
export function nicknameIssue(raw: string): NicknameIssue | null {
  const name = raw.trim();
  if (!name || !NOT_BLANK.test(name)) return 'required';
  return name.length < NICKNAME_MIN || name.length > NICKNAME_MAX ? 'length' : null;
}
