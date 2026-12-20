<img src="https://avatars.githubusercontent.com/u/53193414?s=200&v=4" alt="ImmortalWrt logo" width="128" height="128" align="right">

# ZWRT — Open-Source ImmortalWrt for ZTE Routers & 10G PON Gateways

<kbd>ImmortalWrt 25.12</kbd> · <kbd>Linux 7.3.9</kbd> · <kbd>ZFP V4.0 Fast-Path</kbd> · <kbd>30 Active Boards</kbd> · <kbd>100% Open-Source · GPL-2.0-only</kbd>

🌐 **Language / 语言**：[简体中文](README.md) | **English**  
🧭 **Quick Jump**：[Key Highlights](#key-highlights) · [Supported Devices (30)](#supported-devices--hardware-status) · [3-Step Quick Build](#3-step-quick-build) · [Documentation Hub](#documentation-hub) · [Self-Test & Contributing](#self-test--contributing)

ZWRT (`next` mainline) is a unified open-source firmware project built atop [ImmortalWrt](https://github.com/immortalwrt/immortalwrt) `openwrt-25.12` and **Linux `7.3.9`** for ZTE **`ZX279133` (dual-core Cortex-A53)** and **`ZX279132` (quad-core Cortex-A53)** NPU-accelerated routers and 10G PON / FTTR optical gateways, plus standalone **`ZX279131`** PON ONUs. ZWRT combines a **100% open-source driver stack (zero closed-source `.ko` blobs)** with wire-speed three-layer hardware acceleration under a standard ImmortalWrt build tree.

---

## Key Highlights

- 🚀 **`ZFP V4.0` 3-Layer Lockless Hardware Offload & Dual-SoC Parity**: Unifies `nf_flow_table` (4-shard symmetric 5-tuple ordered workqueues) → `fnoffload.ko` (10Gbps PON OMCI VLAN hardware translation & RCU-safe neighbor/IPv6-PD eviction) → `npu.ko` (four-zone PPU microcode `Register → Arm → Scrub` lifecycle), delivering microcode parity across `ZX279133` & `ZX279132`, reclaiming **`+32 MiB` system RAM** on every board after decommissioning `32 MiB se-ddr` (retaining `16 MiB se-hash`), and adding Ethernet **TC flower hardware flow offload** for `ZX279131`.
- 📶 **100% Open-Source Wi-Fi 6 / Wi-Fi 7 + 0-CPU WOE Wireless Offload**: Retires out-of-tree closed-source `mtwifi` completely in favor of upstream `mac80211/mt76` (`MT7916` 0-CPU WOE & `MT7993` Wi-Fi 7) and `ath12k` (`SR7420` dual `QCN6224` single-MAC WSI MLO & `QCN9224` SER online self-healing), paired with read-only `zte-wlan-caldata` factory EEPROM calibration extraction.
- 🌐 **Native 10G PON, FTTR Downlink mini-OLT & Hardware L2 Bridge**: Declarative PON SerDes HAL (XG-PON / GPON / 10G-EPON), standalone multi-BOSA & dual-BoB optical calibrator (`zte-pon-calibrate`), STP-guarded `zfp-l2b` pure-L2 hardware optical bridging, and native 64-bit `ZX279201 + UX3326` downlink FTTR mini-OLT (`zte-fttrd` + `luci-app-zte-fttr`).
- ⚡ **Zero-`sk_buff` XDP Direct-TUN & BTTL SEC Hardware Crypto**: `kmod-npu-tun` delivers 64-frame batched XDP direct-TUN and memoized flow coalescing (paired with the `zfp-tun` dual-stack Fake-IP hardware bit-trie on `ZX279133`), inline `zfp-tnl` `4in6 / DS-Lite / PPPoE+4in6 / NAT66` encapsulation, and `64B` cacheline-safe BTTL SEC `Half-ZC` crypto (AES-GCM / SM4 / SHA / kTLS / IPsec ESP GRO).
- 🎯 **NPU Smart SQM v5 & Zero-Polling L7 Behavior Audit**: Features 1000-slot PPU SRAM hardware DPI, `2,028`-bucket `PLCR-4K` `O(1)` shared policers, `ZOAF v2` signatures, and C11 `sqm-npu-autorate` (`experimental_sqm=0` wire-speed flat Q0 by default), plus optional static-key zero-overhead L7 audit (`zte-audit` for post-quantum TLS SNI, HTTP Host, and QUIC v1/v2).
- 🧩 **Standard Build Workflow, 2-File Drop-In Porting & Rich Ecosystem**: Builds directly via standard `make menuconfig` (zero custom build wrappers); community boards drop in cleanly with just `.dts + .mk`. Ships with a decoupled 7-package native ELF suite, 1-command 9-domain verifier `zwrt-ppu-selftest`, and optional **ZMesh / prplMesh**, **Prism**, **FlowProxy**, **Lumen**, and **ZTE IPTV** suites.

> 📖 Deep-dive architecture specs, exact `ZFP V4.0` 4-zone PC maps, and full package reference: see [`docs/architecture/zfp-v4-acceleration.en.md`](docs/architecture/zfp-v4-acceleration.en.md) and [`docs/build-and-packages/packages-matrix.en.md`](docs/build-and-packages/packages-matrix.en.md).

---

## Supported Devices & Hardware Status

ZWRT currently maintains **30 active git-tracked board profiles** (**29** under `target/linux/zte` + **1** under `target/linux/zx279131`), classified strictly into four real-world verification & build-output tiers:

> **Status Tiers & Global Hardware Notes**
> - `🟢 Verified` (**11 boards**): Persistent flash `sysupgrade`, cold power-cycle boot, and core datapaths (Ethernet / PON or DSA / Wi-Fi) verified on real hardware; emits `sysupgrade.bin` + `initramfs.itb`.
> - `🟡 Partial HW` (**5 boards**): Persistent flash or primary hardware verified on real devices, with specific sub-features pending testing or fixes (explicitly noted inline).
> - `🔵 Testing` (**7 boards**): Emits `sysupgrade.bin` + `initramfs.itb` from verified OEM partition/hardware schemas; welcoming community hardware test reports.
> - `🧪 RAM-Boot` (**7 boards**): Profile sets `IMAGES :=` — **emits `initramfs.itb` ONLY by default** (non-destructive TFTP RAM boot) until persistent flash/rollback & `zwrt-ppu-selftest` verification complete.
> - ⚠️ **Voice & Flashing Note**: Analog **POTS / VoIP (FXS SLIC) ports are unsupported** across all models. Before connecting `3.3V` UART-TTL to flash for the first time, **read the five anti-brick safety redlines in [`docs/flashing/README.en.md`](docs/flashing/README.en.md)**.

### 1. 10G / 2.5G Ethernet & Wi-Fi 7 Routers (3 Profiles · Target: `zte/zx279133`)

| Device Model | Target Profile | SoC / RAM / Flash | Core Network & Wireless Hardware | Real-World Status & Notes | Build Artifacts & Guide |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ZTE ZXSLC SR1010** | `zte_zxslc-sr1010` | ZX279133 (2×A53)<br>512M / 128M SPI-NAND | 5× 2.5G (`RTL8372N` DSA: 1 WAN + 4 LAN) + USB | `🟢 Verified`<br>Retains stock dual slots (`41M×2`) + `Plugin/.owrt`; reversible with stock | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-sr1010.md) |
| **ZTE ZXSLC SR1010 Max** | `zte_zxslc-sr1010-max` | ZX279133 (2×A53)<br>512M / 128M SPI-NAND | 5× 2.5G (`RTL8372N` DSA) + USB | `🟢 Verified`<br>Expanded single-slot layout: `16M kernel + 106M UBI` | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-sr1010.md) |
| **ZTE ZXSLC SR7420**<br>*(BE7200 MAX)* | `zte_zxslc-sr7420` | ZX279133 (2×A53)<br>1G / 256M SPI-NAND | 1× 10G SFP+ + 4× 2.5G (`RTL8372N`) + USB 3.0 + 2× `QCN6224` Wi-Fi 7 (`ath12k` MLO) + RGB MCU | `🟡 Partial HW`<br>Dual-slot rollback, 10G SFP+ & MLO verified; **requires external uboot/header blobs to build `sysupgrade.bin`**; 2.5G peer/client max throughput pending | Conditional `sysupgrade.bin`<br>[Flash](docs/flashing/ttl-flash-sr7420.md) · [Notes](docs/flashing/sr7420.md) |

