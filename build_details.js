const fs=require("fs");
const src=["book2b","book2a","book3","book4"].map(f=>JSON.parse(fs.readFileSync("data/"+f+".json","utf8")));
const skip=new Set(["4467","4465","0260"]); // uncertain flavour/SKU matches: omit rather than mislabel
const out={};
for(const b of src)for(const [k,v] of Object.entries(b)){
  if(k[0]==="_"||k[0]==="?"||skip.has(k))continue;
  const o=out[k]||(out[k]={summary:"",usage:"",benefits:[],nutrition:""});
  for(const f of ["summary","usage","nutrition"])if(!o[f]&&v[f])o[f]=v[f];
  for(const x of v.benefits||[])if(!o.benefits.includes(x)&&o.benefits.length<4)o.benefits.push(x);
}
fs.writeFileSync("details.js","window.DETAILS="+JSON.stringify(out,null,1)+";\n");
console.log(Object.keys(out).length,"products with details");
