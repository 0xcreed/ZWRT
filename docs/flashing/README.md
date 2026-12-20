# ZWRT 刷机安全红线、五大分区方案与 30 款机型刷机总览

🌐 **语言 / Language**：**简体中文** | [English](README.en.md) · 🏠 [返回主 README](../../README.md) · 📚 [文档中心](../README.md)

本目录汇总 ZWRT 全部 **30 款已入库机型** 的 **TTL 串口刷机安全红线、五大分区/引导机制对比及各单板刷机教程**。

> [!WARNING]
> **刷机前必读五条安全红线**
> 1. **严禁使用 5V 电平与严禁接 `VCC`**：必须使用 **`3.3V` USB-TTL**，仅连接 **`TX` / `RX` / `GND` 三根线**，防止烧毁 SoC UART 引脚或倒灌主板。
> 2. **串口参数全机型统一**：波特率 **`115200`**、数据位 `8`、停止位 `1`、无校验（**`8N1`**）、硬件与软件流控全部关闭（`None`）。
> 3. **严禁擦写原厂只读与校准分区**：包括 `boot` / `u-boot` / `bootloader`、`others`、`parameter tags` / `tags`、`GN25L95_datas`、`wlan` / `wlan_ext` / `wifi`、`usercfg`、`middle` / `middleware`、`bbt_reserved` 等。不同机型/运营商版本分区偏移存在差异，**严禁跨机型套用 `mtdparts` 或裸 `nand erase`**。
> 4. **先内存引导备份，后落盘刷写**：首次上机请先通过 U-Boot `tftpboot` 启动内存版 `*-initramfs.itb`（**不执行 `saveenv`**），在 Linux 下执行 `cat /proc/mtd` 核对并将全部只读校准分区完整备份回电脑。
> 5. **需改 U-Boot 环境变量的 `nand-ubi` 机型，一律在刷完 `sysupgrade.bin` 触发重启后再改 `env`**：避免内存版测试异常时因提前覆盖 `zxboot` 导致无法回原厂系统。

---

## 一、五大引导与闪存分区方案速览

| 方案代号 | 代表机型 | 是否改 U-Boot `env` | 核心机制与升级方式 |
| :--- | :--- | :--- | :--- |
| **1. 原厂双槽方案**<br>*(`vendor-dualslot`)* | `SR1010`、`SR7420` | **免改** | 保留原厂 A/B 双固件槽 + `Plugin/.owrt` 共享 overlay；`SR1010` 支持原厂直刷互切，`SR7420` 由原厂 A 槽 `fw_flashing -f` 首刷 B 槽并带 T1 trial + `bootfail` 回退 |
| **2. 原厂 `zxboot-ubi`** | `SG350H`、`HX5-9saLite`、`SK-D840N`、`SK-D841N`、`SK-D847N`（及测试版 `DCMG150`、`FXM6000`、`SG659HZ`） | **免改** | 复用原厂 `zxboot` 识别 `0x99999999` 包装的 `kernel1` 纯 FIT 槽（按 `ZXICVID` 匹配 `#conf@...`），其余可写区拼接为共享动态 UBI |
| **3. 标准 `nand-ubi`** | `SR1010 Max`、`F7005MV3/TV3`、`F7015MV3/TV3/UV3b`、`F7615MV3/MV30/UV3b`、`G7615AV5`、`G7615V2`、`G7715V5`、`SK-D849N CU`、`HX5-FM1Pro` | **需改 `bootcmd`/`mtdparts`**<br>*(SR1010 Max 免改)* | 前部原厂校准区与尾部 `bbt_reserved` 只读保留，划分裸 FIT `kernel` + 大容量共享动态 `linux,ubi`（无原厂双系统后路，需留好备份） |
| **4. Syzygy 双 UBI**<br>*(`prod-single-104`)* | `G7615`（V1）、`G7615A` | 需现代 **Syzygy U-Boot** | 面向 `ZX279132` 四核平台：`13M` RO 保护区 + `12M` 64-bit FIT `kernel` + `1M` RO `bootmeta` + `104M` 单卷 `rootfs` UBI + `125M` 独立 `rootfs_data` UBIFS（`platform.sh` 自动拦截未刷 Syzygy 的原厂 2016.01 U-Boot 防软砖） |
| **5. 仅内存引导测试**<br>*(`IMAGES :=`)* | `DCMG150`、`FXM6000`、`SG651H`、`SG659HZ`、`G100S-17N3`、`G7611V2`、`Ruijie T60G` | **不写闪存** | 默认仅产出 `*-initramfs.itb` 供 U-Boot TFTP 内存引导与硬件联调，重启即回原厂，待持久化与回退验证闭环后放开 `sysupgrade.bin` |

