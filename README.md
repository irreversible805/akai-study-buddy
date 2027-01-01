<div align="center">
  <img src="docs/images/banner.png" alt="阿楷 · 学习搭子 —— 陪你专注读书的学者桌宠" width="100%">

  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-5c8a5c.svg" alt="MIT License"></a>
    <img src="https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-4a7fb5.svg" alt="Windows 10/11 x64">
    <img src="https://img.shields.io/badge/Android-%E9%98%BF%E6%A5%B7%E4%B8%93%E6%B3%A8-3ddc84.svg?logo=android&logoColor=white" alt="Android · 阿楷专注">
    <a href="https://www.electronjs.org/"><img src="https://img.shields.io/badge/Electron-45-47848F.svg?logo=electron&logoColor=white" alt="Electron 45"></a>
    <img src="https://img.shields.io/badge/tests-89%20passing-5c8a5c.svg" alt="89 tests passing">
    <a href="https://github.com/irreversible805/akai-study-buddy/releases/latest"><img src="https://img.shields.io/github/v/release/irreversible805/akai-study-buddy?color=b0894f" alt="Latest release"></a>
    <a href="https://github.com/irreversible805/akai-study-buddy/commits/main"><img src="https://img.shields.io/github/last-commit/irreversible805/akai-study-buddy" alt="Last commit"></a>
  </p>
</div>

<p align="center">
  <img src="docs/images/bubbles/hello.png" alt="阿楷：我在。你读你的，我也读我的，各自安静一会儿。">
</p>

一个住在 Windows 桌面上的学者桌宠：陪你专注计时、监督摸鱼、按作息过日子、讲 139 位人物的励志故事，十六种吃喝各有专属动作，还能让手机在专注时段监督你息屏。形象是 **31 段 AI 生成的循环视频动画**（抠像成透明 WebP，随程序附带），全部离线运行，没有账号、遥测或外部服务器。

