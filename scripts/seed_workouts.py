"""Add warm-up / cool-down / workout exercises and sets to a Workout Logger backend.

Usage: python3 scripts/seed_workouts.py http://localhost:8888/api   (netlify dev, sign-in off)
Back up first (Your data → Download backup). The live site needs sign-in, so run it against netlify dev.
Idempotent: existing exercises are reused, existing sets with the same name are skipped,
and the 7-minute set only gets warm-up/cool-down added once.
"""
import json
import sys
import urllib.error
import urllib.request

B = sys.argv[1].rstrip("/")


def call(method, path, body=None):
    req = urllib.request.Request(
        B + path,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Content-Type": "application/json"},
        method=method,
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        raw = r.read()
        return json.loads(raw) if raw else None


# name -> (category, description, library id or None)
EXERCISES = {
    # Warm-up (dynamic)
    "ย่ำเท้าอยู่กับที่ (March in place)": ("cardio", "ยกเข่าสลับซ้ายขวาเบาๆ แกว่งแขนตาม เพื่อให้หัวใจเต้นเร็วขึ้น", None),
    "หมุนแขน (Arm circles)": ("flexibility", "กางแขนระดับไหล่ หมุนวงเล็กไปวงใหญ่ ครึ่งเวลาแรกหมุนไปหน้า ครึ่งหลังหมุนกลับ", "Arm_Circles"),
    "หมุนสะโพก (Hip circles)": ("flexibility", "มือเท้าเอว หมุนสะโพกวงกว้างๆ ครึ่งเวลาเปลี่ยนทิศ", "Standing_Hip_Circles"),
    "บิดลำตัว (Torso twist)": ("flexibility", "ยืนกางขาเท่าไหล่ บิดลำตัวซ้ายขวาช้าๆ ให้แขนเหวี่ยงตาม", "Torso_Rotation"),
    "แตะปลายเท้า (Standing toe touches)": ("flexibility", "ก้มแตะปลายเท้าแล้วยืดตัวขึ้นช้าๆ ไม่ต้องค้าง งอเข่าได้นิดหน่อย", "Standing_Toe_Touches"),
    "หนอนคืบ (Inchworm)": ("flexibility", "ก้มวางมือ เดินมือไปข้างหน้าจนเป็นท่าแพลงก์ แล้วเดินมือกลับมายืน", "Inchworm"),
    # Cool-down (static stretches)
    "ยืดต้นขาด้านหน้า (Quad stretch)": ("flexibility", "ยืนจับข้อเท้าดึงส้นเท้าเข้าหาก้น เข่าชิดกัน ค้างไว้ หายใจช้าๆ", "Quad_Stretch"),
    "ยืดสะโพกด้านหน้า (Hip flexor stretch)": ("flexibility", "คุกเข่าข้างหนึ่ง ดันสะโพกไปข้างหน้าเบาๆ จนตึงหน้าสะโพก ค้างไว้", "Kneeling_Hip_Flexor"),
    "ยืดก้น (Glute stretch)": ("flexibility", "นอนหงาย ไขว้ข้อเท้าวางบนเข่าอีกข้าง ดึงขาเข้าหาอก ค้างไว้", "Lying_Glute"),
    "ยืดไหล่ (Shoulder stretch)": ("flexibility", "ดึงแขนพาดผ่านหน้าอกด้วยแขนอีกข้าง ค้างไว้ ไม่ยักไหล่", "Shoulder_Stretch"),
    "ท่าเด็ก (Child's pose)": ("flexibility", "นั่งบนส้นเท้า ก้มตัวไปข้างหน้า เหยียดแขนไปบนพื้น หายใจลึกๆ", "Childs_Pose"),
    # Workout
    "ยกเข่าสูง (High knees)": ("cardio", "วิ่งอยู่กับที่ ยกเข่าให้สูงถึงระดับสะโพก ลงปลายเท้าเบาๆ", None),
    "ปีนเขา (Mountain climbers)": ("cardio", "ท่าแพลงก์แขนตรง ดึงเข่าเข้าหาอกสลับกันเร็วๆ หลังตรง", "Mountain_Climbers"),
    "สควอทกระโดด (Jump squats)": ("cardio", "ย่อสควอทแล้วกระโดดขึ้น ลงเท้าเบาๆ แล้วย่อต่อทันที", "Freehand_Jump_Squat"),
    "เตะขาสลับ (Flutter kicks)": ("strength", "นอนหงาย มือสอดใต้ก้น ยกขาเหนือพื้นเล็กน้อย เตะขึ้นลงสลับ หลังล่างแนบพื้น", "Flutter_Kicks"),
    "ครันช์ (Crunches)": ("strength", "นอนหงายชันเข่า ม้วนไหล่ขึ้นจากพื้นด้วยแรงหน้าท้อง ไม่ดึงคอ", "Crunches"),
    "ครันช์ย้อนกลับ (Reverse crunch)": ("strength", "นอนหงาย งอเข่า ม้วนสะโพกขึ้นจากพื้นด้วยหน้าท้องส่วนล่าง ลงช้าๆ", "Reverse_Crunch"),
    "เดดบั๊ก (Dead bug)": ("strength", "นอนหงาย ยกแขนขาขึ้น เหยียดแขนกับขาฝั่งตรงข้ามลงช้าๆ สลับข้าง หลังล่างแนบพื้น", "Dead_Bug"),
    "บิดตัวรัสเซียน (Russian twist)": ("strength", "นั่งเอนหลังเล็กน้อย ยกเท้า (หรือวางเท้าก็ได้) บิดลำตัวแตะพื้นซ้ายขวาสลับ", "Russian_Twist"),
    "แพลงก์ข้าง (Side plank)": ("strength", "นอนตะแคงยันศอก ยกสะโพกให้ลำตัวเป็นเส้นตรง ค้างไว้", "Side_Bridge"),
    "ลันจ์ (Lunges)": ("strength", "ก้าวขาไปข้างหน้า ย่อจนเข่าทั้งสองงอราว 90 องศา แล้วดันกลับ ทำอยู่กับที่ได้", "Bodyweight_Walking_Lunge"),
    "ยกสะโพก (Glute bridge)": ("strength", "นอนหงายชันเข่า ยกสะโพกขึ้นจนลำตัวตรง บีบก้นค้างไว้ 1 วิ แล้วลงช้าๆ", "Butt_Lift_Bridge"),
    "ซูเปอร์แมน (Superman)": ("strength", "นอนคว่ำ ยกแขนและขาขึ้นจากพื้นพร้อมกัน ค้าง 1-2 วิ แล้วลง (หลัง)", "Superman"),
    "สปลิทสควอท (Split squat)": ("strength", "ยืนแยกขาหน้าหลัง ย่อตัวลงตรงๆ จนเข่าหลังเกือบแตะพื้น แล้วดันขึ้น", "Split_Squats"),
    "ยกส้นเท้า (Calf raises)": ("strength", "ยืนตรง เขย่งปลายเท้าขึ้นสูงสุด ค้าง 1 วิ ลงช้าๆ จับผนังช่วยทรงตัวได้", None),
    "นั่งพิงกำแพง (Wall sit)": ("strength", "หลังพิงกำแพง ย่อจนต้นขาขนานพื้น เข่าไม่เลยปลายเท้า ค้างไว้", None),
}

# Existing exercises that get a library picture if they still have none.
EXISTING_PICTURES = {"ยืดกล้ามเนื้อขาด้านหลัง": "Hamstring_Stretch", "Jumping jacks": None}


def t(name, secs, rest_after=0, notes=None):
    return {"name": name, "type": "time", "duration_seconds": secs, "rest_after_seconds": rest_after, "notes": notes}


def r(name, reps, sets, rest=30, rest_after=60, notes=None):
    return {"name": name, "type": "reps", "reps": reps, "sets": sets, "rest_seconds": rest, "rest_after_seconds": rest_after, "notes": notes}


SIDES = "สลับข้างที่ 30 วิ"
WARM_UP = [
    t("ย่ำเท้าอยู่กับที่ (March in place)", 45, notes="วอร์มอัพ"),
    t("หมุนแขน (Arm circles)", 30),
    t("หมุนสะโพก (Hip circles)", 30),
    t("บิดลำตัว (Torso twist)", 30),
    t("แตะปลายเท้า (Standing toe touches)", 30),
    t("หนอนคืบ (Inchworm)", 30, rest_after=15),
]
COOL_DOWN = [
    t("ยืดกล้ามเนื้อขาด้านหลัง", 60, notes="คูลดาวน์ · " + SIDES),
    t("ยืดต้นขาด้านหน้า (Quad stretch)", 60, notes=SIDES),
    t("ยืดสะโพกด้านหน้า (Hip flexor stretch)", 60, notes=SIDES),
    t("ยืดก้น (Glute stretch)", 60, notes=SIDES),
    t("ยืดไหล่ (Shoulder stretch)", 60, notes=SIDES),
    t("ท่าเด็ก (Child's pose)", 45),
]


def hiit_rounds(rounds):
    moves = ["Jumping jacks", "ยกเข่าสูง (High knees)", "ปีนเขา (Mountain climbers)", "สควอทกระโดด (Jump squats)", "เตะขาสลับ (Flutter kicks)"]
    rows = []
    for i in range(rounds):
        for j, m in enumerate(moves):
            last_in_round = j == len(moves) - 1
            rows.append(t(m, 30, rest_after=45 if last_in_round else 15, notes=f"รอบ {i + 1}/{rounds}" if j == 0 else None))
    return rows


SETS = {
    "ลดพุง HIIT (คาร์ดิโอ + แกนกลาง)": (
        "คาร์ดิโอสลับแกนกลาง 30 วิ พัก 15 วิ 3 รอบ เผาผลาญรวมทั้งตัว (ลดไขมันเฉพาะจุดไม่ได้ ต้องคู่กับการกิน)",
        hiit_rounds(3),
    ),
    "หน้าท้อง แกนกลางลำตัว": (
        "สร้างกล้ามเนื้อหน้าท้องและแกนกลาง ทำช้าๆ เน้นเกร็งหน้าท้อง หลังล่างแนบพื้น",
        [
            r("ครันช์ (Crunches)", 15, 3),
            r("ครันช์ย้อนกลับ (Reverse crunch)", 12, 3),
            r("เดดบั๊ก (Dead bug)", 10, 3, notes="ข้างละ 10"),
            t("บิดตัวรัสเซียน (Russian twist)", 40, rest_after=30),
            t("Plank", 45, rest_after=30),
            t("แพลงก์ข้าง (Side plank)", 60, rest_after=30, notes=SIDES),
            t("เตะขาสลับ (Flutter kicks)", 30, rest_after=30),
        ],
    ),
    "Full body กล้ามเนื้อมัดใหญ่": (
        "ขา ก้น อก หลัง แกนกลาง ด้วยน้ำหนักตัว ทำช้าและถูกท่า เพิ่มครั้งเมื่อทำได้ง่ายขึ้น",
        [
            r("Squats", 15, 3, rest=45),
            r("ลันจ์ (Lunges)", 10, 3, rest=45, notes="ข้างละ 10"),
            r("Push-up", 10, 3, rest=45, notes="วางเข่าได้ถ้ายังไม่ไหว"),
            r("ยกสะโพก (Glute bridge)", 15, 3),
            r("ซูเปอร์แมน (Superman)", 12, 3),
            t("Plank", 45, rest_after=30),
        ],
    ),
    "ขาและก้น (กล้ามเนื้อมัดใหญ่)": (
        "กล้ามเนื้อมัดใหญ่ที่สุดของร่างกาย: ต้นขา ก้น น่อง",
        [
            r("Squats", 20, 3, rest=45),
            r("สปลิทสควอท (Split squat)", 10, 3, rest=45, notes="ข้างละ 10"),
            r("ยกสะโพก (Glute bridge)", 15, 3),
            r("ยกส้นเท้า (Calf raises)", 20, 3),
            t("สควอทกระโดด (Jump squats)", 30, rest_after=30),
            t("นั่งพิงกำแพง (Wall sit)", 45, rest_after=30),
        ],
    ),
}

SEVEN_MIN = "7 นาทีทุกวัน"


def main():
    ex = {e["name"]: e for e in call("GET", "/exercises")}

    for name, (cat, desc, lib) in EXERCISES.items():
        if name not in ex:
            ex[name] = call("POST", "/exercises", {"name": name, "category": cat, "description": desc})
            print("+ exercise", name)
        if lib and not ex[name]["images"]:
            try:
                ex[name] = call("POST", f"/exercises/{ex[name]['id']}/image/library", {"library_id": lib})
                print("  picture", lib)
            except urllib.error.HTTPError as err:
                print("  ! picture failed", lib, err.code)
    for name, lib in EXISTING_PICTURES.items():
        if lib and name in ex and not ex[name]["images"]:
            ex[name] = call("POST", f"/exercises/{ex[name]['id']}/image/library", {"library_id": lib})
            print("  picture", name, lib)

    def rows(spec):
        out = []
        for i, row in enumerate(spec):
            row = dict(row)
            name = row.pop("name")
            if name not in ex:
                raise SystemExit(f"missing exercise {name}")
            out.append({"exercise_id": ex[name]["id"], "order": i, **{k: v for k, v in row.items() if v is not None}})
        return out

    sets = {s["name"]: s for s in call("GET", "/sets")}

    # 7-minute set: warm-up first, cool-down last (once).
    if SEVEN_MIN in sets:
        full = call("GET", f"/sets/{sets[SEVEN_MIN]['id']}")
        current = sorted(full["exercises"], key=lambda x: x["order"])
        if current and current[0]["exercise"]["name"] == WARM_UP[0]["name"]:
            print("= 7-minute set already has warm-up")
        else:
            middle = []
            for se in current:
                row = {"name": se["exercise"]["name"], "type": se["type"], "rest_after_seconds": se.get("rest_after_seconds"), "notes": se.get("notes")}
                if se["type"] == "reps":
                    row.update(reps=se["reps"], sets=se["sets"], rest_seconds=se.get("rest_seconds"))
                else:
                    row.update(duration_seconds=se["duration_seconds"])
                middle.append(row)
            middle[-1]["rest_after_seconds"] = 30  # breathe before the cool-down
            call("PUT", f"/sets/{sets[SEVEN_MIN]['id']}", {
                "name": SEVEN_MIN,
                "description": "วอร์มอัพ 3 นาที · 7 นาทีหลัก (กระโดดตบ สควอท ดันพื้น แพลงก์ 2 รอบ) · คูลดาวน์ยืดเส้น",
                "exercises": rows(WARM_UP + middle + COOL_DOWN),
            })
            print("~ 7-minute set: added warm-up + cool-down")

    for name, (desc, main_rows) in SETS.items():
        if name in sets:
            print("= set exists", name)
            continue
        main_rows = [dict(x) for x in main_rows]
        main_rows[-1]["rest_after_seconds"] = 30
        call("POST", "/sets", {"name": name, "description": desc, "exercises": rows(WARM_UP + main_rows + COOL_DOWN)})
        print("+ set", name)

    for s in call("GET", "/sets"):
        print(f"  {s['name']}: {s['exercise_count']} rows, ≈{round(s['est_seconds'] / 60)} min")


main()
