const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:800,height:550}})
  p.setDefaultTimeout(3500)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('http://localhost/**',r=>r.fulfill({contentType:'text/html',body:'<style>body{margin:0;font:16px/2 sans-serif}main{height:480px;overflow:auto;padding:0 40px}</style><main data-conversation-scroll></main>'}))
  await p.goto('http://localhost/')
  await p.evaluate(()=>{
    const rows={s:{title:'测试会话',retainedBy:{mainView:0}}}
    const chat=document.querySelector('main')
    const old={event:{type:'assistant/message',seq:8,data:{message:{content:[{type:'text',text:'这里有 **插件** 管理的完整步骤。'}]}}}}
    const recent={event:{type:'user/message',seq:60,data:{content:[{type:'text',text:'想添加一个插件'}]}}}
    const nodes=new Map([['ask',{kind:'user',data:{seq:60}}],['answer',{kind:'assistant-step',data:{finalNode:{seq:8}}}]])
    window.pages=[]
    window.loaded=[]
    window.switchAway=()=>rows.s.retainedBy.mainView=0
    const binding={eventSource:{getSnapshot:()=>({entries:[recent],hasMore:true})},session:{
      getSnapshot:()=>({openState:'open'}),
      loadThrough:async seq=>{
        loaded.push(seq)
        chat.insertAdjacentHTML('afterbegin','<div style="height:650px"></div><article data-chat-node-key="answer" data-chat-flow-kind="assistant-step">这里有 <strong>插件</strong> 管理的完整步骤。</article>')
      }
    }}
    const ctx={
      sessions:{binding:()=>binding,list:{getSnapshot:()=>({ids:['s'],byId:rows})},
        search:async q=>({ok:true,value:{items:q==='测试会话'?[]:[{sessionId:'s',snippet:q==='想添加'?'想添加一个插件':'这里有 **插件** 管理的完整步骤。'}]}})},
      uiWorkspace:{openSession:()=>{
        rows.s.retainedBy.mainView=1
        chat.innerHTML='<div style="height:900px"></div><article data-chat-node-key="ask" data-chat-flow-kind="user">想添加一个插件</article><div style="height:1000px"></div>'
        chat.scrollTop=chat.scrollHeight
      }},
      uiConversation:{binding:()=>({target:()=>({getSnapshot:()=>({nodes,order:[...nodes.keys()]})})})},
      remote:{session:{events:async ({beforeSeq})=>{
        pages.push(beforeSeq)
        await new Promise(r=>setTimeout(r,80))
        return {ok:true,value:beforeSeq===60?{hasMore:true,records:[{event:{seq:30,type:'tool/result'}}]}:{hasMore:false,records:[old]}}
      }}},effect:fn=>fn(),slots:{inject(){}}
    }
    window.__ModuleLoader__={load:({factory})=>factory(()=>({})).apply(ctx)}
  })
  await p.addScriptTag({path:'client.js'})
  async function click(q){
    await p.keyboard.press('Control+Shift+KeyK')
    await p.fill('#db-find input',q)
    await p.locator('.db-row').click()
  }
  await click('插件')
  await p.waitForSelector('[data-chat-node-key="answer"][data-db-match]')
  assert.deepEqual(await p.evaluate(()=>[pages,loaded]),[[60,30],[8]])
  assert.equal(await p.evaluate(()=>[...CSS.highlights.get('db-match')][0].toString()),'插件')
  const y=(await p.locator('[data-db-match]').boundingBox()).y
  assert.ok(y>100 && y<360)
  await click('想添加')
  await p.waitForSelector('[data-chat-node-key="ask"][data-db-match]')
  await click('插件')
  await p.evaluate(()=>switchAway())
  await p.waitForTimeout(500)
  assert.equal(await p.locator('[data-db-match]').count(),0)
  assert.deepEqual(await p.evaluate(()=>loaded),[8])
  await click('测试会话')
  await p.waitForTimeout(500)
  assert.equal(await p.locator('[data-db-match]').count(),0)
  assert.deepEqual(errors,[])
  console.log('Message navigation PASS')
 }finally{await browser.close()}
})()
