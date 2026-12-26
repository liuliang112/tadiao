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

// 单条里程碑的状态视图：把「配置 + 已领存档 + 最高层」合成界面需要的三项派生字段。
function milestoneView(entry, claimedIds, best) {
  return {
    ...entry,
    reward: achievementRewardText(entry),
    claimed: claimedIds.has(entry.id),
    unlocked: best >= entry.height,
  };
}

// 高度里程（成就）页的数据源：存档只读一次放进集合，再逐条算领取状态。
// 网页端与微信端都拿这一份结果渲染卡片，两边判定不会分叉。
export function milestoneLedger(platform, bestClean) {
  const claimedIds = new Set(claimedAchievementIds(platform));
  return HEIGHT_MILESTONES.map((entry) => milestoneView(entry, claimedIds, bestClean));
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
    // 界面文案：只描述分享本身，奖励静默发放，因此这里不写任何奖励承诺。
    text: claimed ? "今日已分享 · 明天再来" : "把今日战绩晒给好友",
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
