# 塔吊叠叠乐

竖屏微信小游戏原型。塔吊按固定幅度摆动，玩家点击松钩；落点偏差会改变整座塔的重心和摆动，连续精准落箱会让塔重新稳定。

## 浏览器试玩

```bash
npm install
npm run dev
```

浏览器打开终端给出的地址。点击画面或“松钩”，键盘也可以按空格。

## 构建微信小游戏

```bash
npm run build:wechat
```

没有正式账号时，先在微信公众平台注册小游戏测试号，复制测试 AppID：

```bash
WECHAT_APP_ID=你的测试号AppID npm run build:wechat
```

在微信开发者工具中选择“小游戏”，导入 `dist-wechat`。点击“真机预览”，使用手机微信扫码即可体验。测试号不能上传体验版或发布；取得正式小游戏 AppID 后，用同一命令重新构建，点击“上传”，再到小游戏后台把开发版本设为体验版。

微信版已包含 Canvas 原生首页、工坊、结算页、每局一次免费续吊和普通好友分享。分享只让好友打开游戏，不发放奖励。

## 虚拟支付 2.0

项目使用“道具直购”购买吊钩币。没有正式 AppID 和支付资质时，微信工坊会明确显示“尚未开通”，不会模拟真实到账。开通要求以微信后台为准，通常需要认证的个体工商户或企业主体、游戏资质及虚拟支付 2.0 协议。

开通后在云开发中创建以下集合：

- `playerSessions`：服务端登录会话；
- `playerWallets`：吊钩币余额与已购买商品；
- `coinOrders`：支付订单和幂等发货状态。

部署 `cloudfunctions` 中的三个云函数：

- `loginSession`：使用 `wx.login` 的 code 换取并保存服务端 session_key；
- `commerce`：读取钱包、服务端定价、创建签名订单、扣除吊钩币；
- `deliverCoinOrder`：校验微信发货签名并按订单幂等发币。

云函数环境变量：

```text
WECHAT_APP_ID=正式小游戏AppID
WECHAT_APP_SECRET=小游戏AppSecret
MIDAS_OFFER_ID=虚拟支付2.0支付应用ID
MIDAS_ZONE_ID=分区ID，通常为1
MIDAS_ENV=1
MIDAS_APP_KEY_SANDBOX=沙箱AppKey
MIDAS_APP_KEY=现网AppKey
WECHAT_MESSAGE_TOKEN=发货推送配置中的Token
```

开发版、体验版先使用 `MIDAS_ENV=1` 验证沙箱。正式发布前切换为 `MIDAS_ENV=0` 并配置现网 AppKey。AppSecret 和 AppKey 只能存放在云函数环境变量中，禁止写入代码或小游戏包。

在“虚拟支付 2.0—直购配置”中创建与 `COIN_PACKS` 同名的四个道具：

- `coins_60`：600 分；
- `coins_330`：3000 分；
- `coins_780`：6800 分；
- `coins_1500`：12800 分。

将道具发货推送 URL 指向 `deliverCoinOrder` 的 HTTP 触发地址，使用明文 JSON 模式，事件为 `minigame_game_pay_goods_deliver_notify`。先完成 URL 校验和模拟推送，再测试沙箱下单。支付成功回调不会直接给客户端加币；只有发货推送验签并完成服务端钱包入账后，客户端轮询到新余额才显示到账。

上线前还要：

- MP 后台创建 `cleanHeight`、`bestClean` 排行榜；
- 配置隐私保护指引、用户协议、适龄提示和实名认证；
- 用微信开发者工具分别进行 Android 与 iOS 真机测试；
- 在正式支付环境完成小额真实订单、重复回调和延迟回调测试。

## 目录

- `src/game.js`：玩法、物理、绘制和天空分层；
- `src/platform.js`：浏览器与微信能力适配；
- `web/`：浏览器界面；
- `wechat/open-data/`：好友排行榜开放数据域；
- `cloudfunctions/`：登录会话、服务端钱包、支付订单和幂等发货；
- `scripts/build-wechat.mjs`：微信小游戏构建脚本。

好友榜只上传“干净层数”：玩家第一次复活或使用辅助道具后，仍能继续解锁风景，但不再提高本局好友榜成绩。

分享仅用于邀请好友直接打开游戏，不与续吊、游戏币或装扮奖励绑定。

工坊有两种货币：每局按干净层数和得分发放螺母，普通及长期目标装扮使用螺母；稀有装扮使用吊钩币。每件商品同时要求历史最高层数，达到后才允许兑换。塔身平衡不是可调属性，而是落箱质量的反馈：落得准会回稳，落偏会下降并加剧摇晃。
