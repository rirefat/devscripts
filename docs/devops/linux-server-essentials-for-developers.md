---
title: 'Linux Server Essentials: Processes, Systemd, and Networking'
date: '2026-12-13'
parent: null
order: 5
author: 'Rafiul Refat'
category: 'devops'
section: 'DevOps & Cloud'
tags: ['devops', 'linux', 'systemd', 'networking', 'cli', 'debugging']
---

Master essential Linux server administration and debugging skills—inspecting ports, managing systemd services, diagnosing disk and memory pressure, and securing SSH access.

## Why Every Developer Needs Core Linux Fluency

Even in an era of serverless functions and managed containers, almost every production web server, Docker container, and CI runner runs on **Linux**. Knowing how to diagnose a port conflict, inspect a crashing process, check full disks, or read `journalctl` logs turns 2-hour production panics into 5-minute fixes.

## Essential Diagnostic Commands Cheat Sheet

| Problem | Command | What to Look For |
| --- | --- | --- |
| Which process owns port `3000`? | `ss -tulpn \| grep :3000` | PID and binary name bound to the port |
| Disk full (`ENOSPC` errors) | `df -h` and `du -sh /* \| sort -hr` | Partitions at `100%` or runaway log directories |
| High CPU or memory pressure | `htop` or `free -h` | Heavy processes, swap thrashing, low `available` RAM |
| Process killed silently (OOM) | `dmesg -T \| grep -i oom` | Kernel Out-Of-Memory killer terminating your app |
| DNS or HTTP reachability | `dig +short api.example.com` / `curl -Ivk URL` | DNS resolution, TLS handshake, HTTP status headers |
| Service logs & crashes | `journalctl -u myapp -n 100 --no-pager` | Stack traces, exit codes, restart timestamps |

## Running Reliable Services with `systemd`

Never leave a production Node.js or Go server running inside a `screen` or `tmux` session. Use a **`systemd` unit file** (`/etc/systemd/system/devscripts-api.service`) so Linux automatically starts your service on boot, restarts it on crashes, captures logs in `journald`, and runs it as a non-root user:

```ini
[Unit]
Description=DevScripts API Service
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=appuser
Group=appuser
WorkingDirectory=/srv/devscripts-api
EnvironmentFile=/etc/devscripts/api.env
ExecStart=/usr/bin/node dist/server.js
Restart=on-failure
RestartSec=3
NoNewPrivileges=true
ProtectSystem=strict

[Install]
WantedBy=multi-user.target
```

Enable and manage the service cleanly:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now devscripts-api
sudo systemctl status devscripts-api
sudo journalctl -u devscripts-api -f
```

## Linux File Permissions in 30 Seconds

Every file and directory has three permission groups: **Owner (`u`)**, **Group (`g`)**, and **Others (`o`)**, combining **Read (`4`)**, **Write (`2`)**, and **Execute (`1`)**.

- **`600` (`rw-------`)**: Private SSH keys (`~/.ssh/id_ed25519`) and `.env` secret files—readable only by the owner.
- **`644` (`rw-r--r--`)**: Standard config files and static web assets.
- **`755` (`rwxr-xr-x`)**: Directories and executable scripts.
- **Avoid `chmod 777`**: Making files world-writable is a major security vulnerability; fix file ownership (`chown`) or group membership instead.

## Baseline SSH & Firewall Hardening

Whenever you provision a fresh Linux VPS, run these five hardening steps immediately:

1. **Create a non-root `sudo` user** and disable direct `root` SSH login (`PermitRootLogin no` in `/etc/ssh/sshd_config`).
2. **Enforce SSH key authentication** (`PasswordAuthentication no`) using `ed25519` keys.
3. **Enable a firewall (`ufw`)** allowing only `22` (SSH), `80` (HTTP), and `443` (HTTPS)—never expose PostgreSQL (`5432`) or Redis (`6379`) to `0.0.0.0`.
4. **Enable unattended security updates** (`unattended-upgrades`) so critical kernel and OpenSSL patches install automatically.
5. **Keep secrets out of command-line arguments** (`ps aux` is visible to other users on the machine—pass secrets via `EnvironmentFile` with `chmod 600`).
