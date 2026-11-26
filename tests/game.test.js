import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { SCENES, StackGame } from "../src/game.js";
import { CRANES, skinById, craneById, backgroundById } from "../src/catalog.js";

test("a watched ad grants one extra continue after the free one", () => {
  let continues = 0;
  const game = Object.create(StackGame.prototype);
  Object.assign(game, {
    state: "over",
    usedContinue: false,
    adContinueUsed: false,
    assisted: false,
    angle: 0.16,
    targetAngle: 0.12,
    angularVelocity: 0.7,
    dropBox: { x: 1 },
    height: 9,
    cleanHeight: 9,
    score: 900,
    demoMode: false,
    hooks: { onContinue: () => { continues += 1; } },
  });

  game.continueGame({ rewarded: true });
  assert.equal(game.state, "over");
  game.continueGame();
  assert.equal(game.state, "swing");

  game.state = "over";
  game.continueGame({ rewarded: true });
  assert.equal(game.adContinueUsed, true);
  assert.equal(game.state, "swing");

  game.state = "over";
  game.continueGame({ rewarded: true });
  assert.equal(game.state, "over");
  assert.equal(continues, 2);
});

test("a failed run can continue exactly once", () => {
  let continues = 0;
  const game = Object.create(StackGame.prototype);
  Object.assign(game, {
    state: "over",
    usedContinue: false,
    assisted: false,
    angle: 0.16,
    targetAngle: 0.12,
    angularVelocity: 0.7,
    dropBox: { x: 1 },
    height: 9,
    cleanHeight: 9,
    score: 900,
    demoMode: false,
    hooks: { onContinue: () => { continues += 1; } },
  });

  game.continueGame();
  assert.equal(game.state, "swing");
  assert.equal(game.usedContinue, true);
  assert.equal(game.assisted, true);
  assert.equal(game.dropBox, null);
  assert.equal(continues, 1);

  game.state = "over";
  game.continueGame();
  assert.equal(game.state, "over");
  assert.equal(continues, 1);
});

test("three-layer signature fx render on every crane without touching game state", () => {
  const noop = () => {};
  const ctx = {};
  for (const k of ["save", "restore", "beginPath", "moveTo", "lineTo", "arc", "ellipse",
    "quadraticCurveTo", "bezierCurveTo", "closePath", "translate", "rotate", "stroke", "fill",
    "fillRect", "strokeRect", "clearRect", "rect", "clip", "scale", "setTransform", "fillText", "strokeText"]) ctx[k] = noop;
  for (const k of ["fillStyle", "strokeStyle", "lineWidth", "lineCap", "lineJoin",
    "globalAlpha", "shadowBlur", "shadowColor", "filter", "font", "textAlign"]) ctx[k] = "";
  // 星云命中特效用径向渐变画星云光晕。
  ctx.createRadialGradient = () => ({ addColorStop: noop });
  ctx.createLinearGradient = () => ({ addColorStop: noop });
  const ids = [
    "glacier", "sakura", "abyss", "volt", "jade", "nebula",
    "steampunk", "phoenix", "nano",
  ];
  for (const id of ids) {
    const style = CRANES.find((item) => item.id === id);
    const game = Object.create(StackGame.prototype);
    Object.assign(game, {
      craneStyle: { ...style, fill: style.fill, edge: style.edge },
      worldTime: 1.3,
      state: "swing",
    });
    assert.doesNotThrow(() => {
      game.drawCraneAmbient(ctx);
      game.drawSignatureRope(ctx, { x: 196, y: 116 }, { x: 210, y: 300 });
      game.drawSignatureAim(ctx, id, 210, 300);
      game.drawSignatureFx(ctx, id, style.accent, 0.5, 0.6);
      // 连击命中升级层：1/3/5/10 四档越高越强，纯绘制不抛错。
      for (const stage of [1, 2, 3, 4]) game.drawComboImpactBoost(ctx, id, stage, 0.5, 0.6, 210, 300);
      // 塔顶发射类命中特效：不抛错，且在超出时间窗后直接返回。
      if (id === "volt") { for (const tier of [0, 1, 2]) game.drawVoltBolt(ctx, 210, 300, 0.8, tier); }
      if (id === "nebula") { for (const stage of [0, 1, 2, 3, 4]) game.drawNebulaBeam(ctx, 210, 300, 0.8, stage); }
      if (id === "steampunk") game.drawSteamBlast(ctx, 210, 300, 0.8);
    }, id);
  }
});

