import{a as e}from"./rolldown-runtime-CNC7AqOf.js";/* empty css            */import{n as t}from"./translation-BoFcqMHY.js";import{h as n}from"./dnd-Pf5g_E_v.js";import{t as r}from"./react-vendor-Cw9XKFwA.js";import{s as i}from"./framer-motion-Cu37IUTE.js";import{t as a}from"./ChatWidget-BraOsU9G.js";var o=r(),s=e(n(),1),c=i(),l=({size:e,color:t,delay:n,duration:r,initialX:i,initialY:a})=>(0,c.jsx)(`div`,{className:`floating-orb`,style:{width:e,height:e,background:t,left:`${i}%`,top:`${a}%`,animationDelay:`${n}s`,animationDuration:`${r}s`}}),u=()=>{let e=(0,s.useMemo)(()=>({left:`${Math.random()*100}%`,delay:Math.random()*5,duration:15+Math.random()*10,size:2+Math.random()*3}),[]);return(0,c.jsx)(`div`,{className:`particle`,style:{left:e.left,width:e.size,height:e.size,animationDelay:`${e.delay}s`,animationDuration:`${e.duration}s`}})},d=[{size:400,color:`radial-gradient(circle, rgba(139, 0, 0, 0.4) 0%, transparent 70%)`,delay:0,duration:20,x:10,y:20},{size:300,color:`radial-gradient(circle, rgba(30, 58, 138, 0.35) 0%, transparent 70%)`,delay:2,duration:25,x:70,y:60},{size:350,color:`radial-gradient(circle, rgba(153, 27, 27, 0.3) 0%, transparent 70%)`,delay:4,duration:22,x:80,y:10},{size:250,color:`radial-gradient(circle, rgba(30, 64, 175, 0.35) 0%, transparent 70%)`,delay:1,duration:18,x:20,y:70},{size:200,color:`radial-gradient(circle, rgba(185, 28, 28, 0.25) 0%, transparent 70%)`,delay:3,duration:24,x:50,y:40}],f=({orbs:e=d,particleCount:t=30,showGridOverlay:n=!0,backgroundGradient:r=`linear-gradient(135deg, #450a0a 0%, #1e1b4b 100%)`,className:i=``})=>(0,c.jsxs)(`div`,{className:`animated-background-container ${i}`,style:{background:r},children:[(0,c.jsxs)(`div`,{className:`animated-background`,children:[e.map((e,t)=>(0,c.jsx)(l,{size:e.size,color:e.color,delay:e.delay,duration:e.duration,initialX:e.x,initialY:e.y},t)),Array.from({length:t}).map((e,t)=>(0,c.jsx)(u,{index:t},t)),n&&(0,c.jsx)(`div`,{className:`grid-overlay`})]}),(0,c.jsx)(`style`,{children:`
        .animated-background-container {
          position: absolute;
          inset: 0;
          overflow: hidden;
          z-index: 0;
        }

        .animated-background {
          position: absolute;
          inset: 0;
          overflow: hidden;
        }

        .floating-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(60px);
          animation: float infinite ease-in-out;
          will-change: transform;
        }

        @keyframes float {
          0%, 100% { transform: translate(0, 0) scale(1); }
          25% { transform: translate(30px, -40px) scale(1.05); }
          50% { transform: translate(-20px, 20px) scale(0.95); }
          75% { transform: translate(40px, 30px) scale(1.02); }
        }

        .particle {
          position: absolute;
          bottom: -10px;
          background: rgba(255, 255, 255, 0.6);
          border-radius: 50%;
          animation: rise infinite linear;
        }

        @keyframes rise {
          0% { transform: translateY(0) rotate(0deg); opacity: 0; }
          10% { opacity: 0.8; }
          90% { opacity: 0.4; }
          100% { transform: translateY(-100vh) rotate(720deg); opacity: 0; }
        }

        .grid-overlay {
          position: absolute;
          inset: 0;
          opacity: 0.07;
          background-image: 
            radial-gradient(#ffffff 2px, transparent 2px),
            radial-gradient(#ffffff 2px, transparent 2px);
          background-size: 40px 40px;
          background-position: 0 0, 20px 20px;
        }
      `})]}),p=({targetDate:e,labels:t})=>{let n=(0,s.useCallback)(()=>{let t=e-+new Date;return t>0?{days:Math.floor(t/(1e3*60*60*24)),hours:Math.floor(t/(1e3*60*60)%24),minutes:Math.floor(t/1e3/60%60),seconds:Math.floor(t/1e3%60)}:{days:0,hours:0,minutes:0,seconds:0}},[e]),[r,i]=(0,s.useState)(n());(0,s.useEffect)(()=>{let e=setInterval(()=>{i(n())},1e3);return()=>clearInterval(e)},[n]);let a=[{value:r.days,label:t?.days||`Days`},{value:r.hours,label:t?.hours||`Hours`},{value:r.minutes,label:t?.minutes||`Minutes`},{value:r.seconds,label:t?.seconds||`Seconds`}];return(0,c.jsx)(`div`,{className:`countdown-container`,children:a.map((e,t)=>(0,c.jsxs)(`div`,{className:`countdown-unit`,children:[(0,c.jsx)(`div`,{className:`countdown-value`,children:String(e.value).padStart(2,`0`)}),(0,c.jsx)(`div`,{className:`countdown-label`,children:e.label}),t<a.length-1&&(0,c.jsx)(`div`,{className:`countdown-separator`,children:`:`})]},e.label))})},m=({title:e=`Coming Soon`,message:n=`We're working hard to bring you something amazing. Stay tuned!`,launchDate:r,showCountdown:i=!0,showEmailForm:o=!1,languages:l=[],currentLanguage:u,translationsMap:d={},chatEnabled:m=!1,passwordRequired:h=!1})=>{let[g,_]=(0,s.useState)(``),[v,y]=(0,s.useState)(!1),[b,x]=(0,s.useState)(!1),[S,C]=(0,s.useState)(!1),[w,T]=(0,s.useState)(``),[E,D]=(0,s.useState)(!1),[O,k]=(0,s.useState)(``),[A,j]=(0,s.useState)(!1),[M,N]=(0,s.useState)(!1),P=async e=>{if(e.preventDefault(),w.trim()){k(``),j(!0);try{let e=document.querySelector(`meta[name="csrf-token"]`),t=e?e.getAttribute(`content`):``,n=await fetch(`/coming-soon/verify`,{method:`POST`,headers:{"Content-Type":`application/json`,"X-CSRF-TOKEN":t||``,"X-Requested-With":`XMLHttpRequest`},body:JSON.stringify({password:w})});n.ok?(N(!0),setTimeout(()=>window.location.reload(),600)):k((await n.json()).message||`Incorrect password. Please try again.`)}catch{k(`Something went wrong. Please try again.`)}finally{j(!1)}}},F=(0,s.useMemo)(()=>{if(console.log(`launchDate received:`,r),r){let e=new Date(r);return console.log(`Parsed targetDate:`,e),console.log(`Current date:`,new Date),console.log(`Time difference (ms):`,e.getTime()-new Date().getTime()),console.log(`Time difference (days):`,(e.getTime()-new Date().getTime())/(1e3*60*60*24)),isNaN(e.getTime())?(console.error(`Invalid date parsed from launchDate:`,r),new Date(Date.now()+720*60*60*1e3)):e}return console.log(`No launchDate provided, using default 30 days`),new Date(Date.now()+720*60*60*1e3)},[r]),[I,L]=(0,s.useState)(u?.code||l[0]?.code||`en`),R=l.find(e=>e.code===I)||u||l[0]||null,z=(R?.direction??`ltr`)===`rtl`,B=z?`rtl`:`ltr`,[V,H]=(0,s.useState)(d[I]||window.__comingSoonTranslations||{}),[U,W]=(0,s.useState)(!1),G=(e,n)=>t(V,e,n),K=G(`coming_soon.title`,e||`Coming Soon`),q=G(`coming_soon.message`,n||`We're working hard to bring you something amazing. Stay tuned!`);return(0,c.jsxs)(`div`,{className:`coming-soon-container`,dir:B,children:[(0,c.jsx)(f,{}),(0,c.jsxs)(`div`,{className:`content-wrapper`,children:[(0,c.jsxs)(`div`,{className:`glass-card`,children:[(0,c.jsxs)(`div`,{className:`status-badge`,children:[(0,c.jsx)(`span`,{className:`badge-dot`}),(0,c.jsx)(`span`,{children:G(`coming_soon.status_badge`,`Under Construction`)})]}),(0,c.jsx)(`h1`,{className:`main-title`,children:K}),(0,c.jsx)(`p`,{className:`subtitle`,children:q}),i&&(0,c.jsx)(p,{targetDate:F,labels:{days:G(`coming_soon.countdown.days`,`Days`),hours:G(`coming_soon.countdown.hours`,`Hours`),minutes:G(`coming_soon.countdown.minutes`,`Minutes`),seconds:G(`coming_soon.countdown.seconds`,`Seconds`)}}),o&&!v&&(0,c.jsx)(`form`,{onSubmit:async e=>{e.preventDefault(),g&&(x(!0),await new Promise(e=>setTimeout(e,1500)),y(!0),x(!1))},className:`email-form`,children:(0,c.jsxs)(`div`,{className:`input-wrapper`,children:[(0,c.jsx)(`input`,{type:`email`,value:g,onChange:e=>_(e.target.value),placeholder:G(`coming_soon.email_placeholder`,`Enter your email`),className:`email-input`,required:!0}),(0,c.jsx)(`button`,{type:`submit`,className:`subscribe-btn`,disabled:b,children:b?(0,c.jsxs)(`span`,{className:`loading-dots`,children:[(0,c.jsx)(`span`,{children:`.`}),(0,c.jsx)(`span`,{children:`.`}),(0,c.jsx)(`span`,{children:`.`})]}):G(`coming_soon.email_submit`,`Notify Me`)})]})}),v&&(0,c.jsxs)(`div`,{className:`success-message`,children:[(0,c.jsx)(`svg`,{className:`check-icon`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,children:(0,c.jsx)(`polyline`,{points:`20,6 9,17 4,12`,strokeWidth:`2`,strokeLinecap:`round`,strokeLinejoin:`round`})}),(0,c.jsx)(`span`,{children:G(`coming_soon.email_success`,`You're on the list! We'll notify you when we launch.`)})]}),(0,c.jsxs)(`div`,{className:`loading-indicator`,children:[(0,c.jsx)(`div`,{className:`bounce-dot`,style:{animationDelay:`0s`}}),(0,c.jsx)(`div`,{className:`bounce-dot`,style:{animationDelay:`0.15s`}}),(0,c.jsx)(`div`,{className:`bounce-dot`,style:{animationDelay:`0.3s`}})]}),h&&!M&&(0,c.jsx)(`div`,{className:`password-section`,children:S?(0,c.jsxs)(`form`,{onSubmit:P,className:`password-form`,children:[(0,c.jsxs)(`div`,{className:`password-input-row`,children:[(0,c.jsxs)(`div`,{className:`password-input-wrapper`,children:[(0,c.jsx)(`input`,{type:E?`text`:`password`,value:w,onChange:e=>{T(e.target.value),k(``)},placeholder:`Enter password…`,className:`email-input`,autoFocus:!0,disabled:A}),(0,c.jsx)(`button`,{type:`button`,className:`password-visibility-btn`,onClick:()=>D(e=>!e),tabIndex:-1,"aria-label":E?`Hide password`:`Show password`,children:E?(0,c.jsxs)(`svg`,{width:`18`,height:`18`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`2`,children:[(0,c.jsx)(`path`,{d:`M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94`}),(0,c.jsx)(`path`,{d:`M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19`}),(0,c.jsx)(`line`,{x1:`1`,y1:`1`,x2:`23`,y2:`23`})]}):(0,c.jsxs)(`svg`,{width:`18`,height:`18`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`2`,children:[(0,c.jsx)(`path`,{d:`M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z`}),(0,c.jsx)(`circle`,{cx:`12`,cy:`12`,r:`3`})]})})]}),(0,c.jsx)(`button`,{type:`submit`,className:`subscribe-btn`,disabled:A,children:A?`…`:`Unlock`})]}),O&&(0,c.jsx)(`p`,{className:`password-error`,children:O}),(0,c.jsx)(`button`,{type:`button`,className:`password-back-btn`,onClick:()=>{C(!1),k(``),T(``)},children:`← Back`})]}):(0,c.jsxs)(`button`,{type:`button`,className:`enter-website-btn`,onClick:()=>C(!0),children:[(0,c.jsxs)(`svg`,{width:`18`,height:`18`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`2`,strokeLinecap:`round`,strokeLinejoin:`round`,style:{marginInlineEnd:`8px`},children:[(0,c.jsx)(`rect`,{x:`3`,y:`11`,width:`18`,height:`11`,rx:`2`,ry:`2`}),(0,c.jsx)(`path`,{d:`M7 11V7a5 5 0 0 1 10 0v4`})]}),`Enter Website`]})}),M&&(0,c.jsxs)(`div`,{className:`success-message`,children:[(0,c.jsx)(`svg`,{className:`check-icon`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,children:(0,c.jsx)(`polyline`,{points:`20,6 9,17 4,12`,strokeWidth:`2`,strokeLinecap:`round`,strokeLinejoin:`round`})}),(0,c.jsx)(`span`,{children:`Access granted! Redirecting…`})]})]}),(0,c.jsxs)(`div`,{className:`footer-text`,children:[(0,c.jsx)(`span`,{children:G(`coming_soon.footer_text`,`Crafting something special`)}),(0,c.jsx)(`span`,{className:`sparkle`,children:`✨`})]}),l.length>0&&(0,c.jsxs)(`div`,{className:`language-switcher`,style:{left:z?`auto`:`16px`,right:z?`16px`:`auto`},onMouseEnter:()=>W(!0),onMouseLeave:()=>W(!1),children:[(0,c.jsxs)(`button`,{type:`button`,className:`language-pill`,dir:z?`rtl`:`ltr`,"aria-haspopup":`listbox`,"aria-expanded":U,onClick:()=>W(e=>!e),children:[(0,c.jsx)(`span`,{className:`language-flag`,children:(R?.code||`en`).toUpperCase()}),(0,c.jsx)(`span`,{className:`language-name`,children:R?.native_name||R?.name||G(`coming_soon.language_label`,`Language`)}),(0,c.jsx)(`span`,{className:`language-chevron`,"aria-hidden":`true`,children:(0,c.jsx)(`svg`,{className:`chevron-icon ${U?`chevron-open`:``}`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`2`,strokeLinecap:`round`,strokeLinejoin:`round`,children:(0,c.jsx)(`polyline`,{points:`6 9 12 15 18 9`})})})]}),U&&(0,c.jsx)(`div`,{className:`language-menu`,role:`listbox`,"aria-label":G(`coming_soon.language_label`,`Language`),dir:z?`rtl`:`ltr`,children:l.map(e=>{let t=e.code===I;return(0,c.jsxs)(`button`,{type:`button`,role:`option`,"aria-selected":t,className:`language-item ${t?`language-item-active`:``}`,onClick:async()=>{let t=e.code;L(t);let n=d[t]||{};H(n),window.__comingSoonTranslations=n,W(!1);try{await fetch(`${window.location.pathname}?lang=${t}`,{method:`GET`,headers:{"X-Requested-With":`XMLHttpRequest`,Accept:`application/json`}})}catch(e){console.error(`Failed to persist language on server:`,e)}},children:[(0,c.jsx)(`span`,{className:`language-item-code`,children:e.code.toUpperCase()}),(0,c.jsx)(`span`,{className:`language-item-name`,children:e.native_name||e.name})]},e.code)})})]}),m&&(0,c.jsx)(`div`,{className:`chat-widget-wrapper`,children:(0,c.jsx)(a,{frontendTranslations:V})})]}),(0,c.jsx)(`style`,{children:`
              .coming-soon-container {
                min-height: 100vh;
                width: 100%;
                display: flex;
                align-items: center;
                justify-content: center;
                position: relative;
                overflow: hidden;
                background: linear-gradient(135deg, #450a0a 0%, #1e1b4b 100%); /* Deep Red to Deep Blue (Ajrak inspired) */
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
              }



              /* Content */
              .content-wrapper {
                position: relative;
                z-index: 10;
                display: flex;
                flex-direction: column;
                align-items: center;
                padding: 24px;
                width: 100%;
                max-width: 600px;
              }

              /* Glass Card */
              .glass-card {
                width: 100%;
                padding: 40px 32px;
                background: rgba(30, 41, 59, 0.7);
                backdrop-filter: blur(24px);
                -webkit-backdrop-filter: blur(24px);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 24px;
                box-shadow: 
                  0 25px 50px -12px rgba(0, 0, 0, 0.5),
                  inset 0 1px 0 rgba(255, 255, 255, 0.1);
                text-align: center;
                animation: slideUp 0.8s ease-out;
              }

              @keyframes slideUp {
                from {
                  opacity: 0;
                  transform: translateY(40px);
                }
                to {
                  opacity: 1;
                  transform: translateY(0);
                }
              }

              /* Badge */
              .status-badge {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                padding: 8px 16px;
                background: rgba(139, 0, 0, 0.2); /* Red tint */
                border: 1px solid rgba(139, 0, 0, 0.4);
                border-radius: 9999px;
                color: #fca5a5; /* Light red */
                font-size: 13px;
                font-weight: 500;
                letter-spacing: 0.5px;
                animation: pulse-badge 2s infinite ease-in-out;
              }

              .badge-dot {
                width: 8px;
                height: 8px;
                background: #f87171; /* Red-400 */
                border-radius: 50%;
                animation: pulse-dot 1.5s infinite ease-in-out;
              }

              @keyframes pulse-badge {
                0%, 100% {
                  box-shadow: 0 0 0 0 rgba(139, 0, 0, 0.4);
                }
                50% {
                  box-shadow: 0 0 0 10px rgba(139, 0, 0, 0);
                }
              }

              @keyframes pulse-dot {
                0%, 100% {
                  opacity: 1;
                  transform: scale(1);
                }
                50% {
                  opacity: 0.7;
                  transform: scale(1.2);
                }
              }

              /* Title */
              .main-title {
                margin: 24px 0 16px;
                font-size: clamp(2rem, 5vw, 3rem);
                font-weight: 700;
                background: linear-gradient(135deg, #f8fafc 0%, #fca5a5 50%, #f87171 100%);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
                background-clip: text;
                line-height: 1.2;
              }

              /* Subtitle */
              .subtitle {
                margin: 0 0 32px;
                color: #94a3b8;
                font-size: 16px;
                line-height: 1.7;
                max-width: 420px;
                margin-left: auto;
                margin-right: auto;
              }

              /* Countdown */
              .countdown-container {
                display: flex;
                justify-content: center;
                gap: 16px;
                margin-bottom: 32px;
                flex-wrap: wrap;
              }

              .countdown-unit {
                display: flex;
                flex-direction: column;
                align-items: center;
                position: relative;
              }

              .countdown-value {
                width: 70px;
                height: 70px;
                display: flex;
                align-items: center;
                justify-content: center;
                background: rgba(30, 58, 138, 0.2); /* Blue tint */
                border: 1px solid rgba(30, 58, 138, 0.4);
                border-radius: 16px;
                font-size: 28px;
                font-weight: 700;
                color: #f8fafc;
                font-variant-numeric: tabular-nums;
              }

              .countdown-label {
                margin-top: 8px;
                font-size: 12px;
                color: #64748b;
                text-transform: uppercase;
                letter-spacing: 1px;
              }

              .countdown-separator {
                position: absolute;
                right: -12px;
                top: 20px;
                color: #60a5fa; /* Blue-400 */
                font-size: 24px;
                font-weight: bold;
                animation: blink 1s infinite;
              }

              @keyframes blink {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.3; }
              }

              /* Fix countdown separator position in RTL */
              ${z?`
              .countdown-separator {
                right: auto;
                left: -12px;
              }
              `:``}

              /* Email Form */
              .email-form {
                margin-bottom: 24px;
              }

              .input-wrapper {
                display: flex;
                gap: 12px;
                padding: 6px;
                background: rgba(15, 23, 42, 0.6);
                border: 1px solid rgba(139, 0, 0, 0.3); /* Red border */
                border-radius: 16px;
              }

              .email-input {
                flex: 1;
                padding: 14px 18px;
                background: transparent;
                border: none;
                color: #f8fafc;
                font-size: 15px;
                outline: none;
              }

              .email-input::placeholder {
                color: #64748b;
              }

              .subscribe-btn {
                padding: 14px 28px;
                background: linear-gradient(135deg, #991b1b 0%, #7f1d1d 100%); /* Red gradient */
                border: none;
                border-radius: 12px;
                color: white;
                font-size: 15px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.3s ease;
                white-space: nowrap;
              }

              .subscribe-btn:hover:not(:disabled) {
                transform: translateY(-2px);
                box-shadow: 0 10px 25px -5px rgba(139, 0, 0, 0.5);
              }

              .subscribe-btn:disabled {
                opacity: 0.7;
                cursor: not-allowed;
              }

              /* Success Message */
              .success-message {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 10px;
                padding: 16px;
                background: rgba(34, 197, 94, 0.1);
                border: 1px solid rgba(34, 197, 94, 0.3);
                border-radius: 12px;
                color: #4ade80;
                font-size: 14px;
                margin-bottom: 24px;
                animation: slideUp 0.5s ease-out;
              }

              .check-icon {
                width: 20px;
                height: 20px;
              }

              /* Loading Dots */
              .loading-indicator {
                display: flex;
                justify-content: center;
                gap: 8px;
                margin-top: 8px;
              }

              /* Password Section */
              .password-section {
                margin-top: 24px;
              }

              .enter-website-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                padding: 14px 32px;
                background: linear-gradient(135deg, #1e3a8a 0%, #1e1b4b 100%);
                border: 1px solid rgba(99, 102, 241, 0.5);
                border-radius: 14px;
                color: #e0e7ff;
                font-size: 15px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.3s ease;
                letter-spacing: 0.3px;
              }

              .enter-website-btn:hover {
                transform: translateY(-2px);
                box-shadow: 0 10px 30px -8px rgba(99, 102, 241, 0.6);
                border-color: rgba(129, 140, 248, 0.8);
              }

              .password-form {
                display: flex;
                flex-direction: column;
                gap: 10px;
              }

              .password-input-row {
                display: flex;
                gap: 12px;
                padding: 6px;
                background: rgba(15, 23, 42, 0.6);
                border: 1px solid rgba(99, 102, 241, 0.3);
                border-radius: 16px;
              }

              .password-input-wrapper {
                flex: 1;
                position: relative;
                display: flex;
                align-items: center;
              }

              .password-input-wrapper .email-input {
                padding-inline-end: 44px;
                width: 100%;
              }

              .password-visibility-btn {
                position: absolute;
                inset-inline-end: 10px;
                background: none;
                border: none;
                color: #64748b;
                cursor: pointer;
                padding: 4px;
                display: flex;
                align-items: center;
              }

              .password-visibility-btn:hover {
                color: #94a3b8;
              }

              .password-error {
                color: #f87171;
                font-size: 13px;
                text-align: center;
                margin: 0;
              }

              .password-back-btn {
                background: none;
                border: none;
                color: #64748b;
                font-size: 13px;
                cursor: pointer;
                padding: 4px 0;
                text-align: start;
              }

              .password-back-btn:hover {
                color: #94a3b8;
              }

              .bounce-dot {
                width: 10px;
                height: 10px;
                background: rgba(139, 0, 0, 0.6);
                border-radius: 50%;
                animation: bounce 1.4s infinite ease-in-out;
              }

              @keyframes bounce {
                0%, 80%, 100% {
                  transform: translateY(0);
                  opacity: 0.5;
                }
                40% {
                  transform: translateY(-12px);
                  opacity: 1;
                }
              }

              .loading-dots span {
                animation: dots 1.4s infinite;
              }

              .loading-dots span:nth-child(2) {
                animation-delay: 0.2s;
              }

              .loading-dots span:nth-child(3) {
                animation-delay: 0.4s;
              }

              @keyframes dots {
                0%, 100% { opacity: 0; }
                50% { opacity: 1; }
              }

              /* Footer */
              .footer-text {
                margin-top: 32px;
                color: #64748b;
                font-size: 14px;
                display: flex;
                align-items: center;
                gap: 8px;
              }

              .sparkle {
                animation: sparkle 2s infinite ease-in-out;
              }

              /* RTL overrides for chat widget positioning */
              ${z?`
              .chat-en .fixed.bottom-6.right-6 {
                right: auto !important;
                left: 1.5rem !important;
              }
              .chat-en .fixed.bottom-24.right-6 {
                right: auto !important;
                left: 1.5rem !important;
              }
              `:``}

        .language-switcher {
          position: fixed;
          bottom: 16px;
          z-index: 9999;
          display: flex;
          flex-direction: column;
          gap: 6px;
          color: #e2e8f0;
        }

        .language-pill {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 14px;
          border-radius: 9999px;
          background: rgba(15, 23, 42, 0.9);
          border: 1px solid rgba(148, 163, 184, 0.4);
          box-shadow: 0 10px 25px -10px rgba(0,0,0,0.7);
          backdrop-filter: blur(12px);
          cursor: pointer;
          font-size: 13px;
        }

        .language-flag {
          padding: 4px 8px;
          border-radius: 9999px;
          background: rgba(30, 64, 175, 0.4);
          font-weight: 600;
          letter-spacing: 0.5px;
        }

        .language-name {
          white-space: nowrap;
          max-width: 120px;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .language-chevron .chevron-icon {
          width: 16px;
          height: 16px;
          opacity: 0.8;
          transition: transform 0.15s ease-out;
        }

        .language-chevron .chevron-icon.chevron-open {
          transform: rotate(180deg);
        }

        .language-pill:hover {
          border-color: rgba(129, 140, 248, 0.9);
          box-shadow: 0 15px 35px -12px rgba(129, 140, 248, 0.7);
        }

        .language-menu {
          position: absolute;
          bottom: 44px;
          inset-inline-start: 0;
          min-width: 180px;
          background: rgba(15,23,42,0.97);
          border-radius: 16px;
          border: 1px solid rgba(148, 163, 184, 0.5);
          box-shadow: 0 18px 45px -18px rgba(15, 23, 42, 0.9);
          padding: 6px;
          display: flex;
          flex-direction: column;
          gap: 4px;
          backdrop-filter: blur(18px);
          z-index: 10000;
        }

        .language-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 10px;
          border-radius: 9999px;
          background: transparent;
          border: none;
          color: #e2e8f0;
          font-size: 12px;
          cursor: pointer;
          text-align: start;
        }

        .language-item:hover {
          background: rgba(148, 163, 184, 0.18);
        }

        .language-item-active {
          background: rgba(79, 70, 229, 0.32);
        }

        .language-item-code {
          font-weight: 600;
          opacity: 0.9;
          min-width: 38px;
        }

        .language-item-name {
          flex: 1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

              @keyframes sparkle {
                0%, 100% {
                  transform: scale(1) rotate(0deg);
                  opacity: 1;
                }
                50% {
                  transform: scale(1.2) rotate(15deg);
                  opacity: 0.8;
                }
              }

              /* Responsive */
              @media (max-width: 640px) {
                .glass-card {
                  padding: 32px 20px;
                }

                .countdown-value {
                  width: 60px;
                  height: 60px;
                  font-size: 22px;
                }

                .countdown-separator {
                  display: none;
                }

                .input-wrapper {
                  flex-direction: column;
                }

                .subscribe-btn {
                  width: 100%;
                }
              }
            `})]})};document.addEventListener(`DOMContentLoaded`,()=>{let e=document.getElementById(`coming-soon-root`);if(!e)return;let t=e=>{if(!e)return null;try{return JSON.parse(atob(e))}catch{return null}},n=e.dataset.title||`Coming Soon`,r=e.dataset.message||`We're working hard to bring you something amazing. Stay tuned!`,i=e.dataset.launchDate,a=e.dataset.showCountdown!==`false`,l=e.dataset.showEmailForm===`true`,u=t(e.dataset.languages),d=t(e.dataset.currentLanguage),f=t(e.dataset.translations),p=t(e.dataset.allTranslations),h=e.dataset.chatEnabled===`true`,g=e.dataset.passwordRequired===`true`;try{window.__comingSoonTranslations=f||{},window.__comingSoonTranslationsAll=p||{}}catch{window.__comingSoonTranslations={},window.__comingSoonTranslationsAll={}}(0,o.createRoot)(e).render((0,c.jsx)(s.StrictMode,{children:(0,c.jsx)(m,{title:n,message:r,launchDate:i,showCountdown:a,showEmailForm:l,languages:u||[],currentLanguage:d||void 0,translationsMap:window.__comingSoonTranslationsAll||{},chatEnabled:h,passwordRequired:g})}))});