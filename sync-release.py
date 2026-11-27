"""Read only Cloudflare metadata; record only mutually confirmed releases."""
import datetime as dt
import json
import re
import sys
from pathlib import Path
from urllib.request import Request, urlopen
ORIGINS={'main':'https://steep-mode-e7c7.haucungchichu0003.workers.dev','backup':'https://panda-backup.lyniempham06.workers.dev'}
KEYS=('versionCode','versionName','bytes','sha256')
def validate(x):
    if not isinstance(x,dict): raise ValueError('Invalid object')
    code,name,size,sha,when=(x.get(k) for k in (*KEYS,'publishedAt'))
    if type(code) is not int or not 0<code<=999999999: raise ValueError('Invalid code')
    if not isinstance(name,str) or not re.fullmatch(r'\d+(\.\d+){1,3}',name,flags=re.ASCII): raise ValueError('Invalid name')
    if type(size) is not int or not 0<size<=536870912: raise ValueError('Invalid size')
    if not isinstance(sha,str) or not re.fullmatch(r'[a-f0-9]{64}',sha): raise ValueError('Invalid SHA')
    if not isinstance(when,str) or dt.datetime.fromisoformat(when.replace('Z','+00:00')).tzinfo is None: raise ValueError('Invalid date')
    return dict(versionCode=code,versionName=name,bytes=size,sha256=sha,publishedAt=when)
def same(a,b): return bool(a and b and all(a[k]==b[k] for k in KEYS))
def fetch(origin):
    endpoint=origin+'/updates/latest.json'
    with urlopen(Request(endpoint,headers={'Accept':'application/json','User-Agent':'TTTV-Pages/1.1'}),timeout=15) as r:
        if r.geturl()!=endpoint: raise ValueError('Unexpected redirect')
        body=r.read(16385)
        if len(body)>16384: raise ValueError('Metadata too large')
    return validate(json.loads(body))
def write(path,data):
    path=Path(path); tmp=path.with_suffix(path.suffix+'.tmp');tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2,sort_keys=True)+'\n',encoding='utf-8');tmp.replace(path)
def sync(destination,history_path,fetcher=fetch):
    path=Path(history_path)
    history=json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}
    if not isinstance(history,dict): raise ValueError('Invalid release history')
    for k,v in history.items():
        if str(validate(v)['versionCode'])!=k: raise ValueError('Invalid history key')
    data={'checkedAt':dt.datetime.now(dt.timezone.utc).isoformat()}
    for key,origin in ORIGINS.items():
        try: data[key]=validate(fetcher(origin))
        except Exception as e:
            print(f'::warning::{key} metadata unavailable ({type(e).__name__})');data[key]=None
    a,b=data['main'],data['backup']
    if same(a,b):
        k=str(a['versionCode']); old=history.get(k)
        if old and not same(old,a): data['historyConflict']=True
        elif not old: history[k]=a
    write(path,history);write(destination,data);return data
if __name__=='__main__': sync(sys.argv[1],sys.argv[2])
