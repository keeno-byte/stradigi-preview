#!/usr/bin/env python3
# w14 (FINAL-JUDGE-R5 "ONE gap for round 6": no half-states). The page now draws ONE frame, never a blend of two,
# so an 11-frame camera move would step; every travel gets 3x the frames on the SAME W12 camera path.
#   python3 tools/blender/shop_flight_plan.py            -> tools/blender/shop-flight-plan.json
# Each entry: n (new frame index = file name), f (W12 timeline position; fractional inside travels, so the path,
# easing and total route are W12's own spline), kind/station, lin/lext (fill lift, shop_flight.apply_lift),
# keep (n reuses W12's rendered frame f unchanged: a stop that already passes the luma floor).
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
NAMES = ["smart-automation", "authority-builder", "business-engine", "financial-clarity", "productivity-powerhouse",
         "growth-mentorship"]
DW, TR = 24, 12
DWELL = {k: (12 + (k - 1) * (DW + TR), 12 + (k - 1) * (DW + TR) + DW) for k in range(1, 7)}   # W12: 12-36 ... 192-216
END = DWELL[6][1] + 24   # 240, the street
X = 3                    # brief: 11 travel frames become 33
LIFT = json.load(open(os.path.join(HERE, "shop_flight_lift.json")))


def smooth(u):
    return u * u * (3 - 2 * u)


def build(wk):
    L = LIFT[wk]
    dl = {k: L["dwell"][str(k)] for k in range(1, 7)}   # lin per stop; 1.0 = W12's render is kept
    out, segs = [], []

    def add(f, kind, st, lin, lext, keep=False):
        # lgl: the cool card inside the glass greys the walls (test frame n160 at lin 10: a flat pale wall, the
        # switchboard's lamps no longer an event), so it rises at glass_ratio of the floor bounce
        out.append(dict(n=len(out), f=round(f, 6), kind=kind, station=st, lin=round(lin, 3), lext=round(lext, 3),
                        lgl=round(1.0 + (lin - 1.0) * L["glass_ratio"], 3), keep=keep))

    # frame 0 is the hero still's twin (the page cross-fades the still onto it): kept, never lifted, or the hand-off
    # from still to flight would flash
    add(0, "travel", 1, 1.0, 1.0, keep=True)
    # push in: 33 evenly spaced poses strictly between the hero (f 0) and the first stop (f 12). Even in W12 time,
    # so scroll -> pose is linear and the spline's own ease (zero tangent at the stop keys) still slows the arrival
    n_push = (DWELL[1][0] - 0) * X - 3   # 12*3-3 = 33
    for j in range(1, n_push + 1):
        u = j / (n_push + 1)
        f = u * DWELL[1][0]
        add(f, "travel", 1, 1.0 + (dl[1] - 1.0) * smooth(u) + L["push_bump"] * math.sin(math.pi * u),
            L["push_ext"], keep=False)
    segs.append(dict(kind="travel", start=0, end=len(out) - 1, station=1))
    for k in range(1, 7):
        a, b = DWELL[k]
        s0 = len(out)
        for f in range(a, b + 1):
            add(f, "dwell", k, dl[k], 1.0, keep=dl[k] == 1.0 and f not in L.get("rerender", {}).get(str(k), []))
        segs.append(dict(kind="dwell", start=s0, end=len(out) - 1, station=k))
        s0 = len(out)
        if k < 6:
            a2 = DWELL[k + 1][0]
            nt = (a2 - b) * X - 3   # 33
            bump = L["travel_bump"][str(k)]
            for j in range(1, nt + 1):
                u = j / (nt + 1)
                if isinstance(bump, list):
                    # [B, centre, width]: phone travel 1 went from luma 52 to 22 in one frame at u 0.18, the moment
                    # the counter leaves the copy zone and only floor is left; a mid-travel sine peaks too late
                    hump = bump[0] * math.exp(-((u - bump[1]) / bump[2]) ** 2)
                else:
                    hump = bump * math.sin(math.pi * u)
                add(b + u * (a2 - b), "travel", k + 1, dl[k] + (dl[k + 1] - dl[k]) * smooth(u) + hump, 1.0)
            segs.append(dict(kind="travel", start=s0, end=len(out) - 1, station=k + 1))
    # the pull-back to the street: 24 W12 frames -> 72, ending exactly on the street pose (f 240)
    s0 = len(out)
    nc = (END - DWELL[6][1]) * X
    for j in range(1, nc + 1):
        u = j / nc
        # inside the room the lift fades from the last stop's toward close_lin; outside the street lift takes over
        add(DWELL[6][1] + u * (END - DWELL[6][1]), "travel", 6,
            dl[6] + (L["close_lin"] - dl[6]) * smooth(u),
            # test frame n405 (f 235) at lext 4.5 read luma 70, a daytime pavement; W12 only went dark from f 236 on
            # (the wet reflection fills the phone's lower third), so the street comes up late
            1.0 + (L["close_ext"] - 1.0) * smooth(min(1.0, max(0.0, (u - L["close_ext_from"]) / (1 - L["close_ext_from"])))))
    segs.append(dict(kind="travel", start=s0, end=len(out) - 1, station=6, exit=True))
    return out, segs


def manifest_keys(segs):
    """The W12 manifest keys in the new numbering (dwell {name: [a, b]}, travel [[a, b], ...]) + segments with the
    brief's names (from/to). Same layout for both widths."""
    dwell = {NAMES[s["station"] - 1]: [s["start"], s["end"]] for s in segs if s["kind"] == "dwell"}
    travel = [[s["start"], s["end"]] for s in segs if s["kind"] == "travel"]
    seg = [dict(kind=s["kind"], **{"from": s["start"], "to": s["end"]}, station=s["station"],
                **({"exit": True} if s.get("exit") else {})) for s in segs]
    return dict(frames=segs[-1]["end"] + 1, dwell=dwell, travel=travel, segments=seg)


if __name__ == "__main__":
    plan = {}
    for wk in ("390", "1280"):
        out, segs = build(wk)
        plan[wk] = out
        print(wk, len(out), "frames;", sum(1 for e in out if not e["keep"]), "to render;",
              "lin", min(e["lin"] for e in out), "-", max(e["lin"] for e in out))
    plan["keys"] = manifest_keys(segs)
    json.dump(plan, open(os.path.join(HERE, "shop-flight-plan.json"), "w"), indent=0)
    print("segments", [(s["kind"][0], s["from"], s["to"]) for s in plan["keys"]["segments"]])
