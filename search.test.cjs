const assert=require('node:assert/strict')
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:920,height:600}})
 p.setDefaultTimeout(3000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('http://localhost/**',r=>r.fulfill({contentType:'text/html',body:'<style>body{background:#fff;margin:0;font:15px Segoe UI}aside{background:#f4f5f6;width:270px;height:100vh}section{display:flex;align-items:center;padding:10px}strong{flex:1}</style><aside><section class="xyz_logoRow"><strong><span class="x_brandIdentity">DeepSeek　HARNESS</span></strong></section></aside>'}))
 await p.goto('http://localhost/')
 await p.evaluate(()=>{
  const byId={
   a:{title:'为 DSH 添加插件管理功能',cwd:'F:/Tol/插件',updatedAt:300},
   b:{title:'导出错题与收藏',cwd:'F:/Tol/fenbi-tool',updatedAt:120},
   c:{title:'插件样式调整',cwd:'F:/Tol/工具箱',updatedAt:180},
   d:{title:'文件路径跳转',cwd:'F:/Tol/桌面工具',updatedAt:90}}
  const snippets=['设置中可以单独开启插件的搜索功能。','希望浏览器插件可以将错题导出成 PDF 文件。','优化插件的深色模式和悬停提示。','把路径跳转和搜索放进同一个插件。']
  const dispose=[]
  window.opened=[]
  let archivedSessionIds=[],notify
  window.archive=ids=>{archivedSessionIds=ids;notify?.()}
  window.cleanup=()=>dispose.reverse().forEach(fn=>fn?.())
  window.__ModuleLoader__={load({factory}){factory(()=>({})).apply({
   workspaces:{list:{getSnapshot:()=>({archivedSessionIds}),subscribe:fn=>{notify=fn;return ()=>{notify=null}}}},
   sessions:{list:{getSnapshot:()=>({ids:Object.keys(byId),byId})},search:async q=>{
    if(q==='旧')await new Promise(r=>setTimeout(r,450))
    if(q==='失败')return {ok:false}
    return {ok:true,value:{items:Object.keys(byId).map((sessionId,i)=>({sessionId,snippet:snippets[i]})).filter(x=>x.snippet.includes(q))}}
   }},uiWorkspace:{openSession:id=>opened.push(id)},remote:{session:{}},effect:fn=>dispose.push(fn()),slots:{inject(){}}})}}
 })
 await p.addScriptTag({path:'client.js'})
 const input=p.locator('#db-find input'),rows=p.locator('.db-row')
 await p.click('#db-launch')
 assert.equal(await rows.count(),4)
 await input.fill('插件')
 await rows.nth(3).waitFor()
 await p.screenshot({path:'search.png'})
 await p.keyboard.press('Alt+3')
 assert.deepEqual(await p.evaluate(()=>opened),['b'])
 await p.keyboard.press('Control+Shift+KeyK')
 await input.fill('旧')
 await p.waitForTimeout(220)
 await input.fill('错题导出')
 await p.waitForTimeout(550)
 assert.equal(await rows.count(),1)
 assert.match(await rows.first().innerText(),/错题导出/)
 await p.keyboard.press('Enter')
 await p.click('#db-launch')
 await input.fill('失败')
 await p.getByText(/正文搜索暂不可用/).waitFor()
 await p.getByText('项目',{exact:true}).click()
 await input.fill('桌面工具')
 await rows.first().click()
 assert.deepEqual(await p.evaluate(()=>opened),['b','b','d'])
 await p.click('#db-launch')
 await p.keyboard.press('ArrowDown')
 await p.keyboard.press('Enter')
 assert.equal(await p.evaluate(()=>opened.at(-1)),'c')
 await p.click('#db-launch')
 await p.keyboard.press('Escape')
 assert.equal(await input.isVisible(),false)
 await p.evaluate(()=>archive(['a','b']))
 await p.click('#db-launch')
 assert.equal(await rows.count(),2)
 await input.fill('插件')
 await p.waitForTimeout(350)
 assert.equal(await rows.count(),2)
 assert.doesNotMatch(await rows.allInnerTexts().then(a=>a.join('')),/DSH|导出错题/)
 for(const [tab,term] of [['标题','DSH'],['项目','fenbi-tool'],['正文','错题导出']]){
   await p.getByText(tab,{exact:true}).click()
   await input.fill(term)
   await p.getByText(/未找到匹配/).waitFor()
   assert.equal(await rows.count(),0)
 }
 await p.evaluate(()=>archive([]))
 assert.equal(await rows.count(),1)
 await p.evaluate(()=>archive(['b']))
 assert.equal(await rows.count(),0)
 await p.evaluate(()=>cleanup())
 assert.equal(await p.locator('#db-find,#db-launch').count(),0)
 assert.deepEqual(errors,[])
 console.log('Search PASS')
 }finally{await browser.close()}
})()
