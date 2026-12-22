const fs=require('node:fs');
fs.mkdirSync('public/vendor',{recursive:true});
for(const file of ['build/three.min.js','LICENSE'])fs.copyFileSync('node_modules/three/'+file,'public/vendor/'+file.split('/').pop());
