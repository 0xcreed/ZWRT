# ZWRT Flashing Safety Redlines, Partition Schemes & 30-Board Flashing Index

🌐 **Language / 语言**：[简体中文](README.md) | **English** · 🏠 [Back to Root README](../../README.en.md) · 📚 [Docs Hub](../README.en.md)

This directory contains the **UART-TTL flashing safety redlines, five bootloader/partition schemes, and per-board flashing guides** for all **30 active git-tracked boards** in ZWRT.

> [!WARNING]
> **Five Mandatory Flashing Safety Redlines**
> 1. **3.3V UART-TTL Only — NEVER Connect `VCC`**: Connect **only `TX`, `RX`, and `GND`** using a `3.3V` USB-TTL adapter. Never apply 5V logic levels or wire `VCC`, which can permanently damage SoC UART pads.
> 2. **Universal Serial Settings**: **`115200` baud, `8N1`** (8 data bits, no parity, 1 stop bit), hardware and software flow control **disabled (`None`)**.
> 3. **Never Erase Read-Only Factory & Calibration Partitions**: `boot` / `u-boot` / `bootloader`, `others`, `parameter tags` / `tags`, `GN25L95_datas`, `wlan` / `wlan_ext` / `wifi`, `usercfg`, `middle` / `middleware`, and `bbt_reserved` hold unique optical BOSA LUTs, WLAN EEPROM caldata, and boot signatures. **Never copy `mtdparts` or raw `nand erase` offsets across different models or carrier variants.**
> 4. **Boot RAM `initramfs.itb` & Back Up Everything First**: Always TFTP-boot `*-initramfs.itb` into RAM first (**without running `saveenv`**), inspect `cat /proc/mtd`, and transfer full `dd` backups of every read-only/calibration MTD partition to your PC.
> 5. **Update U-Boot `env` Only AFTER `sysupgrade -n` Completes**: On `nand-ubi` boards requiring custom `mtdparts` / `bootcmd`, flash `squashfs-sysupgrade.bin` from RAM `initramfs` first, then interrupt the subsequent reboot into U-Boot to set and `saveenv` the new boot command.

---

## 1. Five Bootloader & Flash Partition Schemes Compared

| Scheme | Representative Boards | U-Boot `env` Edit? | Mechanism & Upgrade Workflow |
| :--- | :--- | :--- | :--- |
| **1. Vendor Dual-Slot**<br>*(`vendor-dualslot`)* | `SR1010`, `SR7420` | **Zero edits** | Retains vendor A/B slots + `Plugin/.owrt` shared overlay. `SR1010` swaps cleanly with stock; `SR7420` flashes Slot B from stock Slot A via `/bin/fw_flashing -f` with T1 trial + `bootfail` rollback |
| **2. Stock `zxboot-ubi`** | `SG350H`, `HX5-9saLite`, `SK-D840N`, `SK-D841N`, `SK-D847N` (plus RAM-gated `DCMG150`, `FXM6000`, `SG659HZ`) | **Zero edits** | Stock `zxboot` boots a `0x99999999`-wrapped pure-FIT `kernel1` slot (matching `#conf@<ZXICVID>`), paired with a concatenated shared dynamic UBI |
| **3. Standard `nand-ubi`** | `SR1010 Max`, `F7005MV3/TV3`, `F7015MV3/TV3/UV3b`, `F7615MV3/MV30/UV3b`, `G7615AV5`, `G7615V2`, `G7715V5`, `SK-D849N CU`, `HX5-FM1Pro` | **Requires `bootcmd`/`mtdparts` switch**<br>*(except SR1010 Max)* | Preserves leading factory calibration partitions and trailing `bbt_reserved` read-only; merges remaining flash into raw FIT `kernel` + large shared `linux,ubi` (no stock fallback slot; keep backups) |
| **4. Syzygy Dual-UBI**<br>*(`prod-single-104`)* | `G7615` (V1), `G7615A` | Requires modern **Syzygy U-Boot** | Canonical `ZX279132` quad-core layout: `13M` RO factory guard + `12M` 64-bit FIT `kernel` + `1M` RO `bootmeta` + `104M` single-volume `rootfs` UBI + `125M` `rootfs_data` UBIFS (`platform.sh` blocks direct flash if `mtd0` still runs stock U-Boot 2016.01) |
| **5. RAM-Boot Only**<br>*(`IMAGES :=`)* | `DCMG150`, `FXM6000`, `SG651H`, `SG659HZ`, `G100S-17N3`, `G7611V2`, `Ruijie T60G` | **No flash write** | Emits `*-initramfs.itb` only for non-destructive TFTP RAM testing until persistent flash/rollback and `zwrt-ppu-selftest` validation close |

