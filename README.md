<img src="https://avatars.githubusercontent.com/u/53193414?s=200&v=4" alt="ImmortalWrt logo" width="128" height="128" align="right">

# ZWRT — Open-Source ImmortalWrt for ZTE Routers & 10G PON Gateways

<kbd>ImmortalWrt 25.12</kbd> · <kbd>Linux 7.3.9</kbd> · <kbd>ZFP V4.0 Fast-Path</kbd> · <kbd>30 Active Boards</kbd> · <kbd>100% Open-Source · GPL-2.0-only</kbd>

🌐 **语言 / Language**：**简体中文** | [English](README.en.md)  
🧭 **快捷导航**：[核心特色](#核心特色) · [适配机型总览 (30 款)](#适配机型与实测状态总览) · [三步快速编译](#三步快速编译) · [模块化文档中心](#模块化文档中心) · [自检与贡献规范](#一键自检与贡献规范)

ZWRT（`next` 主线）是基于 [ImmortalWrt](https://github.com/immortalwrt/immortalwrt) `openwrt-25.12` 与 **Linux `7.3.9`** 构建的开源统一固件项目，面向中兴 **`ZX279133`（双核 A53）**、**`ZX279132`（四核 A53）** 硬件加速路由器与 10G PON / FTTR 全光网关家族，并扩展支持 **`ZX279131`** 独立架构光猫。项目坚持 **100% 纯开源无闭源 `.ko`** 与标准 ImmortalWrt 构建体系，兼顾线速 NPU 硬件转发与上游现代内核生态。

---

## 核心特色

- 🚀 **`ZFP V4.0` 三层无锁硬件转发与双 SoC 平权**：贯通 `nf_flow_table`（4 分片对称五元组保序队列）→ `fnoffload.ko`（10G PON OMCI VLAN 硬件翻译与邻居/IPv6-PD 精准淘汰）→ `npu.ko`（四分区 PPU 微码「登记 · 注册 · 销毁」全生命周期闭环），实现 `ZX279133` / `ZX279132` 核心加速平权，全系退役旧 `32 MiB se-ddr` 释放 **`+32 MiB` 可用内存**（保留 `16 MiB se-hash`），并在 `ZX279131` 上提供以太网 **TC flower 硬件流表卸载**。
- 📶 **纯开源 Wi-Fi 6 / Wi-Fi 7 + 0-CPU WOE 无线卸载**：全线淘汰闭源 `mtwifi`，统一采用上游 `mac80211/mt76`（`MT7916` 0-CPU WOE + `MT7993` Wi-Fi 7）与 `ath12k`（`SR7420` 双 `QCN6224` 单 MAC MLO + `QCN9224` SER 在线自愈），配合 `zte-wlan-caldata` 只读自动提取出厂无线校准数据。
- 🌐 **原生 10G PON、FTTR 全光下行与二层硬件光桥**：内置声明式 PON SerDes HAL（XG-PON / GPON / 10G-EPON）、独立多芯片/双 BoB 自动光校准器（`zte-pon-calibrate`）、带 STP 防环守卫的 `zfp-l2b` 纯二层光桥，以及 `ZX279201 + UX3326` 原生 64-bit 下行 FTTR mini-OLT 套件（`zte-fttrd` + `luci-app-zte-fttr`）。
- ⚡ **XDP 零 `sk_buff` 透明代理直通与 BTTL SEC 硬件加密**：`kmod-npu-tun` 提供 64 帧批灌 XDP 直通与同流归并（`ZX279133` 叠加 `zfp-tun` 双栈 Fake-IP 硬件位树分流），原生卸载 `4in6 / DS-Lite / PPPoE+4in6 / NAT66`，并内置 `64B` DMA 安全对齐的 BTTL SEC `Half-ZC` 硬件加解密引擎（AES-GCM / SM4 / SHA / kTLS / IPsec ESP GRO）。
- 🎯 **NPU Smart SQM v5 与零轮询 L7 行为审计**：集成 1000 槽 PPU SRAM 硬件 DPI、`2,028` 桶 `PLCR-4K` `O(1)` 硬件限速、`ZOAF v2` 应用识别与 C11 `sqm-npu-autorate`（默认 `experimental_sqm=0` 零开销线速透传），可选静态键零开销 L7 审计套件（`zte-audit`，支持后量子 TLS SNI / HTTP / QUIC v1·v2）。
- 🧩 **标准构建、「两文件即插即用」与全场景自研插件**：遵循原生 `make menuconfig` 构建（零自定义包装脚本），社区新机型仅需新增 `.dts + .mk` 两文件即可自动接入；内置 7 包解耦原生 ELF 工具链、一键 9 域硬件自检 `zwrt-ppu-selftest`，以及 **ZMesh / prplMesh**、**Prism**、**FlowProxy**、**Lumen**、**ZTE IPTV** 等丰富生态套件。

> 📖 架构原理、`ZFP V4.0` 四分区精确 PC 地址表与完整软件包说明：详见 [`docs/architecture/zfp-v4-acceleration.md`](docs/architecture/zfp-v4-acceleration.md) 与 [`docs/build-and-packages/packages-matrix.md`](docs/build-and-packages/packages-matrix.md)。

---

## 适配机型与实测状态总览

ZWRT 当前共维护 **30 款** 已入库机型（`target/linux/zte` **29 款** + `target/linux/zx279131` **1 款**）。为确保真实透明、杜绝误导，所有机型严格按真机验证进度与构建产物分为四个等级：

> **状态等级与全局说明**
> - `🟢 正式实测`（**11 款**）：已完成闪存持久化刷入、断电冷启动与核心业务通路（有线 / PON 或 DSA / Wi-Fi）真机验收，默认产出 `sysupgrade.bin` + `initramfs.itb`。
> - `🟡 部分实测`（**5 款**）：真机已跑通持久化或主干功能，个别子模块待补测或修复（已在表格“实测状态与注意点”列明确标出）。
> - `🔵 待真机反馈`（**7 款**）：已按原厂硬件与分区取证开启 `sysupgrade.bin` + `initramfs.itb` 构建，欢迎拥有真机的用户按诊断规范反馈实测结果。
> - `🧪 仅内存版`（**7 款**）：构建配置显式设 `IMAGES :=`，**默认仅产出 `initramfs.itb` 内存引导包**（重启回原厂，不改闪存），待持久化与回退验证闭环后放开 `sysupgrade.bin`。
> - ⚠️ **刷机与外设提示**：所有带电话口的机型均**不支持 POTS / VoIP 语音**；首次拆机连接 `3.3V` TTL 刷机前，**请务必先阅读 [`docs/flashing/README.md`](docs/flashing/README.md) 五条防变砖安全红线**。

### 1. 万兆 / 2.5G 以太网与 Wi-Fi 7 路由器（3 款 · Target: `zte/zx279133`）

| 机型名称 | Target Profile | SoC / 内存 / 闪存 | 网口与无线核心硬件 | 实测状态与注意点 | 固件产物 & 刷机指南 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ZTE ZXSLC SR1010** | `zte_zxslc-sr1010` | ZX279133 (双核)<br>512M / 128M SPI-NAND | 5× 2.5G (`RTL8372N` DSA: 1 WAN + 4 LAN) + USB | `🟢 正式实测`<br>保留原厂双槽 (`41M×2`) + `Plugin/.owrt`，可与原厂互切 | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-sr1010.md) |
| **ZTE ZXSLC SR1010 Max** | `zte_zxslc-sr1010-max` | ZX279133 (双核)<br>512M / 128M SPI-NAND | 5× 2.5G (`RTL8372N` DSA) + USB | `🟢 正式实测`<br>单槽扩容版：`16M kernel + 106M UBI`（无原厂双槽） | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-sr1010.md) |
| **ZTE ZXSLC SR7420**<br>*(问天 BE7200 MAX)* | `zte_zxslc-sr7420` | ZX279133 (双核)<br>1G / 256M SPI-NAND | 1× 10G SFP+ + 4× 2.5G (`RTL8372N`) + USB 3.0 + 2× `QCN6224` Wi-Fi 7 (`ath12k` MLO) + RGB 灯板 | `🟡 部分实测`<br>双槽 A 原厂回退 + 10G + MLO 已验；**构建需外部传入 uboot/header**，2.5G 对端/Wi-Fi 极限吞吐待补测 | 条件产出 `sysupgrade.bin`<br>[刷机](docs/flashing/ttl-flash-sr7420.md) · [详情](docs/flashing/sr7420.md) |

