// Run only against a trusted web-b2b checkout. Read its actual defaults and validate with its Zod schemas.
const fs = require("node:fs");
const path = require("node:path");
const {createRequire} = require("node:module");
const root = path.resolve(process.argv[2]);
const local = createRequire(path.join(root,"package.json"));
const ts = local("typescript");
function load(name) {
  const source = fs.readFileSync(path.join(root,"src",name+".ts"),"utf8");
  const code = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const mod = {};
  Function("require","exports",code)((dep)=>{
    if(dep==="zod")return local(dep);
    if(dep==="@/lib/site")return load("lib/site");
    if(dep==="./site-settings-schema")return load("features/landing/site-settings-schema");
    throw Error(dep);
  },mod);
  return mod;
}
const home=load("features/landing/landing-schema");
const site=load("features/landing/site-settings-schema");
const input=process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3],"utf8")):{};
process.stdout.write(JSON.stringify({home:home.LandingPageConfigSchema.parse(input.page||home.DEFAULT_LANDING_CONFIG),settings:site.SiteSettingsSchema.parse(input.settings||site.DEFAULT_SITE_SETTINGS)}));
