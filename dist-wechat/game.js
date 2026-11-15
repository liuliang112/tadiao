(() => {
  // src/catalog.js
  var SKINS = [
    {
      id: "wood",
      name: "\u5DE5\u5730\u539F\u6728",
      tagline: "\u5854\u540A\u73ED\u7EC4\u6807\u51C6\u7BB1",
      fill: "#b77b44",
      edge: "#704624",
      accent: "#e0a765",
      crane: "#e6b83f",
      shape: "crate",
      spriteIndex: 0,
      currency: "nuts",
      unlock: 0,
      price: 0
    },
    {
      id: "midnight",
      name: "\u5348\u591C\u9713\u8679",
      tagline: "\u8FB9\u7F18\u4F1A\u5728\u591C\u7A7A\u53D1\u4EAE",
      fill: "#24324d",
      edge: "#11182a",
      accent: "#62e5dc",
      crane: "#3f516f",
      shape: "reinforced",
      spriteIndex: 1,
      currency: "nuts",
      unlock: 3,
      price: 450
    },
    {
      id: "festival",
      name: "\u6551\u63F4\u7EA2\u7BB1",
      tagline: "\u6D88\u9632\u7EA7\u88C5\u7532\u4E0E\u8B66\u793A\u6807\u8BC6",
      fill: "#b93632",
      edge: "#6e1d21",
      accent: "#f4ca68",
      crane: "#bc4038",
      shape: "chest",
      spriteIndex: 2,
      currency: "nuts",
      unlock: 0,
      price: 180
    },
    {
      id: "gold",
      name: "\u7194\u94F8\u91D1",
      tagline: "\u9AD8\u5C42\u9633\u5149\u4E0B\u6700\u9192\u76EE",
      fill: "#c89936",
      edge: "#73501e",
      accent: "#fff0a6",
      crane: "#c49127",
      shape: "vault",
      spriteIndex: 3,
      currency: "coins",
      unlock: 15,
      price: 120
    },
    {
      id: "glass",
      name: "\u4E91\u7AEF\u73BB\u7483",
      tagline: "\u8F7B\u76C8\u4F46\u78B0\u649E\u5C3A\u5BF8\u4E0D\u53D8",
      fill: "#8bcbd2",
      edge: "#397c8b",
      accent: "#e7ffff",
      crane: "#5d9aaa",
      shape: "prism",
      spriteIndex: 4,
      currency: "nuts",
      unlock: 22,
      price: 1800
    },
    {
      id: "cosmos",
      name: "\u661F\u9645\u8D27\u8231",
      tagline: "\u4E3A\u8FD1\u5730\u8F68\u9053\u51C6\u5907",
      fill: "#e8edf0",
      edge: "#667583",
      accent: "#7cd7ee",
      crane: "#a9b5bd",
      shape: "pod",
      spriteIndex: 5,
      currency: "coins",
      unlock: 35,
      price: 180
    },
    {
      id: "mech",
      name: "\u673A\u7532\u6838\u5FC3",
      tagline: "\u88C5\u7532\u6298\u9762\u548C\u8109\u51B2\u6838\u5FC3",
      fill: "#40515f",
      edge: "#18242d",
      accent: "#ff815d",
      crane: "#677985",
      shape: "capsule",
      spriteIndex: 6,
      currency: "nuts",
      unlock: 40,
      price: 3500
    },
    {
      id: "dragon",
      name: "\u91CF\u5B50\u78C1\u7BB1",
      tagline: "\u7D2B\u8272\u78C1\u573A\u7EA6\u675F\u900F\u660E\u80FD\u91CF",
      fill: "#612d73",
      edge: "#281233",
      accent: "#ffcb63",
      crane: "#633974",
      shape: "hex",
      spriteIndex: 7,
      currency: "coins",
      unlock: 50,
      price: 260
    },
    {
      id: "dragonRelic",
      name: "\u6DF1\u6D77\u538B\u529B\u8231",
      tagline: "\u6D77\u5DE5\u7EA7\u5BC6\u5C01\u7ED3\u6784\u4E0E\u949B\u5408\u91D1\u9501\u6263",
      fill: "#171512",
      edge: "#a57a27",
      accent: "#d9c26b",
      shape: "sprite",
      spriteIndex: 8,
      currency: "coins",
      unlock: 0,
      price: 360
    },
    {
      id: "reactor",
      name: "\u5371\u9669\u54C1\u6A59\u7BB1",
      tagline: "\u9AD8\u53EF\u89C1\u5EA6\u5DE5\u4E1A\u9632\u7206\u8D27\u7BB1",
      fill: "#252b2e",
      edge: "#111619",
      accent: "#4be7ef",
      shape: "sprite",
      spriteIndex: 9,
      currency: "coins",
      unlock: 0,
      price: 320
    },
    {
      id: "jadePalace",
      name: "\u6708\u9762\u8865\u7ED9\u8231",
      tagline: "\u9694\u70ED\u9676\u74F7\u3001\u592A\u9633\u80FD\u677F\u4E0E\u63A8\u8FDB\u6A21\u5757",
      fill: "#427a58",
      edge: "#1d432e",
      accent: "#e4c66e",
      shape: "sprite",
      spriteIndex: 10,
      currency: "nuts",
      unlock: 30,
      price: 6800
    },
    {
      id: "orbitalPod",
      name: "\u78B3\u7EA4\u7EF4\u91CF\u5B50\u7BB1",
      tagline: "\u8F7B\u91CF\u78B3\u7EA4\u7EF4\u4E0E\u7D2B\u8272\u72B6\u6001\u706F\u9635\u5217",
      fill: "#e8ecec",
      edge: "#4d5a62",
      accent: "#45cfff",
      shape: "sprite",
      spriteIndex: 11,
      currency: "coins",
      unlock: 0,
      price: 380
    }
  ];
  var CRANES = [
    {
      id: "industrial",
      name: "\u5DE5\u7A0B\u9EC4",
      tagline: "\u7ECF\u5178\u91CD\u578B\u6841\u67B6",
      fill: "#e6b83f",
      edge: "#26343a",
      accent: "#ffc857",
      spriteIndex: 0,
      currency: "nuts",
      unlock: 0,
      price: 0
    },
    {
      id: "blacksteel",
      name: "\u9ED1\u94A2\u5DE8\u81C2",
      tagline: "\u78B3\u9ED1\u4E3B\u6881\u4E0E\u7EA2\u8272\u8B66\u793A\u706F",
      fill: "#263244",
      edge: "#0c131d",
      accent: "#ff5d50",
      spriteIndex: 1,
      currency: "nuts",
      unlock: 0,
      price: 260
    },
    {
      id: "neon",
      name: "\u9713\u8679\u540A\u5854",
      tagline: "\u9752\u7D2B\u53CC\u7EBF\u591C\u5149\u6841\u67B6",
      fill: "#36405f",
      edge: "#11172a",
      accent: "#68f1e7",
      spriteIndex: 2,
      currency: "coins",
      unlock: 18,
      price: 130
    },
    {
      id: "royal",
      name: "\u7687\u5BB6\u91CD\u5DE5",
      tagline: "\u9ED1\u91D1\u914D\u8272\u4E0E\u94C6\u9489\u63A5\u5934",
      fill: "#bd8a2f",
      edge: "#312719",
      accent: "#ffe79a",
      spriteIndex: 3,
      currency: "nuts",
      unlock: 28,
      price: 2400
    },
    {
      id: "lunar",
      name: "\u6708\u9762\u8D77\u91CD\u673A",
      tagline: "\u8F68\u9053\u7EA7\u94F6\u767D\u7ED3\u6784",
      fill: "#aab8c1",
      edge: "#465766",
      accent: "#70d9f0",
      spriteIndex: 4,
      currency: "coins",
      unlock: 40,
      price: 200
    },
    {
      id: "skyhook",
      name: "\u5929\u9645\u78C1\u8F68",
      tagline: "\u65E0\u7F06\u78C1\u8F68\u540A\u81C2\u4E0E\u6D41\u5149\u8282\u70B9",
      fill: "#684ea8",
      edge: "#1c1835",
      accent: "#dc8cff",
      spriteIndex: 5,
      currency: "nuts",
      unlock: 52,
      price: 5200
    },
    {
      id: "solar",
      name: "\u592A\u9633\u795E\u5854",
      tagline: "\u767D\u91D1\u6881\u67B6\u4E0E\u65E5\u5195\u706F\u7EC4",
      fill: "#e2d4aa",
      edge: "#574424",
      accent: "#fff0a0",
      spriteIndex: 6,
      currency: "coins",
      unlock: 60,
      price: 320
    },
    {
      id: "imperialDragon",
      name: "\u8F68\u9053\u91CD\u5DE5",
      tagline: "\u6DF1\u7A7A\u6841\u67B6\u3001\u77E2\u91CF\u914D\u91CD\u4E0E\u8F68\u9053\u7EA7\u5E95\u5EA7",
      fill: "#211d18",
      edge: "#080807",
      accent: "#d3a342",
      spriteIndex: 7,
      currency: "coins",
      unlock: 0,
      price: 480
    }
  ];
  var BACKGROUNDS = [
    {
      id: "daybreak",
      name: "\u57CE\u5E02\u6668\u5149",
      tagline: "\u8FDC\u5C71\u3001\u8584\u4E91\u548C\u6E05\u6668\u5DE5\u5730",
      top: "#8fd0e5",
      bottom: "#dbe9df",
      accent: "#ffe39a",
      spriteIndex: 0,
      currency: "nuts",
      unlock: 0,
      price: 0
    },
    {
      id: "sunset",
      name: "\u7194\u91D1\u65E5\u843D",
      tagline: "\u6A59\u7EA2\u5929\u9645\u4E0E\u526A\u5F71\u57CE\u5E02",
      top: "#684f79",
      bottom: "#efaa72",
      accent: "#ffd08a",
      spriteIndex: 1,
      currency: "nuts",
      unlock: 0,
      price: 200
    },
    {
      id: "night",
      name: "\u5348\u591C\u90FD\u4F1A",
      tagline: "\u6DF1\u84DD\u591C\u7A7A\u4E0E\u4E07\u5BB6\u706F\u706B",
      top: "#0b1733",
      bottom: "#29466a",
      accent: "#8fd9ff",
      spriteIndex: 2,
      currency: "coins",
      unlock: 12,
      price: 120
    },
    {
      id: "aurora",
      name: "\u6781\u5149\u4E4B\u57CE",
      tagline: "\u9752\u7EFF\u5149\u5E26\u63A0\u8FC7\u96EA\u5C71",
      top: "#102c48",
      bottom: "#487d87",
      accent: "#77f2c7",
      spriteIndex: 3,
      currency: "nuts",
      unlock: 24,
      price: 2e3
    },
    {
      id: "cyber",
      name: "\u8D5B\u535A\u96E8\u591C",
      tagline: "\u7D2B\u7EA2\u5929\u5E55\u548C\u9713\u8679\u697C\u7FA4",
      top: "#160f35",
      bottom: "#593567",
      accent: "#ff66c9",
      spriteIndex: 4,
      currency: "coins",
      unlock: 32,
      price: 200
    },
    {
      id: "sakura",
      name: "\u6A31\u82B1\u5929\u9645",
      tagline: "\u7C89\u8272\u4E91\u6D77\u4E0E\u98D8\u843D\u82B1\u74E3",
      top: "#936f9d",
      bottom: "#f2c4c5",
      accent: "#ffe3dc",
      spriteIndex: 5,
      currency: "nuts",
      unlock: 18,
      price: 1400
    },
    {
      id: "volcano",
      name: "\u7194\u5CA9\u661F\u7403",
      tagline: "\u706B\u5C71\u4F59\u8F89\u548C\u6F02\u6D6E\u706B\u661F",
      top: "#281823",
      bottom: "#9c4637",
      accent: "#ff8b4f",
      spriteIndex: 6,
      currency: "nuts",
      unlock: 45,
      price: 4200
    },
    {
      id: "nebula",
      name: "\u7D2B\u6676\u661F\u4E91",
      tagline: "\u6DF1\u7A7A\u661F\u4E91\u4E0E\u53CC\u6708\u5929\u5E55",
      top: "#090a24",
      bottom: "#3c235f",
      accent: "#cfa0ff",
      spriteIndex: 7,
      currency: "coins",
      unlock: 55,
      price: 300
    },
    {
      id: "imperialStorm",
      name: "\u5782\u76F4\u672A\u6765\u57CE",
      tagline: "\u5DE8\u578B\u57CE\u5E02\u3001\u7A7A\u4E2D\u8F66\u6D41\u4E0E\u8F68\u9053\u7535\u68AF",
      top: "#07182c",
      bottom: "#24526d",
      accent: "#56e8ff",
      spriteIndex: 4,
      currency: "coins",
      unlock: 0,
      price: 420
    }
  ];
  var skinById = (id) => SKINS.find((skin) => skin.id === id) || SKINS[0];
  var craneById = (id) => CRANES.find((crane) => crane.id === id) || CRANES[0];
  var backgroundById = (id) => BACKGROUNDS.find((background) => background.id === id) || BACKGROUNDS[0];

  // src/game.js
  var W = 390;
  var H = 693;
  var BOX = 64;
  var BOX_H = 48;
  var GROUND = 590;
  var ROPE_ANCHOR_X = 218;
  var ROPE_ANCHOR_Y = 76;
  var ROPE_LENGTH = 186;
  var MAX_SWING_ANGLE = 0.58;
  var CARGO_ART = [
    "wood",
    "neon",
    "rescue",
    "gold",
    "glass",
    "orbital",
    "mech",
    "quantum",
    "deepsea",
    "hazard",
    "lunar",
    "carbon"
  ];
  var CRANE_ART = ["industrial", "blacksteel", "neon", "royal", "lunar", "skyhook", "solar", "orbital"];
  var BACKGROUND_ART = ["daybreak", "sunset", "night", "aurora", "cyber", "sakura", "volcano", "nebula"];
  var ALTITUDE = { city: 6, clouds: 12, aviation: 24, stratosphere: 36, orbit: 50, moon: 70, mars: 90, deep: 110 };
  var ZONES = [
    { from: 0, name: "\u5DE5\u5730", top: "#8ed5ee", bottom: "#d9f3f7", material: "WOOD", caption: "\u57CE\u5E02\u8FD8\u5728\u811A\u4E0B" },
    { from: ALTITUDE.city, name: "\u57CE\u5E02\u5929\u9645\u7EBF", top: "#59b7df", bottom: "#e4f3f6", material: "PAPER", caption: "\u9E1F\u7FA4\u63A0\u8FC7\u697C\u9876" },
    { from: ALTITUDE.clouds, name: "\u4E91\u6D77", top: "#3f98d4", bottom: "#eef7fb", material: "AIR", caption: "\u5854\u540A\u94BB\u8FDB\u4E91\u5C42" },
    { from: ALTITUDE.aviation, name: "\u822A\u7A7A\u5C42", top: "#1764aa", bottom: "#b7dff5", material: "CARGO", caption: "\u5BA2\u673A\u4ECE\u5854\u8FB9\u98DE\u8FC7" },
    { from: ALTITUDE.stratosphere, name: "\u5E73\u6D41\u5C42", top: "#123565", bottom: "#6eadd8", material: "METAL", caption: "\u6C14\u8C61\u6C14\u7403\u6F02\u5728\u8EAB\u65C1" },
    { from: ALTITUDE.orbit, name: "\u8FD1\u5730\u8F68\u9053", top: "#07111f", bottom: "#16386a", material: "SPACE", caption: "\u5730\u7403\u53D8\u6210\u4E00\u5F2F\u5F27\u7EBF" },
    { from: ALTITUDE.moon, name: "\u6708\u7403\u822A\u7EBF", top: "#070b18", bottom: "#24324d", material: "SPACE", caption: "\u6708\u7403\u8FDB\u5165\u89C6\u91CE" },
    { from: ALTITUDE.mars, name: "\u706B\u661F\u822A\u7EBF", top: "#16070d", bottom: "#6a2a28", material: "CRYSTAL", caption: "\u7EA2\u8272\u706B\u661F\u6B63\u5728\u9760\u8FD1" },
    { from: ALTITUDE.deep, name: "\u6DF1\u7A7A", top: "#03040d", bottom: "#24183d", material: "CRYSTAL", caption: "\u4E0D\u660E\u98DE\u884C\u7269\u6B63\u5728\u63A5\u8FD1" }
  ];
  var BOX_COLORS = {
    WOOD: ["#b77b44", "#8c592f"],
    PAPER: ["#d3a66b", "#a57948"],
    CARGO: ["#df684b", "#9f3e31"],
    AIR: ["#f0e6bd", "#8ea9bc"],
    METAL: ["#9eb2bd", "#657985"],
    SPACE: ["#e8e9e5", "#9ca8ad"],
    CRYSTAL: ["#94e4e2", "#4b99b9"]
  };
  var clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  var lerp = (a, b, t) => a + (b - a) * t;
  function getZone(height) {
    let zone = ZONES[0];
    for (const candidate of ZONES) if (height >= candidate.from) zone = candidate;
    return zone;
  }
  var StackGame = class {
    constructor(canvas2, hooks = {}) {
      this.canvas = canvas2;
      this.ctx = canvas2.getContext("2d");
      this.hooks = hooks;
      this.pixelRatio = Math.min(globalThis.devicePixelRatio || 1, 2);
      this.resize();
      this.lastTime = 0;
      this.running = false;
      this.frame = this.frame.bind(this);
      this.pointer = this.pointer.bind(this);
      this.skin = skinById("wood");
      this.craneStyle = craneById("industrial");
      this.backgroundStyle = backgroundById("daybreak");
      this.assets = {};
      this.bindInput();
      this.reset();
      this.loadArtwork();
    }
    loadArtwork() {
      const makeImage = typeof Image !== "undefined" ? () => new Image() : this.canvas.createImage ? () => this.canvas.createImage() : null;
      if (!makeImage) return;
      const artwork = [
        ...CARGO_ART.map((name, index) => [`cargo${index}`, `/art/cargo-${name}.png`]),
        ...CRANE_ART.map((name, index) => [`crane${index}`, `/art/crane-${name}.png`]),
        ...BACKGROUND_ART.map((name, index) => [`background${index}`, `/art/background-${name}.jpg`])
      ];
      Promise.all(artwork.map(([key, src]) => new Promise((resolve) => {
        const image = makeImage();
        image.onload = () => {
          this.assets[key] = image;
          resolve();
        };
        image.onerror = resolve;
        image.src = src;
      }))).then(() => {
        var _a, _b;
        this.render();
        (_b = (_a = this.hooks).onAssetsLoaded) == null ? void 0 : _b.call(_a);
      });
    }
    resize() {
      this.canvas.width = W * this.pixelRatio;
      this.canvas.height = H * this.pixelRatio;
      this.ctx.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    }
    bindInput() {
      if (this.canvas.addEventListener) {
        this.canvas.addEventListener("pointerdown", this.pointer);
      }
    }
    pointer(event) {
      var _a;
      (_a = event == null ? void 0 : event.preventDefault) == null ? void 0 : _a.call(event);
      if (this.state === "swing") this.drop();
    }
    reset() {
      this.blocks = [{ x: 0, level: 0, material: "WOOD" }];
      this.height = 0;
      this.score = 0;
      this.combo = 0;
      this.cleanHeight = 0;
      this.assisted = false;
      this.usedContinue = false;
      this.stability = 70;
      this.angle = 0;
      this.angularVelocity = 0;
      this.targetAngle = 0;
      this.swingTime = -Math.PI / 2;
      this.dropBox = null;
      this.state = "idle";
      this.camera = 0;
      this.cameraX = 0;
      this.message = "";
      this.messageTime = 0;
      this.zoneName = "\u5DE5\u5730";
      this.zoneBanner = null;
      this.feedback = null;
      this.celebrationAnimal = "magpie";
      this.mascotText = "";
      this.demoMode = false;
      this.demoTimer = 0.5;
    }
    start() {
      var _a, _b;
      this.reset();
      this.state = "swing";
      this.message = "\u70B9\u4E00\u4E0B\uFF0C\u628A\u7BB1\u5B50\u653E\u6B63";
      this.messageTime = 2.8;
      (_b = (_a = this.hooks).onStart) == null ? void 0 : _b.call(_a);
      if (!this.running) {
        this.running = true;
        this.lastTime = performance.now();
        requestAnimationFrame(this.frame);
      }
    }
    startDemo() {
      this.start();
      this.demoMode = true;
      this.assisted = true;
      this.demoTimer = 0.22;
      this.message = "\u6F14\u793A\u6A21\u5F0F\uFF1A\u57CE\u5E02\u3001\u4E91\u6D77\u3001\u592A\u7A7A\u5168\u666F\u5DE1\u822A";
      this.messageTime = 2;
    }
    setSkin(id) {
      this.skin = skinById(id);
      this.render();
    }
    setCrane(id) {
      this.craneStyle = craneById(id);
      this.render();
    }
    setBackground(id) {
      this.backgroundStyle = backgroundById(id);
      this.render();
    }
    drop() {
      var _a, _b;
      if (this.state !== "swing") return;
      const position = this.hookPosition();
      let velocityX = position.velocityX;
      if (this.demoMode) {
        const feedbackOffsets = [0.5, 3.5, 8, 15];
        const showcaseOffset = this.height < 8 ? feedbackOffsets[this.height % feedbackOffsets.length] : 0.5;
        const targetX = this.towerTopX() + (this.height % 2 === 0 ? showcaseOffset : -showcaseOffset);
        const targetY = this.towerTopScreenY() - BOX_H / 2;
        const distance = Math.max(1, targetY - position.boxY);
        const flightTime = (-position.velocityY + Math.sqrt(position.velocityY ** 2 + 2 * 1150 * distance)) / 1150;
        velocityX = (targetX - position.x) / Math.max(0.2, flightTime);
      }
      this.dropBox = {
        x: position.x,
        y: position.boxY,
        velocityX,
        velocityY: position.velocityY,
        material: getZone(this.height).material
      };
      this.state = "falling";
      (_b = (_a = this.hooks).onDrop) == null ? void 0 : _b.call(_a);
    }
    period() {
      if (this.height < 13) return 2.6;
      if (this.height < 35) return 2.2;
      return 1.7;
    }
    swingAngle() {
      return Math.sin(this.swingTime) * MAX_SWING_ANGLE;
    }
    hookX() {
      return this.hookPosition().x;
    }
    hookPosition() {
      const angle = this.swingAngle();
      const phaseVelocity = Math.PI * 2 / this.period();
      const angularVelocity = Math.cos(this.swingTime) * MAX_SWING_ANGLE * phaseVelocity;
      return {
        x: ROPE_ANCHOR_X + Math.sin(angle) * ROPE_LENGTH,
        hookY: ROPE_ANCHOR_Y + Math.cos(angle) * ROPE_LENGTH,
        boxY: ROPE_ANCHOR_Y + Math.cos(angle) * ROPE_LENGTH + BOX_H / 2 + 7,
        velocityX: Math.cos(angle) * angularVelocity * ROPE_LENGTH * 0.82,
        velocityY: -Math.sin(angle) * angularVelocity * ROPE_LENGTH * 0.28
      };
    }
    towerTopScreenY() {
      return GROUND - this.blocks.length * BOX_H + this.camera;
    }
    towerTopX() {
      return this.towerTopWorldX() - this.cameraX;
    }
    towerTopWorldX() {
      const top = this.blocks[this.blocks.length - 1];
      const heightPx = this.blocks.length * BOX_H;
      return W / 2 + top.x + Math.sin(this.angle) * heightPx;
    }
    update(dt) {
      this.messageTime = Math.max(0, this.messageTime - dt);
      this.updateTower(dt);
      this.updateCamera(dt);
      this.updateCelebrations(dt);
      if (this.demoMode && this.state === "swing") {
        this.demoTimer -= dt;
        if (this.demoTimer <= 0) {
          this.drop();
          return;
        }
      }
      if (this.state === "swing" || this.state === "falling" || this.state === "settle") {
        this.swingTime += Math.PI * 2 / this.period() * dt;
      }
      if (this.state === "swing") {
        return;
      }
      if (this.state === "falling") {
        const box = this.dropBox;
        box.velocityY += 1150 * dt;
        box.x += box.velocityX * dt;
        box.y += box.velocityY * dt;
        const landingY = this.towerTopScreenY();
        if (box.y + BOX_H / 2 >= landingY) this.land();
      }
    }
    updateTower(dt) {
      const spring = lerp(4.5, 9.5, this.stability / 100);
      const damping = lerp(1.8, 4.8, this.stability / 100);
      const acceleration = (this.targetAngle - this.angle) * spring - this.angularVelocity * damping;
      this.angularVelocity += acceleration * dt;
      this.angle += this.angularVelocity * dt;
      if (this.state !== "idle" && Math.abs(this.angle) > 0.21) {
        this.gameOver("\u5854\u5012\u4E86");
      }
    }
    updateCamera(dt) {
      const desired = Math.max(0, this.blocks.length * BOX_H - 82);
      this.camera = lerp(this.camera, desired, clamp(dt * 5.5, 0, 1));
      const horizontalTarget = this.towerTopWorldX() - W / 2;
      this.cameraX = lerp(this.cameraX, horizontalTarget, clamp(dt * 3.6, 0, 1));
    }
    updateCelebrations(dt) {
      if (this.feedback) {
        this.feedback.time -= dt;
        if (this.feedback.time <= 0) this.feedback = null;
      }
      if (this.zoneBanner) {
        this.zoneBanner.time -= dt;
        if (this.zoneBanner.time <= 0) this.zoneBanner = null;
      }
      if (!this.feedback) this.mascotText = "";
    }
    land() {
      var _a, _b;
      const box = this.dropBox;
      const topX = this.towerTopX();
      if (this.height === 0) box.x = clamp(box.x, topX - BOX * 0.3, topX + BOX * 0.3);
      else if (this.height === 1) box.x = lerp(box.x, topX, 0.38);
      const offset = box.x - topX;
      const ratio = Math.abs(offset) / BOX;
      if (ratio > (this.height === 0 ? 0.75 : this.height < 3 ? 0.58 : 0.45)) {
        this.dropBox = null;
        this.gameOver("\u6CA1\u63A5\u4F4F");
        return;
      }
      const softened = this.height < 3 ? 0.5 : 1;
      const localX = box.x + this.cameraX - W / 2 - Math.sin(this.angle) * this.blocks.length * BOX_H;
      this.blocks.push({ x: localX, level: this.blocks.length, material: box.material });
      this.height += 1;
      if (!this.assisted) this.cleanHeight = this.height;
      this.dropBox = null;
      if (ratio <= 0.08) {
        this.combo += 1;
        this.stability = clamp(this.stability + 22, 0, 100);
        this.score += Math.round(150 * Math.min(1 + this.combo * 0.1, 3));
        this.message = this.combo >= 3 ? "\u7A33\u4F4F\u4E86" : "\u5B8C\u7F8E";
        if (this.combo >= 3) {
          this.targetAngle *= 0.25;
          this.angularVelocity *= 0.4;
        }
      } else if (ratio <= 0.2) {
        this.combo = 0;
        this.stability = clamp(this.stability + 8, 0, 100);
        this.score += 100;
        this.message = "\u63A5\u4F4F\u4E86";
      } else {
        this.combo = 0;
        this.stability = clamp(this.stability - 18 * softened, 0, 100);
        this.score += 100;
        this.message = this.height <= 3 ? "\u5854\u5F00\u59CB\u6643\u4E86" : "\u504F\u4E86";
        const direction = Math.sign(offset);
        this.targetAngle = clamp(
          this.targetAngle + direction * ratio * (0.035 + this.height * 17e-4) * softened,
          -0.18,
          0.18
        );
        this.angularVelocity += direction * ratio * (0.22 + this.height * 8e-3) * softened;
      }
      this.showLandingFeedback(ratio);
      if (this.height === 1) this.message = "\u843D\u5F97\u8D8A\u51C6\uFF0C\u5854\u8EAB\u8D8A\u7A33";
      else this.message = "";
      this.messageTime = this.height === 1 ? 2.2 : 0;
      this.checkZoneChange();
      this.state = "settle";
      setTimeout(() => {
        if (this.state === "settle") {
          this.swingTime = -Math.PI / 2;
          this.state = "swing";
          this.demoTimer = this.demoMode ? 0.2 : 0.5;
        }
      }, this.demoMode ? 130 : 360);
      (_b = (_a = this.hooks).onScore) == null ? void 0 : _b.call(_a, this.snapshot());
    }
    showLandingFeedback(ratio) {
      var _a, _b;
      let rating;
      if (ratio <= 0.03) {
        rating = { key: "perfect", title: "PERFECT", subtitle: "\u4E25\u4E1D\u5408\u7F1D", color: "#ffd56a" };
      } else if (ratio <= 0.08) {
        rating = { key: "great", title: "GREAT", subtitle: "\u6F02\u4EAE", color: "#6fe4ef" };
      } else if (ratio <= 0.2) {
        rating = { key: "good", title: "GOOD", subtitle: "\u7A33\u7A33\u63A5\u4F4F", color: "#70d495" };
      } else {
        rating = { key: "risky", title: "\u9669\u4F4F\u4E86", subtitle: "\u4E0B\u4E00\u7BB1\u628A\u91CD\u5FC3\u62C9\u56DE\u6765", color: "#ff9b63" };
      }
      this.feedback = { ...rating, time: 1.6, duration: 1.6, x: this.towerTopX(), y: this.towerTopScreenY() };
      if (rating.key === "perfect") this.mascotText = this.combo >= 3 ? `\u8FDE\u7EED ${this.combo} \u6B21\uFF01\u592A\u795E\u4E86` : "\u50CF\u5C3A\u5B50\u91CF\u8FC7\u4E00\u6837";
      else if (rating.key === "great") this.mascotText = this.combo >= 2 ? "\u624B\u611F\u6765\u4E86\uFF01" : "\u6F02\u4EAE\uFF01";
      else if (rating.key === "good" && this.height % 4 === 0) this.mascotText = "\u7A33\u4F4F\u8282\u594F";
      else if (rating.key === "risky") this.mascotText = "\u522B\u614C\uFF0C\u8FD8\u80FD\u6551";
      if (this.combo >= 3) this.mascotText = `\u7CBE\u51C6\u8FDE\u51FB \xD7 ${this.combo}`;
      (_b = (_a = this.hooks).onFeedback) == null ? void 0 : _b.call(_a, { rating: rating.key, combo: this.combo, stability: this.stability });
    }
    checkZoneChange() {
      const zone = getZone(this.height);
      if (zone.name === this.zoneName) return;
      this.zoneName = zone.name;
      this.zoneBanner = { title: zone.name, caption: zone.caption, time: 2.8, duration: 2.8 };
    }
    gameOver(reason) {
      var _a, _b;
      if (this.state === "over" || this.state === "idle") return;
      this.state = "over";
      this.message = reason;
      this.messageTime = 4;
      (_b = (_a = this.hooks).onGameOver) == null ? void 0 : _b.call(_a, { ...this.snapshot(), reason, canContinue: !this.usedContinue });
    }
    continueGame() {
      var _a, _b;
      if (this.state !== "over" || this.usedContinue) return;
      this.assisted = true;
      this.usedContinue = true;
      this.angle *= 0.35;
      this.targetAngle *= 0.25;
      this.angularVelocity = 0;
      this.stability = Math.max(this.stability, 55);
      this.dropBox = null;
      this.state = "swing";
      this.message = "\u7EE7\u7EED\u722C\uFF0C\u597D\u53CB\u699C\u5DF2\u5B9A\u683C";
      this.messageTime = 2.2;
      (_b = (_a = this.hooks).onContinue) == null ? void 0 : _b.call(_a, this.snapshot());
    }
    snapshot() {
      return {
        height: this.height,
        cleanHeight: this.cleanHeight,
        score: this.score,
        zone: getZone(this.height).name,
        assisted: this.assisted,
        demoMode: this.demoMode
      };
    }
    frame(now) {
      const dt = Math.min((now - this.lastTime) / 1e3, 0.033);
      this.lastTime = now;
      this.update(dt);
      this.render();
      requestAnimationFrame(this.frame);
    }
    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      if ("filter" in ctx) ctx.filter = "none";
      ctx.clearRect(0, 0, W, H);
      this.drawSky(ctx);
      this.drawScenery(ctx);
      this.drawCrane(ctx);
      this.drawTower(ctx);
      this.drawCelebration(ctx);
      if (this.dropBox) this.drawBox(ctx, this.dropBox.x, this.dropBox.y, this.dropBox.material);
      this.drawHud(ctx);
      this.drawZoneBanner(ctx);
      this.drawLandingFeedback(ctx);
      ctx.restore();
    }
    drawSky(ctx) {
      const zone = getZone(this.height);
      const purchasedArtwork = this.assets[`background${this.backgroundStyle.spriteIndex}`];
      if (this.height < ALTITUDE.clouds && purchasedArtwork) {
        const simpleSky = ctx.createLinearGradient(0, 0, 0, H);
        simpleSky.addColorStop(0, this.backgroundStyle.top);
        simpleSky.addColorStop(0.68, this.backgroundStyle.bottom);
        simpleSky.addColorStop(1, "#b7c7cb");
        ctx.fillStyle = simpleSky;
        ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.globalAlpha = 0.14;
        ctx.drawImage(purchasedArtwork, 0, 0, W, H);
        ctx.restore();
        ctx.fillStyle = "rgba(12,27,34,.08)";
        ctx.fillRect(0, 0, W, H);
        return;
      }
      const inSpace = this.height >= ALTITUDE.orbit;
      const usePurchasedSky = !inSpace && this.height < ALTITUDE.clouds && this.backgroundStyle.id !== "daybreak";
      const gradient = ctx.createLinearGradient(0, 0, 0, H);
      gradient.addColorStop(0, usePurchasedSky ? this.backgroundStyle.top : zone.top);
      gradient.addColorStop(0.58, usePurchasedSky ? this.backgroundStyle.bottom : zone.bottom);
      gradient.addColorStop(1, inSpace ? "#05070f" : "#d5e4ea");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, W, H);
      if (inSpace) {
        this.drawStars(ctx);
        this.drawWorldStage(ctx);
        return;
      }
      const sun = ctx.createRadialGradient(318, 108, 6, 318, 108, 78);
      sun.addColorStop(0, "#fff6cf");
      sun.addColorStop(0.28, this.backgroundStyle.accent);
      sun.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.arc(318, 108, 78, 0, Math.PI * 2);
      ctx.fill();
      if (this.height < ALTITUDE.clouds) {
        this.drawCloud(ctx, 70, 190, 0.9, 0.42);
        this.drawCloud(ctx, 300, 250, 1.1, 0.34);
      }
      if (this.backgroundStyle.id === "aurora") this.drawAurora(ctx);
      if (this.backgroundStyle.id === "cyber") this.drawRain(ctx);
      if (this.backgroundStyle.id === "sakura") this.drawParticles(ctx, "#ffd7df", 18, 0.7);
      if (this.backgroundStyle.id === "volcano") this.drawParticles(ctx, "#ff9a58", 24, -0.5);
      if (this.backgroundStyle.id === "nebula") {
        this.drawAurora(ctx);
        this.drawParticles(ctx, "#e5ccff", 28, 0.2);
      }
    }
    drawStars(ctx) {
      for (let i = 0; i < 86; i += 1) {
        const x = (i * 73 + 17) % W;
        const y = (i * 47 + 29) % 560;
        const pulse = 0.35 + Math.abs(Math.sin(this.swingTime * 1.6 + i)) * 0.65;
        ctx.fillStyle = `rgba(255,255,255,${pulse})`;
        ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.2, i % 7 === 0 ? 2.4 : 1.2);
      }
    }
    drawWorldStage(ctx) {
      ctx.save();
      if (this.height < ALTITUDE.moon) {
        const earth = ctx.createRadialGradient(W / 2, 760, 30, W / 2, 760, 340);
        earth.addColorStop(0, "#f4fff8");
        earth.addColorStop(0.18, "#79d0f6");
        earth.addColorStop(0.5, "#1d6eaf");
        earth.addColorStop(0.64, "#7dae55");
        earth.addColorStop(0.8, "#0d3f78");
        earth.addColorStop(1, "rgba(5,12,28,0)");
        ctx.fillStyle = earth;
        ctx.beginPath();
        ctx.arc(W / 2, 760, 330, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(170,236,255,.9)";
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.arc(W / 2, 760, 248, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.62)";
        ctx.beginPath();
        ctx.ellipse(132, 575, 74, 18, -0.4, 0, Math.PI * 2);
        ctx.ellipse(246, 542, 48, 13, 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.height < ALTITUDE.mars) {
        this.drawDistantPlanet(ctx, 70, 590, 36, "#7fd4ff", "#174e86");
        const moon = ctx.createRadialGradient(236, 236, 18, 236, 236, 132);
        moon.addColorStop(0, "#fffdf2");
        moon.addColorStop(0.58, "#d7dbe0");
        moon.addColorStop(1, "#8b949e");
        ctx.fillStyle = moon;
        ctx.shadowColor = "rgba(255,255,255,.45)";
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.arc(236, 236, 124, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(73,80,90,.38)";
        for (let i = 0; i < 12; i += 1) {
          ctx.beginPath();
          ctx.arc(168 + i * 31 % 146, 176 + i * 43 % 132, 6 + i % 4 * 6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (this.height < ALTITUDE.deep) {
        const mars = ctx.createRadialGradient(200, 246, 20, 200, 246, 150);
        mars.addColorStop(0, "#ffe0ba");
        mars.addColorStop(0.42, "#d15a32");
        mars.addColorStop(1, "#6a2018");
        ctx.fillStyle = mars;
        ctx.shadowColor = "rgba(255,112,64,.45)";
        ctx.shadowBlur = 28;
        ctx.beginPath();
        ctx.arc(200, 246, 132, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(92,24,18,.55)";
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.arc(200, 270, 84, 0.15, 2.8);
        ctx.stroke();
        ctx.fillStyle = "rgba(255,236,214,.8)";
        ctx.beginPath();
        ctx.ellipse(200, 142, 38, 13, 0.1, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const nebula = ctx.createRadialGradient(70, 170, 12, 70, 170, 230);
        nebula.addColorStop(0, "rgba(92,118,255,.66)");
        nebula.addColorStop(0.48, "rgba(255,92,196,.28)");
        nebula.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = nebula;
        ctx.fillRect(0, 0, W, H);
        const gold = ctx.createRadialGradient(310, 430, 10, 310, 430, 190);
        gold.addColorStop(0, "rgba(255,196,92,.3)");
        gold.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gold;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }
    drawDistantPlanet(ctx, x, y, radius, light, dark) {
      const glow = ctx.createRadialGradient(x, y, 4, x, y, radius * 2.2);
      glow.addColorStop(0, light);
      glow.addColorStop(0.4, dark);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, radius * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    drawAurora(ctx) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = this.backgroundStyle.accent;
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(-30, 160);
      ctx.bezierCurveTo(80, 70, 210, 230, 430, 98);
      ctx.stroke();
      ctx.restore();
    }
    drawRain(ctx) {
      ctx.save();
      ctx.strokeStyle = "rgba(223,198,255,.28)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 32; i += 1) {
        const x = (i * 47 + this.swingTime * 18) % 430;
        const y = (i * 71 + this.swingTime * 40) % 520;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 8, y + 24);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawParticles(ctx, color, count, drift) {
      ctx.save();
      ctx.fillStyle = color;
      for (let i = 0; i < count; i += 1) {
        const x = (i * 79 + this.swingTime * 14 * drift) % 420;
        const y = (i * 53 + this.swingTime * 9) % 500;
        ctx.globalAlpha = 0.25 + i % 4 * 0.12;
        ctx.beginPath();
        ctx.arc(x, y, 1.4 + i % 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawCloud(ctx, x, y, scale, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale * (0.86 + Math.sin(this.swingTime * 0.8 + x) * 0.06));
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(-46, 8, 28, 0, Math.PI * 2);
      ctx.arc(-8, -10, 40, 0, Math.PI * 2);
      ctx.arc(36, 6, 30, 0, Math.PI * 2);
      ctx.arc(68, 12, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawScenery(ctx) {
      const hasLowAltitudeArtwork = this.height < ALTITUDE.clouds && this.assets[`background${this.backgroundStyle.spriteIndex}`];
      if (this.height < ALTITUDE.orbit && !hasLowAltitudeArtwork) {
        ctx.save();
        ctx.globalAlpha = this.height < ALTITUDE.stratosphere ? 1 : (ALTITUDE.orbit - this.height) / (ALTITUDE.orbit - ALTITUDE.stratosphere);
        this.drawCity(ctx);
        ctx.restore();
      }
      if (this.height >= ALTITUDE.clouds && this.height < ALTITUDE.orbit) this.drawCloudSea(ctx);
      this.drawTraffic(ctx);
    }
    drawCity(ctx) {
      const skylineY = Math.min(650, 548 + this.camera * 0.08);
      const future = this.backgroundStyle.id === "imperialStorm";
      ctx.fillStyle = future ? "rgba(18,48,72,.28)" : "rgba(59,91,101,.18)";
      ctx.beginPath();
      ctx.moveTo(0, skylineY - 90);
      ctx.lineTo(80, skylineY - 170);
      ctx.lineTo(170, skylineY - 108);
      ctx.lineTo(270, skylineY - 196);
      ctx.lineTo(390, skylineY - 86);
      ctx.lineTo(390, skylineY);
      ctx.lineTo(0, skylineY);
      ctx.fill();
      for (let i = 0; i < 9; i += 1) {
        const x = i * 48 - 18;
        const buildingH = (future ? 110 : 70) + i * 37 % (future ? 180 : 120);
        ctx.fillStyle = future ? ["#12384d", "#1c4d68", "#0d2c3d"][i % 3] : ["#547681", "#456873", "#66838a"][i % 3];
        ctx.fillRect(x, skylineY - buildingH, future ? 34 : 40, buildingH);
        ctx.fillStyle = future ? "rgba(98,232,255,.72)" : "rgba(237,224,158,.48)";
        for (let row = 0; row < Math.floor(buildingH / 24); row += 1) {
          for (let col = 0; col < 2; col += 1) {
            if ((row + col + i + Math.floor(this.swingTime)) % 3 !== 0) {
              ctx.fillRect(x + 7 + col * 13, skylineY - buildingH + 10 + row * 22, 5, 7);
            }
          }
        }
      }
      if (!future) return;
      ctx.strokeStyle = "rgba(86,232,255,.55)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i += 1) {
        const x = (this.swingTime * (50 + i * 18) + i * 90) % (W + 120) - 80;
        ctx.beginPath();
        ctx.moveTo(x, 168 + i * 42);
        ctx.lineTo(x + 64, 168 + i * 42);
        ctx.stroke();
      }
    }
    drawCloudSea(ctx) {
      const depth = this.height >= ALTITUDE.aviation ? 1 : 0.72;
      for (let i = 0; i < 8; i += 1) {
        const speed = 18 + i % 3 * 11;
        const x = (this.swingTime * speed + i * 150) % (W + 220) - 90;
        const y = 150 + i % 4 * 78 + Math.sin(this.swingTime + i) * 8;
        this.drawCloud(ctx, x, y, 1.7 + i % 3 * 0.45, (0.42 + i % 2 * 0.24) * depth);
      }
    }
    drawTraffic(ctx) {
      if (this.height >= ALTITUDE.city && this.height < ALTITUDE.stratosphere) this.drawBirdFlock(ctx);
      if (this.height >= ALTITUDE.clouds && this.height < ALTITUDE.aviation) this.drawHelicopter(ctx);
      if (this.height >= ALTITUDE.aviation && this.height < ALTITUDE.stratosphere) this.drawAirliner(ctx);
      if (this.height >= ALTITUDE.stratosphere && this.height < ALTITUDE.orbit) this.drawWeatherBalloon(ctx);
      if (this.height >= ALTITUDE.orbit && this.height < ALTITUDE.moon) this.drawSatellite(ctx);
      if (this.height >= ALTITUDE.moon && this.height < ALTITUDE.mars) this.drawLander(ctx);
      if (this.height >= ALTITUDE.mars && this.height < ALTITUDE.deep) this.drawProbe(ctx);
      if (this.height >= ALTITUDE.deep) this.drawUfo(ctx);
    }
    travelX(speed, offset = 0) {
      return (this.swingTime * speed + offset) % (W + 280) - 140;
    }
    drawBirdFlock(ctx) {
      for (let i = 0; i < 8; i += 1) {
        const x = this.travelX(58 + i % 3 * 8, i * 78);
        const y = 132 + i % 4 * 34 + Math.sin(this.swingTime * 2 + i) * 10;
        this.drawBird(ctx, x, y, 0.72 + i % 3 * 0.18, i, i % 2 ? "#24343d" : "#4d6470");
      }
    }
    drawBird(ctx, x, y, scale, phase, color) {
      const flap = Math.sin(this.swingTime * 13 + phase);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 4.5, flap * 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(11, -1, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f0a14a";
      ctx.beginPath();
      ctx.moveTo(14, -1);
      ctx.lineTo(19, 0);
      ctx.lineTo(14, 2);
      ctx.fill();
      ctx.fillStyle = color;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(-1, 0);
        ctx.rotate(side * (0.55 - flap * 0.95));
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(18, side * -22, 34, side * -4);
        ctx.quadraticCurveTo(16, side * 4, 0, 0);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    drawHelicopter(ctx) {
      const x = 70 + (Math.sin(this.swingTime * 0.45) + 1) * 120;
      const y = 188 + Math.sin(this.swingTime * 1.4) * 16;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = "#f28a2a";
      ctx.beginPath();
      ctx.ellipse(0, 4, 28, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(20, 0, 34, 5);
      ctx.fillStyle = "#9fd8ef";
      ctx.fillRect(-8, -1, 16, 6);
      ctx.strokeStyle = "rgba(20,30,36,.75)";
      ctx.lineWidth = 2;
      ctx.save();
      ctx.translate(0, -12);
      ctx.rotate(this.swingTime * 18);
      ctx.beginPath();
      ctx.moveTo(-42, 0);
      ctx.lineTo(42, 0);
      ctx.moveTo(0, -8);
      ctx.lineTo(0, 8);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }
    drawAirliner(ctx) {
      const x = this.travelX(70, 40);
      const y = 455 + Math.sin(this.swingTime * 0.6) * 14;
      ctx.save();
      ctx.translate(x, y);
      const trail = ctx.createLinearGradient(-190, 0, -60, 0);
      trail.addColorStop(0, "rgba(255,255,255,0)");
      trail.addColorStop(1, "rgba(255,255,255,.7)");
      ctx.strokeStyle = trail;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-188, 14);
      ctx.quadraticCurveTo(-120, 8, -68, 5);
      ctx.stroke();
      ctx.fillStyle = "#f7fbff";
      ctx.strokeStyle = "#31556d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(86, 0);
      ctx.quadraticCurveTo(30, -18, -62, -9);
      ctx.lineTo(-70, 9);
      ctx.quadraticCurveTo(28, 18, 86, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#d7e1ec";
      ctx.beginPath();
      ctx.moveTo(6, -2);
      ctx.lineTo(-8, -42);
      ctx.lineTo(18, -2);
      ctx.lineTo(-16, 34);
      ctx.lineTo(8, 2);
      ctx.fill();
      ctx.fillStyle = "#de3d3d";
      ctx.beginPath();
      ctx.moveTo(-54, -8);
      ctx.lineTo(-76, -32);
      ctx.lineTo(-46, -2);
      ctx.fill();
      ctx.fillStyle = "#78c7ef";
      for (let i = 0; i < 8; i += 1) ctx.fillRect(-42 + i * 12, -4, 6, 3);
      ctx.fillStyle = Math.sin(this.swingTime * 9) > 0 ? "#ff5d5d" : "#9ad8ff";
      ctx.beginPath();
      ctx.arc(84, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawWeatherBalloon(ctx) {
      const x = 250 + Math.sin(this.swingTime * 0.35) * 70;
      const y = 180 + Math.sin(this.swingTime * 0.8) * 20;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = "#ff7b5d";
      ctx.beginPath();
      ctx.ellipse(0, 0, 28, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.35)";
      ctx.beginPath();
      ctx.ellipse(-8, -10, 8, 14, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#edf4f8";
      ctx.beginPath();
      ctx.moveTo(-8, 34);
      ctx.lineTo(0, 58);
      ctx.lineTo(8, 34);
      ctx.stroke();
      ctx.fillStyle = "#dfe8ee";
      ctx.fillRect(-12, 56, 24, 14);
      ctx.restore();
    }
    drawSatellite(ctx) {
      const x = this.travelX(42, 120);
      const y = 150 + Math.sin(this.swingTime) * 24;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(this.swingTime) * 0.15);
      ctx.fillStyle = "#4aa0e0";
      ctx.fillRect(-62, -16, 34, 32);
      ctx.fillRect(28, -16, 34, 32);
      ctx.fillStyle = "#e9f2f7";
      ctx.fillRect(-18, -12, 36, 24);
      ctx.fillStyle = "#ffb85c";
      const flame = 10 + Math.sin(this.swingTime * 16) * 6;
      ctx.beginPath();
      ctx.moveTo(-18, -6);
      ctx.lineTo(-18 - flame, 0);
      ctx.lineTo(-18, 6);
      ctx.fill();
      ctx.restore();
    }
    drawLander(ctx) {
      const x = 150 + Math.sin(this.swingTime * 0.5) * 80;
      const y = 150 + Math.cos(this.swingTime * 0.4) * 20;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = "#e8eef3";
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(18, 8);
      ctx.lineTo(-18, 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#d5dee6";
      ctx.beginPath();
      ctx.moveTo(-16, 8);
      ctx.lineTo(-28, 24);
      ctx.moveTo(16, 8);
      ctx.lineTo(28, 24);
      ctx.stroke();
      ctx.fillStyle = "#7fd0ff";
      ctx.beginPath();
      ctx.arc(0, -2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawProbe(ctx) {
      const x = this.travelX(36, 200);
      const y = 176 + Math.sin(this.swingTime * 0.8) * 22;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = "#f2f5f8";
      ctx.fillRect(-16, -10, 42, 20);
      ctx.fillStyle = "#c44932";
      ctx.beginPath();
      ctx.arc(24, 0, 9, -1.2, 1.2);
      ctx.fill();
      ctx.strokeStyle = "#f0d2a4";
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0.4, 1.2);
      ctx.stroke();
      ctx.restore();
    }
    drawUfo(ctx) {
      const x = 205 + Math.sin(this.swingTime * 0.85) * 105;
      const y = 188 + Math.cos(this.swingTime * 1.3) * 28;
      const beam = 0.16 + Math.sin(this.swingTime * 6) * 0.07;
      ctx.save();
      ctx.fillStyle = `rgba(110,255,245,${beam})`;
      ctx.beginPath();
      ctx.moveTo(x - 26, y + 8);
      ctx.lineTo(x + 28, y + 8);
      ctx.lineTo(x + 78, y + 210);
      ctx.lineTo(x - 76, y + 210);
      ctx.fill();
      ctx.translate(x, y);
      ctx.shadowColor = "#6ef7ff";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#d9fbff";
      ctx.beginPath();
      ctx.ellipse(0, 4, 46, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#6d63ff";
      ctx.beginPath();
      ctx.arc(0, -2, 16, Math.PI, 0);
      ctx.fill();
      for (let i = 0; i < 6; i += 1) {
        const pulse = Math.sin(this.swingTime * 8 - i) > 0;
        ctx.fillStyle = pulse ? "#73fff2" : "#245d68";
        ctx.beginPath();
        ctx.arc(-30 + i * 12, 8, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawCelebration(ctx) {
      if (this.combo < 3 || this.state === "idle") return;
      const topX = this.towerTopX();
      const topY = this.towerTopScreenY();
      const strength = Math.min(1, (this.combo - 2) / 10);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 12 + Math.floor(strength * 12); i += 1) {
        const phase = this.swingTime * (1.8 + i % 3 * 0.35) + i * 2.4;
        const radius = 34 + i % 5 * 13 + Math.sin(phase * 0.7) * 8;
        const x = topX + Math.cos(phase) * radius;
        const y = topY + 24 + Math.sin(phase) * radius * 0.48;
        ctx.fillStyle = i % 3 === 0 ? "#fff2a4" : i % 3 === 1 ? "#69edff" : "#9b7cff";
        ctx.globalAlpha = 0.28 + strength * 0.42;
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(x, y, 1.6 + i % 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = `rgba(105,237,255,${0.24 + strength * 0.38})`;
      ctx.lineWidth = 2 + strength * 2;
      ctx.shadowColor = "#6cecff";
      ctx.shadowBlur = 14;
      for (let ring = 0; ring < Math.min(3, Math.floor(this.combo / 5)); ring += 1) {
        const pulse = (this.swingTime * 0.8 + ring / 3) % 1;
        ctx.globalAlpha = 1 - pulse;
        ctx.beginPath();
        ctx.ellipse(topX, topY + 24, 26 + pulse * 70, 9 + pulse * 22, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawCelebrationBirds(ctx) {
      for (let i = 0; i < 5; i += 1) {
        const x = this.travelX(90, i * 64);
        const y = 300 + Math.sin(this.swingTime * 3 + i) * 36 + i * 18;
        this.drawBird(ctx, x, y, 1.15, i * 1.3, i % 2 ? "#1d4f86" : "#163246");
      }
    }
    drawGallopingBeast(ctx, kind) {
      const stride = this.swingTime * (kind === "tiger" ? 6.5 : 5.2);
      const bounce = Math.abs(Math.sin(stride));
      const x = this.swingTime * (kind === "tiger" ? 78 : 64) % (W + 160) - 80;
      const y = 300 - bounce * (kind === "tiger" ? 54 : 24);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(kind === "tiger" ? -bounce * 0.18 : 0);
      ctx.fillStyle = kind === "tiger" ? "#f4f1ea" : "#fbf7f1";
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      if (kind === "tiger") {
        ctx.strokeStyle = "#242424";
        ctx.lineWidth = 3;
        for (const stripe of [-18, -6, 8, 18]) {
          ctx.beginPath();
          ctx.moveTo(stripe, -10);
          ctx.quadraticCurveTo(stripe + 5, 0, stripe - 3, 10);
          ctx.stroke();
        }
      }
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      for (let i = 0; i < 4; i += 1) {
        const leg = Math.sin(stride + i * Math.PI / 2);
        ctx.strokeStyle = kind === "tiger" ? "#2a2a2a" : "#d9d0c2";
        ctx.beginPath();
        ctx.moveTo(-18 + i % 2 * 30, 8);
        ctx.quadraticCurveTo(-16 + i % 2 * 30, 18, -22 + i % 2 * 36 + leg * 14, 32);
        ctx.stroke();
      }
      ctx.fillStyle = kind === "tiger" ? "#f7f4ee" : "#fffaf3";
      ctx.beginPath();
      ctx.ellipse(34, -8, 13, 9, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1c1916";
      ctx.beginPath();
      ctx.arc(39, -10, 1.5, 0, Math.PI * 2);
      ctx.fill();
      if (kind === "deer") {
        ctx.strokeStyle = "#c6a15a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(30, -15);
        ctx.lineTo(22, -34);
        ctx.lineTo(14, -24);
        ctx.moveTo(38, -15);
        ctx.lineTo(46, -34);
        ctx.lineTo(52, -24);
        ctx.stroke();
      } else {
        ctx.fillStyle = "#ef8740";
        ctx.beginPath();
        ctx.arc(45, -4, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = kind === "tiger" ? "#f4f1ea" : "#fffaf3";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-32, -2);
      ctx.quadraticCurveTo(-48, -14 + Math.sin(this.swingTime * 9) * 10, -58, 6);
      ctx.stroke();
      ctx.restore();
    }
    drawLivingPhoenix(ctx) {
      const orbit = this.swingTime * 0.85;
      const x = W / 2 + Math.cos(orbit) * 118;
      const y = 320 + Math.sin(orbit * 2) * 78;
      const flap = Math.sin(this.swingTime * 10);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(orbit) * 0.3);
      for (let i = 0; i < 6; i += 1) {
        ctx.strokeStyle = i % 2 ? "#ffb347" : "#ff4528";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-10, 2);
        ctx.quadraticCurveTo(-34 - i * 5, 12 + Math.sin(this.swingTime * 8 + i) * 14, -58 - i * 3, 20 + i * 7);
        ctx.stroke();
      }
      ctx.fillStyle = "#ff732c";
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.rotate(side * (0.35 + flap * 0.95));
        const wing = ctx.createLinearGradient(0, 0, side * 70, -30);
        wing.addColorStop(0, "#ffd15c");
        wing.addColorStop(1, "#ff3d1f");
        ctx.fillStyle = wing;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(side * 34, -42, side * 72, -8 + flap * 12);
        ctx.quadraticCurveTo(side * 30, 12, 0, 0);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = "#ffe7a2";
      ctx.beginPath();
      ctx.arc(16, -2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2a130c";
      ctx.beginPath();
      ctx.arc(18, -2, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd27a";
      for (let i = 0; i < 7; i += 1) {
        const life = (this.swingTime * 1.6 + i / 7) % 1;
        ctx.globalAlpha = 1 - life;
        ctx.beginPath();
        ctx.arc(-18 - life * 52, Math.sin(this.swingTime * 7 + i) * 16, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawLivingDragon(ctx) {
      const count = 26;
      const points = [];
      const travel = this.swingTime * 0.18 % 1;
      for (let i = 0; i < count; i += 1) {
        const along = i / (count - 1) * 0.78 + travel;
        const wrapped = along % 1;
        points.push({
          x: W / 2 + Math.sin(wrapped * Math.PI * 4 + this.swingTime) * (34 + i),
          y: 575 - wrapped * 430
        });
      }
      for (let i = 0; i < count - 1; i += 1) {
        const point = points[i];
        const next = points[i + 1];
        const radius = 8 + (count - i) / count * 10;
        ctx.save();
        ctx.translate(point.x, point.y);
        ctx.rotate(Math.atan2(next.y - point.y, next.x - point.x));
        ctx.fillStyle = i % 2 ? "#0f6a49" : "#18845b";
        ctx.beginPath();
        ctx.ellipse(0, 0, radius * 1.35, radius * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e8c56d";
        ctx.beginPath();
        ctx.ellipse(2, radius * 0.18, radius * 0.72, radius * 0.24, 0, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = "#d23b32";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-2, -radius * 0.45);
        ctx.quadraticCurveTo(7, -radius - Math.sin(this.swingTime * 8 + i) * 6, 1, -radius * 0.2);
        ctx.stroke();
        if (i % 6 === 3) {
          const reach = Math.sin(this.swingTime * 6 + i) * 7;
          ctx.strokeStyle = "#f0d48a";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, radius * 0.5);
          ctx.lineTo(-10, radius + 8 + reach);
          ctx.moveTo(2, radius * 0.5);
          ctx.lineTo(9, radius + 6);
          ctx.stroke();
        }
        ctx.restore();
      }
      const head = points[count - 1];
      const neck = points[count - 2];
      ctx.save();
      ctx.translate(head.x, head.y);
      ctx.rotate(Math.atan2(head.y - neck.y, head.x - neck.x));
      ctx.fillStyle = "#18845b";
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.quadraticCurveTo(8, -18, -14, -11);
      ctx.lineTo(-18, 9);
      ctx.quadraticCurveTo(8, 16, 24, 0);
      ctx.fill();
      const bite = Math.abs(Math.sin(this.swingTime * 3.5)) * 0.45;
      ctx.save();
      ctx.rotate(bite);
      ctx.fillStyle = "#0e5c40";
      ctx.beginPath();
      ctx.moveTo(6, 3);
      ctx.lineTo(20, 6);
      ctx.lineTo(4, 11);
      ctx.fill();
      ctx.fillStyle = "#fff6d8";
      ctx.fillRect(10, 4, 2, 4);
      ctx.fillRect(14, 4, 2, 4);
      ctx.restore();
      ctx.fillStyle = Math.sin(this.swingTime * 2) > 0.92 ? "#18845b" : "#ffe56a";
      ctx.beginPath();
      ctx.ellipse(3, -5, 3.4, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1a1208";
      ctx.beginPath();
      ctx.arc(4, -5, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#efc86a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-2, -10);
      ctx.quadraticCurveTo(-10, -28, -18, -18);
      ctx.moveTo(4, -11);
      ctx.quadraticCurveTo(10, -30, 18, -16);
      ctx.stroke();
      ctx.strokeStyle = "#f4e2aa";
      ctx.beginPath();
      ctx.moveTo(16, 1);
      ctx.quadraticCurveTo(34, 10 + Math.sin(this.swingTime * 5) * 8, 46, -6);
      ctx.moveTo(16, 5);
      ctx.quadraticCurveTo(32, 18, 44, 14 + Math.cos(this.swingTime * 5) * 6);
      ctx.stroke();
      ctx.strokeStyle = "#d23b32";
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-10, -6 + i * 3);
        ctx.quadraticCurveTo(-24, -8 + Math.sin(this.swingTime * 7 + i) * 9, -30, 6 + i * 3);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawZoneBanner(ctx) {
      if (!this.zoneBanner) return;
      const intro = clamp((1 - this.zoneBanner.time / this.zoneBanner.duration) / 0.16, 0, 1);
      ctx.save();
      ctx.globalAlpha = clamp(this.zoneBanner.time / 0.4, 0, 1) * intro;
      ctx.translate(W / 2, 252);
      ctx.scale(0.84 + intro * 0.16, 0.84 + intro * 0.16);
      ctx.fillStyle = "rgba(5,16,28,.82)";
      this.roundRect(ctx, -138, -38, 276, 76, 16);
      ctx.fill();
      ctx.strokeStyle = "#f2d48a";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff7df";
      ctx.font = "900 28px sans-serif";
      ctx.fillText(this.zoneBanner.title, 0, 0);
      ctx.fillStyle = "#d7eef6";
      ctx.font = "700 13px sans-serif";
      ctx.fillText(this.zoneBanner.caption, 0, 22);
      ctx.restore();
    }
    drawCrane(ctx) {
      const hook = this.hookPosition();
      const craneColor = this.craneStyle.fill;
      const dark = this.craneStyle.edge;
      const mastX = 32;
      const boomY = 69;
      const craneArtwork = this.craneStyle.renderArtwork ? this.assets[`crane${this.craneStyle.spriteIndex}`] : null;
      ctx.save();
      if (craneArtwork) {
        ctx.globalAlpha = this.height >= 47 ? 0.88 : 1;
        const scale = Math.min(520 / craneArtwork.width, 560 / craneArtwork.height);
        const artWidth = craneArtwork.width * scale;
        const artHeight = craneArtwork.height * scale;
        ctx.drawImage(craneArtwork, W / 2 - artWidth / 2, 20, artWidth, artHeight);
      } else {
        ctx.globalAlpha = this.height >= 47 ? 0.9 : 1;
        if (["neon", "lunar", "skyhook", "solar"].includes(this.craneStyle.id)) {
          ctx.shadowColor = this.craneStyle.accent;
          ctx.shadowBlur = 7;
        }
        ctx.strokeStyle = dark;
        ctx.lineJoin = "round";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(mastX, 20);
        ctx.lineTo(mastX, H);
        ctx.stroke();
        ctx.shadowColor = "transparent";
        ctx.lineWidth = 3;
        ctx.strokeStyle = craneColor;
        for (let y = 34; y < H; y += 34) {
          ctx.strokeRect(mastX - 13, y, 26, 34);
          ctx.beginPath();
          ctx.moveTo(mastX - 13, y);
          ctx.lineTo(mastX + 13, y + 34);
          ctx.moveTo(mastX + 13, y);
          ctx.lineTo(mastX - 13, y + 34);
          ctx.stroke();
        }
        ctx.lineWidth = 7;
        ctx.strokeStyle = dark;
        ctx.beginPath();
        ctx.moveTo(18, boomY);
        ctx.lineTo(W - 12, boomY);
        ctx.stroke();
        ctx.lineWidth = 3;
        ctx.strokeStyle = craneColor;
        ctx.strokeRect(18, boomY - 15, W - 30, 30);
        for (let x = 22; x < W - 30; x += 38) {
          ctx.beginPath();
          ctx.moveTo(x, boomY - 15);
          ctx.lineTo(x + 38, boomY + 15);
          ctx.moveTo(x + 38, boomY - 15);
          ctx.lineTo(x, boomY + 15);
          ctx.stroke();
        }
        if (this.craneStyle.id === "skyhook" || this.craneStyle.id === "solar") {
          ctx.fillStyle = this.craneStyle.accent;
          for (let x = 72; x < W - 30; x += 76) {
            ctx.beginPath();
            ctx.arc(x, boomY, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.fillStyle = dark;
      ctx.fillRect(ROPE_ANCHOR_X - 15, boomY - 9, 30, 18);
      ctx.fillStyle = this.craneStyle.accent;
      ctx.fillRect(ROPE_ANCHOR_X - 7, boomY - 5, 14, 10);
      this.drawMascot(ctx, dark, boomY);
      ctx.strokeStyle = "#27343a";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(ROPE_ANCHOR_X, ROPE_ANCHOR_Y);
      ctx.lineTo(hook.x, hook.hookY);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.32)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(ROPE_ANCHOR_X + 1, ROPE_ANCHOR_Y);
      ctx.lineTo(hook.x + 1, hook.hookY);
      ctx.stroke();
      ctx.translate(hook.x, hook.hookY);
      ctx.rotate(-this.swingAngle() * 0.18);
      ctx.fillStyle = dark;
      ctx.fillRect(-7, -2, 14, 13);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 11, 8, 0, Math.PI * 0.9);
      ctx.stroke();
      ctx.restore();
      if (this.state === "swing") {
        this.drawBox(ctx, hook.x, hook.boxY, getZone(this.height).material, this.swingAngle() * 0.12);
      }
    }
    drawMascot(ctx, dark, boomY) {
      ctx.save();
      ctx.shadowColor = "transparent";
      ctx.fillStyle = dark;
      this.roundRect(ctx, 47, boomY + 12, 36, 28, 5);
      ctx.fill();
      ctx.fillStyle = "#9dd9e5";
      this.roundRect(ctx, 51, boomY + 16, 27, 16, 3);
      ctx.fill();
      ctx.fillStyle = "#efc49a";
      ctx.beginPath();
      ctx.arc(64, boomY + 24, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffc857";
      ctx.beginPath();
      ctx.arc(64, boomY + 21, 7, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#26343a";
      ctx.fillRect(60, boomY + 24, 2, 2);
      ctx.fillRect(66, boomY + 24, 2, 2);
      ctx.restore();
    }
    drawImperialCraneDetails(ctx, boomY) {
      ctx.save();
      ctx.shadowColor = "#d3a342";
      ctx.shadowBlur = 6;
      ctx.strokeStyle = "#d3a342";
      ctx.lineWidth = 2;
      for (let x = 102; x < 330; x += 58) {
        ctx.beginPath();
        ctx.arc(x, boomY, 10, 0, Math.PI);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#171512";
      ctx.beginPath();
      ctx.moveTo(40, boomY + 14);
      ctx.lineTo(91, boomY + 14);
      ctx.lineTo(82, boomY + 7);
      ctx.lineTo(50, boomY + 7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#d3a342";
      ctx.stroke();
      for (const x of [112, 340]) {
        ctx.strokeStyle = "#8b6a31";
        ctx.beginPath();
        ctx.moveTo(x, boomY + 15);
        ctx.lineTo(x, boomY + 34);
        ctx.stroke();
        ctx.fillStyle = "#b92d25";
        this.roundRect(ctx, x - 5, boomY + 31, 10, 15, 4);
        ctx.fill();
        ctx.fillStyle = "#ffb25a";
        ctx.fillRect(x - 1, boomY + 34, 2, 8);
      }
      ctx.translate(350, boomY);
      ctx.fillStyle = "#171512";
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.lineTo(4, -12);
      ctx.lineTo(14, -4);
      ctx.lineTo(7, 7);
      ctx.lineTo(-9, 9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#d3a342";
      ctx.stroke();
      ctx.fillStyle = "#ff664f";
      ctx.beginPath();
      ctx.arc(5, -4, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawTower(ctx) {
      ctx.save();
      ctx.translate(W / 2 - this.cameraX, GROUND + this.camera);
      ctx.rotate(this.angle);
      for (let i = 0; i < this.blocks.length; i += 1) {
        const block = this.blocks[i];
        this.drawBox(ctx, block.x, -(i + 0.5) * BOX_H, block.material);
      }
      ctx.restore();
      const ground = ctx.createLinearGradient(0, GROUND + this.camera, 0, H);
      ground.addColorStop(0, "#6f5944");
      ground.addColorStop(1, "#382f29");
      ctx.fillStyle = ground;
      ctx.fillRect(0, GROUND + this.camera, W, H - GROUND);
      ctx.fillStyle = "rgba(255,255,255,.08)";
      ctx.fillRect(0, GROUND + this.camera, W, 3);
    }
    drawLandingFeedback(ctx) {
      if (!this.feedback) return;
      const elapsed = this.feedback.duration - this.feedback.time;
      const fade = clamp(this.feedback.time / 0.35, 0, 1);
      const pop = 1 + Math.sin(clamp(elapsed / 0.22, 0, 1) * Math.PI) * 0.16;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = this.feedback.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.feedback.x, this.feedback.y + 22, 18 + elapsed * 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.translate(91, 112);
      ctx.scale(pop, pop);
      ctx.fillStyle = "rgba(8,23,30,.9)";
      ctx.strokeStyle = this.feedback.color;
      ctx.lineWidth = 2;
      this.roundRect(ctx, 0, 0, 206, 78, 13);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.lineTo(-15, 5);
      ctx.lineTo(2, 31);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.shadowColor = "rgba(0,0,0,.35)";
      ctx.shadowBlur = 8;
      ctx.fillStyle = this.feedback.color;
      ctx.font = this.feedback.key === "risky" ? "900 22px sans-serif" : "900 27px sans-serif";
      ctx.fillText(this.feedback.title, 14, 31);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.font = "700 10px sans-serif";
      ctx.fillText(`\u5B89\u5168\u5458\uFF1A${this.mascotText || this.feedback.subtitle}`, 14, 51);
      if (this.combo >= 2 && this.feedback.key !== "risky") {
        ctx.fillStyle = this.feedback.color;
        ctx.font = "800 9px sans-serif";
        ctx.fillText(`\u7CBE\u51C6\u8FDE\u51FB \xD7 ${this.combo}`, 14, 68);
      }
      ctx.restore();
    }
    drawBox(ctx, x, y, material, rotation = 0) {
      const baseColors = BOX_COLORS[material] || BOX_COLORS.WOOD;
      const colors = this.skin.id === "wood" ? baseColors : [this.skin.fill, this.skin.edge];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      const charged = this.combo >= 3;
      ctx.shadowColor = charged ? this.skin.accent : "rgba(21,38,45,.18)";
      ctx.shadowBlur = charged ? 10 + Math.sin(this.swingTime * 4) * 4 : 8;
      ctx.shadowOffsetY = 5;
      const cargoArtwork = this.assets[`cargo${this.skin.spriteIndex}`];
      if (Number.isInteger(this.skin.spriteIndex) && cargoArtwork) {
        ctx.shadowColor = "rgba(0,0,0,.45)";
        ctx.shadowBlur = 10;
        ctx.fillStyle = "rgba(9,18,23,.34)";
        this.roundRect(ctx, -36, -25, 72, 50, 8);
        ctx.fill();
        ctx.strokeStyle = charged ? this.skin.accent : "rgba(255,255,255,.32)";
        ctx.lineWidth = charged ? 2 : 1;
        ctx.stroke();
        ctx.drawImage(cargoArtwork, -35, -29, 70, 58);
        ctx.restore();
        return;
      }
      ctx.fillStyle = colors[0];
      ctx.strokeStyle = colors[1];
      ctx.lineWidth = 3;
      this.traceBoxShape(ctx, this.skin.shape || "crate");
      ctx.fill();
      ctx.stroke();
      ctx.shadowColor = "transparent";
      ctx.lineWidth = 2;
      ctx.strokeStyle = this.skin.id === "wood" ? colors[1] : this.skin.accent;
      if (this.skin.shape === "crate" || this.skin.shape === "reinforced") {
        ctx.beginPath();
        ctx.moveTo(-BOX / 2 + 5, -BOX_H / 2 + 5);
        ctx.lineTo(BOX / 2 - 5, BOX_H / 2 - 5);
        ctx.moveTo(BOX / 2 - 5, -BOX_H / 2 + 5);
        ctx.lineTo(-BOX / 2 + 5, BOX_H / 2 - 5);
        ctx.stroke();
      }
      if (material === "SPACE" || material === "CRYSTAL") {
        ctx.fillStyle = "rgba(255,255,255,.65)";
        ctx.fillRect(-21, -15, 18, 6);
      }
      if (this.skin.id === "midnight") {
        ctx.shadowColor = this.skin.accent;
        ctx.shadowBlur = 10;
        ctx.strokeStyle = this.skin.accent;
        ctx.strokeRect(-BOX / 2 + 7, -BOX_H / 2 + 7, BOX - 14, BOX_H - 14);
      } else if (this.skin.id === "festival") {
        ctx.fillStyle = this.skin.accent;
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = this.skin.edge;
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("\u798F", 0, 4);
      } else if (this.skin.id === "gold") {
        ctx.fillStyle = this.skin.accent;
        for (const px of [-24, 24]) for (const py of [-16, 16]) {
          ctx.beginPath();
          ctx.arc(px, py, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (this.skin.id === "glass") {
        ctx.fillStyle = "rgba(255,255,255,.38)";
        ctx.beginPath();
        ctx.moveTo(-24, -17);
        ctx.lineTo(4, -17);
        ctx.lineTo(-16, 17);
        ctx.lineTo(-27, 17);
        ctx.closePath();
        ctx.fill();
      } else if (this.skin.id === "cosmos") {
        ctx.fillStyle = "#243b54";
        ctx.fillRect(-13, -9, 26, 18);
        ctx.fillStyle = this.skin.accent;
        ctx.fillRect(-8, -4, 16, 3);
      } else if (this.skin.id === "mech") {
        ctx.fillStyle = this.skin.edge;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = this.skin.accent;
        ctx.beginPath();
        ctx.arc(0, 0, 5 + Math.sin(this.swingTime * 3) * 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-27, -4, 9, 8);
        ctx.fillRect(18, -4, 9, 8);
      } else if (this.skin.id === "dragon") {
        ctx.shadowColor = this.skin.accent;
        ctx.shadowBlur = 12;
        ctx.strokeStyle = this.skin.accent;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0.2, Math.PI * 1.8);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-4, -7);
        ctx.lineTo(7, 0);
        ctx.lineTo(-4, 7);
        ctx.stroke();
      }
      ctx.restore();
    }
    traceBoxShape(ctx, shape) {
      if (shape === "chest") {
        ctx.beginPath();
        ctx.moveTo(-30, 23);
        ctx.lineTo(-30, -10);
        ctx.quadraticCurveTo(-30, -23, -16, -23);
        ctx.lineTo(16, -23);
        ctx.quadraticCurveTo(30, -23, 30, -10);
        ctx.lineTo(30, 23);
        ctx.closePath();
      } else if (shape === "vault") {
        ctx.beginPath();
        ctx.moveTo(-23, -24);
        ctx.lineTo(23, -24);
        ctx.lineTo(32, -15);
        ctx.lineTo(32, 15);
        ctx.lineTo(23, 24);
        ctx.lineTo(-23, 24);
        ctx.lineTo(-32, 15);
        ctx.lineTo(-32, -15);
        ctx.closePath();
      } else if (shape === "prism") {
        ctx.beginPath();
        ctx.moveTo(-22, -24);
        ctx.lineTo(22, -24);
        ctx.lineTo(32, 0);
        ctx.lineTo(22, 24);
        ctx.lineTo(-22, 24);
        ctx.lineTo(-32, 0);
        ctx.closePath();
      } else if (shape === "pod") {
        this.roundRect(ctx, -32, -24, 64, 48, 18);
      } else if (shape === "capsule") {
        ctx.beginPath();
        ctx.moveTo(-25, -24);
        ctx.lineTo(25, -24);
        ctx.lineTo(32, -11);
        ctx.lineTo(27, 0);
        ctx.lineTo(32, 11);
        ctx.lineTo(25, 24);
        ctx.lineTo(-25, 24);
        ctx.lineTo(-32, 11);
        ctx.lineTo(-27, 0);
        ctx.lineTo(-32, -11);
        ctx.closePath();
      } else if (shape === "hex") {
        ctx.beginPath();
        ctx.moveTo(-20, -24);
        ctx.lineTo(20, -24);
        ctx.lineTo(32, 0);
        ctx.lineTo(20, 24);
        ctx.lineTo(-20, 24);
        ctx.lineTo(-32, 0);
        ctx.closePath();
      } else if (shape === "reinforced") {
        ctx.beginPath();
        ctx.moveTo(-27, -24);
        ctx.lineTo(27, -24);
        ctx.lineTo(32, -19);
        ctx.lineTo(32, 19);
        ctx.lineTo(27, 24);
        ctx.lineTo(-27, 24);
        ctx.lineTo(-32, 19);
        ctx.lineTo(-32, -19);
        ctx.closePath();
      } else {
        this.roundRect(ctx, -BOX / 2, -BOX_H / 2, BOX, BOX_H, 3);
      }
    }
    roundRect(ctx, x, y, width, height, radius) {
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + width - radius, y);
      ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
      ctx.lineTo(x + width, y + height - radius);
      ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
      ctx.lineTo(x + radius, y + height);
      ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
    }
    drawHud(ctx) {
      if (this.state === "idle") return;
      ctx.fillStyle = "rgba(9,25,34,.72)";
      this.roundRect(ctx, 58, 16, 96, 46, 11);
      ctx.fill();
      this.roundRect(ctx, 248, 16, 124, 46, 11);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";
      ctx.font = "800 23px sans-serif";
      ctx.fillText(String(this.height).padStart(2, "0"), 67, 44);
      ctx.font = "700 10px sans-serif";
      ctx.fillStyle = "rgba(255,255,255,.68)";
      ctx.fillText(`\u5C42 \xB7 ${getZone(this.height).name}`, 105, 43);
      const nextZone = ZONES.find((zone) => zone.from > this.height);
      if (nextZone) {
        ctx.font = "700 12px sans-serif";
        ctx.textAlign = "center";
        const hint = `\u518D ${nextZone.from - this.height} \u5C42\u8FDB\u5165${nextZone.name}`;
        const hintWidth = ctx.measureText(hint).width + 22;
        ctx.fillStyle = "rgba(8,20,32,.72)";
        this.roundRect(ctx, W / 2 - hintWidth / 2, 96, hintWidth, 22, 11);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.92)";
        ctx.fillText(hint, W / 2, 111);
        ctx.textAlign = "left";
      }
      ctx.font = "700 9px sans-serif";
      ctx.fillStyle = "rgba(255,255,255,.7)";
      ctx.fillText("\u5854\u8EAB\u5E73\u8861 \xB7 \u81EA\u52A8", 258, 33);
      ctx.fillStyle = "rgba(255,255,255,.16)";
      this.roundRect(ctx, 258, 42, 104, 8, 4);
      ctx.fill();
      ctx.fillStyle = this.stability > 45 ? "#51b57b" : "#ef713f";
      this.roundRect(ctx, 258, 42, 104 * (this.stability / 100), 8, 4);
      ctx.fill();
      if (this.messageTime > 0) {
        ctx.font = "800 20px sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "rgba(20,42,52,.45)";
        ctx.lineWidth = 5;
        ctx.strokeText(this.message, W / 2, 205);
        ctx.fillText(this.message, W / 2, 205);
      }
    }
  };

  // src/platform.js
  var isWeChat = typeof wx !== "undefined";
  var platform = {
    isWeChat,
    load(key, fallback = 0) {
      var _a;
      try {
        if (isWeChat) return (_a = wx.getStorageSync(key)) != null ? _a : fallback;
        const value = localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
      } catch (e) {
        return fallback;
      }
    },
    save(key, value) {
      try {
        if (isWeChat) wx.setStorageSync(key, value);
        else localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
      }
    },
    login() {
      if (!isWeChat) return;
      wx.login({ fail: () => {
      } });
    },
    share(height, zone) {
      if (!isWeChat) return;
      wx.shareAppMessage({
        title: `\u6211\u628A\u7BB1\u5B50\u53E0\u5230\u4E86${height}\u5C42\uFF0C\u5DF2\u7ECF\u5230${zone}\u4E86`,
        query: `h=${height}&z=${encodeURIComponent(zone)}`
      });
    },
    uploadScore(cleanHeight, exploreHeight) {
      if (!isWeChat || !wx.setUserCloudStorage) return;
      const updateTime = Math.floor(Date.now() / 1e3);
      const value = (score) => JSON.stringify({ wxgame: { score, update_time: updateTime } });
      wx.setUserCloudStorage({
        KVDataList: [
          { key: "cleanHeight", value: value(cleanHeight) },
          { key: "bestClean", value: value(cleanHeight) },
          { key: "explore", value: value(exploreHeight) }
        ]
      });
    },
    async rewardedVideo(adUnitId) {
      if (!isWeChat || !adUnitId || !wx.createRewardedVideoAd) return true;
      const ad = wx.createRewardedVideoAd({ adUnitId });
      return new Promise((resolve) => {
        const finish = (result) => {
          ad.offClose(finish);
          resolve((result == null ? void 0 : result.isEnded) !== false);
        };
        ad.onClose(finish);
        ad.show().catch(() => ad.load().then(() => ad.show()).catch(() => resolve(false)));
      });
    },
    async purchaseCoins(pack) {
      var _a, _b;
      if (!isWeChat) {
        await new Promise((resolve) => setTimeout(resolve, 450));
        return { success: true, simulated: true, coins: pack.coins };
      }
      if (!wx.checkIsSupportMidasPayment || !wx.requestMidasPaymentGameItem) {
        return { success: false, reason: "\u5F53\u524D\u5FAE\u4FE1\u7248\u672C\u6682\u4E0D\u652F\u6301\u865A\u62DF\u652F\u4ED8" };
      }
      const supported = await new Promise((resolve) => {
        wx.checkIsSupportMidasPayment({
          success: (result) => {
            var _a2;
            return resolve(Boolean((_a2 = result.data) == null ? void 0 : _a2.allow_pay));
          },
          fail: () => resolve(false)
        });
      });
      if (!supported) return { success: false, reason: "\u5F53\u524D\u8BBE\u5907\u6682\u4E0D\u652F\u6301\u865A\u62DF\u652F\u4ED8" };
      if (!((_a = wx.cloud) == null ? void 0 : _a.callFunction)) return { success: false, reason: "\u652F\u4ED8\u4E91\u51FD\u6570\u5C1A\u672A\u914D\u7F6E" };
      try {
        const order = await wx.cloud.callFunction({
          name: "createCoinOrder",
          data: { productId: pack.id }
        });
        const payment = (_b = order.result) == null ? void 0 : _b.payment;
        if (!payment) return { success: false, reason: "\u8BA2\u5355\u521B\u5EFA\u5931\u8D25" };
        await new Promise((resolve, reject) => {
          wx.requestMidasPaymentGameItem({ ...payment, mode: "coins", success: resolve, fail: reject });
        });
        return { success: true, coins: pack.coins };
      } catch (error) {
        return { success: false, reason: (error == null ? void 0 : error.errMsg) || "\u652F\u4ED8\u6CA1\u6709\u5B8C\u6210" };
      }
    },
    async requestFriendAssist(height) {
      var _a, _b;
      if (!isWeChat) {
        await new Promise((resolve) => setTimeout(resolve, 650));
        return { granted: true, simulated: true };
      }
      if (!((_a = wx.cloud) == null ? void 0 : _a.callFunction)) return { granted: false, reason: "\u597D\u53CB\u52A9\u529B\u4E91\u51FD\u6570\u5C1A\u672A\u914D\u7F6E" };
      try {
        const invite = await wx.cloud.callFunction({
          name: "createAssistInvite",
          data: { height }
        });
        const inviteId = (_b = invite.result) == null ? void 0 : _b.inviteId;
        if (!inviteId) return { granted: false, reason: "\u52A9\u529B\u9080\u8BF7\u521B\u5EFA\u5931\u8D25" };
        wx.shareAppMessage({
          title: `\u6211\u7684\u5854\u5DF2\u7ECF\u53E0\u5230${height}\u5C42\uFF0C\u5E2E\u6211\u9001\u4E00\u5F20\u7EED\u540A\u5238`,
          query: `assist=${encodeURIComponent(inviteId)}`
        });
        return { granted: false, pending: true };
      } catch (error) {
        return { granted: false, reason: (error == null ? void 0 : error.errMsg) || "\u6682\u65F6\u65E0\u6CD5\u53D1\u8D77\u52A9\u529B" };
      }
    },
    async claimFriendAssist() {
      var _a, _b;
      if (!isWeChat || !((_a = wx.cloud) == null ? void 0 : _a.callFunction)) return 0;
      try {
        const result = await wx.cloud.callFunction({ name: "claimAssistReward" });
        return Number(((_b = result.result) == null ? void 0 : _b.tickets) || 0);
      } catch (e) {
        return 0;
      }
    },
    completeAssistFromLaunch() {
      var _a, _b, _c;
      if (!isWeChat || !((_a = wx.cloud) == null ? void 0 : _a.callFunction)) return;
      const inviteId = (_c = (_b = wx.getLaunchOptionsSync) == null ? void 0 : _b.call(wx).query) == null ? void 0 : _c.assist;
      if (!inviteId) return;
      wx.cloud.callFunction({ name: "completeAssist", data: { inviteId } }).catch(() => {
      });
    },
    vibrateFeedback(rating) {
      if (!isWeChat || !wx.vibrateShort) return;
      wx.vibrateShort({ type: rating === "perfect" || rating === "great" ? "medium" : "light" });
    }
  };

  // src/wechat-entry.js
  var canvas = globalThis.canvas || wx.createCanvas();
  var bestClean = Number(platform.load("bestClean", 0));
  var bestExplore = Number(platform.load("bestExplore", 0));
  if (wx.cloud) wx.cloud.init({ traceUser: true });
  platform.login();
  platform.completeAssistFromLaunch();
  wx.showShareMenu({ withShareTicket: true });
  wx.onShareAppMessage(() => ({
    title: `\u6211\u5728\u53E0\u4E0A\u5929\u91CC\u540A\u5230\u4E86${bestClean}\u5C42`,
    query: `h=${bestClean}`
  }));
  var game = new StackGame(canvas, {
    onGameOver(result) {
      bestClean = Math.max(bestClean, result.cleanHeight);
      bestExplore = Math.max(bestExplore, result.height);
      platform.save("bestClean", bestClean);
      platform.save("bestExplore", bestExplore);
      platform.uploadScore(bestClean, bestExplore);
    },
    onFeedback(feedback) {
      platform.vibrateFeedback(feedback.rating);
    }
  });
  game.setSkin(platform.load("equippedSkin", "wood"));
  game.setCrane(platform.load("equippedCrane", "industrial"));
  game.setBackground(platform.load("equippedBackground", "daybreak"));
  wx.onTouchStart(() => {
    if (game.state === "over" || game.state === "idle") game.start();
    else if (game.state === "swing") game.drop();
  });
  game.start();
})();
