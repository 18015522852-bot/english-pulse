# EnglishPulse

面向中国用户的真实生活英语学习网站原型。页面不依赖 Google Fonts、YouTube、Spotify 或境外图片服务，演示媒体随项目打包，可在离线或国内网络环境中加载。

当前可播放的视频是 `public/media/erica-real-conversation.mp4`：由 Wikimedia Commons 的公共领域英语对话原始文件转码为 H.264/AAC MP4，时长 2 分 50 秒，便于国内常见浏览器和 CDN 播放。原始文件来源与授权记录见 `../english-study-studio/content/video-attribution.json`。其余卡片明确标为 `Awaiting review`，不会假装成可播放的真实视频。

## 本地运行

```powershell
cd D:\Codex_Projects\english-pulse
npm.cmd install
npm.cmd run dev -- --host 127.0.0.1 --port 4174
```

## 长内容导入

已经逐条核实并接入的长视频见 `content/licensed-long-form-catalog.json`。当前包含两条英语 Vlog：《How I sent the letter at Post Office in Moscow》（8分 38 秒，CC BY 3.0）和《Vlog WikiIndaba 2024》（11 分 45 秒，CC BY-SA 4.0）。
每条作品均保存了本地 MP4 、音频版、作者、许可、原始文件页与字幕处理状态。字幕生成后仍需人工复核，才能标为双语字幕已完成。
使用下面的命令为接入的长视频生成 AI 初稿字幕：

```powershell
npm.cmd run caption:source -- moscow-post-vlog
npm.cmd run caption:source -- wikiindaba-vlog
npm.cmd run sync:caption-index
```

打开 `http://127.0.0.1:4174/`。

## 已实现

- 主题分类与搜索：首页推荐视频和 Podcast，覆盖日常、职场、旅行、美食、健身、科技等主题。
- 本地真人视频播放器：播放暂停、原生音轨、前后跳转、倍速和进度条。
- 视频来源与授权状态：仅启用已验证、可分发的视频；未完成审查的视频不会被伪装成可播放内容。
- 收藏学习内容与响应式移动端布局。

## 完整内容口径

`content/complete-video-catalog-plan.json` 定义了 100 个完整视频、100 个完整播客的验收规则和各分类最低数量。一个完整视频必须是不同的原始录制文件；章节、片段或同一视频的切片只能作为额外练习，不能计入完整视频数量。

当前已验证、可播放的完整真人英语视频为 9 条，且同步提供 9 条原声音频版本；9 条均已生成带时间轴的英文、中文和双语字幕（AI 初稿，待人工校对）。网站不会把它们拆分后声称已经有 100 条完整视频或 100 条完整播客。日常生活与 Vlog 的目标内容需要逐条取得原作者分发授权、完成字幕校对并导入国内 CDN 后再计入目录。

## 中国大陆生产部署

当前 `public/media/` 包含一个已核验的公共领域真人英语视频和少量开发演示媒体。正式上线时请用已取得播放、转录与翻译授权的内容替换，并将音视频上传至阿里云 OSS / 腾讯云 COS 等国内对象存储，使用对应的国内 CDN 域名。

### 生活 Vlog 视频

完整生活 Vlog 必须以每条原片为单位导入，不能由一条视频切段后重复计数。每条进入可播放库前需附带：原始文件、作者身份、许可证或书面再分发许可、英语原声、英文时间轴转录、中文时间轴翻译和国内 CDN 对象地址。当前已导入的 9 条完整视频是公共领域真人英语对话，不会被标为 Vlog；长 Vlog 必须在授权完成后另行导入。

中国大陆公开运营通常还需要：域名备案、适用的增值电信与音视频内容合规评估，以及对用户生成内容、版权投诉和隐私政策的运营流程。不要直接嵌入未经授权的 YouTube、Spotify 或其他海外平台内容。
