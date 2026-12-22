// 成就 / 每日分享奖励的纯数据层：网页与微信小游戏共用同一套判定和日期去重。
// 只依赖 platform.load/save，不碰游戏判定、渲染或Canvas。
import { CURRENCY_NAME, HEIGHT_MILESTONES, DAILY_SHARE_BONUS, craneById, skinById } from "./catalog.js";

const CLAIMED_KEY = "achievementsClaimed";

export function todayKey(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function rewardItemName(item) {
  if (!item) return "";
  if (item.type === "crane") return `塔吊「${craneById(item.id).name}」`;
  if (item.type === "skin") return `箱皮「${skinById(item.id).name}」`;
  return "";
}

export function achievementRewardText(entry) {
  const parts = [];
  if (entry.nuts) parts.push(`${CURRENCY_NAME} +${entry.nuts}`);
  const itemName = rewardItemName(entry.item);
  if (itemName) parts.push(itemName);
  return parts.join(" · ");
}

export function claimedAchievementIds(platform) {
  const value = platform.load(CLAIMED_KEY, []);
  return Array.isArray(value) ? value.filter((id) => typeof id === "string") : [];
}

export function achievementStates(platform, bestClean) {
  const claimed = claimedAchievementIds(platform);
  return HEIGHT_MILESTONES.map((entry) => ({
    ...entry,
    reward: achievementRewardText(entry),
    claimed: claimed.includes(entry.id),
    unlocked: bestClean >= entry.height,
  }));
}

// 返回奖励内容，由调用方自行加到钱包/仓库；只有达成且未领时才写入已领标记。
export function redeemMilestoneReward(platform, id, bestClean) {
  const entry = HEIGHT_MILESTONES.find((item) => item.id === id);
  if (!entry) return { ok: false, reason: "成就不存在" };
  if (bestClean < entry.height) return { ok: false, reason: `到 ${entry.height} 层才能领` };
  const claimed = claimedAchievementIds(platform);
  if (claimed.includes(id)) return { ok: false, reason: "已领取" };
  claimed.push(id);
  platform.save(CLAIMED_KEY, claimed);
  return { ok: true, nuts: entry.nuts || 0, item: entry.item || null, reward: achievementRewardText(entry) };
}

export function dailyShareTicket(platform, now = new Date()) {
  const record = platform.load(DAILY_SHARE_BONUS.flag, null);
  const claimed = Boolean(record && typeof record === "object" && isSameDay(record, todayKey(now)));
  return {
    claimed,
    nuts: DAILY_SHARE_BONUS.nuts,
    text: claimed ? "今天的分享奖励已领" : `今日分享可领 ${DAILY_SHARE_BONUS.nuts} ${CURRENCY_NAME}`,
  };
}

// 旧存档只记了 { date }，新版再多记一个 version 便于以后换结构时不误判。
function isSameDay(record, day) {
  return record.day === day || record.date === day;
}

// 分享成功后再调用；返回 false 表示今天这张票券已经用掉，不会重复发。
export function redeemDailyShareTicket(platform, now = new Date()) {
  if (dailyShareTicket(platform, now).claimed) return false;
  platform.save(DAILY_SHARE_BONUS.flag, { version: 2, day: todayKey(now) });
  return true;
}
