# AGENTS.md

This file provides guidance to coding agents when working with code in this repository.

## Project Overview

Personal academic website for Qing Wang (wangqing.io), hosted on GitHub Pages. The site uses a hybrid static/dynamic rendering approach: `js_index.html` is the editable source template, and `index.html` is the pre-rendered static output served to users.

## Build

**Prerequisites** (one-time setup):
```bash
pip3 install pytest-playwright playwright
playwright install chromium
```

**Build command:**
```bash
# render.py requires a local HTTP server to be running first:
python -m http.server 8000 --bind 127.0.0.1 &
python render.py
```

Note: use `python` (not `python3`) on Windows. The server must be running before `render.py` is invoked because Playwright fetches `js_index.html` via HTTP.

The build script uses Playwright (headless Chromium) to render `js_index.html` with JavaScript executed, then writes the result to `index.html` and updates `sitemap.xml` with the current date.

**Local development preview:**
```bash
python -m http.server 8000 --bind 0.0.0.0
# Then open http://localhost:8000/js_index.html
```

Use `js_index.html` for live development (dynamic JS), then run the build to regenerate `index.html` for production.

## Architecture

### Two-file rendering pattern
- **`js_index.html`** — the source of truth for page structure and content; loads `script.js` to dynamically render publications
- **`index.html`** — auto-generated static output; do not edit directly
- **`script.js`** — fetches `papers/publications.json` and builds the publication list DOM at runtime; stripped from the output during build
- **`publication-layout.js`** — handles responsive author summaries and Show all / Show less; retained in the generated static page. Full ordered names are stored in `data-names`, so initialization must work for both the dynamic source and pre-rendered output.

### Content data
- **`papers/publications.json`** — single source of truth for all publications. Each entry has: `title`, `authors` (array), `venue`, `short`, `year` (integer), `link`, and optional `code` and `award` fields. Publications are grouped by year (descending) in the rendered output. The author "Qing Wang" is bold/highlighted automatically.
- `year` must be an integer (not a string). `link` and `code` should be a URL string or `null`; omitting them is also acceptable.
- Awards shorter than 30 characters are displayed inline after the venue; longer awards appear on a new line below.
- Papers with no `link` render the title as plain text (no `<a>` tag); do not use `"link": ""` as a substitute for no link — use `null` or omit the field.

### Styling
- **`style.css`** — single custom stylesheet, no CSS frameworks or external dependencies. Responsive via media queries at 567px, 768px, and 1200px.
- CSS class for blue-colored links/tags is `.blue-tag` (not `.bule-tag`).

### SEO metadata
`js_index.html` contains JSON-LD schema.org markup, Open Graph tags, and Twitter Card tags. The sitemap (`sitemap.xml`) is auto-updated with each build. After building, submit the sitemap to Google Search Console and Bing Webmaster Tools if significant content was added.

## Key workflow

To update publications: edit `papers/publications.json`, then run `bash build.sh` to regenerate `index.html`.

To update page content (bio, research section, links, etc.): edit `js_index.html`, then run `bash build.sh`.

Never manually edit `index.html` — it is overwritten on every build.

## 已确认的展示规则（2026-11-03）

后续维护以本节的最终规则为准；用户的新要求优先。

2026-12-14：Services 中使用简洁的 Program Committee 标签，每年一行，带组织名称。当前为“2027: ACM SOSP (light), USENIX OSDI (new-pc), USENIX FAST, SIGOPS ATC”“2026: SIGOPS ATC, ACM EuroSys (fall), ACM APSys”。APSys 2026 和 OSDI 的 new-pc 标记由用户本轮明确提供。ATC 从2026年起用 SIGOPS ATC，历史至2025年用 USENIX ATC；不因此新增未确认的年份经历。按年份倒序，不逐项罗列全称或角色，不展示期刊审稿。个人完整档案仍保留准确角色（如 SOSP Light PC）。用户明确不展示 ICPADS 和 ChinaSys，只选择较高水平会议。删除网页上的期刊审稿不表示删除个人资料中的历史记录。此简化版先本地预览；用户随后于2026-12-14明确要求“同步吧”，已授权将本版提交并推送。后续未确认的新改动仍先预览。

- 桌面视口 >=1200px 时，页面最大宽度为 68rem（1088px）。论文区保留该宽度，确保当前 HPCA'27 标题在宽屏上一行显示。简介和 Research 正文（含列表）最大宽度为 54rem（864px），小节标题与分隔线仍按整体宽度布局。
- 标题自然换行，不使用均衡换行（text-wrap: balance）、手工断行或强制整条标题不换行。
- 作者区使用论文条目的完整可用宽度。此前“作者区不超过题目宽度 1.5 倍”的要求已撤销，不要恢复。
- 手机端（视口 <=767px）全部显示完整作者，保持原顺序并自然换行，不省略姓名、不显示 Show all / Show less。跨断点切换应即时更新，不必刷新。
- 桌面/平板端（>=768px）作者收起摘要至少保留前 min(5, 作者总数) 位，并始终显示 Qing Wang；长名单保留最后 2–3 位，省略区用 …，不改变原始作者顺序、不重复姓名。
- 桌面/平板端在可用宽度内优先显示至少 10 位实际作者；10 位是空间允许时的目标，不是硬性下限。空间不足可以少于 10 位，不为凑满 10 位强制换行。为保留前 5 位、Qing Wang 与末尾作者，较窄屏可换行。
- 短名单（当前实现为 <=8 位）直接完整显示，避免 CacheChord 这类 6 人名单出现零碎省略。完整名单若本来能一行容纳，也直接全显。
- 有省略时显示 Show all，展开后按原顺序显示全部作者，可用 Show less 收起。按钮采用浅灰底、细边框、深色文字及轻微圆角，不加立体阴影；保留悬停效果、键盘焦点和 aria-expanded。
- Qing Wang 沿用主页高亮。当前作者名字不带通讯作者括号说明；星号保留 Tape in the Cloud 的 Fan Yang*、Qing Wang*，以及 FAST'26 的 Qing Wang*、Fan Yang*（用户后续明确要求恢复）。其他本轮已删除的作者标记不恢复。
- 验证静态首页与动态源页面的作者初始化；至少检查桌面、平板与手机宽度，无横向溢出；手机全部作者与 JSON 完全一致且无可见展开按钮，桌面前 5 位与 Qing Wang 可见，展开后姓名与 JSON 完全一致，收起和键盘操作正常，跨断点切换正常。

本次内容约定：2027 年条目顺序为 NSDI → HPCA → DualDM → CacheChord → Beyond Overlap → NetMoE → TOS；新增六篇按纯文本处理，不沿用粘贴内容中的作者链接、额外加粗或斜体。TOS 年份与标记为 2027 / TOS'27。AlphaCu 作者以 ASE 官方页面为依据，末两位为 Minyi Guo、Jin Song Dong，第六位为 Sun Wu，主页统一姓名 Qing Wang。

后续更新：TOS'27 的 Tape in the Cloud 在会议/期刊行添加 `(Fast-tracked)`，复用 award 字段及已有加粗斜体样式。用户已要求补齐标题链接，覆盖本轮最初不加链接的处理：优先核验论文 PDF、DOI 或官方论文页，没有可核验论文链接时使用对应年份会议官网（期刊用期刊官网）。现有标题、作者顺序不因查找链接擅自更改。DOI 应核对标题及年份，不能仅凭近似搜索结果匹配；本地 paper.bib 中存在个别错误匹配，不应未经核验直接照搬。403 反爬不等同于链接失效，不因此随意替换已有权威链接。
