import {readFileSync,writeFileSync} from 'node:fs';
const path='internal/store/libravdbstore/research_archive_handler_test.go';
let s=readFileSync(path,'utf8');
const a=' h.a,err=openArcLab(ctx,root,"cutoffStaged",fresh)';
if(s.split(a).length!==2)throw Error('Missing handler mode anchor');
s=s.replace(a,` mode:="cutoffStaged"
 if os.Getenv("EF_HANDLER_LOAD_MODE")=="eager"{mode="cutoff"}
 h.a,err=openArcLab(ctx,root,mode,fresh)`);
writeFileSync(path,s);
const archive='internal/store/libravdbstore/research_repeated_archives_test.go';
s=readFileSync(archive,'utf8');
const cap='if n>arcPrep+1{return errors.New("native path cap exceeded")}';
if(s.split(cap).length!==2)throw Error('Missing archive path bound');
writeFileSync(archive,s.replace(cap,'if n>arcPrep+2{return errors.New("archive plus handler metadata path cap exceeded")}'));