test("tower-top launch fx stay in the render layer only", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(here, "../src/game.js"), "utf8");
  for (const name of ["drawNebulaBeam", "drawSteamBlast"]) {
    const start = source.indexOf(`${name}(ctx, landX, landY, life`);
    assert.ok(start >= 0, `${name} exists`);
    const body = source.slice(start, source.indexOf("\n  }\n", start));
    // 发射特效只读 life 派生的 t/p，不读写任何游戏状态字段。
    assert.doesNotMatch(body, /this\.(blocks|height|stability|score|angle|dropBox|combo|state)/);
    assert.match(body, /if \(t > 0\.\d+\) return/);
  }
  // 星云能量射线必须始终是一条直线；强化靠加粗 + 逐级变暗到近黑 + 空间涟漪，不分股、不画螺旋弧线。
  const nebula = source.slice(
    source.indexOf("drawNebulaBeam(ctx, landX, landY, life, tier = 0)"),
    source.indexOf("// 蒸汽命中："),
  );
  assert.match(nebula, /const strands = 1/);
  assert.match(nebula, /始终只有一条直线射线/);
  assert.match(nebula, /逐级加粗/);
  assert.match(nebula, /变成暗黑色|转深紫近黑/);
  assert.match(nebula, /空间涟漪/);
  assert.match(nebula, /ctx\.lineTo\(b\.x, b\.y\)/);
  assert.doesNotMatch(nebula, /quadraticCurveTo|swirl|spiral/);
  assert.match(nebula, /const rings = 3 \+ level/);
});

