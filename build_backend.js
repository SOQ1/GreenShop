// node build_backend.js  — regenerates the product table inside backend/Code.gs from products.js
const fs = require("fs"), vm = require("vm");
const c = { window: {} }; vm.createContext(c);
vm.runInContext(fs.readFileSync("products.js", "utf8") + ";this.P=window.PRODUCTS", c);
const d = {};
c.P.forEach(p => d[p.id] = { retail: p.retail, cost: p.cost, pv: p.pv, sales: p.sales, name: p.mn[0] });
let s = fs.readFileSync("backend/Code.gs", "utf8");
const a = s.indexOf("// <<DATA"), b = s.indexOf("// DATA>>");
if (a < 0 || b < 0) throw new Error("markers missing");
const head = s.slice(a, s.indexOf("\n", a) + 1);
s = s.slice(0, a) + head + "const PD = " + JSON.stringify(d) + ";\n" + s.slice(b);
fs.writeFileSync("backend/Code.gs", s);
console.log(Object.keys(d).length + " products written");
