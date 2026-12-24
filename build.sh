#!/bin/sh
# needs: pip install ziglang
python3 -m ziglang c++ -target wasm32-freestanding -O2 -nostdlib -fno-builtin -Wl,--no-entry -rdynamic engine.cpp -o engine.wasm &&
python3 -c "import base64;open('wasm.js','w').write('const WASM=\"'+base64.b64encode(open('engine.wasm','rb').read()).decode()+'\";')"
