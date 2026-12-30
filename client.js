window.__ModuleLoader__.load({
  id: 'dsh-path-link',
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
    function apply(ctx) {
      let enabled=localStorage.getItem(key)!=='off'
      let dispose
      ctx.effect(()=>{
        if (enabled) dispose=mount(ctx.remote.session)
        return ()=>dispose?.()
      },'path-link: assistant paths')
      function Settings() {
        const [checked,setChecked]=React.useState(enabled)
        return h('section',{style:{padding:20}},h('h2',null,'路径跳转'),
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
        name:'settings.section',id:'path-link',order:46,label:()=>'路径跳转'
      },Settings)),'path-link: settings')
    }
    return {inject:['slots','remote','remote.session'],apply}
  }
})