---

## 2. Complete 30-Board Flashing Reference Matrix

> Status Legend: `🟢 Verified` (persistent flash + core datapath verified on hardware) · `🟡 Partial HW` (core/flash verified, specific subsystem pending) · `🔵 Testing` (`sysupgrade.bin` enabled from verified OEM layout, seeking broader device reports) · `🧪 RAM-Boot` (`IMAGES :=`, `initramfs.itb` only)

### 2.1 Ethernet & Wi-Fi 7 Routers (3 Profiles, `zte/zx279133`)

| Device Model | Target Profile | Status | Flash / Boot Scheme | Default Build Artifacts | Guide |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ZTE ZXSLC SR1010** | `zte_zxslc-sr1010` | 🟢 Verified | Vendor dual-slot (`41M×2` + `Plugin/.owrt`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-sr1010.md](ttl-flash-sr1010.md) |
| **ZTE ZXSLC SR1010 Max** | `zte_zxslc-sr1010-max` | 🟢 Verified | Merged single-slot (`16M kernel + 106M ubi`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-sr1010.md](ttl-flash-sr1010.md) |
| **ZTE ZXSLC SR7420** *(BE7200 MAX)* | `zte_zxslc-sr7420` | 🟡 Partial HW | Vendor dual-slot (`80M×2` + `Plugin/.owrt`, Slot A stock fallback) | `sysupgrade.bin` when external uboot/header blobs supplied | [ttl-flash-sr7420.md](ttl-flash-sr7420.md) · [Overview](sr7420.md) |

### 2.2 Non-Wi-Fi 10G PON Wired ONUs (10 Profiles, `zte/zx279133`)

