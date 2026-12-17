// Run after editing scripts, before publishing the static site.
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const html = path.join(__dirname,'index.html');
const init = fs.readFileSync(html,'utf8');
let n = 0;
const result = init.replace(/(<script src="([\w.-]+\.js)" integrity="sha384-)[^"]+/g, (_,start,name) => {
  n++;
  const script = fs.readFileSync(path.join(__dirname,name));
  return start + crypto.createHash('sha384').update(script).digest('base64');
});
if(n!==4)throw new Error('Expected four local scripts');
if(result!==init)fs.writeFileSync(html,result);
console.log('Verified',n,'script hashes.');
