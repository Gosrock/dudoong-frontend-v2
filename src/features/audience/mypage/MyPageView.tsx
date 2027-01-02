'use client';

import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useId, useState } from 'react';

import { NICKNAME_MAX, NICKNAME_MIN } from '@/api/me/schema';
import { logoutOrRetry } from '@/features/shared/auth/logout-retry';
import { useLogout } from '@/features/shared/auth/model/useLogout';
import { Avatar } from '@/ui/components/Avatar/Avatar';
import { Button } from '@/ui/components/Button/Button';
import { Input } from '@/ui/components/Input/Input';
import { requiredMark } from '@/ui/components/Input/Input.css';
import { Spinner } from '@/ui/components/Loader/Loader';
import { toast, ToastBottomArea } from '@/ui/components/Toast/Toast';
import { Icon } from '@/ui/icons/Icon';
import { Divider } from '@/ui/primitives/Divider';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import { useProfileEdit } from './model/useProfileEdit';
import * as p from './MyPageView.css';
import { MarketingSetting } from './ui/MarketingSetting';
import * as s from './ui/mypage.css';
import { openWithdraw } from './ui/WithdrawPopup';

const NAME_HELP = `${NICKNAME_MIN}~${NICKNAME_MAX}자로 지어 주세요. 예매자명·입금자명으로 호스트에게 보여요`;

/** 마이페이지 바로가기(와이어 햄버거 `128:2875`의 세 줄 — 아이콘·문구 같음) */
const SHORTCUTS = [
  { href: '/orders', label: '주문내역', icon: 'order-detail' },
  { href: '/mypage/following', label: '관심 호스트', icon: 'favorite' },
  { href: '/mypage/archive', label: '지난 관람 아카이빙', icon: 'archiving' },
] as const;

/**
 * `/mypage` — 한 DOM, 폭마다 다른 화면(CSS).
 * - 모바일: "프로필 설정"(GUI `3002:3529`, Design Sync #912) — 아바타 + 카메라 · 밑줄 닉네임 칸 · 아래 고정 [저장].
 *   🤖 시안에 없지만 여기밖에 길이 없는 것만 남긴다: [기본 이미지로](사진이 있을 때) · 마케팅 수신 철회(법적 의무) · 회원 탈퇴.
 *   바로가기 · 로그아웃은 햄버거 메뉴에 있어 숨긴다.
 * - PC(1024~): 시안이 없어 옛 "마이페이지" 그대로(와이어 `128:2875`).
 * 사진을 바꾸면 세션 키가 바뀌어 헤더 · 햄버거 아바타도 같이 바뀐다. 보호 레이아웃(게이트)이 세션을 확정한 뒤에만 그려진다.
 */
export function MyPageView() {
  // 다시 들어오면 새 폼(뒤로 · 앞으로 가기는 이어서) — patterns §6 `bfcacheId`
  const { bfcacheId } = useRouter();
  return <MyPage key={bfcacheId} />;
}