test("tower-top combo ring removed; combo feedback lives only in themed impact boost", () => {
  const noop = () => {};
  const ctx = {};
  for (const k of ["save", "restore", "beginPath", "moveTo", "lineTo", "arc", "ellipse",
    "quadraticCurveTo", "bezierCurveTo", "closePath", "translate", "rotate", "stroke", "fill",
    "fillRect", "strokeRect", "clearRect", "rect", "clip", "scale", "setTransform", "fillText", "strokeText"]) ctx[k] = noop;
  for (const k of ["fillStyle", "strokeStyle", "lineWidth", "lineCap", "lineJoin",
    "globalAlpha", "shadowBlur", "shadowColor", "filter", "font", "textAlign"]) ctx[k] = "";
  ctx.createLinearGradient = () => ({ addColorStop: noop });
  ctx.createRadialGradient = () => ({ addColorStop: noop });

  const source = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/game.js"), "utf8");
  // 塔顶连击环方法已彻底移除，render 不再调用它——避免上方光环+白三角与落箱命中重复。
  assert.doesNotMatch(source, /drawCelebration\(ctx\)/);
  assert.doesNotMatch(source, /this\.drawCelebration\(/);
  // 连击反馈只由落箱命中的升级层承担，且保持每套塔吊自己的主题色（非白色）。
  const boostStart = source.indexOf("drawComboImpactBoost(ctx, id, tier");
  const boost = source.slice(boostStart, source.indexOf("\n  }\n", boostStart));
  assert.match(boost, /COMBO_THEME\[id\]/);
  assert.match(boost, /globalCompositeOperation = "source-over"/);
  assert.doesNotMatch(boost, /strokeStyle = "#ffffff"/);
  // 连击反馈靠特效本身进化，彻底移除常驻数字徽章（用户不要 ×N）。
  assert.doesNotMatch(source, /badgeX|badgeY|badgeR/);
  assert.doesNotMatch(source, /const label = `×\$\{combo\}`/);
  // 四档节奏 1/3/5/10；冰川按示例分级，其他塔吊只借用思路不硬搬冰鸟。
  assert.match(source, /combo >= 10 \? 4 : combo >= 5 \? 3 : combo >= 3 \? 2 : combo >= 1 \? 1 : 0/);
  assert.match(source, /完美连击 ×3/);
  assert.match(source, /drawComboTowerCharge\(ctx, id, stage/);
  assert.match(source, /蓝色六角雪花＋白色亮芯向外爆发/);
  assert.match(source, /10 连虚影：/);
  assert.match(source, /id === "glacier"/);
  assert.match(source, /冰凤凰/);
  // 假折线冰霜轨迹已移除，改为连续冰雾光带＋小冰晶。
  assert.match(source, /连续的主题光带/);
  assert.doesNotMatch(source, /冰霜刺线/);
  // 冰凤凰三帧扇翅：中→上→中→下循环＋交叉淡变＋残影，独立短生命周期保证自动演示可见。
  assert.match(source, /icePhoenixSprite/);
  assert.match(source, /icePhoenixUp/);
  assert.match(source, /icePhoenixDown/);
  const phantom = source.slice(source.indexOf("  drawComboPhantom(ctx, id, theme"), source.indexOf("  drawSignatureFx(ctx, id, accent"));
  assert.match(phantom, /const seq = \[0, 1, 0, 2\]/);
  assert.match(phantom, /交叉淡变/);
  assert.match(phantom, /残影/);
  assert.match(phantom, /缓入缓出的单峰包络/);
  // 上升 → 箱边悬停 → 继续上升淡出，落点锚定当前塔顶箱子。
  assert.match(phantom, /三段轨迹/);
  assert.match(phantom, /baseY \+ 140/);
  assert.match(phantom, /baseY - 108 \+ Math\.sin/);
  assert.match(phantom, /baseY - 108 - e \* 280/);
  assert.match(source, /this\.towerTopX\(\), this\.towerTopScreenY\(\)/);
  assert.match(source, /this\.comboPhantom = \{ id: this\.craneStyle\.id, life: span, total: span, background: backgroundTheme \}/);
  // 冰/火凤凰每满 5 连触发背景幻影，其他塔吊仍每满 10 连触发小虚影。
  assert.match(source, /const milestone = backgroundTheme \? 5 : 10/);
  assert.match(source, /this\.combo % milestone === 0/);
  assert.match(source, /this\.drawComboPhantomSweep\(ctx\)/);
  // 冰/火凤凰 5 连：整幅背景里的巨大幻影特写，静止不动只忽隐忽现；与塔顶小虚影互斥。
  const bgPhantom = source.slice(source.indexOf("  drawBackgroundPhantom(ctx) {"), source.indexOf("  drawComboPhantomSweep(ctx) {"));
  assert.match(bgPhantom, /fx\?\.background/);
  assert.match(bgPhantom, /icePhoenixGrand/);
  assert.match(bgPhantom, /phoenixGrand/);
  assert.match(bgPhantom, /绝不飞行/);
  assert.match(bgPhantom, /忽隐忽现/);
  assert.match(bgPhantom, /放大到头部占画面重点/);
  assert.match(bgPhantom, /const breathe = 0\.5 \+ 0\.5 \* Math\.sin/);
  assert.match(bgPhantom, /const shimmer = 0\.78 \+ 0\.22 \* Math\.sin/);
  assert.match(bgPhantom, /const cx = W \* 0\.5/);
  assert.match(bgPhantom, /const cy = H \* 0\.44 \+ \(0\.5 - headFrac\) \* h/);
  assert.match(source, /if \(!fx \|\| fx\.background\) return;/);
  assert.ok(source.indexOf("this.drawBackgroundPhantom(ctx);") < source.indexOf("this.drawCrane(ctx);"));
  // HUD 层数固定在屏幕坐标：drawHud 开头复位到视图基准变换，避免特效残留 translate 把层数推到下方。
  const hud = source.slice(source.indexOf("  drawHud(ctx) {"), source.indexOf("\n  }\n}", source.indexOf("  drawHud(ctx) {")));
  assert.match(hud, /ctx\.setTransform\(hudScale/);
  assert.match(hud, /ctx\.save\(\)/);
  assert.match(hud, /ctx\.restore\(\)/);
  // drawComboPhantom 不得出现连续两次 ctx.save 导致画布状态逐帧泄漏。
  assert.doesNotMatch(phantom, /ctx\.save\(\);\s*\n\s*ctx\.globalCompositeOperation = "source-over";\s*\n\s*ctx\.save\(\)/);
  // 冰晶箱皮不得屏蔽塔吊皮肤的瞄准/命中特效，且护盾先画、塔吊特效后画。
  assert.doesNotMatch(source, /if \(!box \|\| this\.skin\.id === "frost"\) return;/);
  assert.doesNotMatch(source, /this\.skin\.id === "frost" && fx\.mode === "hit"/);
  assert.ok(source.indexOf("this.drawFrostShield(ctx);") < source.indexOf("this.drawCraneFx(ctx);"));
  // 塔吊↔箱子全程联动：吊臂/吊钩装饰 + 下落轨迹尾迹，凤凰为金红火焰/金色弧线。
  assert.match(source, /this\.drawDropTrail\(ctx\);/);
  assert.match(source, /this\.drawCraneFlair\(ctx\);/);
  const trail = source.slice(source.indexOf("drawDropTrail(ctx) {"), source.indexOf("drawVoltBolt(ctx, landX, landY, life"));
  assert.match(trail, /id === "phoenix"/);
  assert.match(trail, /金色火焰丝/);
  const flair = source.slice(source.indexOf("drawCraneFlair(ctx) {"), source.indexOf("drawCrane(ctx) {"));
  // 用户要求：塔臂不点火，常驻火焰移除；只在吊钩留极淡火种，浴火留给落箱连击。
  assert.doesNotMatch(flair, /金红火焰沿吊臂奔涌|吊钩悬一团火簇/);
  assert.match(flair, /塔臂不点火/);
  assert.match(flair, /this\.hookPosition\(\)/);

  // 每套塔吊都有专属的连击进化形态，且闪电随连击由蓝白→紫雷暴→雷神暴质变。
  const evoStart = source.indexOf("drawComboEvolutionForm(ctx, id, tier");
  const evo = source.slice(evoStart, source.indexOf("  drawSignatureFx(ctx, id, accent", evoStart));
  for (const crane of CRANES) assert.match(evo, new RegExp(`id === "${crane.id}"`), crane.id);
  // 凤凰按参考图浴火重生：命中层直接换成浑身火焰的凤凰素材（火在羽毛上），
  // 连击层只叠白热羽缘光＋向上飘的火星，绝不再画环绕的三角火圈/锥形火苗。
  assert.match(evo, /浴火重生/);
  assert.match(evo, /浑身火焰/);
  assert.doesNotMatch(evo, /贴着羽缘的短火苗/);
  assert.doesNotMatch(evo, /环绕凤身的浴火火苗/);
  assert.doesNotMatch(evo, /createLinearGradient\(ringX/);
  const phoenixEvo = evo.slice(evo.indexOf('id === "phoenix"'), evo.indexOf('id === "volt"'));
  assert.match(phoenixEvo, /phoenixBlazeSprite/);
  assert.match(phoenixEvo, /向上飘散/);
  // 升级层对凤凰跳过双层冲击环＋环绕符号（用户：那是假火圈，不是身上冒火）。
  const boostBody = source.slice(boostStart, source.indexOf("  drawComboEvolutionForm", boostStart));
  assert.match(boostBody, /isBlazeBody = id === "phoenix"/);
  assert.match(boostBody, /if \(!isBlazeBody\)/);
  // 命中剪影：连续完美时改用浴火素材，且不画落点火环。
  assert.match(source, /phoenixBlazeSprite \|\| this\.assets\?\.phoenixSprite/);
  assert.doesNotMatch(source, /impact === "phoenixBurst"[^\n]*\n[^\n]*\n[^\n]*ring = /);
  const volt = source.slice(
    source.indexOf("drawVoltBolt(ctx, landX, landY, life, tier = 0)"),
    source.indexOf("// 熔岩命中："),
  );
  assert.match(volt, /const stages = \[/);
  assert.match(volt, /tier === 2 \? \(stage\.gold \|\| stage\.hot\)/);
  assert.match(volt, /if \(tier >= 1 && p < 0\.18\)/);

  // 每套塔吊的升级层与进化形态都能绘制，且主题主色各不相同。
  const seenColors = new Set();
  for (const crane of CRANES) {
    let firstStroke = "";
    const captureCtx = Object.create(ctx);
    Object.defineProperty(captureCtx, "strokeStyle", {
      set(v) { if (!firstStroke) firstStroke = v; }, get() { return firstStroke; },
    });
    const game = Object.create(StackGame.prototype);
    assert.doesNotThrow(() => game.drawComboImpactBoost(captureCtx, crane.id, 4, 0.5, 0.7, 210, 300), crane.id);
    assert.doesNotThrow(() => game.drawComboEvolutionForm(ctx, crane.id, 4, 0.5, 0.7), crane.id);
    seenColors.add(firstStroke);
  }
  assert.ok(seenColors.size >= 6, `distinct themed colors expected, got ${seenColors.size}`);
  assert.ok(![...seenColors].some((c) => /255,\s*255,\s*255/.test(c)), "升级环色不得是白色");
});

test("auto-play stacks perfectly and scene jump reaches every altitude zone", () => {
  // 自动演示：开启后进入 swing/demo 状态，落箱瞄准塔顶正中（combo 可连续累积）。
  const game = Object.create(StackGame.prototype);
  game.hooks = {};
  game.canvas = null;
  game.emit = () => {};
  game.nowMs = () => 0;
  game.scheduleFrame = () => {};
  game.render = () => {};
  StackGame.prototype.reset.call(game);
  game.startAuto();
  assert.equal(game.autoMode, true);
  assert.equal(game.demoMode, true);
  assert.equal(game.state, "swing");
  // 自动演示放慢到接近手动节奏，给命中特效与里程碑虚影留足展示时间。
  assert.equal(game.demoTimer, 1.15);

  const source = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/game.js"), "utf8");
  const dropStart = source.indexOf("drop() {");
  const dropBody = source.slice(dropStart, source.indexOf("\n  }\n", dropStart));
  assert.match(dropBody, /if \(this\.autoMode\)/);
  assert.match(dropBody, /const targetX = this\.towerTopX\(\)/);

  // 落箱吸附：自动演示抵消塔身晃动带来的落点偏移，保证 combo 能持续累积到高层级。
  const landStart = source.indexOf("land() {");
  const landBody = source.slice(landStart, source.indexOf("\n  }\n", landStart));
  assert.match(landBody, /if \(this\.autoMode\) box\.x = topX/);
  assert.match(landBody, /this\.autoMode \? AUTO_DROP_DELAY/);
  assert.match(landBody, /this\.autoMode \? AUTO_SETTLE_MS/);
  assert.match(source, /const AUTO_DROP_DELAY = 1\.15/);
  // 用真实 update 循环推进，验证连击确实持续累积（不再卡在 2 就断）。
  const runner = Object.create(StackGame.prototype);
  Object.assign(runner, {
    hooks: {}, emit: () => {}, nowMs: () => 0, scheduleFrame: () => {},
    beginLoop: () => { runner.running = false; },
    skin: skinById('gold'), craneStyle: craneById('glacier'), backgroundStyle: backgroundById('nebula'),
  });
  StackGame.prototype.reset.call(runner);
  runner.startAuto();
  let peakCombo = 0;
  let sawPhantom = false;
  let sawBackgroundPhantom = false;
  let sawBackgroundAtFive = false;
  for (let i = 0; i < 1200; i += 1) {
    runner.update(0.033);
    if (runner.state === "settle") {
      runner.swingTime = -Math.PI / 2;
      runner.state = "swing";
      runner.demoTimer = 0.12;
    }
    peakCombo = Math.max(peakCombo, runner.combo);
    if (runner.comboPhantom) {
      sawPhantom = true;
      if (runner.comboPhantom.background) {
        sawBackgroundPhantom = true;
        // 5 连就该出现，不必等到 10 连。
        if (runner.combo >= 5 && runner.combo < 10) sawBackgroundAtFive = true;
      }
    }
  }
  assert.ok(peakCombo >= 10, `auto-play should sustain combo to the 10-hit stage, got ${peakCombo}`);
  assert.ok(sawPhantom, "auto-play should trigger the milestone combo phantom");
  assert.ok(sawBackgroundPhantom, "glacier auto-play should trigger the full-background ice phoenix");
  assert.ok(sawBackgroundAtFive, "glacier background phantom must trigger at 5 hits, not only at 10");
  // 凤凰塔吊按用户要求不飞天：背景幻影静止，不做飞行虚影；原地浴火由连击进化层负责。
  assert.match(landBody, /this\.craneStyle\.id === "glacier" \|\| this\.craneStyle\.id === "phoenix"/);
  assert.match(source, /if \(id === "phoenix"\) return;/);
  assert.match(source, /id !== "phoenix"\) this\.drawComboPhantom/);

  // 场景跳转：每个高度档位都能直接铺好对应层数、稳定且不触发判定淘汰。
  assert.ok(SCENES.length >= 10);
  for (const scene of SCENES) {
    game.jumpToScene(scene.from);
    assert.equal(game.height, scene.from, scene.name);
    assert.equal(game.blocks.length, scene.from + 1);
    assert.equal(game.zoneName, scene.name);
    assert.notEqual(game.state, "over", scene.name);
  }
  game.stopAuto();
  assert.equal(game.autoMode, false);
});

test("crate size, officer palette, rift, bubble, and outer rings follow the latest art direction", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(here, "../src/game.js"), "utf8");
  // 箱子加大一圈，判定与特效仍共用 BOX 基准。
  assert.match(source, /const BOX = 76;/);
  assert.match(source, /const BOX_H = BOX;/);
  assert.match(source, /offset \/ BOX/);
  // 安全员配色由当前塔吊的 fill / edge / accent 派生，不再是单一黄帽。
  assert.match(source, /function officerTheme\(style\)/);
  assert.match(source, /vest: style\.fill/);
  assert.match(source, /ink: style\.edge/);
  assert.match(source, /tool: style\.accent/);
  assert.match(source, /officerTheme\(this\.craneStyle\)/);
  assert.doesNotMatch(source, /NEBULA_OFFICER/);
  // 天空裂缝大事件与岩浆塔吊已移除：不得残留任何 magmaRift/序列帧逻辑。
  assert.doesNotMatch(source, /magmaRift|MagmaRift|magmaRiftSeq|magma-rift-sequence/);
  assert.doesNotMatch(source, /drawMagmaRift\(|drawMagmaFlow\(|drawLavaSplash\(|drawEmberAim\(/);
  assert.doesNotMatch(source, /softenRiftArtwork|makeMagmaFlowStrip/);
  // 外星人气泡移到右上方，指向玻璃罩；卡片双行对白。
  const bubbleStart = source.indexOf("drawUfoBubble(ctx) {");
  const bubble = source.slice(bubbleStart, source.indexOf("\n  }\n", bubbleStart));
  assert.match(bubble, /右上方|玻璃罩/);
  assert.match(bubble, /bw = 186/);
  assert.match(bubble, /const bx = clamp\(cx \+ W \* 0\.16/);
  assert.match(bubble, /text\[0\]/);
  assert.doesNotMatch(bubble, /H \* 0\.71/);
  // 所有塔吊不再画外层整圈/整框：吊钩光环、瞄准闭合圈均已移除。
  assert.doesNotMatch(source, /ctx\.strokeRect\(-reach, -reach, reach \* 2, reach \* 2\)/);
  assert.doesNotMatch(source, /ctx\.arc\(0, 0, BOX \/ 2 \+ 8, 0, Math\.PI \* 2\)/);
  assert.doesNotMatch(source, /ctx\.ellipse\(hook\.x, hook\.hookY, 11 \+ tier \* 3/);
  assert.match(source, /外层的圈子会干扰落点判断/);
  // 两套入口共用首登礼包配置并写持久化标记。
  const web = fs.readFileSync(path.join(here, "../web/game-entry.js"), "utf8");
  const ui = fs.readFileSync(path.join(here, "../src/wechat-ui.js"), "utf8");
  assert.match(web, /WELCOME_GIFT\.flag/);
  assert.match(web, /welcome-dialog/);
  assert.match(ui, /drawWelcome\(ctx\)/);
  assert.match(ui, /claimWelcomeGift\(\)/);
});

test("first flight past Earth triggers one-shot UFO encounter; later passes use comet-tail UFO", () => {
  const source = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/game.js"), "utf8");
  const game = Object.create(StackGame.prototype);
  Object.assign(game, { hooks: {}, emit: () => {}, nowMs: () => 0, scheduleFrame: () => {},
    beginLoop: () => { game.running = false; }, skin: skinById("gold"),
    craneStyle: craneById("sakura"), backgroundStyle: backgroundById("nebula") });
  StackGame.prototype.reset.call(game);

  // 首次突破 ALTITUDE.orbit(50)：一次性接触事件触发，且不重复。
  assert.equal(game.ufoEncounter, null);
  game.height = 49;
  game.startUfoEncounter();
  assert.ok(game.ufoEncounter);
  assert.equal(game.ufoEncounter.total, 11);
  assert.equal(game.ufoEncounterDone, true);
  // land() 里的 done 守卫保证正常游玩只触发一次。
  assert.match(source, /!this\.ufoEncounterDone && this\.height >= ALTITUDE\.orbit\) this\.startUfoEncounter\(\)/);
  // 生命周期推进后自动结束。
  game.update(11.1);
  assert.equal(game.ufoEncounter, null);

  // 状态只写视觉字段，不碰判定数值：资源加载含新飞碟素材。
  assert.match(source, /\["ufoAliens", "\/art\/ufo-aliens-sprite\.png/);
  const encounter = source.slice(source.indexOf("  drawUfoEncounter(ctx) {"), source.indexOf("  drawUfoBubble(ctx) {"));
  assert.match(encounter, /占屏一大半/);
  assert.match(encounter, /若隐若现/);
  assert.match(encounter, /缓慢自转/);
  assert.match(encounter, /Math\.cos\(spin\)/);
  const bubble = source.slice(source.indexOf("  drawUfoBubble(ctx) {"), source.indexOf("\n  }", source.indexOf("  drawUfoBubble(ctx) {")));
  assert.match(bubble, /报告总部|星际过路费/);
  assert.match(bubble, /Nice塔|过路费/);
  assert.match(source, /this\.drawUfoBubble\(ctx\);/);
  assert.ok(source.indexOf("this.drawUfoEncounter(ctx);") < source.indexOf("this.drawCrane(ctx);"));

  // 旧的固定深空段常驻 UFO 已移除，改为进入太空后周期性彗尾飞过。
  assert.doesNotMatch(source, /height >= ALTITUDE\.deep && this\.height < ALTITUDE\.comet\) this\.drawUfo/);
  assert.match(source, /if \(this\.height >= ALTITUDE\.orbit\) this\.drawCometUfo\(ctx\);/);
  const cometUfo = source.slice(source.indexOf("  drawCometUfo(ctx) {"), source.indexOf("  drawUfoGlyph(ctx, scale"));
  assert.match(cometUfo, /彗尾/);
  assert.match(cometUfo, /const cycle = 18/);
  // 微信构建白名单纳入新素材。
  const build = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../scripts/build-wechat.mjs"), "utf8");
  assert.match(build, /public\/art\/ufo-aliens-sprite\.png/);
});

test("achievement panel and daily share reward are wired into both clients", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const web = fs.readFileSync(path.join(here, "../web/game-entry.js"), "utf8");
  const html = fs.readFileSync(path.join(here, "../index.html"), "utf8");
  const ui = fs.readFileSync(path.join(here, "../src/wechat-ui.js"), "utf8");
  const rewards = fs.readFileSync(path.join(here, "../src/rewards.js"), "utf8");
  assert.match(html, /id="achievements-panel"/);
  assert.match(html, /id="daily-share-button"/);
  assert.match(web, /achievementStates\(platform, bestClean\)/);
  assert.match(web, /markDailyShareClaimed\(platform\)/);
  assert.match(web, /shareForReward/);
  assert.match(ui, /drawAchievements\(ctx\)/);
  assert.match(ui, /claimHeightAchievement\(id\)/);
  assert.match(ui, /grantDailyShareReward\(\)/);
  assert.match(ui, /screen === "achievements"/);
  assert.match(rewards, /record\.date === todayKey\(now\)/);
  assert.match(rewards, /claimAchievement\(platform, id, bestClean\)/);
});

test("home layout and in-game HUD use the new lightweight composition", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const html = fs.readFileSync(path.join(here, "../index.html"), "utf8");
  const css = fs.readFileSync(path.join(here, "../web/style.css"), "utf8");
  const entry = fs.readFileSync(path.join(here, "../web/game-entry.js"), "utf8");
  const gameSource = fs.readFileSync(path.join(here, "../src/game.js"), "utf8");
  const ui = fs.readFileSync(path.join(here, "../src/wechat-ui.js"), "utf8");
  assert.doesNotMatch(html, /class="brand-mark"/);
  assert.doesNotMatch(html, /daily-share-banner/);
  assert.match(html, /home-floating-bar/);
  assert.match(html, /daily-share-chip/);
  // 螺母胶囊移到塔臂右下方（右对齐），塔身 idle 加长加高但仍用固定吊点判定。
  assert.match(css, /\.home-floating-bar[\s\S]*?right: calc\(14px \* var\(--s\)\)/);
  assert.match(css, /\.home-floating-bar[\s\S]*?flex-direction: column/);
  // 首页合并为单一底部面板：顶边对齐箱底 77%，画布不再另画一块 idle 地面。
  assert.match(css, /\.home-bottom[\s\S]*?top: 77%/);
  // 面板内容从顶部排起，四个入口是加大加高的实体按钮，不再挤在底部。
  assert.match(css, /\.home-bottom[\s\S]*?justify-content: flex-start/);
  assert.doesNotMatch(css, /\.home-bottom[\s\S]*?justify-content: flex-end/);
  assert.match(css, /\.home-bottom > \.primary-action[\s\S]*?min-height: calc\(50px \* var\(--s\)\)/);
  assert.match(css, /\.home-links button[\s\S]*?min-height: calc\(46px \* var\(--s\)\)/);
  assert.match(css, /\.home-links button[\s\S]*?font-size: calc\(14px \* var\(--s\)\)/);
  assert.match(css, /\.home-links \{ display: grid; grid-template-columns: repeat\(4, 1fr\); gap: calc\(6px \* var\(--s\)\); \}/);
  // 面板内容随画布整体缩放，避免大屏底部出现大片空黑。
  assert.match(entry, /syncUiScale\(\)/);
  assert.match(css, /--ui-scale/);
  assert.match(css, /#game-shell:has\(#shop-panel:not\(\.hidden\)\) canvas[\s\S]*?visibility: hidden/);
  assert.doesNotMatch(gameSource, /ground\.addColorStop\(0, idleHome/);
  assert.match(ui, /const panelTop = 534/);
  // 微信端同样把四个入口做成更高更大的按钮，并同步触摸区。
  assert.match(ui, /panelTop \+ 90, 83, 46, 10, "rgba\(255,255,255,\.08\)"/);
  assert.match(ui, /ctx\.font = "600 14px sans-serif"/);
  assert.match(ui, /y >= 566 && y < 614/);
  assert.match(ui, /y >= 624 && y < 670/);
  assert.match(gameSource, /const jibTarget = idle \? Math\.min\(W - 8, JIB_RIGHT \+ 36\)/);
  // 游戏内塔臂上移到与首页一致的高度，不再在顶部留一大块空白天空。
  assert.match(gameSource, /const BOOM_Y = 74;/);
  assert.match(gameSource, /const boomBase = idle \? Math\.max\(42, BOOM_Y\) : BOOM_Y/);
  // 塔帽/火焰不能被画布上沿裁掉：按素材顶部像素给投影留出安全边距。
  assert.match(gameSource, /const CRANE_TOP_INK = \[/);
  assert.match(gameSource, /const destY = Math\.max\(boomBase \+ lift - boomY \* scale, 8 \+ lift - topInk \* scale\)/);
  assert.match(ui, /const boltY = 96 \+ top/);
  // 层数 + 区域从顶部横条挪到右侧竖排仪表卡；塔身平衡条已移除。
  assert.match(gameSource, /右侧竖排仪表/);
  assert.match(gameSource, /const cardX = W - cardW - 12/);
  assert.match(gameSource, /const cardH = 84;/);
  assert.doesNotMatch(gameSource, /this\.stability/);
  assert.doesNotMatch(gameSource, /fillText\("平衡"/);
  assert.doesNotMatch(gameSource, /ctx\.fillRect\(0, top, W, HEADER_H\)/);
  assert.doesNotMatch(ui, /ctx\.fillText\("叠"/);
});
