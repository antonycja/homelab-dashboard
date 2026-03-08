#!/usr/bin/env python3
"""
Lightweight system stats exporter for Raspberry Pi.
Serves GET /metrics as JSON on port 8766.

Setup:
    pip install psutil
    python3 pi_stats.py

To run on boot (systemd):
    sudo nano /etc/systemd/system/pi-stats.service
    ---
    [Unit]
    Description=Pi Stats Exporter
    After=network.target

    [Service]
    ExecStart=/usr/bin/python3 /home/pi/pi_stats.py
    Restart=always
    User=pi

    [Install]
    WantedBy=multi-user.target
    ---
    sudo systemctl enable --now pi-stats
"""

import json
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer

import psutil

PORT = 8766
_last_net = None
_last_net_time = None


def get_cpu():
    return {"percent": psutil.cpu_percent(interval=0.5)}


def get_ram():
    vm = psutil.virtual_memory()
    return {
        "total_gb": round(vm.total / 1e9, 2),
        "used_gb": round(vm.used / 1e9, 2),
        "percent": round(vm.percent, 1),
    }


def get_disk():
    usage = psutil.disk_usage("/")
    return {
        "total_gb": round(usage.total / 1e9, 1),
        "used_gb": round(usage.used / 1e9, 1),
        "percent": round(usage.percent, 1),
    }


def get_temp():
    try:
        temps = psutil.sensors_temperatures()
        for key in ("cpu_thermal", "coretemp", "soc_thermal", "arm-thermal"):
            if key in temps and temps[key]:
                return round(temps[key][0].current, 1)
        # fallback: first available sensor
        for entries in temps.values():
            if entries:
                return round(entries[0].current, 1)
    except Exception:
        pass
    # Raspberry Pi thermal zone fallback
    try:
        with open("/sys/class/thermal/thermal_zone0/temp") as f:
            return round(int(f.read().strip()) / 1000, 1)
    except Exception:
        return None


def get_network():
    global _last_net, _last_net_time
    current = psutil.net_io_counters()
    current_time = time.time()

    if _last_net is None:
        _last_net = current
        _last_net_time = current_time
        return {"bytes_recv_ps": 0, "bytes_sent_ps": 0}

    elapsed = max(current_time - _last_net_time, 0.1)
    recv_ps = max(0, (current.bytes_recv - _last_net.bytes_recv) / elapsed)
    sent_ps = max(0, (current.bytes_sent - _last_net.bytes_sent) / elapsed)
    _last_net = current
    _last_net_time = current_time
    return {"bytes_recv_ps": round(recv_ps), "bytes_sent_ps": round(sent_ps)}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path != "/metrics":
            self.send_response(404)
            self.end_headers()
            return

        data = {
            "cpu": get_cpu(),
            "ram": get_ram(),
            "disk": get_disk(),
            "temp_c": get_temp(),
            "network": get_network(),
            "collected_at": datetime.now(timezone.utc).isoformat(),
        }
        body = json.dumps(data).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass  # suppress access logs


if __name__ == "__main__":
    print(f"Pi stats exporter listening on :{PORT}")
    HTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
