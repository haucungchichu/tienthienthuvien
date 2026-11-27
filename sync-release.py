"""Read-only sync of public APK metadata. No credentials or APK download."""
import datetime as dt
import json
import re
import sys
from pathlib import Path
from urllib.request import Request, urlopen

ORIGINS = {'main':'https://steep-mode-e7c7.haucungchichu0003.workers.dev', 'backup':'https://panda-backup.lyniempham06.workers.dev'}

def validate(x):
    if not isinstance(x,dict): raise ValueError('Invalid object')
    code, name, size, sha, when = (x.get(k) for k in ('versionCode','versionName','bytes','sha256','publishedAt'))
    if type(code) is not int or not 0<code<=999999999: raise ValueError('Invalid code')
    if not isinstance(name,str) or not re.fullmatch(r'\d+(\.\d+){1,3}',name,flags=re.ASCII): raise ValueError('Invalid name')
    if type(size) is not int or not 0<size<=536870912: raise ValueError('Invalid size')
    if not isinstance(sha,str) or not re.fullmatch(r'[a-f0-9]{64}',sha): raise ValueError('Invalid SHA')
    if not isinstance(when,str) or dt.datetime.fromisoformat(when.replace('Z','+00:00')).tzinfo is None: raise ValueError('Invalid date')
    return dict(versionCode=code,versionName=name,bytes=size,sha256=sha,publishedAt=when)

def fetch(origin):
    endpoint=origin+'/updates/latest.json'
    with urlopen(Request(endpoint,headers={'Accept':'application/json','User-Agent':'TTTV-Pages/1.0'}),timeout=15) as response:
        if response.geturl()!=endpoint: raise ValueError('Unexpected redirect')
        body=response.read(16385)
        if len(body)>16384: raise ValueError('Metadata too large')
    return validate(json.loads(body))

def sync(destination,fetcher=fetch):
    data={'checkedAt':dt.datetime.now(dt.timezone.utc).isoformat()}
    for key,origin in ORIGINS.items():
        try: data[key]=fetcher(origin)
        except Exception as e:
            print(f'::warning::{key} metadata unavailable ({type(e).__name__})')
            data[key]=None
    Path(destination).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    return data

if __name__=='__main__': sync(sys.argv[1])
