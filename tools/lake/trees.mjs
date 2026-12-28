import fs from 'fs';
const el=()=>({style:{},addEventListener(){},removeEventListener(){},setAttribute(){}});
globalThis.document={createElementNS:el,createElement:el};globalThis.self=globalThis;
const {Tree,TreePreset}=await import('../node_modules/@dgreenheck/ez-tree/build/ez-tree.es.js');
console.log(Object.keys(TreePreset));
const want=[['Oak Medium',3],['Oak Large',3],['Ash Medium',3],['Ash Large',2],['Aspen Medium',2],['Aspen Large',1],['Pine Medium',2],['Pine Large',2],['Bush 1',2],['Bush 2',2],['Bush 3',1]];
fs.mkdirSync('bake/trees',{recursive:true});const man=[];
for(const [n,c] of want){for(let i=0;i<c;i++){const t=new Tree();t.loadPreset(n);t.options.seed=(t.options.seed+i*7919)%65536;t.generate();
 const id=n.toLowerCase().replace(/ /g,'_')+'_'+i,o={id,leaf:t.options.leaves.type,bark:t.options.bark.type,tint:t.options.leaves.tint};
 for(const [k,m] of [['b',t.branchesMesh],['l',t.leavesMesh]]){const g=m.geometry;
  for(const a of ['position','normal','uv'])fs.writeFileSync(`bake/trees/${id}_${k}_${a}.bin`,Buffer.from(new Float32Array(g.attributes[a].array).buffer));
  fs.writeFileSync(`bake/trees/${id}_${k}_index.bin`,Buffer.from(new Uint32Array(g.index.array).buffer));
  g.computeBoundingBox();o[k]={tris:g.index.count/3,min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray()}}
 man.push(o);console.log(id,o.leaf,o.bark,o.b.tris,o.l.tris,'h',o.l.max[1].toFixed(1),'w',(o.l.max[0]-o.l.min[0]).toFixed(1))}}
fs.writeFileSync('bake/trees/man.json',JSON.stringify(man));