---

## 二、全量 30 款已入库机型刷机索引总表

> 状态图例：`🟢 正式实测`（持久化与核心业务已验） · `🟡 部分实测`（核心已通，个别子项待测/待修） · `🔵 待真机反馈`（已出直刷包，征集更多实测） · `🧪 仅内存版`（`IMAGES :=`，仅产出 `initramfs.itb`）

### 1. 以太网与 Wi-Fi 7 路由器（3 款，`zte/zx279133`）

| 机型名称 | Target Profile | 状态 | 分区 / 引导方案 | 默认固件产物 | 刷机与单板专篇 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ZTE ZXSLC SR1010** | `zte_zxslc-sr1010` | 🟢 正式实测 | 原厂双槽 (`41M×2` + `Plugin/.owrt`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-sr1010.md](ttl-flash-sr1010.md) |
| **ZTE ZXSLC SR1010 Max** | `zte_zxslc-sr1010-max` | 🟢 正式实测 | 合并单槽 (`16M kernel + 106M ubi`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-sr1010.md](ttl-flash-sr1010.md) |
| **ZTE ZXSLC SR7420** *(问天 BE7200 MAX)* | `zte_zxslc-sr7420` | 🟡 部分实测 | 原厂双槽 (`80M×2` + `Plugin/.owrt`，A 槽原厂回退) | 需传入外部 uboot/header 出 `sysupgrade.bin` | [ttl-flash-sr7420.md](ttl-flash-sr7420.md) · [机型详解](sr7420.md) |

### 2. 无 Wi-Fi 10G PON 纯有线光猫（10 款，`zte/zx279133`）

