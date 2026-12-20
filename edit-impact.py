# Xidmət səhifəsi dəyişdirildikdən sonra mövqeyə nə olur?
# İstifadə: python3 -I ../seo-log/edit-impact.py  (webify.az repo kökündən işlət)
# Hər dəyişiklik üçün: 7 gün əvvəl / 1–3 gün sonra / 7–13 gün sonra, göstərilmə ilə çəkili orta mövqe (göstərilmə sayı mötərizədə).
import csv, subprocess, datetime, collections, os
D = datetime.date.fromisoformat
here = os.path.dirname(os.path.abspath(__file__))
rows = list(csv.DictReader(open(os.path.join(here, 'rankings.csv'))))
pages = {
  '/sayt-hazirlanmasi': ['sayt-hazirlanmasi.html'],
  '/sayt-nece-yaradilir': ['sayt-nece-yaradilir.html'],
  '/seo-xidmeti': ['seo-xidmeti.html'],
  '/onlayn-magaza-yaradilmasi': ['onlayn-magaza-yaradilmasi.html'],
  '/sayt-sifarisi': ['content/pages/sayt-sifarisi.json'],
  '/sayt-qiymetleri': ['content/pages/sayt-qiymetleri.json'],
  '/korporativ-sayt': ['korporativ-sayt.html'],
  '/mobil-tetbiq-hazirlanmasi': ['content/pages/mobil-tetbiq-hazirlanmasi.json'],
  '/ru': ['content/pages/ru-sozdanie-saytov.json'],
  '/ru/stoimost-sayta': ['content/pages/ru-stoimost-sayta.json'],
  '/ru/korporativnyy-sayt': ['content/pages/ru-korporativnyy-sayt.json'],
  '/ru/internet-magazin': ['content/pages/ru-internet-magazin.json'],
  '/ru/mobilnoe-prilozhenie': ['content/pages/ru-mobilnoe-prilozhenie.json'],
}
daily = collections.defaultdict(lambda: collections.defaultdict(lambda: [0, 0.0]))
for r in rows:
    p = r['page'].replace('https://www.webify.az', '').replace('https://webify.az', '').replace('.html', '')
    if p == '/ru/index': p = '/ru'
    i = int(r['impressions']); a = daily[p][D(r['date'])]; a[0] += i; a[1] += float(r['position']) * i
def win(p, a, b):
    i = s = 0
    for d, (ii, ss) in daily[p].items():
        if a <= d <= b: i += ii; s += ss
    return f"{s/i:5.1f} ({i})" if i else "   — (0)"
dd = datetime.timedelta
for p, files in pages.items():
    out = subprocess.run(['git', 'log', '--since=2026-11-20', '--format=%cs %h %s', '--', *files], capture_output=True, text=True).stdout.splitlines()
    seen = set()
    for l in out:
        d = D(l[:10])
        if d in seen: continue
        seen.add(d)
        print(f"{p:28} {l[:18]}  əvvəl7={win(p, d-dd(7), d-dd(1))}  sonra1-3={win(p, d+dd(1), d+dd(3))}  sonra7-13={win(p, d+dd(7), d+dd(13))}")
