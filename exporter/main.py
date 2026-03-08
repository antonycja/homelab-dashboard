import os
import time
from datetime import datetime, timezone

import docker
import psutil
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

HOST_PROC = os.environ.get("HOST_PROC", "/proc")
HOST_SYS = os.environ.get("HOST_SYS", "/sys")

# Network tracking for speed calculation
_last_net = None
_last_net_time = None


def get_cpu() -> dict:
    return {"percent": psutil.cpu_percent(interval=0.5)}


def get_ram() -> dict:
    vm = psutil.virtual_memory()
    return {
        "total_gb": round(vm.total / 1e9, 1),
        "used_gb": round(vm.used / 1e9, 1),
        "percent": round(vm.percent, 1),
    }


def get_disks() -> dict:
    disks = {}
    partitions = psutil.disk_partitions(all=False)
    for part in partitions:
        try:
            usage = psutil.disk_usage(part.mountpoint)
        except PermissionError:
            continue
        if part.mountpoint == "/":
            key = "ssd"
        elif part.mountpoint == "/mnt/media":
            key = "hdd"
        else:
            continue
        disks[key] = {
            "mount": part.mountpoint,
            "total_gb": round(usage.total / 1e9, 1),
            "used_gb": round(usage.used / 1e9, 1),
            "percent": round(usage.percent, 1),
        }
    return disks


def get_network() -> dict:
    global _last_net, _last_net_time
    current = psutil.net_io_counters()
    current_time = time.time()

    if _last_net is None:
        _last_net = current
        _last_net_time = current_time
        return {"bytes_recv_ps": 0, "bytes_sent_ps": 0,
                "total_recv_gb": round(current.bytes_recv / 1e9, 2),
                "total_sent_gb": round(current.bytes_sent / 1e9, 2)}

    elapsed = current_time - _last_net_time
    if elapsed < 0.1:
        elapsed = 0.1

    recv_ps = max(0, (current.bytes_recv - _last_net.bytes_recv) / elapsed)
    sent_ps = max(0, (current.bytes_sent - _last_net.bytes_sent) / elapsed)

    _last_net = current
    _last_net_time = current_time

    return {
        "bytes_recv_ps": round(recv_ps),
        "bytes_sent_ps": round(sent_ps),
        "total_recv_gb": round(current.bytes_recv / 1e9, 2),
        "total_sent_gb": round(current.bytes_sent / 1e9, 2),
    }


def get_containers() -> list:
    try:
        client = docker.from_env()
        containers = client.containers.list(all=True)
        return [
            {
                "name": c.name,
                "status": c.status,
                "image": c.image.tags[0] if c.image.tags else c.image.short_id,
            }
            for c in containers
        ]
    except Exception as e:
        return [{"name": "error", "status": "unavailable", "image": str(e)}]


@app.get("/metrics")
def metrics():
    return {
        "cpu": get_cpu(),
        "ram": get_ram(),
        "disks": get_disks(),
        "network": get_network(),
        "containers": get_containers(),
        "collected_at": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/network")
def network():
    return get_network()


@app.post("/containers/{name}/restart")
def restart_container(name: str):
    try:
        client = docker.from_env()
        container = client.containers.get(name)
        container.restart(timeout=10)
        return {"status": "restarted", "name": name}
    except docker.errors.NotFound:
        raise HTTPException(status_code=404, detail=f"Container '{name}' not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/containers/{name}/stop")
def stop_container(name: str):
    try:
        client = docker.from_env()
        container = client.containers.get(name)
        container.stop(timeout=10)
        return {"status": "stopped", "name": name}
    except docker.errors.NotFound:
        raise HTTPException(status_code=404, detail=f"Container '{name}' not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/health")
def health():
    return {"status": "ok"}
