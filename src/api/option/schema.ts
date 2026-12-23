import { z } from 'zod';

import { TICKET_OPTIONS_MAX, TICKET_PRICE_MAX } from '../ticket-item/schema';

/*
 * 티켓 옵션(호스팅 센터 P12, 티켓 단위 — Api 2.5.28, 백엔드 #1059 · Frontend #579). 기준: `V2TicketItemController`의 옵션 API ·
 * `dto/request/V2TicketOptionRequest.kt` · 도메인 `V2TicketOptionDomainService`.
 * 옵션은 티켓 하나에 속한다. 읽기는 T-1 `options`(`AppliedTicketOptionSchema`) 하나이고, O-6 · O-7 · O-8 응답은 모두 그 티켓(T-1 모양).
 * 공연 단위 풀(O-1~O-5)은 사용 중단 예정이라 쓰지 않는다. 붙은 옵션은 관객에게 모두 필수 응답이다.
 */

/** 이름 1~20자(`NAME_MAX_LENGTH`) */
export const OPTION_NAME_MAX = 20;
/** 설명 1~50자(앞뒤 공백 제외, **필수** — 넘으면 `Option_Group_400_6`. 수정은 값이 바뀔 때만 검증) */
export const OPTION_DESCRIPTION_MAX = 50;
/** '네' 추가금 0 ~ 1,000만 원(네/아니오만) */
export const OPTION_PRICE_MAX = TICKET_PRICE_MAX;

/** v2에서 만들 수 있는 응답 형식(MULTIPLE_CHOICE는 400 `Option_Group_400_4`) */
export const CREATABLE_OPTION_TYPES = ['SUBJECTIVE', 'YES_NO'] as const;
export type CreatableOptionType = (typeof CREATABLE_OPTION_TYPES)[number];

/** 추가할 옵션 하나. 추가금은 네/아니오만(주관식에 0이 아닌 값은 400 `Option_Group_400_3`) */
export const CreateOptionRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(OPTION_NAME_MAX),
    description: z.string().trim().min(1),
    type: z.enum(CREATABLE_OPTION_TYPES),
    yesAdditionalPrice: z.number().int().min(0).max(OPTION_PRICE_MAX).optional(),
  })
  .strict();
export type CreateOptionRequest = z.infer<typeof CreateOptionRequestSchema>;

/** P10/O-6 티켓에 옵션 추가 — 한 번에 1~10개, 하나라도 틀리면 모두 추가하지 않는다 */
export const AddTicketOptionsRequestSchema = z
  .object({ options: z.array(CreateOptionRequestSchema).min(1).max(TICKET_OPTIONS_MAX) })
  .strict();
export type AddTicketOptionsRequest = z.infer<typeof AddTicketOptionsRequestSchema>;

/**
 * P10/O-7 옵션 부분 수정(키 없음 = 변경 안 함). **응답 형식(`type`) 필드가 없다** — 만든 뒤 바꿀 수 없다(서버가 받지 않는다,
 * `.strict()`가 `type`을 거른다). 잠긴 티켓의 옵션은 이름·설명만(추가금을 바꾸면 `Option_Group_400_5`)
 */
export const UpdateOptionRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(OPTION_NAME_MAX).optional(),
    description: z.string().trim().min(1).optional(),
    yesAdditionalPrice: z.number().int().min(0).max(OPTION_PRICE_MAX).optional(),
  })
  .strict();
export type UpdateOptionRequest = z.infer<typeof UpdateOptionRequestSchema>;
