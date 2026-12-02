import json, os, urllib.request, sys
proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
opener = urllib.request.build_opener(urllib.request.ProxyHandler({"http": proxy, "https": proxy}))
def rpc(method, params):
    payload = json.dumps({"jsonrpc":"2.0","method":method,"params":params,"id":1}).encode()
    req = urllib.request.Request("https://testnet.hsk.xyz", data=payload, headers={"Content-Type":"application/json","User-Agent":"curl/8.0"})
    try:
        with opener.open(req, timeout=20) as r:
            return json.loads(r.read().decode())
    except Exception as e:
        return {"error": str(e)}
out={}
out["blockNumber"]=rpc("eth_blockNumber",[])
out["chainId"]=rpc("eth_chainId",[])
out["balance"]=rpc("eth_getBalance",["0xa9cB01C54930511202fd75734bcdDe8FbE9B2453","latest"])
out["txCount"]=rpc("eth_getTransactionCount",["0xa9cB01C54930511202fd75734bcdDe8FbE9B2453","latest"])
out["gasPrice"]=rpc("eth_gasPrice",[])
# decode
try:
    b=int(out["blockNumber"]["result"],16); out["blockNumber_dec"]=b
except Exception: pass
try:
    c=int(out["chainId"]["result"],16); out["chainId_dec"]=c
except Exception: pass
try:
    bal=int(out["balance"]["result"],16); out["balance_tHSK"]=bal/1e18; out["balance_wei"]=bal
except Exception: pass
print(json.dumps(out, indent=2))
with open(os.path.expanduser("~/workspace/hsk-horizon-01/rpc_result.json"),"w") as f: json.dump(out,f,indent=2)
