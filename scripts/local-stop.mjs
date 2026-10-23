import { readFileSync } from 'node:fs';
import { request } from 'node:https';
try {
  const { token } = JSON.parse(readFileSync('.local/runtime.json','utf8'));
  const req = request({ hostname:'localhost', port:8443, path:'/__local/stop', method:'POST', ca:readFileSync('.local/localhost.pem'), headers:{'X-Local-Stop':token} },res=>{
    res.resume();
    console.log(res.statusCode === 204 ? 'Local frontend stopped.' : 'Could not stop frontend; use Ctrl+C in its terminal.');
  });
  req.on('error',()=>console.log('Frontend is not running.'));
  req.setTimeout(3000,()=>req.destroy()); req.end();
} catch { console.log('No managed frontend found; use Ctrl+C if another dev server is running.'); }
