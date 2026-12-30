const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:400,height:132}})
 await p.route('http://localhost/**',r=>r.fulfill({contentType:'text/html',body:String.raw`<!doctype html><meta charset=utf-8>
 <style>body{padding:45px 20px;font:18px/1.85 "Microsoft YaHei";color:light-dark(#23262a,#ececec);background:light-dark(white,#1b1b1b)}button,code{font:inherit;background:#333;border:1px solid;padding:4px 6px;border-radius:8px}#msg :not(pre)>code{font-size:.875em!important}</style>
 <div data-chat-flow-kind="assistant-step"><div id="msg">加载 <code><button title="F:\Tol\fenbi-tool\dist">插件目录</button></code>，请刷新页面。<br>文件：<code>C:\我的 文档\测试.txt</code>，备份：D:\备份\日志。<pre><code>D:\ignore</code></pre></div></div>
 <div data-chat-flow-kind="user"><code>D:\ignore</code></div>`}))
 await p.goto('http://localhost/')
 await p.evaluate(()=>{
  window.calls=[]
  window.fetch=async(_,opts)=>{const b=JSON.parse(opts.body);calls.push(b);return {ok:b.path.endsWith('dist'),json:async()=>({ok:true})}}
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>calls.push(s)}})
  window.__ModuleLoader__={load({factory}){factory(()=>({})).apply({remote:{session:{openWorkspacePath:async b=>{calls.push(b);return {ok:true}}}},effect(fn){window.cleanup??=fn()},slots:{inject(){}}})}}
 })
 await p.addScriptTag({path:'client.js'})
 const links=p.locator('[data-dpl-label]')
 assert.equal(await links.count(),3)
 await links.first().hover()
 assert.equal(await p.locator('.dpl-tip').innerText(),'F:\\Tol\\fenbi-tool\\dist')
 await p.screenshot({path:'preview.png'})
 await p.mouse.move(1,1)
 await p.evaluate(()=>{document.documentElement.style.colorScheme='dark';document.body.style.paddingTop='24px'})
 await p.setViewportSize({width:400,height:112})
 await p.screenshot({path:'dark.png'})
 await links.first().click()
 await links.nth(1).click()
 await links.nth(1).click({modifiers:['Control']})
 await links.last().click({button:'right'})
 const path='C:\\我的 文档\\测试.txt'
 assert.deepEqual(await p.evaluate(()=>calls),[{app:'explorer',path:'F:\\Tol\\fenbi-tool\\dist'},{app:'explorer',path},{path,action:'reveal'},{path},'D:\\备份\\日志'])
 await p.evaluate(()=>{msg.dataset.streaming='true';msg.insertAdjacentHTML('beforeend','<code>D:/new</code>')})
 await p.waitForTimeout(80)
 assert.equal(await links.count(),3)
 await p.evaluate(()=>delete msg.dataset.streaming)
 await links.nth(3).waitFor({timeout:1000})
 const names=['表格.xlsx','报告.pdf','图片.png','archive.tar.gz','clip.mp4','data.xyzabc','LICENSE','.gitignore','程序.exe']
 await p.evaluate(names=>{
   window.calls=[]
   for(const name of names){
     const c=document.createElement('code')
     c.textContent='F:\\样例\\'+name
     msg.append(c)
   }
 },names)
 for(let i=0;i<names.length;i++) await links.nth(i+4).click({timeout:2000})
 assert.deepEqual(await p.evaluate(()=>calls.filter(x=>x.action)),names.map(name=>({path:'F:\\样例\\'+name,action:'reveal'})))
 await p.evaluate(()=>cleanup())
 assert.equal(await links.count(),0)
 assert.match(await p.locator('#msg').textContent(),/D:\\备份\\日志。/)
 console.log('PASS')
 }finally{await browser.close()}
})()


