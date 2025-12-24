import{r as p,j as e,c as B,G as I}from"./client-DElnbx9j.js";import{g as Y}from"./translation-CgxO4QaA.js";import{C as F}from"./ChatWidget-LVaUlCKB.js";import"./app-BP-FZ2gi.js";import"./button-CKfl2Hw_.js";import"./index-DgUhJWYd.js";import"./clsx-B-dksMZM.js";import"./utils-B0zHXxw-.js";import"./input-DyJeZcwr.js";import"./eye-off-l17Fh9yj.js";import"./createLucideIcon-BE_IXvh2.js";import"./eye-BfA2mDap.js";import"./textarea-DTR570vA.js";import"./x-Dujw6i0B.js";import"./star-BVWTIxAc.js";import"./loader-circle-CmpZhKlR.js";import"./send-CqHqOzo9.js";const U=({size:t,color:o,delay:i,duration:r,initialX:c,initialY:l})=>e.jsx("div",{className:"floating-orb",style:{width:t,height:t,background:o,left:`${c}%`,top:`${l}%`,animationDelay:`${i}s`,animationDuration:`${r}s`}}),W=({index:t})=>{const o=Math.random()*100,i=Math.random()*5,r=15+Math.random()*10,c=2+Math.random()*3;return e.jsx("div",{className:"particle",style:{left:`${o}%`,width:c,height:c,animationDelay:`${i}s`,animationDuration:`${r}s`}})},O=({targetDate:t,labels:o})=>{const i=p.useCallback(()=>{const n=+t-+new Date;return n>0?{days:Math.floor(n/864e5),hours:Math.floor(n/36e5%24),minutes:Math.floor(n/1e3/60%60),seconds:Math.floor(n/1e3%60)}:{days:0,hours:0,minutes:0,seconds:0}},[t]),[r,c]=p.useState(i());p.useEffect(()=>{const n=setInterval(()=>{c(i())},1e3);return()=>clearInterval(n)},[i]);const l=[{value:r.days,label:o?.days||"Days"},{value:r.hours,label:o?.hours||"Hours"},{value:r.minutes,label:o?.minutes||"Minutes"},{value:r.seconds,label:o?.seconds||"Seconds"}];return e.jsx("div",{className:"countdown-container",children:l.map((n,u)=>e.jsxs("div",{className:"countdown-unit",children:[e.jsx("div",{className:"countdown-value",children:String(n.value).padStart(2,"0")}),e.jsx("div",{className:"countdown-label",children:n.label}),u<l.length-1&&e.jsx("div",{className:"countdown-separator",children:":"})]},n.label))})},G=({title:t="Coming Soon",message:o="We're working hard to bring you something amazing. Stay tuned!",launchDate:i,showCountdown:r=!0,showEmailForm:c=!1,languages:l=[],currentLanguage:n,translationsMap:u={},chatEnabled:w=!1})=>{const[x,y]=p.useState(""),[f,N]=p.useState(!1),[m,_]=p.useState(!1),T=p.useMemo(()=>{if(console.log("launchDate received:",i),i){const a=new Date(i);return console.log("Parsed targetDate:",a),console.log("Current date:",new Date),console.log("Time difference (ms):",a.getTime()-new Date().getTime()),console.log("Time difference (days):",(a.getTime()-new Date().getTime())/(1e3*60*60*24)),isNaN(a.getTime())?(console.error("Invalid date parsed from launchDate:",i),new Date(Date.now()+720*60*60*1e3)):a}return console.log("No launchDate provided, using default 30 days"),new Date(Date.now()+720*60*60*1e3)},[i]),[v,z]=p.useState(n?.code||l[0]?.code||"en"),b=l.find(a=>a.code===v)||n||l[0]||null,g=(b?.direction??"ltr")==="rtl",C=g?"rtl":"ltr",[D,L]=p.useState(u[v]||window.__comingSoonTranslations||{}),[k,h]=p.useState(!1),s=(a,d)=>Y(D,a,d),M=s("coming_soon.title",t||"Coming Soon"),E=s("coming_soon.message",o||"We're working hard to bring you something amazing. Stay tuned!"),R=async a=>{a.preventDefault(),x&&(_(!0),await new Promise(d=>setTimeout(d,1500)),N(!0),_(!1))},$=[{size:400,color:"radial-gradient(circle, rgba(139, 0, 0, 0.4) 0%, transparent 70%)",delay:0,duration:20,x:10,y:20},{size:300,color:"radial-gradient(circle, rgba(30, 58, 138, 0.35) 0%, transparent 70%)",delay:2,duration:25,x:70,y:60},{size:350,color:"radial-gradient(circle, rgba(153, 27, 27, 0.3) 0%, transparent 70%)",delay:4,duration:22,x:80,y:10},{size:250,color:"radial-gradient(circle, rgba(30, 64, 175, 0.35) 0%, transparent 70%)",delay:1,duration:18,x:20,y:70},{size:200,color:"radial-gradient(circle, rgba(185, 28, 28, 0.25) 0%, transparent 70%)",delay:3,duration:24,x:50,y:40}];return e.jsxs("div",{className:"coming-soon-container",dir:C,children:[e.jsxs("div",{className:"animated-background",children:[$.map((a,d)=>e.jsx(U,{size:a.size,color:a.color,delay:a.delay,duration:a.duration,initialX:a.x,initialY:a.y},d)),Array.from({length:30}).map((a,d)=>e.jsx(W,{index:d},d)),e.jsx("div",{className:"grid-overlay"})]}),e.jsxs("div",{className:"content-wrapper",children:[e.jsxs("div",{className:"glass-card",children:[e.jsxs("div",{className:"status-badge",children:[e.jsx("span",{className:"badge-dot"}),e.jsx("span",{children:s("coming_soon.status_badge","Under Construction")})]}),e.jsx("h1",{className:"main-title",children:M}),e.jsx("p",{className:"subtitle",children:E}),r&&e.jsx(O,{targetDate:T,labels:{days:s("coming_soon.countdown.days","Days"),hours:s("coming_soon.countdown.hours","Hours"),minutes:s("coming_soon.countdown.minutes","Minutes"),seconds:s("coming_soon.countdown.seconds","Seconds")}}),c&&!f&&e.jsx("form",{onSubmit:R,className:"email-form",children:e.jsxs("div",{className:"input-wrapper",children:[e.jsx("input",{type:"email",value:x,onChange:a=>y(a.target.value),placeholder:s("coming_soon.email_placeholder","Enter your email"),className:"email-input",required:!0}),e.jsx("button",{type:"submit",className:"subscribe-btn",disabled:m,children:m?e.jsxs("span",{className:"loading-dots",children:[e.jsx("span",{children:"."}),e.jsx("span",{children:"."}),e.jsx("span",{children:"."})]}):s("coming_soon.email_submit","Notify Me")})]})}),f&&e.jsxs("div",{className:"success-message",children:[e.jsx("svg",{className:"check-icon",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",children:e.jsx("polyline",{points:"20,6 9,17 4,12",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round"})}),e.jsx("span",{children:s("coming_soon.email_success","You're on the list! We'll notify you when we launch.")})]}),e.jsxs("div",{className:"loading-indicator",children:[e.jsx("div",{className:"bounce-dot",style:{animationDelay:"0s"}}),e.jsx("div",{className:"bounce-dot",style:{animationDelay:"0.15s"}}),e.jsx("div",{className:"bounce-dot",style:{animationDelay:"0.3s"}})]})]}),e.jsxs("div",{className:"footer-text",children:[e.jsx("span",{children:s("coming_soon.footer_text","Crafting something special")}),e.jsx("span",{className:"sparkle",children:"✨"})]}),l.length>0&&e.jsxs("div",{className:"language-switcher",style:{left:g?"auto":"16px",right:g?"16px":"auto"},onMouseEnter:()=>h(!0),onMouseLeave:()=>h(!1),children:[e.jsxs("button",{type:"button",className:"language-pill",dir:g?"rtl":"ltr","aria-haspopup":"listbox","aria-expanded":k,onClick:()=>h(a=>!a),children:[e.jsx("span",{className:"language-flag",children:(b?.code||"en").toUpperCase()}),e.jsx("span",{className:"language-name",children:b?.native_name||b?.name||s("coming_soon.language_label","Language")}),e.jsx("span",{className:"language-chevron","aria-hidden":"true",children:e.jsx("svg",{className:`chevron-icon ${k?"chevron-open":""}`,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round",children:e.jsx("polyline",{points:"6 9 12 15 18 9"})})})]}),k&&e.jsx("div",{className:"language-menu",role:"listbox","aria-label":s("coming_soon.language_label","Language"),dir:g?"rtl":"ltr",children:l.map(a=>{const d=a.code===v;return e.jsxs("button",{type:"button",role:"option","aria-selected":d,className:`language-item ${d?"language-item-active":""}`,onClick:async()=>{const j=a.code;z(j);const S=u[j]||{};L(S),window.__comingSoonTranslations=S,h(!1);try{await fetch(`${window.location.pathname}?lang=${j}`,{method:"GET",headers:{"X-Requested-With":"XMLHttpRequest",Accept:"application/json"}})}catch(A){console.error("Failed to persist language on server:",A)}},children:[e.jsx("span",{className:"language-item-code",children:a.code.toUpperCase()}),e.jsx("span",{className:"language-item-name",children:a.native_name||a.name})]},a.code)})})]}),w&&e.jsx("div",{className:"chat-widget-wrapper",children:e.jsx(F,{})})]}),e.jsx("style",{children:`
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

              /* Animated Background */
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
                0%, 100% {
                  transform: translate(0, 0) scale(1);
                }
                25% {
                  transform: translate(30px, -40px) scale(1.05);
                }
                50% {
                  transform: translate(-20px, 20px) scale(0.95);
                }
                75% {
                  transform: translate(40px, 30px) scale(1.02);
                }
              }

              .particle {
                position: absolute;
                bottom: -10px;
                background: rgba(255, 255, 255, 0.6);
                border-radius: 50%;
                animation: rise infinite linear;
              }

              @keyframes rise {
                0% {
                  transform: translateY(0) rotate(0deg);
                  opacity: 0;
                }
                10% {
                  opacity: 0.8;
                }
                90% {
                  opacity: 0.4;
                }
                100% {
                  transform: translateY(-100vh) rotate(720deg);
                  opacity: 0;
                }
              }

              /* Ajrak Geometric Pattern Overlay */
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
              ${g?`
              .countdown-separator {
                right: auto;
                left: -12px;
              }
              `:""}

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
              ${g?`
              .chat-en .fixed.bottom-6.right-6 {
                right: auto !important;
                left: 1.5rem !important;
              }
              .chat-en .fixed.bottom-24.right-6 {
                right: auto !important;
                left: 1.5rem !important;
              }
              `:""}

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
            `})]})};document.addEventListener("DOMContentLoaded",()=>{const t=document.getElementById("coming-soon-root");if(!t)return;const o=m=>{if(!m)return null;try{return JSON.parse(atob(m))}catch{return null}},i=t.dataset.title||"Coming Soon",r=t.dataset.message||"We're working hard to bring you something amazing. Stay tuned!",c=t.dataset.launchDate,l=t.dataset.showCountdown!=="false",n=t.dataset.showEmailForm==="true",u=o(t.dataset.languages),w=o(t.dataset.currentLanguage),x=o(t.dataset.translations),y=o(t.dataset.allTranslations),f=t.dataset.chatEnabled==="true";try{window.__comingSoonTranslations=x||{},window.__comingSoonTranslationsAll=y||{}}catch{window.__comingSoonTranslations={},window.__comingSoonTranslationsAll={}}B.createRoot(t).render(e.jsx(I.StrictMode,{children:e.jsx(G,{title:i,message:r,launchDate:c,showCountdown:l,showEmailForm:n,languages:u||[],currentLanguage:w||void 0,translationsMap:window.__comingSoonTranslationsAll||{},chatEnabled:f})}))});
