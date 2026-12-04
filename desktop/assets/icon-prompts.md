# 落槌 · 应用图标生图提示词

目标：1024×1024、1:1、无文字、无样机、圆角方形、缩到 32px 仍能辨认。图标要同时适配深色「拍卖行」和浅色「市集」两套主题。

## 1. 主图标（深色 · 拍卖行）

> Create a premium square app icon, 1024×1024, for a Chinese property auction app. A deep warm charcoal rounded square (#141210) with a subtle fine-grain texture. Inset near the edge, a thin antique-gold (#C8A464) ring with a soft bevel, like the rim of an auction podium. Centered mark: a bold ivory gavel angled 45 degrees, its head simplified into a geometric house-roof silhouette, handle ending in a short terracotta-red (#D8482A) underline that reads as a final bid stamp. Flat vector-like rendering, crisp geometry, restrained luxury, high contrast, generous 12% safe margin, no small details. Icon only, centered, front-facing, no perspective, no text, no letters, no numbers, no watermark, no mockup, no device frame, no outer drop shadow.

## 2. 浅色图标（浅色 · 市集）

> Create a premium square app icon, 1024×1024, same composition as a modern property-auction mark. Warm ivory (#FBF9F5) rounded square with a fine paper texture. A charcoal (#1B1916) gavel angled 45 degrees, its head forming a minimal house-roof negative space inside the silhouette. A terracotta-red (#D8482A) ring inset near the edge and a short terracotta underline under the handle, like an auction stamp. Editorial, friendly, minimal, flat vector, crisp edges, high contrast, 12% safe margin, readable at small sizes. Icon only, centered, front-facing, no perspective, no text, no letters, no numbers, no watermark, no mockup, no device frame, no outer shadow.

## 3. 单字「槌」版（可选）

> Create a square luxury app icon, 1024×1024: a deep charcoal rounded square, a thin antique-gold double ring, and one large centered Chinese character 槌 in an elegant modern Song-style serif, ivory (#F2ECE1), with a small terracotta-red seal-like square beneath it. Especially accurate Chinese character shape, generous margins, flat vector, premium auction-house identity, high contrast, no other text, no numbers, no mockup, no device frame, no outer shadow.

> 注：目前多数生图模型写中文字形不稳定。若「槌」字出现错笔，优先用第 1/2 版的抽象木槌 + 屋顶图形，或把生成结果导入设计工具后用宋体重新排字。

## 反向提示（如工具支持 negative prompt）

> text, letters, Chinese characters, numbers, watermark, signature, mockup, phone, laptop, 3D perspective, isometric, photo, photorealistic, busy detail, thin lines, low contrast, gradient mesh, neon, cartoon, mascot, extra objects, cropped, off-center, white background outside icon, square hard corners.

## 生成与落地

- 尺寸 1024×1024，sRGB；圆角半径约为边长的 22%，四周留 12% 安全边距。
- 先导出 PNG，再压成 Windows `icon.ico`（包含 256/128/64/48/32/16 多尺寸）；Electron 使用 `desktop/assets/icon.ico`。
- 深色版用于默认主题，浅色版可用于浅色主题或商店截图；不要把两版同时塞进一个图标。
- 缩到 32px 检查一次：若木槌与屋顶糊在一起，减少细节、加粗主体、去掉纹理。