| 机型名称 | Target Profile | 状态 | 分区 / 引导方案 | 默认固件产物 | 刷机与单板专篇 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **STAR SG350H** *(兼容 SG351 / SG350 v1.1)* | `star_sg350h` | 🟢 正式实测 | `zxboot-ubi` 免改 env (`32M + 211M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-sg350h.md](ttl-flash-sg350h.md) |
| **CMDC HX5-9saLite** *(OEM F627 V6.0)* | `cmdc_hx5-9salite` | 🟢 正式实测 | `zxboot-ubi` 免改 env (`32M + 211M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-hx5-9salite.md](ttl-flash-hx5-9salite.md) |
| **Skyworth SK-D840N** *(移动 `vid=5`)* | `skyworth_sk-d840n` | 🟢 正式实测 | `zxboot-ubi` 免改 env (`32M + 196M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-sk-d840n.md](ttl-flash-sk-d840n.md) |
| **Skyworth SK-D841N** *(移动带 POTS 版)* | `skyworth_sk-d841n` | 🔵 待真机反馈 | `zxboot-ubi` 免改 env (`32M @0x200000 + 196M UBI`) | `sysupgrade.bin` + `initramfs.itb` | 同系参考 [ttl-flash-sk-d840n.md](ttl-flash-sk-d840n.md)（注意物理槽偏移） |
| **ZTE ZXHN F7005MV3** *(移动)* | `zte_f7005mv3` | 🟢 正式实测 | `nand-ubi` 需改 env (`16M + 233M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-f7005mv3.md](ttl-flash-f7005mv3.md) |
| **ZTE ZXHN F7005TV3** *(电信 `vid=4`)* | `zte_f7005tv3` | 🟢 正式实测 | `nand-ubi` 需改 env (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-f7005tv3.md](ttl-flash-f7005tv3.md) |
| **ZTE ZXHN F7015MV3** *(移动 `vid=2`)* | `zte_f7015mv3` | 🔵 待真机反馈 | `nand-ubi` 需改 env (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb` | 同系参考 [ttl-flash-f7015uv3b.md](ttl-flash-f7015uv3b.md)（先核对 `/proc/mtd`） |
| **ZTE ZXHN F7015TV3** *(电信 `vid=1`)* | `zte_f7015tv3` | 🟡 部分实测 | `nand-ubi` 需改 env (`16M @0x900000 + 230M UBI`，保留 4M `parameter tags`) | `sysupgrade.bin` + `initramfs.itb` | 通用 `nand-ubi` 流程（**务必按 `0x900000` 核对分区并备份原厂**） |
| **ZTE ZXHN F7015UV3b** *(联通 `vid=80`)* | `zte_f7015uv3b` | 🔵 待真机反馈 | `nand-ubi` 需改 env (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-f7015uv3b.md](ttl-flash-f7015uv3b.md) |
| **STAR SG651H** *(星网锐捷)* | `star_sg651h` | 🧪 仅内存版 | TFTP 内存引导（全 MTD 只读保护） | 仅 `initramfs.itb` (`IMAGES :=`) | 下方第三节通用 TFTP 内存引导流程 |

### 3. Wi-Fi 6 / Wi-Fi 7 光猫与 FTTR 主网关（16 款，`zte/zx279133` 含 `ZX279132`）

| 机型名称 | Target Profile | 状态 | 分区 / 引导方案 | 默认固件产物 | 刷机与单板专篇 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ZTE ZXHN G7615AV5** *(FTTR 主网关 `vid=104`)* | `zte_g7615av5` | 🟢 正式实测 | `nand-ubi` 需改 env (`16M @0x1700000 + 217M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-g7615av5.md](ttl-flash-g7615av5.md) |
| **ZTE ZXHN F7615MV3** *(移动 `vid=29`)* | `zte_f7615mv3` | 🟢 正式实测 | `nand-ubi` 需改 env (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-f7615mv3.md](ttl-flash-f7615mv3.md) |
| **Skyworth SK-D847N** *(移动 `vid=2`)* | `skyworth_sk-d847n` | 🟢 正式实测 | `zxboot-ubi` 免改 env (`32M + 196M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-sk-d847n.md](ttl-flash-sk-d847n.md) |
| **ZTE ZXHN G7615A** *(`ZX279132` 双 BoB `vid=139`)* | `zte_g7615a` | 🟢 正式实测 | Syzygy `prod-single-104` (`12M + 104M + 125M`) | `sysupgrade.bin` + `initramfs.itb` | 同系 Syzygy 流程参考 [ttl-flash-g7615.md](ttl-flash-g7615.md) |
| **ZTE ZXHN F7615MV30** *(移动 `vid=83`)* | `zte_f7615mv30` | 🟡 部分实测 | `nand-ubi` 需改 env (`16M @0x1700000 + 217M UBI`) | `sysupgrade.bin` + `initramfs.itb` | 同系参考 [ttl-flash-f7615mv3.md](ttl-flash-f7615mv3.md)（无尾部 BBT 分区） |
| **ZTE ZXHN G7715V5** *(移动 Wi-Fi 7 FTTR)* | `zte_g7715v5` | 🟡 部分实测 | `nand-ubi` 需改 env (`16M @0x1700000 + 217M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-g7715v5.md](ttl-flash-g7715v5.md) |
| **ZTE ZXHN HX5-FM1Pro** *(`ZX279132` 移动 `vid=155`)* | `zte_hx5_fm1pro` | 🟡 部分实测 | 64-bit FIT `conf@132SG` (`40M @0x1700000 + 192M UBI`) | `sysupgrade.bin` + `initramfs.itb` | BootWeb / 兼容引导器启动（`fit-64bit`） |
| **ZTE ZXHN G7615** *(`ZX279132` CU/CT/CMCC)* | `zte_g7615` | 🔵 待真机反馈 | Syzygy `prod-single-104` (`12M + 104M + 125M`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-g7615.md](ttl-flash-g7615.md) |
| **ZTE ZXHN G7615V2** *(联通 FTTR `vid=77`)* | `zte_g7615v2` | 🔵 待真机反馈 | `nand-ubi` 需改 env (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-g7615v2.md](ttl-flash-g7615v2.md) |
| **ZTE ZXHN F7615UV3b** *(联通 FTTR `vid=63`)* | `zte_f7615uv3b` | 🔵 待真机反馈 | `nand-ubi` 需改 env (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-f7615uv3b.md](ttl-flash-f7615uv3b.md) |
| **Skyworth SK-D849N CU** *(联通 `vid=2`)* | `skyworth_sk-d849n-cu` | 🔵 待真机反馈 | `nand-ubi` 需改 env (`22M @0x200000 + 224M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-sk-d849n-cu.md](ttl-flash-sk-d849n-cu.md) |
| **CMDC DCMG150** *(并行 NAND + FTTR)* | `cmdc_dcmg150` | 🧪 仅内存版 | `zxboot-ubi` 预置（当前默认仅 RAM 引导） | 仅 `initramfs.itb` (`IMAGES :=`) | [ttl-flash-dcmg150.md](ttl-flash-dcmg150.md) |
| **CMCC FXM6000** *(移动繁星并行 NAND FTTR)* | `cmcc_fxm6000` | 🧪 仅内存版 | `zxboot-ubi` 预置（当前默认仅 RAM 引导） | 仅 `initramfs.itb` (`IMAGES :=`) | [ttl-flash-fxm6000.md](ttl-flash-fxm6000.md) |
| **ZTE ZXHN G7611V2** *(4×1G + 内部 FTTR `vid=81`)* | `zte_g7611v2` | 🧪 仅内存版 | TFTP 内存引导（全原厂分区只读） | 仅 `initramfs.itb` (`IMAGES :=`) | 下方第三节通用 TFTP 内存引导流程 |
| **STAR SG659HZ** *(联通 Wi-Fi 6)* | `star_sg659hz` | 🧪 仅内存版 | `zxboot-ubi` 6M LZMA 预置（当前仅 RAM 引导） | 仅 `initramfs.itb` (`IMAGES :=`) | 下方第三节通用 TFTP 内存引导流程 |
| **ZTE ZXEN G100S/G100P-17N3** *(512M NAND Wi-Fi 7)* | `zte_g100s-17n3` | 🧪 仅内存版 | `16M @0x1c00000 + 464M UBI` 预置（当前仅 RAM 引导） | 仅 `initramfs.itb` (`IMAGES :=`) | 下方第三节通用 TFTP 内存引导流程 |

### 4. `ZX279131` 独立无 NPU 架构光猫（1 款，`zx279131/generic`）

| 机型名称 | Target Profile | 状态 | 分区 / 引导方案 | 默认固件产物 | 刷机与单板专篇 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Ruijie T60G** *(星网锐捷 `ZX279131`)* | `ruijie_t60g` | 🧪 仅内存版 | 64-bit FIT `config-1` TFTP 内存引导（只读 Denali NAND） | 仅 `initramfs.itb` (`IMAGES :=`) | 下方第三节通用 TFTP 内存引导流程 |

---

## 三、通用 TTL + TFTP 准备与内存引导参考

1. **硬件与软件准备**：
   - `3.3V` USB-TTL 模块（CH340 / CP2102 / FT232 等）+ 网线直连电脑与设备 LAN 口；
   - 串口软件（PuTTY / MobaXterm / minicom / `screen`）与 TFTP 服务端（Windows 推荐 **Tftpd64**；macOS / Linux 可用 `dnsmasq --enable-tftp`），**务必在防火墙放行 UDP 69 端口**。
2. **默认直连 IP 与单次内存引导**：
   - 电脑静态 IP：`192.168.1.100/24`；U-Boot 默认 `ipaddr`：`192.168.1.1`；
   - 在 U-Boot 命令行执行（请将文件名与 `#config-1` / `#conf@132SG` / `#conf@133` 替换为本机实际 FIT 配置名，**切勿执行 `saveenv`**）：
     ```text
     setenv ipaddr 192.168.1.1
     setenv serverip 192.168.1.100
     tftpboot 0x88000000 <your-board>-initramfs.itb
     bootm 0x88000000
     ```
3. **进入 ZWRT 后的默认管理信息**：
   - Web 管理地址：`http://192.168.1.1`（用户名 `root`，默认无密码）；
   - 默认无线 SSID：`ZWRT-2G` / `ZWRT-5G`（首次登录后请及时在 LuCI 设置管理员密码与 WPA 无线密钥）。