| Device Model | Target Profile | Status | Flash / Boot Scheme | Default Build Artifacts | Guide |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **STAR SG350H** *(SG351 / SG350 v1.1)* | `star_sg350h` | 🟢 Verified | `zxboot-ubi` zero-env (`32M + 211M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-sg350h.md](ttl-flash-sg350h.md) |
| **CMDC HX5-9saLite** *(OEM F627 V6.0)* | `cmdc_hx5-9salite` | 🟢 Verified | `zxboot-ubi` zero-env (`32M + 211M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-hx5-9salite.md](ttl-flash-hx5-9salite.md) |
| **Skyworth SK-D840N** *(CMCC `vid=5`)* | `skyworth_sk-d840n` | 🟢 Verified | `zxboot-ubi` zero-env (`32M + 196M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-sk-d840n.md](ttl-flash-sk-d840n.md) |
| **Skyworth SK-D841N** *(CMCC w/ POTS)* | `skyworth_sk-d841n` | 🔵 Testing | `zxboot-ubi` zero-env (`32M @0x200000 + 196M UBI`) | `sysupgrade.bin` + `initramfs.itb` | Sister flow: [ttl-flash-sk-d840n.md](ttl-flash-sk-d840n.md) (note active slot offset) |
| **ZTE ZXHN F7005MV3** *(CMCC)* | `zte_f7005mv3` | 🟢 Verified | `nand-ubi` env-switch (`16M + 233M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-f7005mv3.md](ttl-flash-f7005mv3.md) |
| **ZTE ZXHN F7005TV3** *(CT `vid=4`)* | `zte_f7005tv3` | 🟢 Verified | `nand-ubi` env-switch (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-f7005tv3.md](ttl-flash-f7005tv3.md) |
| **ZTE ZXHN F7015MV3** *(CMCC `vid=2`)* | `zte_f7015mv3` | 🔵 Testing | `nand-ubi` env-switch (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb` | Sister flow: [ttl-flash-f7015uv3b.md](ttl-flash-f7015uv3b.md) (verify `/proc/mtd` first) |
| **ZTE ZXHN F7015TV3** *(CT `vid=1`)* | `zte_f7015tv3` | 🟡 Partial HW | `nand-ubi` env-switch (`16M @0x900000 + 230M UBI`, 4M RO `parameter tags`) | `sysupgrade.bin` + `initramfs.itb` | Standard `nand-ubi` flow (**verify `0x900000` kernel offset & back up first**) |
| **ZTE ZXHN F7015UV3b** *(CU `vid=80`)* | `zte_f7015uv3b` | 🔵 Testing | `nand-ubi` env-switch (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-f7015uv3b.md](ttl-flash-f7015uv3b.md) |
| **STAR SG651H** *(Star-Net)* | `star_sg651h` | 🧪 RAM-Boot | TFTP RAM boot (all MTD partitions kept RO) | `initramfs.itb` only (`IMAGES :=`) | Section 3 generic TFTP RAM boot |

### 2.3 Wi-Fi 6 / Wi-Fi 7 PON & FTTR Gateways (16 Profiles, `ZX279133` & `ZX279132`)

| Device Model | Target Profile | Status | Flash / Boot Scheme | Default Build Artifacts | Guide |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ZTE ZXHN G7615AV5** *(FTTR `vid=104`)* | `zte_g7615av5` | 🟢 Verified | `nand-ubi` env-switch (`16M @0x1700000 + 217M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-g7615av5.md](ttl-flash-g7615av5.md) |
| **ZTE ZXHN F7615MV3** *(CMCC `vid=29`)* | `zte_f7615mv3` | 🟢 Verified | `nand-ubi` env-switch (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-f7615mv3.md](ttl-flash-f7615mv3.md) |
| **Skyworth SK-D847N** *(CMCC `vid=2`)* | `skyworth_sk-d847n` | 🟢 Verified | `zxboot-ubi` zero-env (`32M + 196M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-sk-d847n.md](ttl-flash-sk-d847n.md) |
| **ZTE ZXHN G7615A** *(`ZX279132` dual-BoB `vid=139`)* | `zte_g7615a` | 🟢 Verified | Syzygy `prod-single-104` (`12M + 104M + 125M`) | `sysupgrade.bin` + `initramfs.itb` | Syzygy flow: [ttl-flash-g7615.md](ttl-flash-g7615.md) |
| **ZTE ZXHN F7615MV30** *(CMCC `vid=83`)* | `zte_f7615mv30` | 🟡 Partial HW | `nand-ubi` env-switch (`16M @0x1700000 + 217M UBI`) | `sysupgrade.bin` + `initramfs.itb` | Sister flow: [ttl-flash-f7615mv3.md](ttl-flash-f7615mv3.md) (no trailing BBT partition) |
| **ZTE ZXHN G7715V5** *(CMCC Wi-Fi 7 FTTR)* | `zte_g7715v5` | 🟡 Partial HW | `nand-ubi` env-switch (`16M @0x1700000 + 217M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-g7715v5.md](ttl-flash-g7715v5.md) |
| **ZTE ZXHN HX5-FM1Pro** *(`ZX279132` CMCC `vid=155`)* | `zte_hx5_fm1pro` | 🟡 Partial HW | 64-bit FIT `conf@132SG` (`40M @0x1700000 + 192M UBI`) | `sysupgrade.bin` + `initramfs.itb` | BootWeb / compatible bootloader (`fit-64bit`) |
| **ZTE ZXHN G7615** *(`ZX279132` CU/CT/CMCC)* | `zte_g7615` | 🔵 Testing | Syzygy `prod-single-104` (`12M + 104M + 125M`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-g7615.md](ttl-flash-g7615.md) |
| **ZTE ZXHN G7615V2** *(CU FTTR `vid=77`)* | `zte_g7615v2` | 🔵 Testing | `nand-ubi` env-switch (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-g7615v2.md](ttl-flash-g7615v2.md) |
| **ZTE ZXHN F7615UV3b** *(CU FTTR `vid=63`)* | `zte_f7615uv3b` | 🔵 Testing | `nand-ubi` env-switch (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-f7615uv3b.md](ttl-flash-f7615uv3b.md) |
| **Skyworth SK-D849N CU** *(CU `vid=2`)* | `skyworth_sk-d849n-cu` | 🔵 Testing | `nand-ubi` env-switch (`22M @0x200000 + 224M UBI`) | `sysupgrade.bin` + `initramfs.itb` | [ttl-flash-sk-d849n-cu.md](ttl-flash-sk-d849n-cu.md) |
| **CMDC DCMG150** *(Parallel NAND FTTR)* | `cmdc_dcmg150` | 🧪 RAM-Boot | `zxboot-ubi` staged (RAM-boot gated) | `initramfs.itb` only (`IMAGES :=`) | [ttl-flash-dcmg150.md](ttl-flash-dcmg150.md) |
| **CMCC FXM6000** *(Parallel NAND FTTR)* | `cmcc_fxm6000` | 🧪 RAM-Boot | `zxboot-ubi` staged (RAM-boot gated) | `initramfs.itb` only (`IMAGES :=`) | [ttl-flash-fxm6000.md](ttl-flash-fxm6000.md) |
| **ZTE ZXHN G7611V2** *(4×1G + FTTR `vid=81`)* | `zte_g7611v2` | 🧪 RAM-Boot | TFTP RAM boot (all OEM partitions RO) | `initramfs.itb` only (`IMAGES :=`) | Section 3 generic TFTP RAM boot |
| **STAR SG659HZ** *(CU Wi-Fi 6)* | `star_sg659hz` | 🧪 RAM-Boot | `zxboot-ubi` 6M LZMA staged (RAM-boot gated) | `initramfs.itb` only (`IMAGES :=`) | Section 3 generic TFTP RAM boot |
| **ZTE ZXEN G100S/G100P-17N3** *(512M NAND Wi-Fi 7)* | `zte_g100s-17n3` | 🧪 RAM-Boot | `16M @0x1c00000 + 464M UBI` staged (RAM-boot gated) | `initramfs.itb` only (`IMAGES :=`) | Section 3 generic TFTP RAM boot |

