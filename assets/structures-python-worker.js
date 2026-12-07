'use strict';
let engine;
const base = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
self.onmessage = async ({data}) => {
  const respond = packet => self.postMessage({id:data.id,...packet});
  try {
    if (!engine) {
      importScripts(base+'pyodide.js');
      engine = await loadPyodide({indexURL:base});
    }
    respond({type:'ready'});
    const out = [];
    let count = 0;
    const append = line => {
      count += line.length + 1;
      if (count > 16000) throw new Error('Забагато виведення (ліміт 16 000 символів).');
      out.push(line);
    };
    engine.setStdout({batched:append});
    engine.setStderr({batched:append});
    engine.setStdin({stdin:()=>null});
    const globals = engine.toPy({__name__:'__main__'});
    try {
      const result = await engine.runPythonAsync(data.code,{globals});
      if (result && typeof result.destroy==='function') result.destroy();
    } finally { globals.destroy(); }
    respond({type:'done',output:out.join('\n')});
  } catch (error) { respond({type:'error',message:String(error)}); }
};
