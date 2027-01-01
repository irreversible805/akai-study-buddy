# 阿楷 · 学习搭子（akai-study-buddy）

[![MIT License](https://img.shields.io/badge/license-MIT-5c8a5c.svg)](LICENSE) ![platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-4a7fb5.svg) ![Electron](https://img.shields.io/badge/Electron-45-47848F.svg?logo=electron&logoColor=white) ![tests](https://img.shields.io/badge/tests-89%20passing-5c8a5c.svg) [![Release](https://img.shields.io/github/v/release/irreversible805/akai-study-buddy?color=b0894f)](https://github.com/irreversible805/akai-study-buddy/releases/latest)

一个住在 Windows 桌面上的动漫风格学习搭子：陪你专注计时、监督摸鱼、按作息过日子、讲人物励志故事，还能让手机在专注时段监督你息屏。

- 桌面端：Electron（Windows 10/11 x64），免安装，一个 exe 直接运行
- 手机端：「阿楷专注」Android 应用（可选），局域网直连电脑，专注时手机解锁亮屏超过设定秒数就自动息屏
- 运行时零联网：所有台词、故事与动画都随程序附带；没有任何账号、遥测或外部服务器
- 想给它换装？姊妹项目 [阿楷 · 衣橱（akai-wardrobe）](https://github.com/irreversible805/akai-wardrobe)：同一位阿楷的换装版，一周七套素雅穿搭与骨骼剪纸动画

| 待机 | 专注读书 |
| --- | --- |
| ![待机](docs/images/idle.png) | ![专注读书](docs/images/desk-read.png) |

![投喂阿楷：十六种吃喝各有专属动作](docs/images/foods.jpg)

## 功能

- **专注计时**：设定任务与时长（有宽松 / 严格等模式），结束后自动进入休息。
- **专注读书**：专注期间阿楷在书桌前坐定低头读书，台灯亮着暖光；大约每 10～15 分钟摘下眼镜捏一捏睛明穴，再继续读。
- **分心监督与全屏护盾**：专注时切到娱乐窗口（B 站、抖音、Steam、游戏等）先轻声提醒，持续不离开会拉起全屏专注护盾并把娱乐窗口直接关掉；看网课、教程、论文、算法等学习内容按白名单豁免。
- **手机专注监督（可选）**：设置里打开开关后出示绑定二维码，手机装「阿楷专注」扫码绑定。电脑开始专注后，手机解锁亮屏超过设定秒数（默认 4 秒，可调 2～30 秒）会自动息屏，电脑上的阿楷也会说一句；待机、休息、暂停时不管手机；电脑端退出或连不上时手机端自动暂停监督。手机端会自动跟随电脑版更新安装包（仍只在局域网内传输）。
- **作息与三餐**：按本地时间起床、洗漱、自己「点外卖」吃早饭 / 午饭 / 晚饭，饿了会放下手里的事去吃东西，夜里到点睡觉；作息规则可在设置里调整。
- **投喂阿楷**：双击阿楷唤出底部操作栏，打开「投喂阿楷」面板——温开水、热茶、温牛奶、热可可、鲜肉馄饨、皮蛋瘦肉粥、红烧牛肉面、番茄牛腩饭、小笼包、火腿三明治、日式饭团、肉夹馍、桂花糕、糖葫芦、核桃酥、蜜橘，十六样吃喝各有各的杯碗和专属动画；吃得太饱会婉拒你。
- **人物故事**：非专注时会给讲一位人物的励志故事，共 139 位（85 位中国科学家、32 位外国科学家、22 位中国历史名人），全部离线、分段气泡讲述，讲过的会记下来轮换。
- **桌面互动**：拖动换位置、鼠标指路「指个位置」、自动找空位踱步、背对走远、满屏文章时退到角落缩小不挡正文、托盘菜单（动一动 / 讲一位人物 / 重置位置）、轻微的环境拟音（翻书、脚步、碗筷等）、按阅读速度自动收起的气泡。
- **专注寄语**：专注期间偶尔来一句「学成之后你就能……」式的打气，话术按洗牌袋轮换，不连着重复。

完整的操作说明见 [使用说明.txt](使用说明.txt)。

## 直接下载使用（推荐）

不用装 Node.js，也不用 `npm install`：

1. 打开 [Releases](https://github.com/irreversible805/akai-study-buddy/releases/latest)，下载 `akai-study-buddy-v1.0.0-win-x64.zip`。
2. 解压到任意位置（建议不要放在 `C:\Program Files` 等需要管理员权限的目录）。
3. 双击 `QoderBuddy.exe` 即可运行。程序未做代码签名，首次运行若弹出 Windows SmartScreen 提示，点「更多信息 → 仍要运行」。
4. 想用手机监督的话，安装包就在解压目录里（`阿楷专注.apk`），拷到手机安装即可。

## 从源码运行与构建（桌面端）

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

### 构建手机端（可选）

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

### 重新生成素材（可选）

仓库已包含处理好的立绘与动画成品（`src/renderer/assets/`）。原始素材体积大，未入库。

```bash
npm run build:helper   # 用 .NET Framework csc 重编译前台窗口监测助手（src/native/focus-helper.exe）
npm run build:assets   # assets/raw/*.png → 色键抠像 → 立绘 PNG / 应用图标
npm run build:anim     # assets/raw/videos/*.mp4 → 色键抠像 + 乒乓循环 → 动画 WebP 与 manifest
```

- 角色立绘、场景与 31 段循环动画由 AI 图像 / 视频工具生成（首帧 ImageGen → 图生视频 VideoGen），再用脚本做纯色背景抠像、暖光重映射与压缩。
- 原始生成物（`assets/raw/`、`vibe_images/`、`vibe_videos/`）与中间预览（`test/previews/`、`test/shots/`、`shots/`）都在 `.gitignore` 里。
- 台词、画风、色调与行为规则都可以在 `src/lines.js`、`src/renderer/`、`src/rhythm.js` 等文件里自行修改。

## 目录结构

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
│  └─ renderer/            index.html / app.js / app.css / shield.* / guide.* / qrcode.js / assets/
├─ phone-app/              安卓端「阿楷专注」：java/、res/、AndroidManifest.xml（无 Gradle）
├─ scripts/                package.js、build-phone-app.js、process-videos.js、process-assets.js…
├─ test/                   node:test 单元测试
├─ docs/images/            README 截图
├─ build/icon.ico          应用图标
├─ 使用说明.txt             面向使用者的完整说明
└─ LICENSE
```

## 隐私与联网

- **运行时不联网**：台词、人物故事、动画全部随程序附带；没有账号、遥测、崩溃上报或自动更新检查。
- **手机监督只用局域网**：开关打开后电脑在本机局域网监听 TCP 48173，手机凭二维码里的随机令牌连接；手机端自动更新时新版 APK 也是手机直接从电脑取回。关闭开关即停止监听。
- **数据只存本机**：配置、专注记录、已讲人物名单、话术轮换进度、作息与饱食度、手机绑定令牌都保存在 `%APPDATA%\QoderBuddy\buddy-state.json`，不上传任何地方。
- 开发脚本 `scripts/fetch-bios.js` 会访问百度百科抓取人物摘要做离线缓存，只在开发时手动运行，程序运行时不会调用。

## 声明与免责

- 本项目是个人学习作品，**与 Qoder 官方无关**，未获其赞助、认可或授权，也不包含 Qoder 的任何专有代码。程序内部可执行文件名与数据目录沿用历史命名 `QoderBuddy`。
- 角色、场景与动画素材由 AI 工具生成后经脚本处理，人物与情节纯属虚构。
- 人物励志故事与台词为原创整理（部分由 AI 辅助撰写），基于公开史料；`src/data/scientist-bios.json` 中的人物摘要整理自百度百科，仅作离线兜底缓存，版权归原平台及原作者所有。史实或表述如有错漏，欢迎指正。
- 分心监督的「严格模式」会关闭你设定的娱乐进程窗口，请在了解其行为的前提下使用；本项目按「现状」提供，不附带任何明示或暗示的担保，作者不对使用造成的任何直接或间接损失负责。
- 请勿将本项目用于违反所在学校、单位或平台规定的用途。

## 第三方组件与许可

| 组件 | 用途 | 许可 |
| --- | --- | --- |
| [Electron](https://www.electronjs.org/) / Chromium | 桌面端运行时 | MIT 等（打包时会自动附带 `LICENSE`、`LICENSES.chromium.html`） |
| [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)（内置于 `src/renderer/qrcode.js`） | 生成绑定二维码 | MIT © 2009 Kazuhiko Arase |
| [ZXing core](https://github.com/zxing/zxing) | 手机端扫码（构建时以 jar 引入，未随仓库分发） | Apache-2.0 |
| sharp / ffmpeg-static / @electron/packager / png-to-ico | 素材处理与打包的开发依赖 | 各自的开源许可 |

## 许可证

[MIT](LICENSE) © 2026 irreversible805

仓库内的原创文字（台词、人物故事等）与 AI 生成的图像 / 动画素材随代码以同一许可提供；上文注明来源的第三方内容（如百度百科摘要）除外。