### 2. Non-Wi-Fi 10G PON Wired ONUs (10 Profiles · Target: `zte/zx279133`)

| Device Model | Target Profile | SoC / RAM / Flash | Optical · Ethernet · USB Hardware | Real-World Status & Notes | Build Artifacts & Guide |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **STAR SG350H**<br>*(SG351 / SG350 v1.1)* | `star_sg350h` | ZX279133 (2×A53)<br>512M / 256M Dual-NAND | 10G XG-PON/10G-EPON (`UX336x`/`GN28L9x`) + 1× 2.5G (`GPY211C`) + 3× 1G + USB | `🟢 Verified`<br>`zxboot-ubi` zero U-Boot env edits (`32M + 211M UBI`) | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-sg350h.md) |
| **CMDC HX5-9saLite**<br>*(OEM F627 V6.0)* | `cmdc_hx5-9salite` | ZX279133 (2×A53)<br>512M / 256M Dual-NAND | 10G XG-PON/10G-EPON (`UX3361`) + 1× 2.5G (`RTL8226/8221B`) + 3× 1G + Dual USB | `🟢 Verified`<br>`zxboot-ubi` zero env edits; multi-SOFT VID FIT | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-hx5-9salite.md) |
| **Skyworth SK-D840N**<br>*(CMCC `vid=5`)* | `skyworth_sk-d840n` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | Adaptive 10G PON + 1× 2.5G (`RTL8226/8221B`) + 3× 1G + Dual USB | `🟢 Verified`<br>`zxboot-ubi` zero env edits (`32M + 196M concat UBI`) | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-sk-d840n.md) |
| **ZTE ZXHN F7005MV3**<br>*(CMCC)* | `zte_f7005mv3` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | 10G XG-PON/10G-EPON (`GN28L96/97`) + 1× 2.5G (`RTL8221B`) + 3× 1G | `🟢 Verified`<br>`nand-ubi` env-switch (`16M kernel + 233M UBI`) | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-f7005mv3.md) |
| **ZTE ZXHN F7005TV3**<br>*(CT `vid=4`)* | `zte_f7005tv3` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | 10G-EPON/XG-PON (`GN28L97`) + 1× 2.5G (`RTL8221B-VB-CG`) + 3× 1G | `🟢 Verified`<br>`nand-ubi` env-switch (`16M @0x1700000 + 216M UBI`, 4M RO `parameter tags`) | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-f7005tv3.md) |
| **ZTE ZXHN F7015TV3**<br>*(CT `vid=1`)* | `zte_f7015tv3` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | 10G XG-PON (`GN28L97`) + 1× 2.5G (`RTL8221B`) + 3× 1G *(No USB; POTS unsupported)* | `🟡 Partial HW`<br>`16M @0x900000 + 230M UBI` (4M RO `parameter tags`); LAN/PON LEDs verified, status LEDs pending | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Index](docs/flashing/README.en.md) |
| **Skyworth SK-D841N**<br>*(CMCC w/ POTS)* | `skyworth_sk-d841n` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | Adaptive 10G PON + 1× 2.5G (`RTL8226/8221B`) + 3× 1G + Dual USB *(POTS unsupported)* | `🔵 Testing`<br>`zxboot-ubi` zero env edits (active slot `@0x200000 + 196M UBI`) | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Index](docs/flashing/README.en.md) |
| **ZTE ZXHN F7015MV3**<br>*(CMCC `vid=2`)* | `zte_f7015mv3` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | Adaptive 10G PON (`GN28L97`) + 1× 2.5G (`RTL8226B`) + 3× 1G + USB 3.0/2.0 | `🔵 Testing`<br>`nand-ubi` env-switch (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Index](docs/flashing/README.en.md) |
| **ZTE ZXHN F7015UV3b**<br>*(CU `vid=80`)* | `zte_f7015uv3b` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | Adaptive 10G PON (`GN28L97`) + 1× 2.5G (`RTL8221B/8226B/ZX279051`) + 3× 1G + Dual USB | `🔵 Testing`<br>`nand-ubi` env-switch (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-f7015uv3b.md) |
| **STAR SG651H**<br>*(Star-Net `0x80008`)* | `star_sg651h` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | 10G XG-PON (`UX3361`) + 1× 2.5G (`YT8821`) + 3× 1G | `🧪 RAM-Boot`<br>All MTD partitions kept read-only pending live FIT/PON verification | **`initramfs.itb` only**<br>[TFTP Boot](docs/flashing/README.en.md) |

