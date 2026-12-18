/**
 * 与后端 DTO 对齐的前端类型。
 *
 * 对应后端 Java 文件（只读，勿改）：
 * - AuctionController.java             -> AuctionSummary / AuctionDetail / BidForm / BidReceipt / BidHistoryEntry
 * - AuctionSnapshot.java               -> Leader / Result
 * - AuctionStatus.java                 -> AuctionStatus / Phase 枚举
 * - ReviewController.java              -> PendingListing
 * - ReviewForm.java                    -> ReviewInput
 * - SellerListingController.java       -> SellerListing
 * - ListingForm.java                   -> ListingInput
 * - ReviewService.java                 -> Decision (ReviewDecision)
 * - ListingService.java                -> Submitted / Resubmitted
 * - SessionController.java             -> /api/session 返回体 (SessionInfo)
 * - LoginController.java               -> LoginResponse
 * - LoginRequest.java                  -> LoginInput
 * - RegisterRequest.java               -> RegisterInput
 * - LoginResponse.java                 -> LoginResponse
 * - ApiExceptionHandler.java           -> 错误体 (ApiErrorBody)
 * - SessionAccessExceptionHandler.java -> 401/403 错误体（额外含 status 字段，前端忽略）
 *
 * 约定：所有枚举用字符串联合类型（不用 TS enum）；时间字段为 ISO offset 字符串，不转 Date 存储。
 */

/** 角色枚举（后端 session "role" 属性），字符串联合。 */
export type Role = 'BIDDER' | 'SELLER' | 'REVIEWER';

/** 后端 AuctionStatus 枚举值。 */
export type AuctionStatus = 'PENDING' | 'REJECTED' | 'APPROVED' | 'SOLD' | 'UNSOLD' | 'WITHDRAWN';

/** 后端 AuctionStatus.Phase 枚举值。 */
export type Phase =
  | 'PENDING'
  | 'REJECTED'
  | 'UPCOMING'
  | 'OPEN'
  | 'CLOSING'
  | 'SOLD'
  | 'UNSOLD'
  | 'WITHDRAWN';

/** 后端 AuctionSnapshot.Leader record。 */
export interface Leader {
  userId: number;
  displayName: string;
}

/** 后端 AuctionSnapshot.Result record；outcome 仅 SOLD | UNSOLD。 */
export interface Result {
  outcome: 'SOLD' | 'UNSOLD';
  winner: Leader | null;
  finalPrice: number | null;
}

/** AuctionController.AuctionSummary record。 */
export interface AuctionSummary {
  auctionId: number;
  listingId: number;
  title: string;
  community: string | null;
  area: number; // BigDecimal -> JSON number
  layout: string;
  imageUrl: string | null;
  startAt: string;
  endAt: string;
  status: AuctionStatus;
  phase: Phase;
  startPrice: number;
  step: number; // 后端补丁新增
  currentPrice: number | null;
}

/** AuctionController.AuctionDetail record。 */
export interface AuctionDetail extends AuctionSummary {
  address: string;
  serverTime: string; // 以服务器时间为准，避免本机时钟漂移
  minNextPrice: number | null; // 仅 OPEN 返回，可能为 null
  /** FR-24：单次加价上限（PR #3 合并后 OPEN 返回）；旧后端无此字段时不限制上限。 */
  maxNextPrice?: number | null;
  leader: Leader | null;
  result: Result | null;
  /** 卖方用户名。后端已于 docs/BACKEND_CHANGES.md 在 AuctionDetail 中暴露。 */
  sellerName: string | null;
}

/** AuctionController.BidForm。 */
export interface BidForm {
  amount: number;
}

/** AuctionController.BidReceipt。 */
export interface BidReceipt {
  bidId: number;
  auctionId: number;
  amount: number;
  leader: Leader;
  acceptedAt: string;
  endAt?: string;
  extended?: boolean;
}

/** AuctionController.BidHistoryEntry。 */
export interface BidHistoryEntry {
  bidId: number;
  bidder: Leader;
  amount: number;
  acceptedAt: string;
}

/** ReviewController.PendingListing。 */
export interface PendingListing {
  listingId: number;
  auctionId: number;
  sellerId: number;
  sellerName: string;
  status: AuctionStatus;
  title: string;
  address: string;
  community: string | null;
  area: number;
  layout: string;
  imageUrl: string | null;
  startPrice: number;
  step: number;
  startAt: string;
  endAt: string;
}

/** SellerListingController.SellerListing。 */
export interface SellerListing {
  listingId: number;
  auctionId: number;
  title: string;
  address: string;
  community: string | null;
  area: number;
  layout: string;
  imageUrl: string | null;
  startPrice: number;
  step: number;
  startAt: string;
  endAt: string;
  status: AuctionStatus;
  phase: Phase;
  rejectReason: string | null;
  currentPrice: number | null;
  leader: Leader | null;
  result: Result | null;
}

/** SessionController /api/session 返回体。 */
export interface SessionInfo {
  userId: number;
  username: string;
  role: Role;
}

/** LoginController /api/login 返回体（LoginResponse）。 */
export interface LoginResponse {
  userId: number;
  username: string;
  role: Role;
}

/** 注册请求体（RegisterRequest）。 */
export interface RegisterInput {
  username: string;
  password: string;
  role: Role;
}

/** 登录请求体（LoginRequest）。 */
export interface LoginInput {
  username: string;
  password: string;
}

/** 审核请求体（ReviewForm）。 */
export interface ReviewInput {
  decision: 'APPROVE' | 'REJECT';
  reason?: string;
}

/** ReviewService.Decision 返回体。 */
export interface ReviewDecision {
  auctionId: number;
  status: AuctionStatus;
  rejectReason: string | null;
}

/** ListingService.Submitted 返回体。 */
export interface Submitted {
  listingId: number;
  auctionId: number;
  status: AuctionStatus;
}

/** ListingService.Resubmitted 返回体。 */
export interface Resubmitted {
  listingId: number;
  auctionId: number;
  status: AuctionStatus;
  rejectReason: string | null;
}

/** 发布/重提房源请求体（ListingForm）。 */
export interface ListingInput {
  title: string;
  address: string;
  community?: string | null;
  area: number;
  layout: string;
  imageUrl?: string | null;
  startPrice: number;
  step: number;
  startAt: string;
  endAt: string;
}

/** 后端统一错误体（ApiExceptionHandler / SessionAccessExceptionHandler）。 */
export interface ApiErrorBody {
  code: string;
  message: string;
  field?: string;
  currentPrice?: number;
  minNextPrice?: number;
  maxNextPrice?: number;
  retryAfterSeconds?: number;
}

/** 场次列表查询参数（AuctionController.list / AuctionSearch 的 filters）。 */
export interface AuctionFilters {
  /** 后端 keyword 会同时匹配 title / address / layout / community。 */
  keyword?: string;
  title?: string;
  community?: string;
  address?: string;
  layout?: string;
  minArea?: string;
  maxArea?: string;
}

/** 上传图片返回体（前端代理 POST /api/uploads，非后端接口）。 */
export interface UploadResponse {
  url: string;
}
