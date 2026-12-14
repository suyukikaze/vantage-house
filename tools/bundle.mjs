import fs from "node:fs";
import path from "node:path";
const dir = process.argv[2] || ".";
const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
const css = fs.readFileSync(path.join(dir, "css/style.css"), "utf8");
const js = fs.readFileSync(path.join(dir, "js/app.js"), "utf8");

let out = html
  .replace(/<link rel="preconnect"[^>]*>\s*/g, "")
  .replace(/<!-- 非阻塞加载[^>]*-->\s*/g, "")
  .replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>\s*/g, "")
  // 用函数式替换：替换文本里的 $$ / $& 不会被当成转义序列
  .replace('<link rel="stylesheet" href="css/style.css">', () => "<style>\n" + css + "\n</style>")
  .replace('<script src="js/app.js"></script>', () => "<script>\n" + js + "\n</script>");

fs.writeFileSync(path.join(dir, "vantage-house-offline.html"), out, "utf8");
console.log("bytes:", Buffer.byteLength(out, "utf8"));