### 2. 无 Wi-Fi 10G PON 纯有线光猫（10 款 · Target: `zte/zx279133`）

| 机型名称 | Target Profile | SoC / 内存 / 闪存 | 光口 · 网口 · 外设硬件 | 实测状态与注意点 | 固件产物 & 刷机指南 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **STAR SG350H**<br>*(兼容 SG351 / SG350 v1.1)* | `star_sg350h` | ZX279133 (双核)<br>512M / 256M 双类 NAND | 10G XG-PON/10G-EPON (`UX336x`/`GN28L9x`) + 1× 2.5G (`GPY211C`) + 3× 1G + USB | `🟢 正式实测`<br>`zxboot-ubi` 免改 U-Boot env (`32M + 211M UBI`) | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-sg350h.md) |
| **CMDC HX5-9saLite**<br>*(OEM F627 V6.0)* | `cmdc_hx5-9salite` | ZX279133 (双核)<br>512M / 256M 双类 NAND | 10G XG-PON/10G-EPON (`UX3361`) + 1× 2.5G (`RTL8226/8221B`) + 3× 1G + 双 USB | `🟢 正式实测`<br>`zxboot-ubi` 免改 env，多 SOFT VID 自适应 FIT | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-hx5-9salite.md) |
| **Skyworth SK-D840N**<br>*(移动 `vid=5`)* | `skyworth_sk-d840n` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 多制式 10G PON + 1× 2.5G (`RTL8226/8221B`) + 3× 1G + 双 USB | `🟢 正式实测`<br>`zxboot-ubi` 免改 env (`32M + 196M 拼接 UBI`) | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-sk-d840n.md) |
| **ZTE ZXHN F7005MV3**<br>*(移动)* | `zte_f7005mv3` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 10G XG-PON/10G-EPON (`GN28L96/97`) + 1× 2.5G (`RTL8221B`) + 3× 1G | `🟢 正式实测`<br>`nand-ubi` 需改 env (`16M kernel + 233M UBI`) | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-f7005mv3.md) |
| **ZTE ZXHN F7005TV3**<br>*(电信 `vid=4`)* | `zte_f7005tv3` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 10G-EPON/XG-PON (`GN28L97`) + 1× 2.5G (`RTL8221B-VB-CG`) + 3× 1G | `🟢 正式实测`<br>`nand-ubi` 需改 env (`16M @0x1700000 + 216M UBI`，保留 4M `parameter tags`) | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-f7005tv3.md) |
| **ZTE ZXHN F7015TV3**<br>*(电信 `vid=1`)* | `zte_f7015tv3` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 10G XG-PON (`GN28L97`) + 1× 2.5G (`RTL8221B`) + 3× 1G *(无 USB，POTS 不支持)* | `🟡 部分实测`<br>`16M @0x900000 + 230M UBI`（保留 4M `parameter tags`）；LAN/PON 灯已验，部分状态灯待映射 | `sysupgrade.bin` + `initramfs.itb`<br>[刷机总览](docs/flashing/README.md) |
| **Skyworth SK-D841N**<br>*(移动带 POTS 版)* | `skyworth_sk-d841n` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 多制式 10G PON + 1× 2.5G (`RTL8226/8221B`) + 3× 1G + 双 USB *(POTS 不支持)* | `🔵 待真机反馈`<br>`zxboot-ubi` 免改 env（写物理 `0x200000` 活动槽 + `196M UBI`） | `sysupgrade.bin` + `initramfs.itb`<br>[刷机总览](docs/flashing/README.md) |
| **ZTE ZXHN F7015MV3**<br>*(移动 `vid=2`)* | `zte_f7015mv3` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 多制式 10G PON (`GN28L97`) + 1× 2.5G (`RTL8226B`) + 3× 1G + USB 3.0/2.0 | `🔵 待真机反馈`<br>`nand-ubi` 需改 env (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb`<br>[刷机总览](docs/flashing/README.md) |
| **ZTE ZXHN F7015UV3b**<br>*(联通 `vid=80`)* | `zte_f7015uv3b` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 多制式 10G PON (`GN28L97`) + 1× 2.5G (`RTL8221B/8226B/ZX279051`) + 3× 1G + 双 USB | `🔵 待真机反馈`<br>`nand-ubi` 需改 env (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-f7015uv3b.md) |
| **STAR SG651H**<br>*(星网锐捷 `0x80008`)* | `star_sg651h` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 10G XG-PON (`UX3361`) + 1× 2.5G (`YT8821`) + 3× 1G | `🧪 仅内存版`<br>全 MTD 只读保护，待真机核验 FIT/分区与 PON | **仅 `initramfs.itb`**<br>[TFTP 引导](docs/flashing/README.md) |

### 3. Wi-Fi 6 / Wi-Fi 7 光猫与 FTTR 主网关（16 款 · Target: `zte/zx279133`，含 `ZX279132` 四核）

| 机型名称 | Target Profile | SoC / 内存 / 闪存 | 光口 · 网口 · Wi-Fi / FTTR 硬件 | 实测状态与注意点 | 固件产物 & 刷机指南 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ZTE ZXHN G7615AV5**<br>*(FTTR 主网关 `vid=104`)* | `zte_g7615av5` | ZX279133 (双核)<br>512M / 256M SPI-NAND | Combo PON (`GN28L95`) + `ZX279201A` 2.5G (`RTL8226B`) + 3× 1G + 双 USB + **MT7916 Wi-Fi 6** (`mt76` WOE) + `zte-fttrd` | `🟢 正式实测`<br>5GHz HE160 1000s 压测稳定、2.5G 与 XG-PON/GPON/10G-EPON 全通 | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-g7615av5.md) |
| **ZTE ZXHN F7615MV3**<br>*(移动 `vid=29`)* | `zte_f7615mv3` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 多制式 10G PON (`GN28L96/97`) + 1× 2.5G (`RTL8221B/8226B`) + 3× 1G + 双 USB + **MT7916 Wi-Fi 6** (`mt76` WOE) | `🟢 正式实测`<br>128B/256B OOB 双闪存批次、XG-PON O5、2.5G、Wi-Fi、USB 与 `selftest 9/9` 全过 | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-f7615mv3.md) |
| **Skyworth SK-D847N**<br>*(移动 `vid=2`)* | `skyworth_sk-d847n` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 多制式 10G PON + 1× 2.5G (`RTL8221B-VB-CG`) + 3× 1G + 双 USB + **MT7916 Wi-Fi 6** (`mt76` WOE) | `🟢 正式实测`<br>`zxboot-ubi` 免改 U-Boot env (`32M + 196M 拼接 UBI`) | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-sk-d847n.md) |
| **ZTE ZXHN G7615A**<br>*(移动/联通 `vid=139`)* | `zte_g7615a` | **ZX279132 (四核)**<br>512M / 256M SPI-NAND | 双 BoB 上行 (`GN28L95 + GN25L95`) + 1× 2.5G (`RTL8221B`) + 3× 1G + 双 USB + **MT7916 Wi-Fi 6** (`mt76` WOE) | `🟢 正式实测`<br>Syzygy `prod-single-104` 双 UBI 持久化/Wi-Fi/USB 已验（外置 FPGA FTTR 不支持） | `sysupgrade.bin` + `initramfs.itb`<br>[Syzygy 说明](docs/flashing/ttl-flash-g7615.md) |
| **ZTE ZXHN F7615MV30**<br>*(移动 `vid=83`)* | `zte_f7615mv30` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 10G XG-PON (`GN28L97`) + 1× 2.5G (`RTL8221B-VB-CG`) + 3× 1G + 双 USB + **MT7916 Wi-Fi 6** (`mt76` WOE) | `🟡 部分实测`<br>持久化冷启、2.5G、MT7916 WOE、双 USB 与 `selftest 9/9` 已验；**仅待带纤实测 O5** | `sysupgrade.bin` + `initramfs.itb`<br>[刷机总览](docs/flashing/README.md) |
| **ZTE ZXHN G7715V5**<br>*(移动 Wi-Fi 7 FTTR)* | `zte_g7715v5` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 10G PON (`GN28L97`) + `ZX279201` 2.5G (`RTL8221B`) + 3× 1G + 双 USB + **`QCN9224` Wi-Fi 7** (`ath12k`) + `zte-fttrd` | `🟡 部分实测`<br>持久化、XG-PON O5、PPPoE 与双 USB 已验；**`QCN9224` Wi-Fi 7 AP 与下行 FTTR 待修** | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-g7715v5.md) |
| **ZTE ZXHN HX5-FM1Pro**<br>*(移动 FTTR `vid=155`)* | `zte_hx5_fm1pro` | **ZX279132 (四核)**<br>512M / 256M SPI-NAND | 多制式 10G PON + 1× 2.5G (`RTL8221B`) + 3× 1G + 双 USB + **MT7916 Wi-Fi 6** (`mt76` WOE) | `🟡 部分实测`<br>10G-EPON 冷启、供电门控 Wi-Fi 与 `40M+192M` 布局已验（原厂签名槽需经 BootWeb/兼容引导器启动） | `sysupgrade.bin` + `initramfs.itb`<br>[刷机总览](docs/flashing/README.md) |
| **ZTE ZXHN G7615**<br>*(CU `vid=57` / CT `vid=141`)* | `zte_g7615` | **ZX279132 (四核)**<br>512M / 256M SPI-NAND | 多制式 10G PON + 1× 2.5G (`RTL8221B`) + 3× 1G + 双 USB + **MT7916 Wi-Fi 6** (`mt76` WOE) | `🔵 待真机反馈`<br>已升级 Syzygy `prod-single-104` 双 UBI（原厂 2016.01 U-Boot 可 TFTP 跑内存版，直刷需先装 Syzygy） | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-g7615.md) |
| **ZTE ZXHN G7615V2**<br>*(联通 FTTR `vid=77`)* | `zte_g7615v2` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 多制式 10G PON (`GN28L97`) + `ZX279201` 2.5G (`RTL8226B/8221B`) + 3× 1G + 双 USB + **MT7916 Wi-Fi 6** + `zte-fttrd` | `🔵 待真机反馈`<br>`nand-ubi` 需改 env (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-g7615v2.md) |
| **ZTE ZXHN F7615UV3b**<br>*(联通 FTTR `vid=63`)* | `zte_f7615uv3b` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 多制式 10G PON (`GN28L97`) + 1× 2.5G (`RTL8221B/8226B`) + 3× 1G + 双 USB + **MT7916 Wi-Fi 6** | `🔵 待真机反馈`<br>`nand-ubi` 需改 env (`16M @0x1700000 + 216M UBI`；下行 FTTR 未适配) | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-f7615uv3b.md) |
| **Skyworth SK-D849N CU**<br>*(联通 `vid=2`)* | `skyworth_sk-d849n-cu` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 10G PON (`GN28L95`/`UX3361`) + 1× 2.5G (`RTL8221B-VB-CG`) + 3× 1G + 双 USB + 可选 **MT7916 Wi-Fi 6** | `🔵 待真机反馈`<br>`22M @0x200000 + 224M UBI`（带无线子卡可在 `menuconfig` 勾选 `mt76`） | `sysupgrade.bin` + `initramfs.itb`<br>[刷机教程](docs/flashing/ttl-flash-sk-d849n-cu.md) |
| **CMDC DCMG150**<br>*(Combo PON + FTTR)* | `cmdc_dcmg150` | ZX279133 (双核)<br>512M / 256M 并行 NAND | Combo PON (`ZX279511`) + `ZX279201A` 2.5G (`YT8821`) + 3× 1G + `UX3326C` FTTR + **MT7916 Wi-Fi 6** | `🧪 仅内存版`<br>RAM 引导已实机点亮（[已知问题](docs/flashing/ttl-flash-dcmg150.md#九已知问题)），待持久化回退验证后放开直刷包 | **仅 `initramfs.itb`**<br>[刷机教程](docs/flashing/ttl-flash-dcmg150.md) |
| **CMCC FXM6000**<br>*(移动繁星 FTTR)* | `cmcc_fxm6000` | ZX279133 (双核)<br>512M / 256M 并行 NAND | XG-PON + `ZX279201` 2.5G (`YT8821C`) + 3× 1G + USB 3.0 + `UX3326` FTTR + **MT7916 Wi-Fi 6** | `🧪 仅内存版`<br>并行 NAND `zxboot-ubi` 已预置，待真机持久化与 `selftest` 回报后放开直刷包 | **仅 `initramfs.itb`**<br>[刷机教程](docs/flashing/ttl-flash-fxm6000.md) |
| **ZTE ZXHN G7611V2**<br>*(`vid=81` 纯千兆 FTTR)* | `zte_g7611v2` | ZX279133 (双核)<br>512M / 256M SPI-NAND | 10G PON + 4× 1G + 双 USB + `ZX279201` 内部 FTTR 通道 + **MT7916 Wi-Fi 6** | `🧪 仅内存版`<br>Stage 1 全原厂分区只读保护，供 TFTP 内存引导验证 | **仅 `initramfs.itb`**<br>[TFTP 引导](docs/flashing/README.md) |
| **STAR SG659HZ**<br>*(联通 Wi-Fi 6)* | `star_sg659hz` | ZX279133 (双核)<br>512M / 256M SPI-NAND | XG-PON (`GN28L97`) + 1× 2.5G (`YT8821`) + 3× 1G + 双 USB + **MT7916 Wi-Fi 6** *(POTS 不支持)* | `🧪 仅内存版`<br>6M LZMA `zxboot-ubi` 布局已预置，待闪存与 `selftest` 验证后放开 | **仅 `initramfs.itb`**<br>[TFTP 引导](docs/flashing/README.md) |
| **ZTE ZXEN G100S/G100P-17N3**<br>*(512M NAND Wi-Fi 7 FTTR)* | `zte_g100s-17n3` | ZX279133 (双核)<br>512M / **512M SPI-NAND** | XG-PON (`GN28L95`) + `ZX279201` 2.5G (`RTL8226B`) + 4× 1G + 双 USB + `UX3326S` FTTR + **`MT7993` Wi-Fi 7** (`mt7996e`) | `🧪 仅内存版`<br>仅限 512M NAND 版本（兼容 464M UBI 布局），待真机 `selftest` 验证后放开 | **仅 `initramfs.itb`**<br>[TFTP 引导](docs/flashing/README.md) |

### 4. `ZX279131` 独立无 NPU 架构光猫（1 款 · Target: `zx279131/generic`）

| 机型名称 | Target Profile | SoC / 内存 / 闪存 | 光口与有线硬件 | 实测状态与注意点 | 固件产物 & 刷机指南 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Ruijie T60G**<br>*(星网锐捷参考板)* | `ruijie_t60g` | **ZX279131**<br>512M / 256M 并行 NAND | XG-PON (`GN28L95`，`kmod-zx279131-pon`) + 4× 1G (PP/SW **TC flower 硬件流卸载**) | `🧪 仅内存版`<br>64-bit FIT `config-1` TFTP 内存引导，Denali NAND 已开启原厂全只读分区表 | **仅 `initramfs.itb`**<br>[TFTP 引导](docs/flashing/README.md) |

---

## 三步快速编译

所有机型均遵循标准 ImmortalWrt 编译流程（完整依赖包清单与特殊构建选项见 **[`docs/build-and-packages/build-guide.md`](docs/build-and-packages/build-guide.md)**）：

```bash
# 1. 拉取并安装 Feeds
./scripts/feeds update -a && ./scripts/feeds install -a

# 2. 生成单板最小配置（也可直接运行 make menuconfig 图形化选择）
cat > .config <<'EOF'
CONFIG_TARGET_zte=y
CONFIG_TARGET_zte_zx279133=y
CONFIG_TARGET_zte_zx279133_DEVICE_star_sg350h=y
EOF
# 注：ZX279131 机型请改用 CONFIG_TARGET_zx279131=y / CONFIG_TARGET_zx279131_generic_DEVICE_ruijie_t60g=y
make defconfig

# 3. 下载源码并多线程编译（固件输出至 bin/targets/zte/zx279133/）
make download -j$(nproc)
make -j$(nproc)
```

> **SR7420 特别提示**：仓库不包含 `sr7420-uboot.bin` 与 `sr7420-header.bin`，生成 `sysupgrade.bin` 须按 [`docs/flashing/sr7420.md`](docs/flashing/sr7420.md) 校验 SHA256 后传入 `SR7420_UBOOT_BIN=... SR7420_HEADER_BIN=... make -j$(nproc)`。

---

## 模块化文档中心

详细技术规范与教程已按用途分类归档至 [`docs/`](docs/README.md) 目录，全部核心文档均提供中英文版本：

| 目录分类 | 中文专题文档 | English Guides | 核心内容覆盖 |
| :--- | :--- | :--- | :--- |
| **`docs/architecture/`** | [三层加速架构与 `ZFP V4.0` 微码规范](docs/architecture/zfp-v4-acceleration.md) | [Architecture & ZFP V4.0 Spec](docs/architecture/zfp-v4-acceleration.en.md) | L1/L2/L3 无锁管线、四分区精确 PC 地址表、「登记 · 注册 · 销毁」微码闭环、PON/FTTR/Wi-Fi/SQM/TUN/SEC 详解 |
| **`docs/build-and-packages/`** | [标准编译指南](docs/build-and-packages/build-guide.md) · [自研软件包矩阵](docs/build-and-packages/packages-matrix.md) | [Build Guide](docs/build-and-packages/build-guide.en.md) · [Packages Matrix](docs/build-and-packages/packages-matrix.en.md) | 宿主机依赖、双 Target 构建、7 包解耦核心套件及 FTTR / ZMesh / Audit / Prism / FlowProxy / Lumen / IPTV 插件表 |
| **`docs/flashing/`** | [刷机安全红线与 30 款机型刷机总览](docs/flashing/README.md) | [Flashing Redlines & 30-Board Index](docs/flashing/README.en.md) | 3.3V TTL 防变砖五条红线、5 大引导分区方案对比及 19 篇单板 `ttl-flash-*.md` 专篇教程 |
| **`docs/diagnostics/`** | [一键自检、分域排障与 Issue 规范](docs/diagnostics/selftest-and-troubleshooting.md) | [Self-Test, Diagnostics & Issues](docs/diagnostics/selftest-and-troubleshooting.en.md) | `zwrt-ppu-selftest` 9 域详解、各模块专用 CLI 与 DebugFS 节点速查表、隐私脱敏红线 |
| **`docs/development/`** | [新机型适配与 PR 提交标准规范](docs/development/new-device-and-pr-guide.md) | [New Board Porting & PR Guide](docs/development/new-device-and-pr-guide.en.md) | Green/Yellow/Red 三级审核、10 项原厂硬件真值采集清单、两文件通配模板与补丁 `100% 0-offset` 门禁 |

---

## 一键自检与贡献规范

### 1. 提交故障 Issue 前必跑自检

固件内置 `/usr/sbin/zwrt-ppu-selftest` 四分区 9 域硬件自检工具。提交 Issue 时请在设备 SSH 执行以下命令并粘贴文本输出（**公开前请自行脱敏光猫 SN、LOID、PPPoE 账号密码、公网 IP 及真实 MAC 后三段**，详阅 [`docs/diagnostics/selftest-and-troubleshooting.md`](docs/diagnostics/selftest-and-troubleshooting.md)）：

```bash
cat /etc/os-release && uname -a
zwrt-ppu-selftest --all
zwrt-ppu-selftest --all --json
dmesg | grep -Ei 'zx27913|npu|ppu|pon|woe|fnoffload|fttr|warn|bug|oops|panic' | tail -n 80
```

### 2. 提交新机型适配或代码 Pull Request

欢迎社区贡献新机型、驱动修复与功能增强！发起 PR 前请先阅读 **[`docs/development/new-device-and-pr-guide.md`](docs/development/new-device-and-pr-guide.md)**：
- **两文件无冲突接入**：社区新机型直接新增 `.dts` 与 `image/boards/community/<vendor>_<model>.mk`（禁在 `02_network`/`01_leds`/C 驱动写死单板特判，未在真机验证写闪存前必设 `IMAGES :=` 仅生成 `initramfs.itb`）；
- **补丁与微码硬门禁**：内核补丁须 `100% 0-offset / 0-fuzz` 且归口折叠回宿主补丁；触碰 PPU 微码必守 `ZFP` 指令槽 **「登记 → 注册 → 销毁」** 闭环并通过 `zwrt-ppu-selftest --all`（`FAIL=0`）。

---

## 致谢与开源许可

- 基于 [OpenWrt](https://openwrt.org/) 与 [ImmortalWrt](https://github.com/immortalwrt/immortalwrt) 构建，感谢所有真机实测与提交 PR 的社区贡献者。
- 遵循 [GPL-2.0-only](COPYING) 及各软件包对应开源许可证。
