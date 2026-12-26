"""Builds src/data/places.json, the birth-place and Panchangam place list.

Source: GeoNames cities15000 and admin1CodesASCII (CC BY 4.0, geonames.org).
Usage: python tools/make-places.py <folder with cities15000.txt> <admin1.txt>
Keeps every Indian town in the file and world cities above 100,000 people.
"""
import json, os, sys

src, admin_file = sys.argv[1:3]
here = os.path.dirname(os.path.abspath(__file__))
admin = {}
for line in open(admin_file, encoding="utf-8"):
    p = line.rstrip("\n").split("\t")
    admin[p[0]] = p[2] or p[1]

# Names people still type, or how a Telugu family writes them.
ALSO = {
    "Bengaluru": "Bangalore", "Mumbai": "Bombay", "Chennai": "Madras", "Kolkata": "Calcutta",
    "Visakhapatnam": "Vizag Vishakhapatnam Waltair", "Rajahmundry": "Rajamahendravaram Rajamundry",
    "Varanasi": "Kashi Kasi Banaras Benares", "Prayagraj": "Allahabad", "Thiruvananthapuram": "Trivandrum",
    "Kochi": "Cochin", "Mysuru": "Mysore", "Mangaluru": "Mangalore", "Vijayawada": "Bezawada",
    "Kadapa": "Cuddapah", "Cuddapah": "Kadapa", "Anantapur": "Ananthapuram Anantapuramu", "Puducherry": "Pondicherry",
    "Tiruchirappalli": "Trichy", "Thanjavur": "Tanjore", "Gurugram": "Gurgaon", "Pune": "Poona",
    "Vadodara": "Baroda", "Kakinada": "Cocanada", "Warangal": "Orugallu", "Machilipatnam": "Bandar Masulipatnam",
    "Srikalahasti": "Kalahasti", "Tirupati": "Tirupathi", "Chirala": "Chirala", "Kurnool": "Karnulu",
    "Nellore": "Nellur", "Guntur": "Gunturu", "Eluru": "Ellore", "Tadepallegudem": "Tadepalligudem",
    "Shivamogga": "Shimoga", "Belagavi": "Belgaum", "Hubballi": "Hubli", "Kalaburagi": "Gulbarga", "Ballari": "Bellary",
}
SKIP = {"PPLX", "PPLH", "PPLQ", "PPLW"}
rows = []
for line in open(os.path.join(src, "cities15000.txt"), encoding="utf-8"):
    r = line.rstrip("\n").split("\t")
    pop, cc = int(r[14] or 0), r[8]
    if r[7] in SKIP or not (cc == "IN" or pop >= 100000 or r[7] == "PPLC"):
        continue
    rows.append((cc != "IN", -pop, r[2], admin.get(f"{cc}.{r[10]}", ""), cc, round(float(r[4]), 3), round(float(r[5]), 3), r[17]))
rows.sort()
zones = sorted({r[7] for r in rows})
index = {z: i for i, z in enumerate(zones)}
out = {
    "source": "GeoNames (geonames.org), CC BY 4.0",
    "zones": zones,
    # name, region, country code, lat, lon, zone index, other names
    "rows": [[n, a, cc, la, lo, index[z]] + ([ALSO[n]] if cc == "IN" and n in ALSO else []) for _, _, n, a, cc, la, lo, z in rows],
}
path = os.path.join(here, "..", "src", "data", "places.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
json.dump(out, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(out["rows"]), "places,", os.path.getsize(path) // 1024, "KB")
names = {r[0] for r in out["rows"] if r[2] == "IN"}
print("aliases without a matching town:", [k for k in ALSO if k not in names])