### 2.4 `ZX279131` Standalone Non-NPU PON ONUs (1 Profile, `zx279131/generic`)

| Device Model | Target Profile | Status | Flash / Boot Scheme | Default Build Artifacts | Guide |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Ruijie T60G** *(`ZX279131`)* | `ruijie_t60g` | 🧪 RAM-Boot | 64-bit FIT `config-1` TFTP RAM boot (read-only Denali NAND) | `initramfs.itb` only (`IMAGES :=`) | Section 3 generic TFTP RAM boot |

---

## 3. Generic UART-TTL + TFTP RAM-Boot Quickstart

1. **Tools & Host Firewall**:
   - `3.3V` USB-TTL adapter (`TX`/`RX`/`GND` only) + Ethernet cable directly to a LAN port;
   - Serial terminal (`115200 8N1`, flow control `None`) and TFTP server (**Tftpd64** on Windows or `dnsmasq --enable-tftp` on Linux/macOS) with **UDP port 69 allowed** through the host firewall.
2. **One-Shot Non-Destructive RAM Boot**:
   - Configure host NIC static IP `192.168.1.100/24` (device U-Boot defaults to `192.168.1.1`);
   - At the U-Boot prompt, boot `initramfs.itb` without touching `saveenv` (append `#conf@132SG` on `ZX279132` boards or matching `#conf@...` if required by stock U-Boot):
     ```text
     setenv ipaddr 192.168.1.1
     setenv serverip 192.168.1.100
     tftpboot 0x88000000 <your-board>-initramfs.itb
     bootm 0x88000000
     ```
3. **Default Login & Wi-Fi Credentials**:
   - LuCI Web UI: `http://192.168.1.1` (user `root`, empty password by default);
   - Default Wi-Fi SSIDs: `ZWRT-2G` / `ZWRT-5G` (set an administrator password and WPA encryption immediately after first login).