function MyPage() {
  const { profile, name, image } = useProfileEdit();
  const logout = useLogout();
  const [draft, setDraft] = useState(profile?.name ?? '');
  const nameFormId = useId();
  // 올리는 동안 아바타에 먼저 보이는 고른 사진(브라우저 안 주소). 실패하면 옛 사진으로 돌아간다
  const [preview, setPreview] = useState<string | null>(null);

  const changePhoto = async (file: File) => {
    const url = URL.createObjectURL(file);
    setPreview(url);
    const ok = await image.change(file);
    setPreview(null);
    URL.revokeObjectURL(url);
    if (ok) toast('사진을 바꿨어요', { id: 'profile-photo' });
  };
  const retryPhoto = async () => {
    if (await image.retry()) toast('사진을 바꿨어요', { id: 'profile-photo' });
  };
  const resetPhoto = async () => {
    if (await image.reset()) toast('기본 이미지로 바꿨어요', { id: 'profile-photo' });
  };

  const onSubmitName = (e: FormEvent) => {
    e.preventDefault();
    void name.save(draft).then((ok) => ok && toast('저장했어요', { id: 'profile-saved' }));
  };

  return (
    <main className={`${s.narrowPage} ${p.page}`}>
      {/* 알림이 아래 고정 [저장](높이 128)을 덮지 않게 */}
      <ToastBottomArea bottom={144} />
      <Txt as="h1" typography="headingMdEmphasized" className={s.title}>
        <span className={p.mobileOnly}>프로필 설정</span>
        <span className={p.desktopOnly}>마이페이지</span>
      </Txt>

      <section aria-label="프로필">
        <div className={p.profile}>
          <span className={p.avatarWrap} aria-busy={image.pending || undefined}>
            <Avatar
              size={80}
              src={preview ?? profile?.profileImageUrl}
              alt="프로필 이미지"
              className={p.avatar}
            />
            {/* 올리는 중 — 시안 없음. 호스트 이미지 칸(`1524:13356` · `1524:13364`)과 같은 흰 60% 덮개 + 보라 스피너 */}
            {image.pending && (
              <span className={p.avatarLoading}>
                <Spinner size="md" label="사진을 바꾸는 중이에요" />
              </span>
            )}
            {/* 사진 고르기 — 모바일 카메라(`3002:3566`) · PC 연필(와이어 `128:2875`). 파일 칸은 숨기고 label로 연다 */}
            <label className={p.editBadge} aria-disabled={image.pending || undefined}>
              <Icon name="camera-concept" className={`${p.editIcon} ${p.mobileOnly}`} />
              <Icon name="edit" className={`${p.editIcon} ${p.desktopOnly}`} />
              <VisuallyHidden>프로필 이미지 바꾸기</VisuallyHidden>
              <VisuallyHidden asChild>
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  disabled={image.pending}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) void changePhoto(file);
                  }}
                />
              </VisuallyHidden>
            </label>
          </span>
          <div className={p.profileText}>
            <Txt typography="headingSmEmphasized" lines={1} className={p.desktopOnly}>
              <span data-testid="profile-name">{profile?.name}</span>
            </Txt>
            <Txt
              typography="bodyMd"
              color={colors.textSecondaryLabel}
              lines={1}
              className={p.desktopOnly}
            >
              {profile?.email}
            </Txt>
            {profile?.profileImageUrl && (
              <span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void resetPhoto()}
                  disabled={image.pending}
                >
                  기본 이미지로
                </Button>
              </span>
            )}
          </div>
        </div>
        {image.error && (
          <div className={s.warningNotice} role="alert">
            <Txt typography="labelMd" color={colors.textDangerLabel}>
              {image.error}
            </Txt>
            {image.canRetry && (
              <span>
                <Button variant="secondary" size="sm" onClick={() => void retryPhoto()}>
                  다시 올리기
                </Button>
              </span>
            )}
          </div>
        )}

        <form
          id={nameFormId}
          noValidate
          onSubmit={onSubmitName}
          aria-label="닉네임 바꾸기"
          className={p.nameForm}
        >
          <Input
            look="lineMobile"
            label={
              <>
                닉네임
                <span aria-hidden className={`${requiredMark} ${p.mobileOnly}`}>
                  *
                </span>
              </>
            }
            aria-required
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={NICKNAME_MAX}
            showCount
            error={name.error ?? undefined}
            // 닉네임 = 예매자명·입금자명(서비스 운영자 결정, 이슈 #106 §4 — 화면 안내만 보강). 모바일은 칸 아래 작은 글자로
            helper={NAME_HELP}
          />
          <Txt
            as="p"
            typography="labelSm"
            color={colors.textSecondaryLabel}
            className={`${p.nameHelp} ${p.mobileOnly}`}
          >
            {NAME_HELP}
          </Txt>
        </form>
      </section>

      {/* 모바일은 화면 아래 고정(`3002:3588`), PC는 닉네임 칸 바로 아래 */}
      <div className={p.saveBar}>
        <Button
          type="submit"
          form={nameFormId}
          variant="primary"
          size="md"
          fullWidth
          className={p.saveButton}
          loading={name.pending}
          disabled={name.pending || draft.trim() === profile?.name}
        >
          저장
        </Button>
      </div>

      <Divider variant="section" className={p.desktopOnly} />

      <nav aria-label="마이페이지 메뉴" className={p.desktopOnly}>
        <ul className={s.list}>
          {SHORTCUTS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className={p.menuRow}>
                {/* 이름이 셋 다 filled도 가져 기본값만으로는 타입이 하나로 좁혀지지 않는다 — 모양은 그대로 outline */}
                <Icon name={l.icon} variant="outline" />
                <Txt typography="labelLg">{l.label}</Txt>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <Divider />

      <MarketingSetting />

      <Divider />

      <Flex direction="column">
        <button
          type="button"
          className={`${p.menuRow} ${p.desktopOnly}`}
          onClick={() => void logoutOrRetry(logout.logout)}
          disabled={logout.disabled}
        >
          <Icon name="log-out" />
          <Txt typography="labelLg">로그아웃</Txt>
        </button>
        <button type="button" className={p.menuRow} onClick={openWithdraw}>
          <Txt typography="labelMd" color={colors.textTertiaryLabel}>
            회원 탈퇴
          </Txt>
        </button>
      </Flex>
    </main>
  );
}
