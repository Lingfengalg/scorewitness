"""Check exported aggregates without credentials, packages, web access or model weights."""
import csv
from pathlib import Path
from statistics import median

def main():
    with Path(__file__).with_name("benchmark.csv").open(encoding="utf8") as f:
        rows=list(csv.DictReader(f))
    assert len(rows)==368
    assert len({(r["round"],r["case"],r["repeat"],r["protocol"]) for r in rows})==368
    def total(items):
        return sum(int(r["input_tokens"])+int(r["output_tokens"]) for r in items)
    def samples(batch,protocol):
        return {(r["case"], r["repeat"]):r for r in rows if r["round"]==batch and r["protocol"]==protocol}
    a,b=samples("3","json"),samples("3","gate")
    assert a.keys()==b.keys() and len(a)==80
    for k,r in a.items():
        s=b[k]
        assert r["receipt"]==s["receipt"]
        if r["receipt"]=="complete":
            assert r["verdict"]==s["verdict"] and total([r])==total([s])
        else:
            assert s["verdict"]=="deferred" and total([s])==0 and r["verdict"]!="supported"
    for subset in ("all","complete","absent"):
        def select(group):
            return [r for r in group.values() if subset=="all" or r["receipt"]==subset]
        before,after=select(a),select(b)
        x,y=total(before),total(after)
        print(subset,len(before),"requests:",x,"->",y,"tokens; saved %.2f%%"%(100*(1-y/x)))
    for stage,proto in [("2","json"),("2","bounded"),("3","json"),("3","gate")]:
        rs=list(samples(stage,proto).values())
        accepted=sum(r["verdict"]=="supported" for r in rs)
        print("Round",stage,proto,"verified",accepted,"tokens/verified %.1f"% (total(rs)/accepted),
              "median %.2f ms"%median(float(r["duration_ms"]) for r in rs))

if __name__=="__main__":
    if not __debug__:
        raise SystemExit("Use Python without -O")
    main()
