# ZWRT Documentation Hub

🌐 **Language / 语言**：[简体中文](README.md) | **English** · 🏠 [Back to Root README](../README.en.md)

Welcome to the ZWRT Documentation Hub! To keep the root [`README.en.md`](../README.en.md) concise and scannable, deep-dive architectural specs, build instructions, 30-board flashing guides, hardware diagnostic manuals, and contributor PR standards are organized into five purpose-driven directories with bilingual support:

---

## 📂 Directory Layout & Topic Guide

| Directory | Core Guides (English / 中文) | Audience & Scope |
| :--- | :--- | :--- |
| **`architecture/`**<br>*Datapath & Microcode* | • [Hardware Datapath & `ZFP V4.0` Microcode Spec](architecture/zfp-v4-acceleration.en.md)<br>• [中文版](architecture/zfp-v4-acceleration.md) | Deep dive into `nf_flow_table → fnoffload → npu` 3-layer offload, `+32 MiB` RAM recovery (`16 MiB se-hash`), exact `ZFP V4.0` 4-zone PC slot map, PON/FTTR/Wi-Fi 6·7/SQM/TUN/SEC engines, and `ZX279131` TC flower offload |
| **`build-and-packages/`**<br>*Build & Packages* | • [Standard Build Guide](build-and-packages/build-guide.en.md) ([中文](build-and-packages/build-guide.md))<br>• [Kernel Modules & Plugins Matrix](build-and-packages/packages-matrix.en.md) ([中文](build-and-packages/packages-matrix.md)) | Host prerequisites, dual-target (`zte/zx279133` & `zx279131/generic`) 3-line `.config` builds, `SR7420` external blobs, 7-package split core suite, and FTTR / ZMesh / Audit / Prism / FlowProxy / Lumen / IPTV packages |
| **`flashing/`**<br>*Flashing & Boards* | • [Flashing Safety Redlines, 5 Schemes & 30-Board Index](flashing/README.en.md) ([中文](flashing/README.md))<br>• Per-board `ttl-flash-*.md` & [`sr7420.md`](flashing/sr7420.md) | Five 3.3V UART-TTL anti-brick rules, `vendor-dualslot` / `zxboot-ubi` / `nand-ubi` / `Syzygy prod-single-104` / `IMAGES :=` RAM-boot workflows, and flashing links for all 30 boards |
| **`diagnostics/`**<br>*Self-Test & Issues* | • [Self-Test, Diagnostics & Issue Reporting Guide](diagnostics/selftest-and-troubleshooting.en.md)<br>• [中文版](diagnostics/selftest-and-troubleshooting.md) | `zwrt-ppu-selftest` 9-domain interpretation, per-module PON / Bridge / Wi-Fi WOE / SQM / TUN / SEC CLI & DebugFS reference, one-liner Issue collector, and privacy redaction checklist |
| **`development/`**<br>*Porting & PR Rules* | • [New Board Porting & Pull Request Standards](development/new-device-and-pr-guide.en.md)<br>• [中文版](development/new-device-and-pr-guide.md) | Green/Yellow/Red PR lanes, 10 mandatory OEM hardware facts, 2-file wildcard drop-in templates, `100% 0-offset` owner-patch folding, and `ZFP` `Register → Arm → Scrub` rules |

---

## ⚡ Quick Jump

- **Checking device support & build artifacts?** 👉 Root [`README.en.md` Supported Devices Matrix](../README.en.md#supported-devices--hardware-status) or [`flashing/README.en.md`](flashing/README.en.md)
- **Connecting UART-TTL to flash for the first time?** 👉 Read the five safety redlines in [`flashing/README.en.md`](flashing/README.en.md) first
- **Reporting a bug on GitHub?** 👉 Run `zwrt-ppu-selftest --all --json` and follow [`diagnostics/selftest-and-troubleshooting.en.md`](diagnostics/selftest-and-troubleshooting.en.md)
- **Porting a new ONU/router or opening a PR?** 👉 Read [`development/new-device-and-pr-guide.en.md`](development/new-device-and-pr-guide.en.md)
