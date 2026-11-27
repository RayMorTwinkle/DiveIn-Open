<div align="center">

# ≋ DiveIn 潜流

### 留一段时间，给一件事。

**一个有声景、有陪伴的开源专注工作台。**

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-Web-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](docs/index.html)
[![License](https://img.shields.io/badge/License-MIT-6E9FD8?style=for-the-badge)](LICENSE)
[![在线体验](https://img.shields.io/badge/在线体验-GitHub%20Pages-18A999?style=for-the-badge&logo=github&logoColor=white)](https://raymortwinkle.github.io/DiveIn-Open/)
[![中文宣传片](https://img.shields.io/badge/中文宣传片-点击观看-F0A97B?style=for-the-badge)](https://raymortwinkle.github.io/DiveIn-Open/media/promo.mp4)
[![Star](https://img.shields.io/github/stars/RayMorTwinkle/DiveIn-Open?style=for-the-badge&logo=github&label=Star&color=E6BC70)](https://github.com/RayMorTwinkle/DiveIn-Open)

[✨ 在线交互体验站](https://raymortwinkle.github.io/DiveIn-Open/) · [🎬 观看中文宣传片](https://raymortwinkle.github.io/DiveIn-Open/media/promo.mp4) · [🚀 3 分钟上手](#-3-分钟本地跑起来) · [📊 实测对比](#-实测改善before-vs-after) · [🏗️ 核心架构](#-工作原理)

<a href="https://raymortwinkle.github.io/DiveIn-Open/media/promo.mp4"><img src="docs/media/showcase-1.png" alt="DiveIn 中文宣传片封面：留一段时间，给一件事" width="100%"></a>

**▲ 点击封面，观看中文宣传片**　 ·　 [进入在线工作台 ↗](https://raymortwinkle.github.io/DiveIn-Open/)

</div>

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/media/showcase-2.png" alt="宣传片中的同网房间计时画面" width="100%"><br><strong>一轮专注，两处倒数</strong><br>和同网的伙伴，共享这一刻。</td>
    <td width="50%" align="center"><img src="docs/media/showcase-3.png" alt="宣传片中的 DiveIn 深海声景画面" width="100%"><br><strong>打开潜流，沉入自己的节奏</strong><br>让声景为专注留一点空间。</td>
  </tr>
</table>

<details>
<summary>🎬 在支持的视频播放器中观看</summary>
<br>
<video controls playsinline preload="none" src="https://raymortwinkle.github.io/DiveIn-Open/media/promo.mp4">你的浏览器不支持内嵌视频，请使用下方链接观看。</video>

GitHub 的 README 可能不会显示内嵌播放器，可直接[播放视频](https://raymortwinkle.github.io/DiveIn-Open/media/promo.mp4)，或在[在线体验站](https://raymortwinkle.github.io/DiveIn-Open/#film)观看。
</details>

## 💡 为什么做它？

消息一条接一条，想专心做一件事，却总找不到开始的那一刻。🌊 DiveIn 把计时器和声景放进一个安静的工作台：打开页面，选一段时间，就能开始。想和朋友一起自习？在可信的同一局域网里建个房间，一起进入这一轮专注。🤝

## ✨ 核心亮点

- ⏱️ **给专注一个入口**：在专注、短休息和长休息之间切换，随时开始、暂停或重置。
- 🎧 **声音各自舒服**：白噪音与深水低频在本机生成，音量自己调，不影响房间里的其他人。
- 🤝 **同网一起倒数**：创建房间后分享六位房间码或邀请链接，成员都能控制同一个计时器。
- 🔄 **回来继续对齐**：单机计时在浏览器允许本地存储时可刷新恢复；房间断线后，服务恢复可达时页面会重新获取状态。
- 🪶 **轻装上阵**：在线单机体验无需构建；运行同网服务只需要 Node.js 标准库。

> 在线体验站是**单机工作台**。同网房间需要下载项目并在电脑上启动服务。

## 🏗️ 工作原理

```mermaid
flowchart LR
    A[你的浏览器] -->|创建或加入房间| S[Node.js 同网服务]
    B[伙伴的浏览器] -->|房间码或邀请链接| S
    A -->|携带版本的控制请求| S
    B -->|携带版本的控制请求| S
    S -->|截止时间、暂停余量和版本快照| A
    S -->|截止时间、暂停余量和版本快照| B
    A --> C[本机声景与音量]
    B --> D[本机声景与音量]
```

服务端保存房间状态；浏览器读取快照并估算剩余时间。多人同时操作时，服务端通过版本检查接受先到的有效请求，旧请求会拿到最新状态。单机模式则在浏览器内运行。

<details>
<summary>🔎 同步与房间的使用边界</summary>

- 前台页面定期同步，切回前台时重新获取快照；网络延迟、浏览器调度和轮询间隔会影响显示。
- 房间保存在服务进程内存中，重启服务会清空；一天无人访问的房间会过期。
- 知道房间码的同网成员拥有相同控制权，请在可信局域网使用。服务停止、电脑休眠或 Wi-Fi 访客隔离都可能影响连接。
- 退出房间后恢复此前的单机计时；声音和音量始终由各设备独立控制。

</details>

## 📊 实测改善（Before vs After）

下面是**原 Flutter 首页**在同一环境、同一探针下的对照，展示的是首页交互能否完成；它不是 Web 版的性能测试。

| 首页动作 | Before · 备份 | After · 重构 |
| --- | --- | --- |
| 找到「成为 Host」与「重新扫描」 | ✅ 通过 | ✅ 通过 |
| 开始专注，推进 3 秒 | ❌ 缺少启动按钮 | ✅ 显示 24:57 |
| 暂停后等待，再继续 | ❌ 缺少启动按钮 | ✅ 显示 24:50 |
| 后台推进至到期，再返回前台 | ❌ 缺少启动按钮 | ✅ 显示 00:00 和完成提示 |
| **相同首页用例通过数** | **1 / 4** | **4 / 4** |

另外，**独立 Web 版的 5 项标准库测试全部通过**，覆盖截止点、共享快照、并发版本冲突、房间隔离与过期，以及媒体范围读取。[查看完整评测与原始证据 →](docs/evals/refactor-1126-report.md)

<details>
<summary>📏 数据怎么来的？有哪些边界？</summary>

Flutter 对照在同一台 Apple Silicon Mac、相同依赖锁文件下进行，使用 Flutter 3.41.9、Dart 3.11.5 和同一首页探针。三项基线失败都源于缺少启动按钮，不代表三个独立根因；旧版没有可比较的剩余时间，因此不能计算计时漂移降幅。暂停和后台时间由测试时钟推进，真实锁屏、系统休眠、进程终止和两台实体设备时差不在该实验范围内。

Web 测试是独立验收，不是上表的前后对照。浏览器检查使用同机两个标签页，尚无两台实体设备跨真实路由器的观测记录。详细方法、原始输出与复跑条件见[评测报告](docs/evals/refactor-1126-report.md)。

</details>

## 🚀 3 分钟本地跑起来

**只想一个人专注？** 直接打开 [在线体验站](https://raymortwinkle.github.io/DiveIn-Open/)，或者下载后用浏览器打开 `docs/index.html`。

**想和同网伙伴一起？** 安装 Node.js 20 或更高版本，在终端运行：

```sh
git clone https://github.com/RayMorTwinkle/DiveIn-Open.git
cd DiveIn-Open
node server.mjs
```

1. 在电脑上打开终端显示的地址，点击「创建房间」。
2. 让同一 Wi-Fi 的伙伴打开终端显示的同网地址，输入六位房间码；也可以分享创建房间后的页面链接。若链接使用 `localhost`，先把主机名换成终端显示的同网地址。
3. 任一成员都可以开始、暂停、重置或切换模式。完成后在终端按 `Ctrl+C` 停止服务。

想验证房间逻辑？在仓库根目录运行：

```sh
node --test test/rooms.test.mjs
```

## 📚 延伸阅读 & 许可

- 🌐 [在线交互体验站](https://raymortwinkle.github.io/DiveIn-Open/) · [中文宣传片](https://raymortwinkle.github.io/DiveIn-Open/media/promo.mp4)
- 📊 [重构评测与原始证据](docs/evals/refactor-1126-report.md) · [浏览器验收步骤](docs/evals/artifacts/open-browser-replay.md)
- 🧭 [Ray 的个人主页](https://raymor.top) · [MIT 许可证](LICENSE)

本仓库为 DiveIn Open 新编写的程序源码采用 MIT 许可证。宣传片 `docs/media/promo.mp4` 的画面、配乐、中文旁白录音及其中的声音权益由创作者保留；转载、剪辑、配音再利用或声音克隆须另行取得相应授权。

<div align="center">

如果 DiveIn 帮你找回了一段专注时间，欢迎点一颗 ⭐ Star，让更多人发现它。

**现在，深呼吸。开始你的下一段专注。**

</div>