### 3. Wi-Fi 6 / Wi-Fi 7 PON & FTTR Master Gateways (16 Profiles · Target: `zte/zx279133`, incl. `ZX279132` 4×A53)

| Device Model | Target Profile | SoC / RAM / Flash | Optical · Ethernet · Wi-Fi / FTTR Hardware | Real-World Status & Notes | Build Artifacts & Guide |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ZTE ZXHN G7615AV5**<br>*(FTTR Master `vid=104`)* | `zte_g7615av5` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | Combo PON (`GN28L95`) + `ZX279201A` 2.5G (`RTL8226B`) + 3× 1G + Dual USB + **MT7916 Wi-Fi 6** (`mt76` WOE) + `zte-fttrd` | `🟢 Verified`<br>1000s HE160 stress (~913 Mbps), 2.5G & XG-PON/GPON/10G-EPON all verified | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-g7615av5.md) |
| **ZTE ZXHN F7615MV3**<br>*(CMCC `vid=29`)* | `zte_f7615mv3` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | Adaptive 10G PON (`GN28L96/97`) + 1× 2.5G (`RTL8221B/8226B`) + 3× 1G + Dual USB + **MT7916 Wi-Fi 6** (`mt76` WOE) | `🟢 Verified`<br>Verified across 128B & 256B OOB SPI-NAND batches, XG-PON O5, Wi-Fi, USB & `selftest 9/9` | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-f7615mv3.md) |
| **Skyworth SK-D847N**<br>*(CMCC `vid=2`)* | `skyworth_sk-d847n` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | Adaptive 10G PON + 1× 2.5G (`RTL8221B-VB-CG`) + 3× 1G + Dual USB + **MT7916 Wi-Fi 6** (`mt76` WOE) | `🟢 Verified`<br>`zxboot-ubi` zero U-Boot env edits (`32M + 196M concat UBI`) | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-sk-d847n.md) |
| **ZTE ZXHN G7615A**<br>*(CMCC/CU `vid=139`)* | `zte_g7615a` | **ZX279132 (4×A53)**<br>512M / 256M SPI-NAND | Dual-BoB (`GN28L95 + GN25L95`) + 1× 2.5G (`RTL8221B`) + 3× 1G + Dual USB + **MT7916 Wi-Fi 6** (`mt76` WOE) | `🟢 Verified`<br>Syzygy `prod-single-104` dual-UBI, Wi-Fi & USB verified (external FPGA FTTR unadapted) | `sysupgrade.bin` + `initramfs.itb`<br>[Syzygy Guide](docs/flashing/ttl-flash-g7615.md) |
| **ZTE ZXHN F7615MV30**<br>*(CMCC `vid=83`)* | `zte_f7615mv30` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | 10G XG-PON (`GN28L97`) + 1× 2.5G (`RTL8221B-VB-CG`) + 3× 1G + Dual USB + **MT7916 Wi-Fi 6** (`mt76` WOE) | `🟡 Partial HW`<br>Persistent cold boot, 2.5G, MT7916 WOE, Dual USB & `selftest 9/9` verified; **live fiber O5 pending** | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Index](docs/flashing/README.en.md) |
| **ZTE ZXHN G7715V5**<br>*(CMCC Wi-Fi 7 FTTR)* | `zte_g7715v5` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | 10G PON (`GN28L97`) + `ZX279201` 2.5G (`RTL8221B`) + 3× 1G + Dual USB + **`QCN9224` Wi-Fi 7** (`ath12k`) + `zte-fttrd` | `🟡 Partial HW`<br>Persistent NAND, XG-PON O5, PPPoE & Dual USB verified; **`QCN9224` Wi-Fi 7 AP & FTTR WIP** | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-g7715v5.md) |
| **ZTE ZXHN HX5-FM1Pro**<br>*(CMCC FTTR `vid=155`)* | `zte_hx5_fm1pro` | **ZX279132 (4×A53)**<br>512M / 256M SPI-NAND | Adaptive 10G PON + 1× 2.5G (`RTL8221B`) + 3× 1G + Dual USB + **MT7916 Wi-Fi 6** (`mt76` WOE) | `🟡 Partial HW`<br>10G-EPON cold-boot, rail-switched Wi-Fi & `40M+192M` layout verified (requires BootWeb / unsigned-FIT loader) | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Index](docs/flashing/README.en.md) |
| **ZTE ZXHN G7615**<br>*(CU `vid=57` / CT `vid=141`)* | `zte_g7615` | **ZX279132 (4×A53)**<br>512M / 256M SPI-NAND | Adaptive 10G PON + 1× 2.5G (`RTL8221B`) + 3× 1G + Dual USB + **MT7916 Wi-Fi 6** (`mt76` WOE) | `🔵 Testing`<br>Upgraded to Syzygy `prod-single-104` dual-UBI (TFTP RAM-boots on stock U-Boot; persistent flash requires Syzygy U-Boot) | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-g7615.md) |
| **ZTE ZXHN G7615V2**<br>*(CU FTTR `vid=77`)* | `zte_g7615v2` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | Adaptive 10G PON (`GN28L97`) + `ZX279201` 2.5G (`RTL8226B/8221B`) + 3× 1G + Dual USB + **MT7916 Wi-Fi 6** + `zte-fttrd` | `🔵 Testing`<br>`nand-ubi` env-switch (`16M @0x1700000 + 216M UBI`) | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-g7615v2.md) |
| **ZTE ZXHN F7615UV3b**<br>*(CU FTTR `vid=63`)* | `zte_f7615uv3b` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | Adaptive 10G PON (`GN28L97`) + 1× 2.5G (`RTL8221B/8226B`) + 3× 1G + Dual USB + **MT7916 Wi-Fi 6** | `🔵 Testing`<br>`nand-ubi` env-switch (`16M @0x1700000 + 216M UBI`; downlink FTTR unadapted) | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-f7615uv3b.md) |
| **Skyworth SK-D849N CU**<br>*(CU `vid=2`)* | `skyworth_sk-d849n-cu` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | 10G PON (`GN28L95`/`UX3361`) + 1× 2.5G (`RTL8221B-VB-CG`) + 3× 1G + Dual USB + Optional **MT7916 Wi-Fi 6** | `🔵 Testing`<br>`22M @0x200000 + 224M UBI` (enable `mt76` in `menuconfig` if Wi-Fi card populated) | `sysupgrade.bin` + `initramfs.itb`<br>[Flash Guide](docs/flashing/ttl-flash-sk-d849n-cu.md) |
| **CMDC DCMG150**<br>*(Combo PON + FTTR)* | `cmdc_dcmg150` | ZX279133 (2×A53)<br>512M / 256M Parallel NAND | Combo PON (`ZX279511`) + `ZX279201A` 2.5G (`YT8821`) + 3× 1G + `UX3326C` FTTR + **MT7916 Wi-Fi 6** | `🧪 RAM-Boot`<br>RAM-booted on hardware ([known issues](docs/flashing/ttl-flash-dcmg150.md#九已知问题)); `sysupgrade.bin` gated pending flash/rollback sign-off | **`initramfs.itb` only**<br>[Flash Guide](docs/flashing/ttl-flash-dcmg150.md) |
| **CMCC FXM6000**<br>*(Fanxing FTTR)* | `cmcc_fxm6000` | ZX279133 (2×A53)<br>512M / 256M Parallel NAND | XG-PON + `ZX279201` 2.5G (`YT8821C`) + 3× 1G + USB 3.0 + `UX3326` FTTR + **MT7916 Wi-Fi 6** | `🧪 RAM-Boot`<br>Parallel-NAND `zxboot-ubi` staged; `sysupgrade.bin` gated pending flash & `selftest` report | **`initramfs.itb` only**<br>[Flash Guide](docs/flashing/ttl-flash-fxm6000.md) |
| **ZTE ZXHN G7611V2**<br>*(`vid=81` 4×GE FTTR)* | `zte_g7611v2` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | 10G PON + 4× 1G + Dual USB + `ZX279201` internal FTTR conduit + **MT7916 Wi-Fi 6** | `🧪 RAM-Boot`<br>Stage 1 all-RO OEM partition table for non-destructive TFTP RAM validation | **`initramfs.itb` only**<br>[TFTP Boot](docs/flashing/README.en.md) |
| **STAR SG659HZ**<br>*(CU Wi-Fi 6)* | `star_sg659hz` | ZX279133 (2×A53)<br>512M / 256M SPI-NAND | XG-PON (`GN28L97`) + 1× 2.5G (`YT8821`) + 3× 1G + Dual USB + **MT7916 Wi-Fi 6** *(POTS unsupported)* | `🧪 RAM-Boot`<br>6M LZMA `zxboot-ubi` staged; `sysupgrade.bin` gated pending flash & `selftest` validation | **`initramfs.itb` only**<br>[TFTP Boot](docs/flashing/README.en.md) |
| **ZTE ZXEN G100S/G100P-17N3**<br>*(512M NAND Wi-Fi 7 FTTR)* | `zte_g100s-17n3` | ZX279133 (2×A53)<br>512M / **512M SPI-NAND** | XG-PON (`GN28L95`) + `ZX279201` 2.5G (`RTL8226B`) + 4× 1G + Dual USB + `UX3326S` FTTR + **`MT7993` Wi-Fi 7** (`mt7996e`) | `🧪 RAM-Boot`<br>512M NAND variant only (464M UBI layout); `sysupgrade.bin` gated pending `selftest` validation | **`initramfs.itb` only**<br>[TFTP Boot](docs/flashing/README.en.md) |

### 4. `ZX279131` Standalone Non-NPU PON ONUs (1 Profile · Target: `zx279131/generic`)

| Device Model | Target Profile | SoC / RAM / Flash | Optical & Wired Hardware | Real-World Status & Notes | Build Artifacts & Guide |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Ruijie T60G**<br>*(Reference Board)* | `ruijie_t60g` | **ZX279131**<br>512M / 256M Parallel NAND | XG-PON (`GN28L95`, `kmod-zx279131-pon`) + 4× 1G (PP/SW **TC flower hardware flow offload**) | `🧪 RAM-Boot`<br>64-bit FIT `config-1` TFTP RAM boot with read-only Denali NAND OEM partitions | **`initramfs.itb` only**<br>[TFTP Boot](docs/flashing/README.en.md) |

---

## 3-Step Quick Build

Every board builds through the standard ImmortalWrt workflow (full host packages & special flags in **[`docs/build-and-packages/build-guide.en.md`](docs/build-and-packages/build-guide.en.md)**):

```bash
# 1. Update and install feeds
./scripts/feeds update -a && ./scripts/feeds install -a

# 2. Generate a single-board minimal .config (or run `make menuconfig` interactively)
cat > .config <<'EOF'
CONFIG_TARGET_zte=y
CONFIG_TARGET_zte_zx279133=y
CONFIG_TARGET_zte_zx279133_DEVICE_star_sg350h=y
EOF
# Note: For ZX279131 boards use CONFIG_TARGET_zx279131=y / CONFIG_TARGET_zx279131_generic_DEVICE_ruijie_t60g=y
make defconfig

# 3. Download sources and build (images output under bin/targets/zte/zx279133/)
make download -j$(nproc)
make -j$(nproc)
```

> **SR7420 Build Note**: `sr7420-uboot.bin` and `sr7420-header.bin` are not bundled in the repository. Verify their SHA256 hashes per [`docs/flashing/sr7420.md`](docs/flashing/sr7420.md) and build with `SR7420_UBOOT_BIN=... SR7420_HEADER_BIN=... make -j$(nproc)` to emit `squashfs-sysupgrade.bin`.

---

## Documentation Hub

In-depth architectural specifications, build matrices, flashing tutorials, diagnostic commands, and contributor guidelines live under [`docs/`](docs/README.en.md) in purpose-driven bilingual folders:

| Folder | English Guides | 中文专题文档 | Scope |
| :--- | :--- | :--- | :--- |
| **`docs/architecture/`** | [3-Layer Offload & `ZFP V4.0` Microcode Spec](docs/architecture/zfp-v4-acceleration.en.md) | [三层加速架构与 `ZFP V4.0` 微码规范](docs/architecture/zfp-v4-acceleration.md) | L1/L2/L3 lockless pipeline, exact 4-zone PC map, `Register → Arm → Scrub` lifecycle, PON/FTTR/Wi-Fi/SQM/TUN/SEC engines |
| **`docs/build-and-packages/`** | [Build Guide](docs/build-and-packages/build-guide.en.md) · [Packages Matrix](docs/build-and-packages/packages-matrix.en.md) | [标准编译指南](docs/build-and-packages/build-guide.md) · [自研软件包矩阵](docs/build-and-packages/packages-matrix.md) | Host dependencies, dual-target builds, 7-package core ELFs, and FTTR / ZMesh / Audit / Prism / FlowProxy / Lumen / IPTV plugins |
| **`docs/flashing/`** | [Flashing Redlines & 30-Board Index](docs/flashing/README.en.md) | [刷机安全红线与 30 款机型刷机总览](docs/flashing/README.md) | Five 3.3V UART-TTL anti-brick rules, 5 bootloader/partition schemes compared, and 19 per-board `ttl-flash-*.md` guides |
| **`docs/diagnostics/`** | [Self-Test, Diagnostics & Issue Guide](docs/diagnostics/selftest-and-troubleshooting.en.md) | [一键自检、分域排障与 Issue 规范](docs/diagnostics/selftest-and-troubleshooting.md) | `zwrt-ppu-selftest` 9-domain reference, per-subsystem CLI & DebugFS nodes, and privacy redaction checklist |
| **`docs/development/`** | [New Board Porting & PR Standards](docs/development/new-device-and-pr-guide.en.md) | [新机型适配与 PR 提交标准规范](docs/development/new-device-and-pr-guide.md) | Green/Yellow/Red review lanes, 10 mandatory OEM facts, 2-file drop-in templates, and `100% 0-offset` patch folding |

---

## Self-Test & Contributing

### 1. Required Diagnostics Before Opening an Issue

Run the built-in `/usr/sbin/zwrt-ppu-selftest` 9-domain hardware verifier over SSH and paste the text output into your Issue (**redact ONU SN, LOID, PPPoE credentials, public IPs, and trailing MAC octets before posting publicly**; see [`docs/diagnostics/selftest-and-troubleshooting.en.md`](docs/diagnostics/selftest-and-troubleshooting.en.md)):

```bash
cat /etc/os-release && uname -a
zwrt-ppu-selftest --all
zwrt-ppu-selftest --all --json
dmesg | grep -Ei 'zx27913|npu|ppu|pon|woe|fnoffload|fttr|warn|bug|oops|panic' | tail -n 80
```

### 2. Porting New Boards & Submitting Pull Requests

Community board ports, driver fixes, and package enhancements are welcome! Read **[`docs/development/new-device-and-pr-guide.en.md`](docs/development/new-device-and-pr-guide.en.md)** before opening a PR:
- **Zero-Conflict 2-File Drop-In**: Add a standalone `.dts` and `image/boards/community/<vendor>_<model>.mk` (never hardcode board names in `02_network` / `01_leds` / C drivers, and always set `IMAGES :=` to emit `initramfs.itb` only until persistent flash & recovery are verified on real hardware);
- **Patch & Microcode Gates**: Kernel patches must apply with `100% 0-offset / 0-fuzz` and fold fixes into their owning patch; PPU microcode changes must complete the `ZFP` **`Register → Arm → Scrub`** lifecycle and pass `zwrt-ppu-selftest --all` (`FAIL=0`).

---

## Acknowledgements & License

- Built upon [OpenWrt](https://openwrt.org/) and [ImmortalWrt](https://github.com/immortalwrt/immortalwrt), with thanks to every community contributor testing on hardware and submitting PRs.
- Licensed under [GPL-2.0-only](COPYING) and respective package open-source licenses.
