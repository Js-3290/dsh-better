window.__ModuleLoader__.load({
  id: 'dsh-better',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const scope = ':is([data-chat-flow-kind="assistant-step"],[data-chat-flow-kind="assistant"]):not([data-chat-group-part="reasoning"])'
    const mark = '[data-dpl-label]'
    const key = 'dsh.pathLink.enabled'
    const glyph = 'M5 2.5h9l5 5V20a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 20V4A1.5 1.5 0 0 1 5 2.5ZM14 3v5h5'
    const folder = 'M2.5 7V5.5a2 2 0 0 1 2-2h5l3 3h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2ZM3 10h18'
    const icon = d => 'url("data:image/svg+xml,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.8" stroke-linejoin="round"><path d="'+d+'"/></svg>'
    ) + '")'
    function local(value) {
      if (!value) return
      let path = value.trim().replace(/^["“]|["”]$/g,'')
      if (/^file:\/\/\/[a-z]:\//i.test(path)) {
        try { path = decodeURIComponent(path.slice(8)) } catch { return }
      }
      path = path.replace(/^\/(?=[a-z]:\/)/i,'').replaceAll('/','\\')
      if (!/^[a-z]:\\[^:*?"<>|\x00-\x1f]*$/i.test(path)) return
      return path.length > 3 ? path.replace(/\\+$/,'') : path
    }

    // DSH's Explorer route validates directories before launching them.
    async function jump(session,path,direct) {
      if (!direct) {
        const res = await fetch('open-in-app/open', {
          method:'POST', headers:{'content-type':'application/json'},
          body:JSON.stringify({app:'explorer',path})
        }).catch(()=>null)
        if (res?.ok && (await res.json().catch(()=>null))?.ok) return
      }
      const result = await session.openWorkspacePath(direct ? {path} : {path,action:'reveal'})
      if (!result?.ok) throw new Error('open failed')
    }

    function mount(session) {
      const style = document.createElement('style')
      style.textContent = `
        :root body code:has([data-dpl-label]) {display:contents!important;font:inherit!important}
        :root body [data-dpl-label][data-dpl-icon] {
          display:inline-flex!important;align-items:baseline!important;vertical-align:baseline!important;
          background:none!important;border:0!important;box-shadow:none!important;padding:0!important;
          margin:0 3px!important;color:light-dark(#1764bd,#82baff)!important;cursor:pointer!important;
          font:inherit!important;font-size:0!important;line-height:1!important;max-width:100%;
          text-decoration:none!important;position:relative
        }
        :root body [data-dpl-label] > * {display:none!important}
        :root body [data-dpl-label]::before {
          content:""!important;position:absolute;left:0;top:50%;width:1em;height:1em;
          font-size:var(--dpl-size);transform:translateY(-50%);background:currentColor;
          mask:`+icon(glyph)+` center/contain no-repeat
        }
        :root body [data-dpl-icon="folder"]::before {mask-image:`+icon(folder)+`}
        :root body [data-dpl-label]::after {
          content:attr(data-dpl-label)!important;font-size:var(--dpl-size);line-height:1.25;
          padding-left:1.28em;font-weight:500;overflow-wrap:anywhere;white-space:normal
        }
        :root body [data-dpl-label]:is(:hover,:focus-visible)::after {
          text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.19em;
          text-decoration-color:color-mix(in srgb,currentColor 65%,transparent)
        }
        :root body [data-dpl-label]:focus-visible {outline:2px solid currentColor;border-radius:3px}
        .dpl-tip {position:fixed;z-index:2147483647;pointer-events:none;border-radius:9px;
          padding:6px 11px;background:#24272c;color:#f6f8fa;border:1px solid #ffffff20;
          box-shadow:0 3px 12px #0002;font:400 13px/1.5 "Segoe UI",sans-serif;
          max-width:min(700px,90vw);overflow-wrap:anywhere}
      `
      document.head.append(style)
      const tip = document.createElement('div')
      tip.className = 'dpl-tip'
      tip.hidden = true
      document.body.append(tip)
      const records = new Map()
      const fragments = new Map()
      function decorate(el,path,label) {
        const attrs = ['title','aria-label','role','tabindex'].map(k=>[k,el.getAttribute(k)])
        records.set(el,{path,attrs})
        const parent = el.parentElement.closest('code')?.parentElement || el.parentElement
        el.style.setProperty('--dpl-size',getComputedStyle(parent).fontSize)
        el.dataset.dplLabel = label || path.split('\\').pop() || path
        // Visual hint only. Explorer determines the actual type on click.
        el.dataset.dplIcon = path.split('\\').pop().includes('.') ? 'file' : 'folder'
        el.removeAttribute('title')
        el.setAttribute('aria-label',el.dataset.dplLabel+'，'+path)
        el.setAttribute('role','link')
        el.tabIndex = 0
      }
      function scan(row) {
        if (!row.isConnected || row.querySelector('[data-streaming="true"]')) return
        for (const el of row.querySelectorAll('button[title],a[href],code')) {
          if (el.closest('pre,[data-markdown-variant="compact"],[data-turn-process-inline],'+mark) ||
              (el.matches('code') && el.closest('button,a') || el.querySelector('button,a'))) continue
          const text = el.textContent.trim()
          const path = local(el.getAttribute('href') || el.title) || (!el.matches('a') && local(text))
          if (path) decorate(el,path,local(text)?null:text)
        }
        // Keep React's original text node in place for later reconciliation.
        const walker = document.createTreeWalker(row,NodeFilter.SHOW_TEXT)
        const nodes = []
        while (walker.nextNode()) {
          const n = walker.currentNode
          if (/[a-z]:[\\/]/i.test(n.data) && !n.parentElement.closest('pre,code,a,button,svg,textarea,[contenteditable],[data-markdown-variant="compact"],[data-turn-process-inline],[data-dpl-part],'+mark)) nodes.push(n)
        }
        for (const n of nodes) {
          const raw = n.data
          const re = /(?:^|(?<=[\s（(：，、]))(?:["“]([a-z]:[\\/][^"”\n]+)["”]|([a-z]:[\\/][^\s<>:"|?*，。；、！？（）()【】“”]*))/gi
          const parts = document.createElement('span')
          parts.dataset.dplPart = ''
          let end = 0
          for (const m of raw.matchAll(re)) {
            const token = m[1] || m[2].replace(/[.,;!]+$/,'')
            const path = local(token)
            if (!path) continue
            const start = m.index + (m[1]?1:0)
            const link = document.createElement('span')
            link.textContent = token
            parts.append(raw.slice(end,start),link)
            end = start+token.length
          }
          if (!end) continue
          parts.append(raw.slice(end))
          fragments.set(n,{raw,parts})
          n.data = ''
          n.after(parts)
          for (const link of parts.children) decorate(link,local(link.textContent))
        }
      }
      let active,timer
      function hide() { clearTimeout(timer); tip.hidden=true; active=null }
      function show(el,msg) {
        hide()
        active=el
        tip.textContent=msg
        tip.hidden=false
        const r=el.getBoundingClientRect()
        tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,r.left+(r.width-tip.offsetWidth)/2))+'px'
        tip.style.top=(r.top>tip.offsetHeight+8?r.top-tip.offsetHeight-7:r.bottom+7)+'px'
      }
      const events = new AbortController()
      function on(type,fn) { document.addEventListener(type,fn,{capture:true,signal:events.signal}) }
      for (const type of ['pointerover','focusin','pointerout','focusout','click','contextmenu','keydown']) on(type,async e=>{
        const el=e.target.closest?.(mark)
        const path=records.get(el)?.path
        if (!path) return
        if (type==='pointerover'||type==='focusin') return show(el,path)
        if (type==='pointerout'||type==='focusout') return hide()
        if (type==='keydown' && !['Enter',' '].includes(e.key)) return
        e.preventDefault()
        e.stopImmediatePropagation()
        if (e.repeat || !e.isTrusted) return
        hide()
        const copy=type==='contextmenu'
        try {
          if (copy) { await navigator.clipboard.writeText(path); show(el,'已复制完整路径') }
          else await jump(session,path,e.ctrlKey)
        } catch { show(el,copy?'复制失败':'无法打开，请检查路径是否存在') }
        if (active===el) timer=setTimeout(hide,2000)
      })
      on('scroll',hide)
      const pending=new Set()
      let frame
      function refresh() {
        frame=0
        for (const [n,{parts}] of fragments) if (!n.isConnected || n.data) {
          parts.remove()
          fragments.delete(n)
        }
        for (const el of records.keys()) if (!el.isConnected) records.delete(el)
        if (active && !active.isConnected) hide()
        pending.forEach(scan)
        pending.clear()
      }
      const observer=new MutationObserver(changes=>{
        for (const m of changes) {
          const row=(m.target.parentElement && (m.target.nodeType===1?m.target:m.target.parentElement).closest(scope))
          if (row) pending.add(row)
          for (const node of m.addedNodes) if (node.nodeType===1) {
            if (node.matches(scope)) pending.add(node)
            node.querySelectorAll(scope).forEach(r=>pending.add(r))
          }
        }
        if (!frame && (pending.size || changes.some(m=>m.removedNodes.length))) frame=requestAnimationFrame(refresh)
      })
      observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-streaming']})
      document.querySelectorAll(scope).forEach(scan)
      return ()=>{
        observer.disconnect()
        cancelAnimationFrame(frame)
        events.abort()
        hide()
        tip.remove()
        style.remove()
        for (const [el,{attrs}] of records) {
          delete el.dataset.dplLabel
          delete el.dataset.dplIcon
          el.style.removeProperty('--dpl-size')
          for (const [k,v] of attrs) v===null?el.removeAttribute(k):el.setAttribute(k,v)
        }
        for (const [n,{raw,parts}] of fragments) { if (!n.data) n.data=raw; parts.remove() }
      }
    }
    function mountSearch(ctx) {
      const life = new AbortController()
      const listen = (el,type,fn,capture=false)=>el.addEventListener(type,fn,{signal:life.signal,capture})
      function node(tag,cls,text) {
        const el=document.createElement(tag)
        el.className=cls
        if (text!==undefined) el.textContent=text
        return el
      }
      function icon(kind) {
        const paths={
          search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Zm-2 4.5 5.5 5.5',
          chat:'M21 11.6a9 9 0 0 1-12.5 8.3L3 21l1.3-5.2A9 9 0 1 1 21 11.6Z',
          folder:'M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm0 4h18',
          clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2'
        }
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
        svg.setAttribute('viewBox','0 0 24 24')
        svg.setAttribute('aria-hidden','true')
        const line=document.createElementNS(svg.namespaceURI,'path')
        line.setAttribute('d',paths[kind])
        svg.append(line)
        return svg
      }
      const style=node('style','',`
        #db-launch,#db-find { -webkit-app-region:no-drag;app-region:no-drag }
        #db-launch {display:grid;place-items:center;border:0;background:none;color:inherit;opacity:.72;
          width:29px;height:29px;flex:none;cursor:pointer;padding:0;border-radius:8px}
        #db-launch:hover {background:color-mix(in srgb,currentColor 8%,transparent);opacity:1}
        #db-launch svg,#db-find svg {width:19px;height:19px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
        #db-find {--ink:light-dark(#202327,#ebedf0);--dim:light-dark(#73787e,#a2a6ad);
          --line:light-dark(#e2e4e6,#3d4045);--sel:light-dark(#e9ebee,#373a40);
          background:light-dark(#fafbfc,#222428);color:var(--ink);padding:0;margin:0 auto;
          position:fixed;inset:clamp(12px,12vh,110px) 0 auto;width:min(760px,94vw);
          max-height:78vh;overflow:hidden;border:1px solid var(--line);border-radius:18px;
          box-shadow:0 18px 70px #0003;font:14px/1.45 "Segoe UI","Microsoft YaHei",sans-serif}
        #db-find[open]{display:flex;flex-direction:column}
        #db-find::backdrop{background:#10141a38;backdrop-filter:blur(2px)}
        #db-find *{box-sizing:border-box}
        #db-find button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;margin:0}
        #db-find header,#db-find footer,#db-find .db-row,#db-find .db-title{display:flex;align-items:center;gap:10px}
        #db-find header{padding:15px 18px;border-bottom:1px solid var(--line);color:var(--dim)}
        #db-find input{flex:1;min-width:0;font:inherit;font-size:18px;color:var(--ink);border:0;background:none;outline:none;padding:0;box-shadow:none}
        #db-find small,#db-find .db-note,#db-find footer,#db-find .db-desc{font-size:13px;color:var(--dim)}
        #db-find kbd,#db-find header button{font:12px "Segoe UI",sans-serif;border-radius:6px;padding:2px 6px;background:var(--sel);color:var(--dim);white-space:nowrap}
        #db-find .db-results{overflow:auto;min-height:110px;padding:6px 7px 10px;overscroll-behavior:contain}
        #db-find .db-note{padding:8px 11px 5px}
        #db-find .db-row{border-radius:11px;padding:10px 11px;cursor:pointer;gap:12px}
        #db-find .db-row[aria-selected=true]{background:var(--sel)}
        #db-find .db-row svg{width:17px;color:var(--dim)}
        #db-find .db-body,#db-find b{flex:1;min-width:0}
        #db-find b,#db-find small,#db-find .db-desc{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        #db-find small{max-width:28%}
        #db-find b{font-weight:500;font-size:15px}
        #db-find .db-desc{margin-top:3px}
        #db-find mark{background:transparent;color:light-dark(#1464bd,#83bcff);font-weight:600}
        #db-find footer{border-top:1px solid var(--line);padding:7px;gap:2px}
        #db-find footer button{padding:6px 11px;border-radius:9px}
        #db-find footer button:hover,#db-find footer button[aria-pressed=true]{background:var(--sel);color:var(--ink)}
        #db-find footer span{margin-left:auto;padding-right:9px}
        .db-locate{position:fixed;bottom:16%;left:50%;transform:translateX(-50%);z-index:2147483646;
          padding:8px 15px;background:#25292f;color:#fff;border-radius:12px;font-size:13px;pointer-events:none}
        [data-db-match]{outline:2px solid #559aff80;outline-offset:4px;border-radius:9px;background:#559aff10}
        ::highlight(db-match){background-color:#f8cb57;color:#282209}
        @media(max-width:560px){#db-find footer span,#db-find kbd{display:none}}
      `)
      document.head.append(style)
      const launch=node('button','')
      launch.id='db-launch'
      launch.type='button'
      launch.title='跨会话搜索  Ctrl + Shift + K'
      launch.setAttribute('aria-label','跨会话搜索')
      launch.append(icon('search'))
      function attach() {
        const bar=document.querySelector('[class*="_logoRow"]:has([class*="_brandIdentity"])')
        if (bar && launch.parentNode!==bar) bar.querySelector('[class*="_brandIdentity"]').closest('[class*="_logoRow"] > *').after(launch)
        else if (!bar && launch.isConnected) launch.remove()
      }
      let frame
      const observer=new MutationObserver(()=>{
        if (!frame && (!launch.isConnected || !launch.parentElement.querySelector('[class*="_brandIdentity"]')))
          frame=requestAnimationFrame(()=>{frame=0;attach()})
      })
      observer.observe(document.body,{childList:true,subtree:true})
      attach()
      const dialog=node('dialog','')
      dialog.id='db-find'
      dialog.setAttribute('aria-label','跨会话搜索')
      const header=node('header',''),input=node('input',''),esc=node('button','','Esc')
      input.placeholder='搜索会话标题、聊天内容或项目'
      input.maxLength=500
      input.autocomplete='off'
      input.setAttribute('role','combobox')
      input.setAttribute('aria-label','搜索会话')
      input.setAttribute('aria-expanded','true')
      input.setAttribute('aria-controls','db-results')
      esc.title='关闭'
      header.append(icon('search'),input,esc)
      const list=node('div','db-results'),footer=node('footer','')
      list.id='db-results'
      list.setAttribute('role','listbox')
      dialog.append(header,list,footer)
      document.body.append(dialog)
      let mode=0,query='',items=[],chosen=0,timer,request,loading=false,error='',more=false
      let hits=new Map(),rows=[]
      const tabs=['全部','标题','正文','项目'].map((name,i)=>{
        const tab=node('button','',name)
        listen(tab,'click',()=>{mode=i;refresh();input.focus()})
        footer.append(tab)
        return tab
      })
      footer.append(node('span','','↑ ↓ 选择　 Enter 打开'))
      function highlight(el,text) {
        if (!query) {el.textContent=text;return}
        const pattern=new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi')
        let start=0
        for(const match of text.matchAll(pattern)) {
          el.append(text.slice(start,match.index),node('mark','',match[0]))
          start=match.index+match[0].length
        }
        el.append(text.slice(start))
      }
      function choose(i,scroll=true) {
        if(!rows.length) return
        rows[chosen]?.setAttribute('aria-selected','false')
        chosen=(i+rows.length)%rows.length
        rows[chosen].setAttribute('aria-selected','true')
        input.setAttribute('aria-activedescendant',rows[chosen].id)
        if(scroll) rows[chosen].scrollIntoView({block:'nearest'})
      }
      // Session search exposes one excerpt, without an event id. Compare it
      // against message text before mapping a sequence to a chat node.
      let locating
      const notice=node('div','db-locate')
      notice.setAttribute('role','status')
      notice.hidden=true
      document.body.append(notice)
      const normalize=s=>s.toLowerCase().trim().replace(/\s+/gu,' ')
      function matchEvent(records,excerpt) {
        for(let i=records.length-1;i>=0;i--){
          const e=records[i].event
          if(!e || (e.surfaceOp && e.surfaceOp!=='append')) continue
          const content=e.type==='assistant/message'?e.data.message?.content:
            e.type==='user/message'?e.data.content:null
          if(!Array.isArray(content)) continue
          const text=normalize(content.flatMap(b=>b.type==='text'?[b.text]:b.type==='tool-call'?[b.name,b.arguments]:[]).join(' '))
          if(text===excerpt || ((excerpt.startsWith('…') || excerpt.endsWith('…')) && text.includes(excerpt.replace(/^…|…$/g,'')))) return e
        }
      }
      function chatRow(binding,event,excerpt) {
        let key
        if(event && ctx.uiConversation){
          const chat=ctx.uiConversation.binding(binding).target('chat').getSnapshot()
          for(const id of chat?.order || []){
            const n=chat.nodes.get(id)
            if(!n) continue
            const seq=n.kind==='assistant-step'?n.data?.finalNode?.seq:
              ['user','steering','context'].includes(n.kind)?n.data?.seq??n.anchorSeq:null
            if(seq===event.seq){key=id;break}
          }
        }
        const rows=document.querySelectorAll('[data-chat-node-key]:not([data-chat-group-part="reasoning"])')
        for(let i=rows.length-1;i>=0;i--){
          const row=rows[i]
          if(key!==undefined){
            if(row.dataset.chatNodeKey===String(key)) return row
          }else if(['user','assistant-step','steering'].includes(row.dataset.chatFlowKind)
              && normalize(row.textContent).includes(excerpt.replace(/^…|…$/g,''))) return row
        }
      }
      function reveal(row,term,signal) {
        let range
        const walker=document.createTreeWalker(row,NodeFilter.SHOW_TEXT)
        while(walker.nextNode()){
          const text=walker.currentNode
          const pos=text.data.toLowerCase().indexOf(term.toLowerCase())
          if(pos<0 || pos+term.length>text.length) continue
          const candidate=new Range()
          candidate.setStart(text,pos)
          candidate.setEnd(text,pos+term.length)
          if(candidate.getBoundingClientRect().width>0){range=candidate;break}
        }
        const focus=range?.startContainer.parentElement || row
        focus.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
        if(range){
          const rect=range.getBoundingClientRect()
          const scroller=focus.closest('[data-conversation-scroll]')
          if(scroller && rect.height){
            const view=scroller.getBoundingClientRect()
            scroller.scrollTop+=rect.top-view.top-(view.height-rect.height)/2
          }
          if(CSS.highlights) CSS.highlights.set('db-match',new Highlight(range))
        }
        row.setAttribute('data-db-match','')
        notice.hidden=true
        signal.addEventListener('abort',()=>{
          row.removeAttribute('data-db-match')
          CSS.highlights?.delete('db-match')
        },{once:true})
      }
      async function locate(item,term,address) {
        const excerpt=normalize(item.snippet)
        if(!excerpt.replace(/^…|…$/g,'')) return
        const job=locating=new AbortController()
        const {signal}=job
        const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
        const active=()=>ctx.sessions.list.getSnapshot().byId[item.id]?.retainedBy?.mainView>0
        const timeout=setTimeout(()=>job.abort(),30000)
        const pending=setTimeout(()=>{
          notice.textContent='正在定位匹配消息…'
          notice.hidden=false
        },400)
        signal.addEventListener('abort',()=>{
          if(locating===job) locating=undefined
          clearTimeout(timeout)
          clearTimeout(pending)
          notice.hidden=true
        },{once:true})
        try{
          let binding
          for(let i=0;i<100 && !signal.aborted;i++){
            if(active()){
              binding=ctx.sessions.binding(item.id)
              if(binding?.session.getSnapshot().openState==='open') break
            }
            await wait(80)
          }
          if(signal.aborted || !active() || !binding) return job.abort()
          const check=()=>{
            if(!active()) job.abort()
            signal.throwIfAborted()
          }
          const feed=binding.eventSource.getSnapshot()
          let event=matchEvent(feed.entries,excerpt)
          let before=feed.entries[0]?.event.seq
          let more=feed.hasMore
          while(!event && more && before!==0){
            check()
            const result=await ctx.remote.session.events({
              address:typeof address==='object'?{...address,kind:'subagent'}:{kind:'session',sessionId:item.id},
              maxMessages:50,beforeSeq:before
            },signal)
            check()
            if(!result.ok) break
            const {records,hasMore}=result.value
            event=matchEvent(records,excerpt)
            const next=records[0]?.event.seq
            if(next===undefined || next>=before) break
            more=hasMore
            before=next
          }
          check()
          if(event && event.seq<feed.entries[0]?.event.seq) await binding.session.loadThrough(event.seq)
          for(let i=0;i<45;i++){
            await wait(65)
            check()
            const row=chatRow(binding,event,excerpt)
            if(!row) continue
            const group=row.closest('[data-step-process-body]')
            if(group && !row.getClientRects().length){
              const toggle=group.parentElement.querySelector('button[aria-expanded="false"]')
              if(toggle && toggle.getAttribute('aria-controls')===group.id) toggle.click()
              continue
            }
            if(!row.getClientRects().length) continue
            await wait(90)
            check()
            if(!row.isConnected) continue
            clearTimeout(pending)
            reveal(row,term,signal)
            setTimeout(()=>job.abort(),4500)
            return
          }
        }catch{
          if(signal.aborted) return
        }
        if(signal.aborted) return
        clearTimeout(pending)
        notice.textContent='已打开会话，未能定位这条消息。'
        notice.hidden=false
        setTimeout(()=>job.abort(),2300)
      }
      for(const type of ['wheel','pointerdown','keydown']) listen(window,type,()=>locating?.abort(),true)
      const workspaceList=ctx.workspaces?.list
      const archivedIds=()=>workspaceList?.getSnapshot().archivedSessionIds ?? []
      const unsubscribeArchive=workspaceList?.subscribe(()=>{
        if(dialog.open) render(true)
      })
      function open(i) {
        const item=items[i]
        if(!item) return
        if(archivedIds().includes(item.id)) return render(true)
        try {
          locating?.abort()
          const address=ctx.sessions.subagentAddress?.(item.id) ?? item.id
          ctx.uiWorkspace.openSession(address)
          dialog.close()
          if(item.snippet && query) void locate(item,query,address)
        } catch {list.prepend(node('div','db-note','无法打开此会话，请刷新后重试。'))}
      }
      function render(keep=false) {
        const previous=keep && items[chosen]?.id
        const snapshot=ctx.sessions.list.getSnapshot()
        const ids=new Set([...snapshot.ids,...hits.keys()])
        const archived=new Set(archivedIds())
        const contains=s=>s.toLowerCase().includes(query.toLowerCase())
        items=[]
        for(const id of ids) {
          if(archived.has(id)) continue
          const s=snapshot.byId[id] || {}
          const snippet=hits.get(id) || ''
          if(!hits.has(id) && (s.blank || s.parentId)) continue
          const title=s.title || s.displayTitle || '未命名会话',cwd=s.cwd || ''
          const project=cwd.split(/[\\/]/).filter(Boolean).pop() || ''
          const titleMatch=contains(title),bodyMatch=hits.has(id),projectMatch=!!cwd && contains(cwd)
          if(query && ![titleMatch||bodyMatch||projectMatch,titleMatch,bodyMatch,projectMatch][mode]) continue
          items.push({id,title,project,cwd,snippet,updated:s.updatedAt||0,
            score:!query?0:titleMatch?3:bodyMatch?2:1})
        }
        items.sort((a,b)=>b.score-a.score||b.updated-a.updated)
        tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(mode===i)))
        list.replaceChildren()
        input.removeAttribute('aria-activedescendant')
        const note=text=>list.append(node('div','db-note',text))
        if(items.length) note(query?'聊天 · '+items.length:'最近会话')
        rows=[]
        const date=new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric'})
        function page() {
          const end=Math.min(items.length,rows.length+60)
          for(let i=rows.length;i<end;i++){
            const {title,project,cwd,snippet,updated}=items[i]
            const row=node('div','db-row'),body=node('div','db-body'),line=node('div','db-title')
            row.id='db-item-'+i
            row.dataset.index=i
            row.setAttribute('role','option')
            const name=node('b','')
            highlight(name,title)
            line.append(name)
            if(project && mode!==3) {
              const label=node('small','')
              label.title=cwd
              highlight(label,project)
              line.append(label)
            }
            if(query && i<9) line.append(node('kbd','','Alt+'+(i+1)))
            else if(updated) line.append(node('small','',date.format(updated)))
            body.append(line)
            const detail=mode===3?cwd:snippet || (query && cwd && contains(cwd)?cwd:'')
            if(detail) {
              const desc=node('div','db-desc')
              desc.title=detail
              const pos=detail.toLowerCase().indexOf(query.toLowerCase())
              highlight(desc,pos>28?'…'+detail.slice(pos-22):detail)
              body.append(desc)
            }
            row.append(icon(!query?'clock':mode===3?'folder':'chat'),body)
            list.append(row)
            rows.push(row)
          }
        }
        page()
        list.onscroll=()=>{if(list.scrollTop+list.clientHeight>=list.scrollHeight-60 && rows.length<items.length) page()}
        if(!keep) list.scrollTop=0
        if(loading) note('正在搜索聊天正文…')
        else if(error) note(error)
        else if(!items.length) note(query?'未找到匹配的会话，试试更短的关键词。':'还没有会话')
        if(more) note('正文仅显示前 20 个匹配会话，输入更具体的关键词可缩小范围。')
        const current=previous?items.findIndex(item=>item.id===previous):0
        while(current>=rows.length && rows.length<items.length) page()
        choose(Math.max(0,current),keep)
      }
      function cancel() {
        clearTimeout(timer)
        request?.abort()
        request=null
      }
      function refresh() {
        cancel()
        query=input.value.trim()
        hits.clear()
        more=false
        error=''
        loading=!!query && (mode===0 || mode===2)
        render()
        if(!loading) return
        const controller=request=new AbortController()
        timer=setTimeout(async()=>{
          try {
            const result=await ctx.sessions.search(query,controller.signal)
            if(controller.signal.aborted) return
            if(!result.ok) throw new Error()
            hits=new Map(result.value.items.map(hit=>[hit.sessionId,hit.snippet]))
            more=result.value.hasMore
          } catch {
            if(controller.signal.aborted) return
            error='正文搜索暂不可用，仍可按标题或项目查找。'
          }
          loading=false
          render(true)
        },160)
      }
      function show(){
        locating?.abort()
        if(!dialog.open){
          mode=0
          input.value=''
          dialog.showModal()
          refresh()
        }
        input.focus()
      }
      listen(launch,'click',show)
      listen(esc,'click',()=>dialog.close())
      listen(dialog,'close',()=>{
        if(dialog.open) return
        cancel()
        input.value=query=''
        hits.clear()
        items=[]
        rows=[]
        list.onscroll=null
        list.replaceChildren()
      })
      listen(dialog,'click',e=>{
        if(e.target!==dialog) return
        const r=dialog.getBoundingClientRect()
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close()
      })
      listen(input,'input',e=>{if(!e.isComposing) refresh()})
      listen(input,'compositionend',refresh)
      listen(list,'mousemove',e=>{
        const row=e.target.closest('.db-row')
        if(row && (e.movementX||e.movementY)) choose(+row.dataset.index,false)
      })
      listen(list,'click',e=>{
        const row=e.target.closest('.db-row')
        if(row) open(+row.dataset.index)
      })
      listen(window,'keydown',e=>{
        if(e.isComposing || e.keyCode===229) return
        if((e.ctrlKey||e.metaKey) && e.shiftKey && !e.altKey && e.code==='KeyK') show()
        else if(!dialog.open) return
        else if(e.key==='Escape') dialog.close()
        else if(e.altKey && /^[1-9]$/.test(e.key)) open(+e.key-1)
        else if(e.key==='ArrowDown') {
          if(chosen+1===rows.length && rows.length<items.length) list.onscroll()
          choose(chosen+1)
        }
        else if(e.key==='ArrowUp') choose(chosen-1)
        else if(e.key==='Enter' && e.target===input) open(chosen)
        else return
        e.stopImmediatePropagation()
        e.preventDefault()
      },true)
      return ()=>{
        life.abort()
        unsubscribeArchive?.()
        locating?.abort()
        notice.remove()
        observer.disconnect()
        cancelAnimationFrame(frame)
        cancel()
        dialog.close()
        dialog.remove()
        launch.remove()
        style.remove()
      }
    }
    function apply(ctx) {
      let enabled=localStorage.getItem(key)!=='off'
      let dispose
      ctx.effect(()=>{
        if (enabled) dispose=mount(ctx.remote.session)
        return ()=>dispose?.()
      },'path-link: assistant paths')
      let searchEnabled=localStorage.getItem('dsh.better.search')!=='off'
      let stopSearch
      ctx.effect(()=>{
        if(searchEnabled) stopSearch=mountSearch(ctx)
        return ()=>stopSearch?.()
      },'better: session search')
      function Settings() {
        const [search,setSearch]=React.useState(searchEnabled)
        const [checked,setChecked]=React.useState(enabled)
        return h('section',{style:{padding:20}},h('h2',null,'DSH Better'),
          h('label',null,h('input',{type:'checkbox',checked:search,onChange:e=>{
            searchEnabled=e.target.checked
            localStorage.setItem('dsh.better.search',searchEnabled?'on':'off')
            stopSearch?.()
            stopSearch=searchEnabled?mountSearch(ctx):undefined
            setSearch(searchEnabled)
          }}),' 跨会话搜索'),
          h('p',null,'点击侧栏顶部的放大镜，或按 Ctrl + Shift + K 搜索会话。'),
          h('label',null,h('input',{type:'checkbox',checked,onChange:e=>{
            enabled=e.target.checked
            localStorage.setItem(key,enabled?'on':'off')
            dispose?.()
            dispose=enabled?mount(ctx.remote.session):undefined
            setChecked(enabled)
          }}),' 将回复中的 Windows 路径显示为链接'),
          h('p',null,'单击在资源管理器中查看，Ctrl + 单击使用默认应用打开，右键复制完整路径。'))
      }
      ctx.effect(()=>ctx.slots.inject('settings.section',()=>ctx.slots.register({
        name:'settings.section',id:'dsh-better',order:46,label:()=>'DSH Better'
      },Settings)),'path-link: settings')
    }
    return {inject:['sessions','workspaces','uiWorkspace','uiConversation','slots','remote','remote.session'],apply}
  }
})
