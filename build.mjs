import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';

const root = new URL('./',import.meta.url);
const output = new URL('dist/',root);
const read = path => readFileSync(new URL(path,root),'utf8').replace(/^\uFEFF/,'');
const modules = ['config','model','scene','main'];
const source = modules.map(name=>stripTypeScriptTypes(read('src/'+name+'.ts'))
  .replace(/^import .* from '\.\/[^']+';\r?$/gm,'')
  .replace(/^export /gm,'')).join('\n');
const page = read('index.html')
  .replace('<link rel="stylesheet" href="styles.css">',()=>'<style>\n'+read('styles.css')+'\n</style>')
  .replace('<script type="module" src="src/main.js"></script>',()=>'<script type="module">\n'+source+'\n</script>');

mkdirSync(output,{recursive:true});
writeFileSync(new URL('index.html',output),page);
console.log('Built dist/index.html');
