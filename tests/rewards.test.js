import assert from "node:assert/strict";
import test from "node:test";
import { CURRENCY_NAME, HEIGHT_MILESTONES } from "../src/catalog.js";
import {
  achievementRewardText,
  achievementStates,
  redeemMilestoneReward,
  dailyShareTicket,
  redeemDailyShareTicket,
  todayKey,
} from "../src/rewards.js";

function fakePlatform() {
  const store = new Map();
  return {
    store,
    load(key, fallback) { return store.has(key) ? store.get(key) : fallback; },
    save(key, value) { store.set(key, value); },
  };
}

test("todayKey uses local calendar day with zero padding", () => {
  assert.equal(todayKey(new Date(2026, 10, 4, 23, 59)), "2026-11-04");
  assert.equal(todayKey(new Date(2026, 0, 9)), "2026-01-09");
});

test("height achievements unlock at their milestone and pay only once", () => {
  const platform = fakePlatform();
  const first = HEIGHT_MILESTONES[0];
  const locked = redeemMilestoneReward(platform, first.id, first.height - 1);
  assert.equal(locked.ok, false);
  assert.match(locked.reason, /层才能领/);
  const granted = redeemMilestoneReward(platform, first.id, first.height);
  assert.equal(granted.ok, true);
  assert.equal(granted.nuts, first.nuts);
  assert.equal(redeemMilestoneReward(platform, first.id, first.height).ok, false);
  const states = achievementStates(platform, first.height);
  assert.equal(states[0].claimed, true);
  assert.equal(states[1].unlocked, false);
  assert.match(achievementRewardText(first), new RegExp(CURRENCY_NAME));
});

test("skin and crane achievements grant their item and mark claimed", () => {
  const platform = fakePlatform();
  for (const entry of HEIGHT_MILESTONES.filter((item) => item.item)) {
    const granted = redeemMilestoneReward(platform, entry.id, entry.height);
    assert.equal(granted.ok, true, entry.id);
    assert.deepEqual(granted.item, entry.item);
    assert.equal(granted.nuts, 0);
  }
  assert.equal(
    platform.store.get("achievementsClaimed").length,
    HEIGHT_MILESTONES.filter((entry) => entry.item).length,
  );
});

test("daily share reward is paid once per local day", () => {
  const platform = fakePlatform();
  const morning = new Date(2026, 10, 24, 9, 0);
  const evening = new Date(2026, 10, 24, 22, 0);
  const nextDay = new Date(2026, 10, 25, 8, 0);
  assert.equal(dailyShareTicket(platform, morning).claimed, false);
  assert.equal(redeemDailyShareTicket(platform, morning), true);
  assert.equal(dailyShareTicket(platform, morning).claimed, true);
  assert.equal(redeemDailyShareTicket(platform, evening), false);
  assert.equal(dailyShareTicket(platform, nextDay).claimed, false);
  assert.equal(redeemDailyShareTicket(platform, nextDay), true);
});
