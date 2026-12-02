import {readFileSync,writeFileSync} from 'node:fs';

const path='internal/store/libravdbstore/research_full_backlog_restart_test.go';
const text=readFileSync(path,'utf8');
const anchor='if arm=="trace"&&recovering{c.Env=append(c.Env,"EF_LAB_PRIVATE_SYNC=1")}';
if(text.split(anchor).length!==2)throw Error('Unexpected private-sync arm setup');
writeFileSync(path,text.replace(anchor,
  anchor+'\n        if recovering{c.Env=append(c.Env,"EF_LAB_CAPTURE_OFFER_TRACE=1")}'));
