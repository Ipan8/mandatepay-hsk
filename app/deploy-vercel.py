#!/usr/bin/env python3
"""Deploy MandatePay UI (static index.html) to Vercel — no new account, no payment.
Flow (proven by aevum scripts in ~/workspace/tools/):
  1. upload_file per file (base64 + sha1) via /opt/hatch/bin/vercel call-tool
  2. create_deployment with files=[{file, sha, size}]
Note: the deployed site runs in READ mode (direct RPC to HSK testnet works
from the browser). Sign/pay need the Agent API on localhost:3100, so the
deployed demo shows live on-chain data but the hire flow reports "API offline"
until pointed at a reachable Agent API.
Usage: python3 deploy-vercel.py
"""
import base64, hashlib, json, os, subprocess, sys

VERCEL = "/opt/hatch/bin/vercel"
TEAM = "team_Yeq06FGN6WAArgrCwcsiUqrB"
PROJECT = "mandatepay-hsk"
HERE = os.path.dirname(os.path.abspath(__file__))
FILES = ["index.html"]


def call_tool(name, args):
    r = subprocess.run([VERCEL, "call-tool", "--name", name,
                        "--arguments-json", json.dumps(args)],
                       capture_output=True, text=True, timeout=300)
    try:
        return json.loads(r.stdout)
    except Exception:
        print("TOOL PARSE FAIL:", r.stdout[:500], r.stderr[:300])
        sys.exit(1)


recs = []
for rel in FILES:
    fp = os.path.join(HERE, rel)
    data = open(fp, "rb").read()
    args = {"teamId": TEAM, "contentLength": len(data),
            "requestBody": base64.b64encode(data).decode(),
            "xVercelDigest": hashlib.sha1(data).hexdigest()}
    res = call_tool("upload_file", args)
    if res.get("ok") is not True:
        print("UPLOAD FAIL:", rel, json.dumps(res)[:800])
        sys.exit(1)
    recs.append({"file": rel, "sha": hashlib.sha1(data).hexdigest(),
                 "size": len(data)})
    print("uploaded:", rel, len(data), "bytes")

args = {"teamId": TEAM, "skipAutoDetectionConfirmation": "1", "requestBody": {
    "name": PROJECT, "project": PROJECT, "target": "production",
    "projectSettings": {"framework": None},
    "files": recs}}
res = call_tool("create_deployment", args)
print("create_deployment ok:", res.get("ok"))
print(json.dumps(res.get("result") or res.get("data") or res, indent=1)[:3000])
