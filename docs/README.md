# ZWRT 模块化文档中心（Documentation Hub）

🌐 **语言 / Language**：**简体中文** | [English](README.en.md) · 🏠 [返回主 README](../README.md)

欢迎来到 ZWRT 文档中心！为保持主 [`README.md`](../README.md) 简洁直观，深入的架构原理、编译说明、30 款机型刷机教程、硬件自检手册与二次开发规范已按职责拆分为以下五大目录，并全面支持中英双语切换：

---

## 📂 目录结构与专题导航

| 功能目录 | 核心文档（中文 / English） | 适用读者与内容摘要 |
| :--- | :--- | :--- |
| **`architecture/`**<br>*架构与微码规范* | • [ZWRT v4.0 硬件转发架构与 `ZFP V4.0` 微码规范](architecture/zfp-v4-acceleration.md)<br>• [English Version](architecture/zfp-v4-acceleration.en.md) | 深入解析 `nf_flow_table → fnoffload → npu` 三层无锁加速、`+32 MiB` 内存释放（`16 MiB se-hash`）、`ZFP V4.0` 四分区精确 PC 映射表、PON/FTTR/Wi-Fi 6·7/SQM/TUN/SEC 及 `ZX279131` TC flower 卸载 |
| **`build-and-packages/`**<br>*编译与软件包* | • [标准编译指南](build-and-packages/build-guide.md) ([EN](build-and-packages/build-guide.en.md))<br>• [内核模块与内置插件矩阵](build-and-packages/packages-matrix.md) ([EN](build-and-packages/packages-matrix.en.md)) | 宿主机依赖、双 Target（`zte/zx279133` & `zx279131/generic`）3 行 `.config` 快速构建、`SR7420` 外部打包参数、7 包解耦核心套件及 FTTR / ZMesh / Audit / Prism / FlowProxy / Lumen / IPTV 插件表 |
| **`flashing/`**<br>*刷机红线与单板教程* | • [刷机安全红线、5 大分区方案与 30 款机型刷机总览](flashing/README.md) ([EN](flashing/README.en.md))<br>• 各单板 `ttl-flash-*.md` 与 [`sr7420.md`](flashing/sr7420.md) | 3.3V TTL 串口五条防变砖红线、`vendor-dualslot` / `zxboot-ubi` / `nand-ubi` / `Syzygy prod-single-104` / `IMAGES :=` 内存引导五大机制详解与全量 30 款机型刷机入口 |
| **`diagnostics/`**<br>*自检排障与提单* | • [自检接口、分域故障排查与 Issue 提交指南](diagnostics/selftest-and-troubleshooting.md)<br>• [English Version](diagnostics/selftest-and-troubleshooting.en.md) | `zwrt-ppu-selftest` 9 大加速域判定说明、PON / 桥接 / Wi-Fi WOE / SQM / TUN / SEC 专用 CLI 与 DebugFS 节点速查、Issue 一键采集脚本与隐私脱敏红线 |
| **`development/`**<br>*新机型适配与 PR* | • [新机型适配与 Pull Request 提交标准规范](development/new-device-and-pr-guide.md)<br>• [English Version](development/new-device-and-pr-guide.en.md) | Green/Yellow/Red 三级审核通道、原厂 10 项硬件真值采集清单、两文件通配准入模板、补丁 `100% 0-offset` 归口折叠与 `ZFP` 指令槽「登记 · 注册 · 销毁」开发铁律 |

---

## ⚡ 常用快速直达

- **查我的设备支不支持、能不能直刷？** 👉 查看主 [`README.md` 适配机型总览](../README.md#适配机型与实测状态总览) 或 [`flashing/README.md`](flashing/README.md)
- **准备拆机接 TTL 首次刷入固件？** 👉 先读 [`flashing/README.md` 五条安全红线](flashing/README.md)
- **遇到故障准备提 GitHub Issue？** 👉 先跑 `zwrt-ppu-selftest --all --json`，参阅 [`diagnostics/selftest-and-troubleshooting.md`](diagnostics/selftest-and-troubleshooting.md)
- **准备适配新光猫/路由器或提交 PR？** 👉 必读 [`development/new-device-and-pr-guide.md`](development/new-device-and-pr-guide.md)
