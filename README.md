# 音语 VoxLingo

多邻国风格、面向零基础声乐新手的 **可视化实时音准与共振峰口型练声 PWA**。

## 核心特性

- **多邻国式闯关学习路径**：4 大渐进单元（哼鸣与唇颤音开嗓 → 专治发不出的「呜 u」与五大母音 → 黑键变音 `b3 / #1 / #4` 与半音阶梯 → 半音移调爬坡与流行蓝调音阶）。
- **30 秒个人音域实测**：三步实时测出自然舒适音、最低音与最高音，自动为所有练声曲和共振峰靶心定制专属起步调。
- **高精度实时音高钢琴卷帘**：纯浏览器端 MPM（McLeod Pitch Method）低延迟基频检测，精确区分绿区精准、偏低（音分提示）、偏高与跨半音跑调，并对黑键变音进行紫色高亮预警。
- **实时 LPC 共振峰口型雷达（F1 / F2）**：12 阶 Levinson-Durbin LPC 线性预测编码实时追踪第一、第二共振峰，以直观二维母音靶盘反馈口型开合与唇形圆润度。
- **矢状面发声器官动态动画**：实时联动唇形、下巴、舌位、软腭抬升、喉结安全区、面罩共鸣发射光路与腹式气息托底条。
- **完整 PWA 离线支持**：基于 `vite-plugin-pwa`（Workbox），支持桌面与移动端一键安装，全套定制矢量与自适应 PNG 图标，断网离线亦可正常练声。

## 技术栈

- React 19 + TypeScript + Vite 8 + Tailwind CSS v4
- Web Audio API（MPM 基频提取、LPC 共振峰追踪、电钢琴与三共振峰人声合成器）
- `lucide-react` + 定制矢量 SVG 图标
- `vite-plugin-pwa` (Workbox)

## 本地运行与构建

```bash
npm install
npm run dev      # 本地开发（默认 http://localhost:5173）
npm run build    # TypeScript 检查 + 生产包与 PWA Service Worker 构建
npm run preview  # 预览生产级 PWA（可直接测试离线缓存与安装）
```