- 桌面端：Electron（Windows 10/11 x64），免安装，一个 exe 直接运行
- 手机端：「阿楷专注」Android 应用（可选），局域网直连电脑，专注时手机解锁亮屏超过设定秒数就自动息屏
- 运行时零联网：所有台词、故事与动画都随程序附带；没有任何账号、遥测或外部服务器
- 想给它换装？姊妹项目 [阿楷 · 衣橱（akai-wardrobe）](https://github.com/irreversible805/akai-wardrobe)：同一位阿楷的换装实验版（一周七套素雅穿搭 + 骨骼剪纸动画），仍在完善中

<p align="center">
  <sub>
    <a href="#预览">预览</a>　·　<a href="#功能">功能</a>　·　<a href="#互动">互动</a>　·　<a href="#手机专注监督">手机专注监督</a>　·　<a href="#下载与运行">下载与运行</a>　·　<a href="#目录">目录</a>　·　<a href="#隐私与联网">隐私与联网</a>　·　<a href="#声明与许可">声明与许可</a>
  </sub>
</p>

<h2 align="center"><a name="预览"></a><img src="docs/images/titles/preview.png" alt="预览"></h2>

| 专注读书 · 书桌台灯 | 捏睛明穴 | 红烧牛肉面 |
| :---: | :---: | :---: |
| <img src="docs/images/desk-read.gif" width="250" alt="专注读书动图"> | <img src="docs/images/eye-massage.gif" width="250" alt="捏睛明穴动图"> | <img src="docs/images/eat-noodles.gif" width="250" alt="吃红烧牛肉面动图"> |
| <sub>专注期间在书桌前坐定低头读书，台灯亮着暖光</sub> | <sub>约每 10～15 分钟摘下眼镜捏一捏睛明穴，再继续读</sub> | <sub>十六样吃喝各有专属视频动画：坐在书桌前吃喝，碗筷食物都对得上</sub> |

<p align="center">
  <img src="docs/images/bubbles/desk.png" alt="阿楷：灯下这一方书桌，就是眼下最安稳的地方。">
</p>

| 专注中 · 书桌读书与计时 | 待机 · 双击唤出操作栏 |
| :---: | :---: |
| <img src="docs/images/focus.png" width="300" alt="专注中（书桌读书 + 倒计时）"> | <img src="docs/images/dock.png" width="300" alt="待机 + 底部操作栏"> |

| 待机 | 伸懒腰 | 睡觉 |
| :---: | :---: | :---: |
| <img src="docs/images/idle.gif" width="190" alt="待机动图"> | <img src="docs/images/stretch.gif" width="206" alt="伸懒腰动图"> | <img src="docs/images/sleep.gif" width="220" alt="睡觉动图"> |
| <sub>站在桌边捧书陪读，偶尔托腮想想</sub> | <sub>休息时站起来伸个懒腰，肩膀松开了</sub> | <sub>夜里到点铺开被褥睡觉，呼吸放慢</sub> |

<p align="center">
  <img src="docs/images/foods.png" width="800" alt="十六样吃喝（4×4）">
</p>
<p align="center"><sub><b>十六样吃喝</b>　温开水到蜜橘，每一样都有一段专属视频动画；吃得太饱阿楷会婉拒你</sub></p>

| 投喂阿楷 | 专注战绩 |
| :---: | :---: |
| <img src="docs/images/feed.png" width="300" alt="投喂阿楷面板"> | <img src="docs/images/stats.png" width="300" alt="专注战绩面板"> |

<h2 align="center"><a name="功能"></a><img src="docs/images/titles/features.png" alt="功能"></h2>

- **专注计时**：设定任务与时长（温和提醒 / 严格护盾 / 强制锁屏），结束后自动进入休息，完成后有寄语。
- **专注读书**：专注期间阿楷在书桌前坐定低头读书，台灯亮着暖光；大约每 10～15 分钟摘下眼镜捏一捏睛明穴，再继续读。
- **分心监督与全屏护盾**：专注时切到娱乐窗口（B 站、抖音、Steam、游戏等）先轻声提醒，持续不离开会拉起全屏专注护盾并把娱乐窗口直接关掉；看网课、教程、论文、算法等学习内容按白名单豁免。
- **手机专注监督（可选）**：设置里打开开关后出示绑定二维码，手机装「阿楷专注」扫码绑定。电脑开始专注后，手机解锁亮屏超过设定秒数（默认 4 秒，可调 2～30 秒）会自动息屏，电脑上的阿楷也会说一句；待机、休息、暂停时不管手机；电脑端退出或连不上时手机端自动暂停监督。手机端会自动跟随电脑版更新安装包（仍只在局域网内传输）。
- **作息与三餐**：按本地时间起床、洗漱、自己「点外卖」吃早饭 / 午饭 / 晚饭，饿了会放下手里的事去吃东西，夜里到点睡觉；作息规则可在设置里调整。
- **投喂阿楷**：双击阿楷唤出底部操作栏，打开「投喂阿楷」面板——温开水、热茶、温牛奶、热可可、鲜肉馄饨、皮蛋瘦肉粥、红烧牛肉面、番茄牛腩饭、小笼包、火腿三明治、日式饭团、肉夹馍、桂花糕、糖葫芦、核桃酥、蜜橘，十六样吃喝各有各的杯碗和专属动画；吃得太饱会婉拒你。
- **人物故事**：非专注时会给讲一位人物的励志故事，共 139 位（85 位中国科学家、32 位外国科学家、22 位中国历史名人），全部离线、分段气泡讲述，讲过的会记下来轮换。
- **桌面互动**：拖动换位置、鼠标指路「指个位置」、自动找空位踱步、背对走远、满屏文章时退到角落缩小不挡正文、托盘菜单（动一动 / 讲一位人物 / 重置位置）、轻微的环境拟音（翻书、脚步、碗筷等）、按阅读速度自动收起的气泡。
- **专注寄语**：专注期间偶尔来一句「学成之后你就能……」式的打气，话术按洗牌袋轮换，不连着重复。

完整的操作说明见 [使用说明.txt](使用说明.txt)。

<p align="center">
  <img src="docs/images/shield.jpg" width="100%" alt="全屏专注护盾">
</p>
<p align="center"><sub><b>全屏专注护盾</b>　持续停留在娱乐窗口会拉起全屏护盾并关掉娱乐窗口：显示检测到的窗口与本轮倒计时，点「回到书桌，继续专注」或「结束这一轮」</sub></p>

| 开始专注 | 设置 | 作息与三餐 |
| :---: | :---: | :---: |
| <img src="docs/images/setup.png" width="240" alt="开始专注面板"> | <img src="docs/images/settings.png" width="240" alt="设置面板"> | <img src="docs/images/rhythm.png" width="240" alt="设置：作息与三餐"> |
| <sub>任务、时长与监督方式（温和提醒 / 严格护盾 / 强制锁屏）</sub> | <sub>称呼、默认监督方式、节奏、环境拟音与提醒</sub> | <sub>作息时间、手机专注监督开关与亮屏容忍秒数</sub> |

<h2 align="center"><a name="互动"></a><img src="docs/images/titles/interact.png" alt="互动"></h2>

- **点一下**：阿楷说句话；点在手上则进入「指个位置」——在屏幕上点一下，阿楷就走到那里（右键 / Esc 取消）
- **双击**：唤出底部操作栏——开始专注 / 投喂阿楷 / 专注战绩 / 设置；专注中显示倒计时与暂停、结束，休息中显示「跳过休息」
- **按住拖动**：挪窗口（松手保存位置）
- **托盘**：左键或双击唤出阿楷；右键菜单有 让阿楷动一动（换个空位 / 走远些 / 踱到对面 / 回到近处）、请阿楷讲一位人物、给阿楷投喂…、开始专注…、查看战绩、重置窗口位置、暂停监督、退出阿楷

<p align="center">
  <img src="docs/images/bubbles/tip.png" alt="小贴士：双击阿楷唤出操作栏，开始专注、投喂都在里面。">
</p>

| 分心提醒 · 先轻声提醒 | 人物故事 · 139 位 | 退到角落 · 不挡正文 |
| :---: | :---: | :---: |
| <img src="docs/images/warn.png" width="270" alt="分心提醒"> | <img src="docs/images/bio.png" width="270" alt="人物故事"> | <img src="docs/images/far.png" width="270" alt="退到角落缩小"> |
| <sub>切到娱乐窗口先在气泡里提醒一句</sub> | <sub>非专注时分段气泡讲一位人物</sub> | <sub>满屏文章时走远缩小，让出正文</sub> |

<h2 align="center"><a name="手机专注监督"></a><img src="docs/images/titles/phone-guard.png" alt="手机专注监督"></h2>

<p align="center">
  <img src="docs/images/bubbles/phone.png" alt="小贴士：电脑开始专注后，手机解锁亮屏超过 4 秒就自动息屏。">
</p>

- 在「设置 → 手机专注监督」里打开开关，面板上出示绑定二维码（带随机令牌，只在局域网内有效）
- 手机装「阿楷专注」（安装包随 Release 附带：`阿楷专注.apk`），扫码绑定
- 电脑开始专注后，手机解锁亮屏超过设定秒数（默认 4 秒，可调 2～30 秒）自动息屏；电脑上的阿楷也会说一句
- 待机、休息、暂停时不管手机；电脑端退出或连不上时手机端自动暂停监督
- 绑定后手机端会自动跟随电脑版更新安装包（仍只在局域网内传输）
- 通信只在局域网：开关打开后电脑在本机局域网监听 TCP 48173，关闭开关即停止监听

<p align="center">
  <img src="docs/images/phone.png" width="300" alt="设置：手机专注监督">
</p>
<p align="center"><sub><b>手机专注监督</b>　设置面板里出示绑定二维码、局域网地址与亮屏容忍秒数</sub></p>

<h2 align="center"><a name="下载与运行"></a><img src="docs/images/titles/download.png" alt="下载与运行"></h2>

<p align="center">
  <img src="docs/images/bubbles/download.png" alt="下载小贴士：解压就能用，不必安装 Node.js。">
</p>

<h3 align="center"><a name="直接下载推荐"></a><img src="docs/images/titles/sub-direct.png" alt="直接下载（推荐）"></h3>

不用装 Node.js，也不用 `npm install`：

1. 打开 [Releases](https://github.com/irreversible805/akai-study-buddy/releases/latest)，下载 `akai-study-buddy-v1.0.0-win-x64.zip`。
2. 解压到任意位置（建议不要放在 `C:\Program Files` 等需要管理员权限的目录）。
3. 双击 `QoderBuddy.exe` 即可运行。程序未做代码签名，首次运行若弹出 Windows SmartScreen 提示，点「更多信息 → 仍要运行」。
4. 想用手机监督的话，安装包就在解压目录里（`阿楷专注.apk`），拷到手机安装即可。

存档只存本机：`%APPDATA%\QoderBuddy\buddy-state.json`（配置、专注记录、已讲人物名单、话术轮换进度、作息与饱食度、手机绑定令牌）。

<h3 align="center"><a name="从源码跑起来"></a><img src="docs/images/titles/sub-source.png" alt="从源码跑起来"></h3>

普通使用请直接下载 Release；仅开发或自行构建时需要 Node.js 18+ 与 Windows 10/11 x64。

```bash
npm install
npm start          # 开发运行（electron .）
npm test           # 单元测试（node --test，89 个）
npm run package    # 打包免安装版 → release/QoderBuddy-win32-x64/QoderBuddy.exe
```

- 打包产物是绿色免安装目录，双击 `QoderBuddy.exe` 即可运行；托盘图标右键可显示 / 退出。
- 程序数据（配置、专注记录、人物轮换进度等）只存在本机 `%APPDATA%\QoderBuddy\buddy-state.json`。
- `npm run package` 支持 `BUDDY_OUT_ROOT` 指定输出根目录、`ELECTRON_MIRROR` 指定 Electron 下载镜像；打包前会把 `phone-app/build/xiaoq-phone.apk` 一并放进 `resources/`。
- 只有 Windows 平台可用：前台窗口监测、全屏护盾依赖 Windows API 与一个小助手程序（`src/native/focus-helper.cs`，源码与编译产物都在仓库里）。

素材与截图：

```bash
npm run readme-images                  # 由 shots/ 实拍、animations/*.webp 成品帧与 assets/raw/banner/ink-bg.png 生成 docs/images/（横幅 / 气泡 / 题签 / 动图 / 静态配图）
npx electron . --shot shots            # 截图模式：宠物窗各状态（待机操作栏 / 专注读书 / 捏睛明穴 / 吃面 / 分心提醒 / 睡觉 / 伸懒腰 / 人物故事 / 退远）+ 开始专注 / 战绩 / 投喂 / 设置 / 作息 / 手机绑定 + 全屏护盾
npx electron . --demo=<场景>           # 演示场景（idle/dock/desk/eyemassage/feed:noodles/warn/stretch/sleep/bio/far/shield/setup/stats/feed/settings/settingsrhythm/phonesheet…），userData 走临时目录
```

`--shot` / `--demo` 均使用临时 userData，不会动真实存档。

<h3 align="center"><a name="构建手机端"></a><img src="docs/images/titles/sub-phone.png" alt="构建手机端（可选）"></h3>

「阿楷专注」用 Android build-tools 直接编译打包（aapt2 → javac → d8 → zipalign → apksigner），不需要 Gradle。

需要准备：Android SDK（`build-tools;34.0.0`、`platforms;android-34`）、JDK 17（d8 在更高版本 javac 上有兼容问题）、[ZXing core 3.5.3](https://github.com/zxing/zxing) 的 `zxing-core-3.5.3.jar`。

```bash
# 路径按自己的环境改；JAVA_HOME 指向 JDK 17 时可省略 PHONE_JDK
ANDROID_SDK_ROOT="C:/Android/Sdk" ZXING_JAR="C:/Android/Sdk/libs/zxing-core-3.5.3.jar" npm run build:phone
# 产物：phone-app/build/xiaoq-phone.apk
```

- `ZXING_JAR` 默认取 `$ANDROID_SDK_ROOT/libs/zxing-core-3.5.3.jar`；`PHONE_JDK` 未设置时会尝试 `JAVA_HOME` 或 SDK 同级的 `java/jdk-17*` 目录。
- 签名密钥 `phone-app/xiaoq-phone.keystore` 首次构建时用 `keytool` 自动生成（不入库）；手机端自动更新要求新旧安装包签名一致，请保管好自己的密钥文件。
- 手机端版本号在 [src/phone-version.js](src/phone-version.js) 一处维护，构建 APK 与桌面端「自动更新」共用。
- 手机端权限说明：相机（扫二维码绑定）、设备管理器（专注时调用 `lockNow()` 息屏）、安装未知应用（自动更新时拉起系统安装器）、前台服务与通知（保持局域网连接）；所有通信都只在局域网内进行。

<h3 align="center"><a name="重新生成素材"></a><img src="docs/images/titles/sub-assets.png" alt="重新生成素材（可选）"></h3>

仓库已包含处理好的立绘与动画成品（`src/renderer/assets/`）。原始素材体积大，未入库。

```bash
npm run build:helper   # 用 .NET Framework csc 重编译前台窗口监测助手（src/native/focus-helper.exe）
npm run build:assets   # assets/raw/*.png → 色键抠像 → 立绘 PNG / 应用图标
npm run build:anim     # assets/raw/videos/*.mp4 → 色键抠像 + 乒乓循环 → 动画 WebP 与 manifest
```

- 角色立绘、场景与 31 段循环动画由 AI 图像 / 视频工具生成（首帧 ImageGen → 图生视频 VideoGen），再用脚本做纯色背景抠像、暖光重映射与压缩。
- 原始生成物（`assets/raw/`、`vibe_images/`、`vibe_videos/`）与中间预览（`test/previews/`、`test/shots/`、`shots/`）都在 `.gitignore` 里。
- 台词、画风、色调与行为规则都可以在 `src/lines.js`、`src/renderer/`、`src/rhythm.js` 等文件里自行修改。

<h2 align="center"><a name="目录"></a><img src="docs/images/titles/tree.png" alt="目录"></h2>

```
akai-study-buddy/
├─ src/                    桌面端
│  ├─ main.js              主进程：窗口、托盘、专注引擎、作息、投喂、护盾、手机桥接
│  ├─ logic.js activity.js rhythm.js rotation.js placement.js speech.js store.js monitor.js
│  ├─ phone-bridge.js      手机配对与局域网桥（TCP 48173，二维码带随机令牌）
│  ├─ phone-version.js     手机端版本号（唯一出处）
│  ├─ bios.js scientists.js figures.js lines.js
│  ├─ data/                139 位人物的离线故事与生平缓存（JSON）
│  ├─ native/              前台窗口监测助手（C# 源码 + 已编译 exe）
│  └─ renderer/
│     index.html app.css app.js     宠物窗：视频动画播放、气泡、操作栏、四个 sheet
│     shield.html shield.css shield.js   全屏专注护盾
│     guide.html guide.css guide.js     「指个位置」引导层
│     hotspots.js qrcode.js          热区与绑定二维码
│     assets/animations/<clip>.webp  31 段视频动画成品（乒乓循环透明 WebP + manifest.json）
│     assets/characters/<clip>.png   各状态静帧与坐姿书桌场景（idle / deskRead / eyeMassage / 十六样吃喝…）
│     assets/tray.png icon.png       托盘与应用图标
├─ phone-app/              安卓端「阿楷专注」：java/、res/、AndroidManifest.xml（无 Gradle）
├─ assets/raw/             AI 原始素材（不入库）
├─ scripts/                build-phone-app.js、process-videos.js、process-assets.js、build-helper.js、fetch-bios.js、build-readme-images.js、package.js…
├─ test/                   node:test 单元测试（89 项）
├─ docs/images/            README 配图：横幅 banner.png 与社交预览图 social-preview.png、动图 *.gif、bubbles/ 气泡、titles/ 题签、其余静态实拍
├─ shots/                  --shot 实拍截图（不入库）
├─ build/icon.ico          应用图标
├─ 使用说明.txt             面向使用者的完整说明
└─ LICENSE
```

<h2 align="center"><a name="隐私与联网"></a><img src="docs/images/titles/privacy.png" alt="隐私与联网"></h2>

- **运行时不联网**：台词、人物故事、动画全部随程序附带；没有账号、遥测、崩溃上报或自动更新检查。
- **手机监督只用局域网**：开关打开后电脑在本机局域网监听 TCP 48173，手机凭二维码里的随机令牌连接；手机端自动更新时新版 APK 也是手机直接从电脑取回。关闭开关即停止监听。
- **数据只存本机**：配置、专注记录、已讲人物名单、话术轮换进度、作息与饱食度、手机绑定令牌都保存在 `%APPDATA%\QoderBuddy\buddy-state.json`，不上传任何地方。
- 开发脚本 `scripts/fetch-bios.js` 会访问百度百科抓取人物摘要做离线缓存，只在开发时手动运行，程序运行时不会调用。

<h2 align="center"><a name="声明与许可"></a><img src="docs/images/titles/license.png" alt="声明与许可"></h2>

- 本项目是个人学习作品，**与 Qoder 官方无关**，未获其赞助、认可或授权，也不包含 Qoder 的任何专有代码。程序内部可执行文件名与数据目录沿用历史命名 `QoderBuddy`。
- 角色、场景与动画素材由 AI 工具生成后经脚本处理，人物与情节纯属虚构。
- 人物励志故事与台词为原创整理（部分由 AI 辅助撰写），基于公开史料；`src/data/scientist-bios.json` 中的人物摘要整理自百度百科，仅作离线兜底缓存，版权归原平台及原作者所有。史实或表述如有错漏，欢迎指正。
- 分心监督的「严格模式」会关闭你设定的娱乐进程窗口，请在了解其行为的前提下使用；本项目按「现状」提供，不附带任何明示或暗示的担保，作者不对使用造成的任何直接或间接损失负责。
- 请勿将本项目用于违反所在学校、单位或平台规定的用途。

| 组件 | 用途 | 许可 |
| --- | --- | --- |
| [Electron](https://www.electronjs.org/) / Chromium | 桌面端运行时 | MIT 等（打包时会自动附带 `LICENSE`、`LICENSES.chromium.html`） |
| [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)（内置于 `src/renderer/qrcode.js`） | 生成绑定二维码 | MIT © 2009 Kazuhiko Arase |
| [ZXing core](https://github.com/zxing/zxing) | 手机端扫码（构建时以 jar 引入，未随仓库分发） | Apache-2.0 |
| sharp / ffmpeg-static / @electron/packager / png-to-ico | 素材处理与打包的开发依赖 | 各自的开源许可 |

<p align="center">
  <img src="docs/images/bubbles/bye.png" alt="阿楷：书读进去的时候，时间是安静的。">
</p>

[MIT](LICENSE) © 2026 irreversible805

仓库内的原创文字（台词、人物故事等）与 AI 生成的图像 / 动画素材随代码以同一许可提供；上文注明来源的第三方内容（如百度百科摘要）除外。
