import assert from "node:assert/strict";
import test from "node:test";
import { ACHIEVEMENTS } from "../src/catalog.js";
import {
  achievementRewardText,
  achievementStates,
  claimAchievement,
  dailyShareState,
  markDailyShareClaimed,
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
  const first = ACHIEVEMENTS[0];
  const locked = claimAchievement(platform, first.id, first.height - 1);
  assert.equal(locked.ok, false);
  assert.match(locked.reason, /层才能领/);
  const granted = claimAchievement(platform, first.id, first.height);
  assert.equal(granted.ok, true);
  assert.equal(granted.nuts, first.nuts);
  assert.equal(claimAchievement(platform, first.id, first.height).ok, false);
  const states = achievementStates(platform, first.height);
  assert.equal(states[0].claimed, true);
  assert.equal(states[1].unlocked, false);
  assert.match(achievementRewardText(first), /螺母/);
});

test("skin and crane achievements grant their item and mark claimed", () => {
  const platform = fakePlatform();
  for (const entry of ACHIEVEMENTS.filter((item) => item.item)) {
    const granted = claimAchievement(platform, entry.id, entry.height);
    assert.equal(granted.ok, true, entry.id);
    assert.deepEqual(granted.item, entry.item);
    assert.equal(granted.nuts, 0);
  }
  assert.equal(
    platform.store.get("achievementsClaimed").length,
    ACHIEVEMENTS.filter((entry) => entry.item).length,
  );
});

test("daily share reward is paid once per local day", () => {
  const platform = fakePlatform();
  const morning = new Date(2026, 10, 24, 9, 0);
  const evening = new Date(2026, 10, 24, 22, 0);
  const nextDay = new Date(2026, 10, 25, 8, 0);
  assert.equal(dailyShareState(platform, morning).claimed, false);
  assert.equal(markDailyShareClaimed(platform, morning), true);
  assert.equal(dailyShareState(platform, morning).claimed, true);
  assert.equal(markDailyShareClaimed(platform, evening), false);
  assert.equal(dailyShareState(platform, nextDay).claimed, false);
  assert.equal(markDailyShareClaimed(platform, nextDay), true);
});
