"""Cache original gallery files outside Git, using only the fixed catalog origins."""
import concurrent.futures, json, os, time, threading, urllib.request, re, shutil
from pathlib import Path
from urllib.parse import urlsplit
dest=Path('gallery')
dest.mkdir(exist_ok=True)
items=[]
for slug,groups in json.load(open('earrings.json')).items():
 assert re.fullmatch('vy-[0-9]+',slug)
 for j,urls in enumerate(groups.values()):
  for k,url in enumerate(urls):
   u=urlsplit(url)
   assert u.scheme=='https' and u.netloc=='cdn.shopify.com' and u.path.startswith('/s/files/1/0610/9472/3750/')
   ext=Path(u.path).suffix
   assert ext in ('.jpg','.png')
   items.append((k,url,dest/f'{slug}-{j}-{k}{ext}'))
local=threading.local()
def fetch(task):
 import requests
 k,url,path=task
 if path.is_file() and path.stat().st_size>100:return 1
 if not hasattr(local,'session'):local.session=requests.Session()
 for attempt in range(3):
  if shutil.disk_usage(dest).free<4_000_000_000:raise RuntimeError('Insufficient free space')
  try:
   r=local.session.get(url,timeout=30,allow_redirects=False)
   if r.status_code==429:
    time.sleep(int(r.headers.get('Retry-After',60)));continue
   r.raise_for_status()
   if r.content[:2] not in [b'\xff\xd8',b'\x89P']:raise ValueError('Unexpected file type')
   tmp=path.with_suffix('.part');tmp.write_bytes(r.content);tmp.replace(path)
   time.sleep(.35)
   return 1
  except Exception as e: time.sleep(2**attempt)
 print('failed',path,flush=True);return 0
with concurrent.futures.ThreadPoolExecutor(6) as pool:
 results=list(pool.map(fetch,sorted(items,key=lambda e:e[0])))
 print('Verified files',sum(results),'of',len(items))
