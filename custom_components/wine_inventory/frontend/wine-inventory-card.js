/*!
 * Wine Inventory card (MIT). Generated from frontend/ - do not edit by hand.
 *
 * Includes Lit (https://lit.dev):
 *
 * BSD 3-Clause License
 *
 * Copyright (c) 2017 Google LLC. All rights reserved.
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 *
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the documentation
 *    and/or other materials provided with the distribution.
 *
 * 3. Neither the name of the copyright holder nor the names of its
 *    contributors may be used to endorse or promote products derived from
 *    this software without specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
var e=globalThis,t=e.ShadowRoot&&(e.ShadyCSS===void 0||e.ShadyCSS.nativeShadow)&&`adoptedStyleSheets`in Document.prototype&&`replace`in CSSStyleSheet.prototype,n=Symbol(),r=new WeakMap,i=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==n)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,n=this.t;if(t&&e===void 0){let t=n!==void 0&&n.length===1;t&&(e=r.get(n)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),t&&r.set(n,e))}return e}toString(){return this.cssText}},a=e=>new i(typeof e==`string`?e:e+``,void 0,n),o=(e,...t)=>new i(e.length===1?e[0]:t.reduce((t,n,r)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if(typeof e==`number`)return e;throw Error(`Value passed to 'css' function must be a 'css' function result: `+e+`. Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.`)})(n)+e[r+1],e[0]),e,n),s=(n,r)=>{if(t)n.adoptedStyleSheets=r.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let t of r){let r=document.createElement(`style`),i=e.litNonce;i!==void 0&&r.setAttribute(`nonce`,i),r.textContent=t.cssText,n.appendChild(r)}},c=t?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t=``;for(let n of e.cssRules)t+=n.cssText;return a(t)})(e):e,{is:l,defineProperty:u,getOwnPropertyDescriptor:d,getOwnPropertyNames:ee,getOwnPropertySymbols:te,getPrototypeOf:ne}=Object,f=globalThis,p=f.trustedTypes,re=p?p.emptyScript:``,ie=f.reactiveElementPolyfillSupport,m=(e,t)=>e,h={toAttribute(e,t){switch(t){case Boolean:e=e?re:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let n=e;switch(t){case Boolean:n=e!==null;break;case Number:n=e===null?null:Number(e);break;case Object:case Array:try{n=JSON.parse(e)}catch{n=null}}return n}},ae=(e,t)=>!l(e,t),oe={attribute:!0,type:String,converter:h,reflect:!1,useDefault:!1,hasChanged:ae};Symbol.metadata??=Symbol(`metadata`),f.litPropertyMetadata??=new WeakMap;var g=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=oe){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,t);r!==void 0&&u(this.prototype,e,r)}}static getPropertyDescriptor(e,t,n){let{get:r,set:i}=d(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:r,set(t){let a=r?.call(this);i?.call(this,t),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??oe}static _$Ei(){if(this.hasOwnProperty(m(`elementProperties`)))return;let e=ne(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(m(`finalized`)))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(m(`properties`))){let e=this.properties,t=[...ee(e),...te(e)];for(let n of t)this.createProperty(n,e[n])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[e,n]of t)this.elementProperties.set(e,n)}this._$Eh=new Map;for(let[e,t]of this.elementProperties){let n=this._$Eu(e,t);n!==void 0&&this._$Eh.set(n,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let e of n)t.unshift(c(e))}else e!==void 0&&t.push(c(e));return t}static _$Eu(e,t){let n=t.attribute;return!1===n?void 0:typeof n==`string`?n:typeof e==`string`?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return s(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&!0===n.reflect){let i=(n.converter?.toAttribute===void 0?h:n.converter).toAttribute(t,n.type);this._$Em=e,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(e,t){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let e=n.getPropertyOptions(r),i=typeof e.converter==`function`?{fromAttribute:e.converter}:e.converter?.fromAttribute===void 0?h:e.converter;this._$Em=r;let a=i.fromAttribute(t,e.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,t,n,r=!1,i){if(e!==void 0){let a=this.constructor;if(!1===r&&(i=this[e]),n??=a.getPropertyOptions(e),!((n.hasChanged??ae)(i,t)||n.useDefault&&n.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(a._$Eu(e,n))))return;this.C(e,t,n)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:r,wrapped:i},a){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,a??t??this[e]),!0!==i||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),!0===r&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[t,n]of e){let{wrapped:e}=n,r=this[t];!0!==e||this._$AL.has(t)||r===void 0||this.C(t,void 0,n,r)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};g.elementStyles=[],g.shadowRootOptions={mode:`open`},g[m(`elementProperties`)]=new Map,g[m(`finalized`)]=new Map,ie?.({ReactiveElement:g}),(f.reactiveElementVersions??=[]).push(`2.1.2`);var _=globalThis,se=e=>e,v=_.trustedTypes,ce=v?v.createPolicy(`lit-html`,{createHTML:e=>e}):void 0,y=`$lit$`,b=`lit$${Math.random().toFixed(9).slice(2)}$`,x=`?`+b,le=`<${x}>`,S=document,C=()=>S.createComment(``),w=e=>e===null||typeof e!=`object`&&typeof e!=`function`,T=Array.isArray,ue=e=>T(e)||typeof e?.[Symbol.iterator]==`function`,E=`[ 	
\f\r]`,D=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,O=/-->/g,k=/>/g,A=RegExp(`>|${E}(?:([^\\s"'>=/]+)(${E}*=${E}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,`g`),j=/'/g,de=/"/g,fe=/^(?:script|style|textarea|title)$/i,pe=e=>(t,...n)=>({_$litType$:e,strings:t,values:n}),M=pe(1),me=pe(2),N=Symbol.for(`lit-noChange`),P=Symbol.for(`lit-nothing`),he=new WeakMap,F=S.createTreeWalker(S,129);function I(e,t){if(!T(e)||!e.hasOwnProperty(`raw`))throw Error(`invalid template strings array`);return ce===void 0?t:ce.createHTML(t)}var ge=(e,t)=>{let n=e.length-1,r=[],i,a=t===2?`<svg>`:t===3?`<math>`:``,o=D;for(let t=0;t<n;t++){let n=e[t],s,c,l=-1,u=0;for(;u<n.length&&(o.lastIndex=u,c=o.exec(n),c!==null);)u=o.lastIndex,o===D?c[1]===`!--`?o=O:c[1]===void 0?c[2]===void 0?c[3]!==void 0&&(o=A):(fe.test(c[2])&&(i=RegExp(`</`+c[2],`g`)),o=A):o=k:o===A?c[0]===`>`?(o=i??D,l=-1):c[1]===void 0?l=-2:(l=o.lastIndex-c[2].length,s=c[1],o=c[3]===void 0?A:c[3]===`"`?de:j):o===de||o===j?o=A:o===O||o===k?o=D:(o=A,i=void 0);let d=o===A&&e[t+1].startsWith(`/>`)?` `:``;a+=o===D?n+le:l>=0?(r.push(s),n.slice(0,l)+y+n.slice(l)+b+d):n+b+(l===-2?t:d)}return[I(e,a+(e[n]||`<?>`)+(t===2?`</svg>`:t===3?`</math>`:``)),r]},L=class e{constructor({strings:t,_$litType$:n},r){let i;this.parts=[];let a=0,o=0,s=t.length-1,c=this.parts,[l,u]=ge(t,n);if(this.el=e.createElement(l,r),F.currentNode=this.el.content,n===2||n===3){let e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;(i=F.nextNode())!==null&&c.length<s;){if(i.nodeType===1){if(i.hasAttributes())for(let e of i.getAttributeNames())if(e.endsWith(y)){let t=u[o++],n=i.getAttribute(e).split(b),r=/([.?@])?(.*)/.exec(t);c.push({type:1,index:a,name:r[2],strings:n,ctor:r[1]===`.`?ve:r[1]===`?`?ye:r[1]===`@`?be:B}),i.removeAttribute(e)}else e.startsWith(b)&&(c.push({type:6,index:a}),i.removeAttribute(e));if(fe.test(i.tagName)){let e=i.textContent.split(b),t=e.length-1;if(t>0){i.textContent=v?v.emptyScript:``;for(let n=0;n<t;n++)i.append(e[n],C()),F.nextNode(),c.push({type:2,index:++a});i.append(e[t],C())}}}else if(i.nodeType===8){if(i.data===x)c.push({type:2,index:a});else{let e=-1;for(;(e=i.data.indexOf(b,e+1))!==-1;)c.push({type:7,index:a}),e+=b.length-1}}a++}}static createElement(e,t){let n=S.createElement(`template`);return n.innerHTML=e,n}};function R(e,t,n=e,r){if(t===N)return t;let i=r===void 0?n._$Cl:n._$Co?.[r],a=w(t)?void 0:t._$litDirective$;return i?.constructor!==a&&(i?._$AO?.(!1),a===void 0?i=void 0:(i=new a(e),i._$AT(e,n,r)),r===void 0?n._$Cl=i:(n._$Co??=[])[r]=i),i!==void 0&&(t=R(e,i._$AS(e,t.values),i,r)),t}var _e=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,r=(e?.creationScope??S).importNode(t,!0);F.currentNode=r;let i=F.nextNode(),a=0,o=0,s=n[0];for(;s!==void 0;){if(a===s.index){let t;s.type===2?t=new z(i,i.nextSibling,this,e):s.type===1?t=new s.ctor(i,s.name,s.strings,this,e):s.type===6&&(t=new xe(i,this,e)),this._$AV.push(t),s=n[++o]}a!==s?.index&&(i=F.nextNode(),a++)}return F.currentNode=S,r}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings===void 0?n._$AI(e[t]):(n._$AI(e,n,t),t+=n.strings.length-2)),t++}},z=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,r){this.type=2,this._$AH=P,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=R(this,e,t),w(e)?e===P||e==null||e===``?(this._$AH!==P&&this._$AR(),this._$AH=P):e!==this._$AH&&e!==N&&this._(e):e._$litType$===void 0?e.nodeType===void 0?ue(e)?this.k(e):this._(e):this.T(e):this.$(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==P&&w(this._$AH)?this._$AA.nextSibling.data=e:this.T(S.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,r=typeof n==`number`?this._$AC(e):(n.el===void 0&&(n.el=L.createElement(I(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(t);else{let e=new _e(r,this),n=e.u(this.options);e.p(t),this.T(n),this._$AH=e}}_$AC(e){let t=he.get(e.strings);return t===void 0&&he.set(e.strings,t=new L(e)),t}k(t){T(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,r,i=0;for(let a of t)i===n.length?n.push(r=new e(this.O(C()),this.O(C()),this,this.options)):r=n[i],r._$AI(a),i++;i<n.length&&(this._$AR(r&&r._$AB.nextSibling,i),n.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let t=se(e).nextSibling;se(e).remove(),e=t}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},B=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,r,i){this.type=1,this._$AH=P,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=i,n.length>2||n[0]!==``||n[1]!==``?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=P}_$AI(e,t=this,n,r){let i=this.strings,a=!1;if(i===void 0)e=R(this,e,t,0),a=!w(e)||e!==this._$AH&&e!==N,a&&(this._$AH=e);else{let r=e,o,s;for(e=i[0],o=0;o<i.length-1;o++)s=R(this,r[n+o],t,o),s===N&&(s=this._$AH[o]),a||=!w(s)||s!==this._$AH[o],s===P?e=P:e!==P&&(e+=(s??``)+i[o+1]),this._$AH[o]=s}a&&!r&&this.j(e)}j(e){e===P?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??``)}},ve=class extends B{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===P?void 0:e}},ye=class extends B{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==P)}},be=class extends B{constructor(e,t,n,r,i){super(e,t,n,r,i),this.type=5}_$AI(e,t=this){if((e=R(this,e,t,0)??P)===N)return;let n=this._$AH,r=e===P&&n!==P||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,i=e!==P&&(n===P||r);r&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH==`function`?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},xe=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){R(this,e)}};(0,_.litHtmlPolyfillSupport)?.(L,z),(_.litHtmlVersions??=[]).push(`3.3.3`);var Se=(e,t,n)=>{let r=n?.renderBefore??t,i=r._$litPart$;if(i===void 0){let e=n?.renderBefore??null;r._$litPart$=i=new z(t.insertBefore(C(),e),e,void 0,n??{})}return i._$AI(e),i},V=globalThis,H=class extends g{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Se(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return N}};H._$litElement$=!0,H.finalized=!0,V.litElementHydrateSupport?.({LitElement:H}),(0,V.litElementPolyfillSupport)?.({LitElement:H}),(V.litElementVersions??=[]).push(`4.2.2`);var U=`wine_inventory/`,W=[2e3,5e3,1e4,3e4];function G(e,t,n={}){return e.sendMessagePromise({type:U+t,...n})}function Ce(e,t){return e.subscribeMessage(t,{type:`${U}subscribe`},{resubscribe:!1})}function K(e){Promise.resolve().then(e).catch(()=>{})}var we=class{constructor(){this.id=0}next(){this.id+=1}isCurrent(e){return e===this.id}},Te=class{constructor(e=W){this._delays=e,this._timer=null,this._count=0}get armed(){return this._timer!==null}schedule(e){if(this._timer)return;let t=this._delays[Math.min(this._count,this._delays.length-1)];this._count+=1,this._timer=setTimeout(()=>{this._timer=null,e()},t)}cancel(){clearTimeout(this._timer),this._timer=null}reset(){this._count=0}};function Ee(e,t){customElements.get(e)||customElements.define(e,t)}function q(e){return e===`de`?`de-DE`:`en-GB`}function De(e,t){return new Intl.NumberFormat(q(t),{style:`currency`,currency:`EUR`,maximumFractionDigits:0}).format(e/100)}var J=new Map;function Oe(e){let t=e??``;return J.has(t)||J.set(t,new Intl.DateTimeFormat(`en-US`,{timeZone:e,hourCycle:`h23`,year:`numeric`,month:`2-digit`,day:`2-digit`,hour:`2-digit`,minute:`2-digit`,second:`2-digit`})),J.get(t)}function ke(e,t){let n=e instanceof Date?e:new Date(e),r={};for(let{type:e,value:i}of Oe(t).formatToParts(n))e!==`literal`&&(r[e]=Number(i));return r}var Y=(e,t=2)=>String(e).padStart(t,`0`);function Ae(e,t){let n=new Date(e);if(Number.isNaN(n.getTime()))return``;let{year:r,month:i,day:a}=ke(n,t);return`${Y(r,4)}-${Y(i)}-${Y(a)}`}function je(e,t=new Date){return Ae(t,e)}var Me=36e5;function Ne(e,t=new Date){let n=ke(t,e),r=((23-n.hour)*60+(59-n.minute))*6e4+(60-n.second)*1e3;return Math.min(Math.max(r,0)+1e3,Me)}var X={menu:`M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z`,more:`M12 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4z`,plus:`M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z`,minus:`M5 11h14v2H5z`,search:`M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z`,filter:`M3 5h18v2H3zm3 6h12v2H6zm4 6h4v2h-4z`,close:`M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6 10.6 12 5 6.4z`,sparkles:`M10 2l1.8 4.9L16.7 9l-4.9 1.8L10 15.7 8.2 10.8 3.3 9l4.9-1.9zm8 10 .9 2.4 2.4.9-2.4.9L18 18.6l-.9-2.4-2.4-.9 2.4-.9zM6 15l.7 1.8 1.8.7-1.8.7L6 20l-.7-1.8-1.8-.7 1.8-.7z`,text:`M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm1 9v2h10v-2zm0 4v2h10v-2zm0-8v2h6V7z`,camera:`M4 6h3.2l1.8-2h6l1.8 2H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm8 3.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z`,download:`M11 4h2v8.2l3.3-3.3 1.4 1.4L12 16l-5.7-5.7 1.4-1.4 3.3 3.3zM5 18h14v2H5z`,upload:`M11 16h2V7.8l3.3 3.3 1.4-1.4L12 4 6.3 9.7l1.4 1.4L11 7.8zM5 18h14v2H5z`,settings:`M3 6h10v2H3zm14 0h4v2h-4zm-2-2h2v6h-2zM3 16h4v2H3zm8 0h10v2H11zm-2-2h2v6H9z`,glass:`M6 2h12v6a6 6 0 0 1-5 5.92V20h4v2H7v-2h4v-6.08A6 6 0 0 1 6 8zm2 2v3h8V4z`,bottle:`M10 2h4v4.3c0 .8.4 1.5 1 2A4.6 4.6 0 0 1 17 12v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8a4.6 4.6 0 0 1 2-3.7c.6-.5 1-1.2 1-2zM9 13v5h6v-5z`,tag:`M4 3h7.2a2 2 0 0 1 1.4.6l8 8a2 2 0 0 1 0 2.8l-6.2 6.2a2 2 0 0 1-2.8 0l-8-8A2 2 0 0 1 2 11.2V5a2 2 0 0 1 2-2zm3.5 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z`,pencil:`M3 17.2V21h3.8L18 9.8 14.2 6zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7z`,trash:`M9 3h6l1 2h4v2H4V5h4zM6 8h12l-1 13H7z`,check:`M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z`,bottleSparkling:`M10 2h4v4.3c0 .8.4 1.5 1 2A4.6 4.6 0 0 1 17 12v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8a4.6 4.6 0 0 1 2-3.7c.6-.5 1-1.2 1-2zm.5 12a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm3-1.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zm-.5 3.8a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6z`},Z=(e,t)=>M`<svg
    class="wi-icon"
    viewBox="0 0 24 24"
    role=${t?`img`:`presentation`}
    aria-label=${t??``}
    aria-hidden=${t?`false`:`true`}
  >
    ${me`<path fill-rule="evenodd" d=${e}></path>`}
  </svg>`,Pe=(e,t=`normal`)=>M`<span class="wi-bottle ${t}" data-type=${e??`unknown`} aria-hidden="true"
    >${Z(e===`sparkling`?X.bottleSparkling:X.bottle)}</span
  >`,Fe=o`
  :host {
    --wi-type-red: #b3263e;
    --wi-type-white: #d4a72c;
    --wi-type-rose: #e2708a;
    --wi-type-sparkling: #c9b458;
    --wi-type-dessert: #e08a1e;
    --wi-type-fortified: #9a3f62;
    --wi-type-orange: #e0702a;
    --wi-type-other: #7e8a97;
    --wi-type-unknown: var(--wi-text-2, #727272);
  }

  .wi-icon {
    width: 24px;
    height: 24px;
    flex: none;
    fill: currentColor;
  }

  .wi-bottle {
    --wi-type: var(--wi-type-unknown);
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--wi-type) 16%, transparent);
    color: var(--wi-type);
  }

  .wi-bottle.small {
    width: 32px;
    height: 32px;
  }

  .wi-bottle.small .wi-icon {
    width: 20px;
    height: 20px;
  }

  .wi-bottle[data-type="red"] {
    --wi-type: var(--wi-type-red);
  }
  .wi-bottle[data-type="white"] {
    --wi-type: var(--wi-type-white);
  }
  .wi-bottle[data-type="rose"] {
    --wi-type: var(--wi-type-rose);
  }
  .wi-bottle[data-type="sparkling"] {
    --wi-type: var(--wi-type-sparkling);
  }
  .wi-bottle[data-type="dessert"] {
    --wi-type: var(--wi-type-dessert);
  }
  .wi-bottle[data-type="fortified"] {
    --wi-type: var(--wi-type-fortified);
  }
  .wi-bottle[data-type="orange"] {
    --wi-type: var(--wi-type-orange);
  }
  .wi-bottle[data-type="other"] {
    --wi-type: var(--wi-type-other);
  }
  .wi-bottle[data-type="unknown"] {
    background: transparent;
    box-shadow: inset 0 0 0 1px var(--wi-divider, rgba(0, 0, 0, 0.12));
  }

  /* Status label: tinted with the status colour, text mixed towards the
     theme's text colour so that it stays readable in light and dark mode. */
  .wi-status {
    --wi-state: var(--wi-text-2, #727272);
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    padding: 1px 8px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--wi-state) 16%, transparent);
    color: color-mix(in srgb, var(--wi-state) 70%, var(--wi-text, #212121));
    font-size: 0.8125rem;
    font-weight: 500;
    line-height: 1.5;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .wi-status[data-status="ready"] {
    --wi-state: var(--wi-success, #43a047);
  }
  .wi-status[data-status="due_soon"] {
    --wi-state: var(--wi-warning, #ffa600);
  }
  .wi-status[data-status="past_window"] {
    --wi-state: var(--wi-error, #db4437);
  }
  .wi-status[data-status="too_early"] {
    --wi-state: var(--wi-primary, #03a9f4);
  }
  .wi-open {
    --wi-state: var(--wi-text-2, #727272);
    display: inline-flex;
    align-items: baseline;
    gap: 4px;
    max-width: 100%;
    padding: 1px 8px;
    border-radius: 10px;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wi-state) 55%, transparent);
    color: color-mix(in srgb, var(--wi-state) 70%, var(--wi-text, #212121));
    font-size: 0.8125rem;
    font-weight: 500;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .wi-open[data-state="last_day"] {
    --wi-state: var(--wi-warning, #ffa600);
    background: color-mix(in srgb, var(--wi-state) 16%, transparent);
    box-shadow: none;
  }
  .wi-open[data-state="past"] {
    --wi-state: var(--wi-error, #db4437);
    background: color-mix(in srgb, var(--wi-state) 16%, transparent);
    box-shadow: none;
  }

  .wi-status[data-status="unknown"] {
    background: transparent;
    box-shadow: inset 0 0 0 1px var(--wi-divider, rgba(0, 0, 0, 0.12));
    color: var(--wi-text-2, #727272);
    font-weight: 400;
  }
`,Ie=(e,t)=>M`<span class="wi-status" data-status=${e}>${t}</span>`,Le=new Set([`due_soon`,`past_window`]),Re={past_window:0,due_soon:1,ready:2,too_early:3,unknown:4};function ze(e,t,n=`de-DE`){let r=new Intl.Collator(n,{sensitivity:`base`,numeric:!0}),i=(e,t)=>e===t?0:e===null?1:t===null?-1:e-t,a=(e,t)=>r.compare(e.name,t.name)||i(e.vintage,t.vintage)||r.compare(e.producer??``,t.producer??``)||e.bottle_size_ml-t.bottle_size_ml,o={name:a,vintage:(e,t)=>i(e.vintage,t.vintage)||a(e,t),priority:(e,t)=>Re[e.status]-Re[t.status]||i(e.drink_until,t.drink_until)||a(e,t)}[t];return[...e].sort(o)}var Be=`/wine-inventory`,Q={en:{title:`Wine cellar`,bottles:`Bottles`,priority:`Priority`,value:`Value`,value_approx:`approx. {amount}`,value_unvalued:`({count} without value)`,value_unknown:`unknown`,no_vintage:`no vintage`,quantity:`{count} ×`,status_past_window:`Past drinking window`,status_due_soon:`Drink soon`,nothing_due:`Nothing needs drinking soon.`,loading:`Loading …`,not_loaded:`Wine Inventory is not loaded.`,load_failed:`The wine cellar could not be loaded.`,open_panel:`Open the wine cellar`,option_title:`Title (optional)`,option_max_items:`Wines to drink soon (0–10)`,option_show_climate:`Show the cellar climate`,climate_prefix:`Cellar`,climate_since:`since {time}`,climate_temperature_high:`too warm`,climate_temperature_low:`too cold`,climate_humidity_high:`too humid`,climate_humidity_low:`too dry`,climate_no_data:`no data`},de:{title:`Weinkeller`,bottles:`Flaschen`,priority:`Priorität`,value:`Wert`,value_approx:`ca. {amount}`,value_unvalued:`({count} ohne Wert)`,value_unknown:`unbekannt`,no_vintage:`ohne Jahrgang`,quantity:`{count} ×`,status_past_window:`Trinkfenster überschritten`,status_due_soon:`Bald trinken`,nothing_due:`Nichts muss bald getrunken werden.`,loading:`Wird geladen …`,not_loaded:`Wine Inventory ist nicht geladen.`,load_failed:`Der Weinkeller konnte nicht geladen werden.`,open_panel:`Weinkeller öffnen`,option_title:`Titel (optional)`,option_max_items:`Bald zu trinkende Weine (0–10)`,option_show_climate:`Kellerklima anzeigen`,climate_prefix:`Keller`,climate_since:`seit {time}`,climate_temperature_high:`zu warm`,climate_temperature_low:`zu kalt`,climate_humidity_high:`zu feucht`,climate_humidity_low:`zu trocken`,climate_no_data:`keine Daten`}};function Ve(e){return String(e??``).toLowerCase().split(`-`)[0]===`de`?`de`:`en`}function He(e){let t=Q[e]??Q.en,n=(e,n={})=>(t[e]??Q.en[e]??e).replace(/\{(\w+)\}/g,(e,t)=>Object.hasOwn(n,t)?String(n[t]):e);return n.lang=Q[e]?e:`en`,n}function Ue(e){if(typeof e!=`object`||!e||Array.isArray(e))throw Error(`Invalid configuration`);let{title:t,max_items:n,show_climate:r}=e;if(t!=null&&typeof t!=`string`)throw Error(`title must be text`);if(n!=null&&!(Number.isInteger(n)&&n>=0&&n<=10))throw Error(`max_items must be a whole number from 0 to 10`);if(r!=null&&typeof r!=`boolean`)throw Error(`show_climate must be true or false`);return{...e,show_climate:r??!0,title:typeof t==`string`&&t.trim()!==``?t.trim():null,max_items:n??3}}function We(e){return 2+Math.max(e.max_items,1)}function Ge(e,t,n=`en-GB`){return!Array.isArray(e)||t<=0?[]:ze(e.filter(e=>{let t=Number.isInteger(e.reserved)?e.reserved:0;return e.quantity-t>0&&Le.has(e.status)}),`priority`,n).slice(0,t)}function Ke(e,t){let n=`–`;e.bottles>0&&e.unvalued_bottles>=e.bottles?n=t(`value_unknown`):e.bottles>0&&(n=t(`value_approx`,{amount:De(e.value_cents,t.lang)}));let r=e.unvalued_bottles>0?t(`value_unvalued`,{count:e.unvalued_bottles}):null;return{value:n,unvalued:r}}function qe(e){let t=e?.error??e;return t?.code===`unknown_command`||t?.code===`not_found`&&t?.translation_key===`not_loaded`?`not_loaded`:`load_failed`}var Je=new Set([`temperature_high`,`temperature_low`,`humidity_high`,`humidity_low`,`no_data`]);function Ye(e){return e?.configured?[e.temperature_entity,e.humidity_entity,e.problem_entity].filter(e=>typeof e==`string`&&e!==``):[]}function Xe(e){if(!e||e.state===`unavailable`||e.state===`unknown`)return null;let t=Number.parseFloat(e.state);return Number.isFinite(t)?t:null}function Ze(e,t,n,r){let i=Xe(e);if(i===null)return`–`;let a=new Intl.NumberFormat(r,{maximumFractionDigits:n}).format(i),o=e.attributes?.unit_of_measurement??t;return o?`${a} ${o}`:a}function Qe(e){return(Array.isArray(e?.active)?e.active.find(t=>t?.reason===e.reason):void 0)?.since??e?.since}function $e(e,t,n,r=void 0){if(!e?.configured||!e.temperature_entity)return null;let i=q(n.lang),a=[Ze(t?.[e.temperature_entity],e.temperature_unit,1,i)];e.humidity_entity&&a.push(Ze(t?.[e.humidity_entity],`%`,0,i));let o=`${n(`climate_prefix`)} ${a.join(` · `)}`,s=t?.[e.problem_entity],c=s?.state===`on`;if(c){let e=s.attributes?.reason,t=`climate_${e}`;if(o=`⚠ ${o}`,Je.has(e)){o+=` – ${n(t)}`;let e=new Date(Qe(s.attributes));if(!Number.isNaN(e.getTime())){let t=e.toLocaleTimeString(i,{hour:`2-digit`,minute:`2-digit`,hourCycle:`h23`,timeZone:r});o+=` ${n(`climate_since`,{time:t})}`}}}return{text:o,problem:c}}var et=class{constructor({onData:e,onError:t,onReady:n=()=>{},retryDelays:r=W,getTimeZone:i=()=>void 0}){this._getTimeZone=i,this._day=``,this._dayTimer=null,this._onData=e,this._onConnectionReady=n,this._onError=t,this._connection=null,this._session=new we,this._loads=0,this._unsubscribe=null,this._subscribing=!1,this._attempt=0,this._retry=new Te(r),this._onReady=()=>{this._retry.reset(),this._onConnectionReady(),this._connect(this._session.id)},this._onDisconnected=()=>{this._unsubscribe=null,this._subscribing=!1,this._attempt+=1}}get connection(){return this._connection}start(e){this.stop(),e&&(this._connection=e,e.addEventListener(`ready`,this._onReady),e.addEventListener(`disconnected`,this._onDisconnected),this._connect(this._session.id),this._day=je(this._getTimeZone()),this._armDayTimer())}_armDayTimer(){clearTimeout(this._dayTimer);let e=this._session.id;this._dayTimer=setTimeout(()=>{if(!this._session.isCurrent(e))return;let t=je(this._getTimeZone());t!==this._day&&(this._day=t,this._load(e)),this._armDayTimer()},Ne(this._getTimeZone())),this._dayTimer.unref?.()}stop(){clearTimeout(this._dayTimer),this._dayTimer=null,this._session.next(),this._unsubscribe&&K(this._unsubscribe),this._unsubscribe=null,this._subscribing=!1,this._retry.cancel(),this._connection?.removeEventListener(`ready`,this._onReady),this._connection?.removeEventListener(`disconnected`,this._onDisconnected),this._connection=null}reload(){return this._load(this._session.id)}_connect(e){return this._subscribe(e),this._load(e)}async _subscribe(e){let t=this._connection;if(!t||this._unsubscribe||this._subscribing)return;this._subscribing=!0;let n=++this._attempt,r=()=>this._session.isCurrent(e)&&n===this._attempt;try{let n=await Ce(t,()=>this._load(e));r()?this._unsubscribe=n:K(n)}catch{r()&&this._scheduleRetry(e)}finally{r()&&(this._subscribing=!1)}}async _load(e){if(!this._session.isCurrent(e)||!this._connection)return;let t=++this._loads;try{let n=await G(this._connection,`list`);if(!this._session.isCurrent(e)||t!==this._loads)return;this._unsubscribe&&this._retry.reset(),this._onData(n),!this._unsubscribe&&!this._subscribing&&this._scheduleRetry(e)}catch(n){if(!this._session.isCurrent(e)||t!==this._loads)return;this._onError(qe(n)),this._scheduleRetry(e)}}_scheduleRetry(e){this._session.isCurrent(e)&&this._retry.schedule(()=>this._connect(e))}},$=`wine-inventory-card`;function tt(){return He(Ve(document.documentElement.lang))}Ee($,class extends H{static properties={_config:{state:!0},_lang:{state:!0},_data:{state:!0},_error:{state:!0},_climate:{state:!0},_climateStates:{state:!0}};static getConfigForm(){return{schema:[{name:`title`,selector:{text:{}}},{name:`max_items`,selector:{number:{min:0,max:10,step:1,mode:`box`}}},{name:`show_climate`,selector:{boolean:{}}}],computeLabel:e=>tt()(`option_${e.name}`)}}static getStubConfig(){return{}}constructor(){super(),this._config=Ue({}),this._lang=`en`,this._data=null,this._error=null,this._climate=null,this._climateStates={},this._hass=null,this._feed=new et({getTimeZone:()=>this._hass?.config?.time_zone||void 0,onData:e=>{this._data=e,this._error=null,(!this._climate||this._climateStale)&&this._loadClimate()},onReady:()=>{this._climateStale=!0},onError:e=>{this._error=e,e===`not_loaded`&&(this._data=null)}}),this._onVisibility=()=>{document.visibilityState===`visible`&&(this._climateStale=!0,this._feed.reload())}}setConfig(e){this._config=Ue(e)}getCardSize(){return We(this._config)}set hass(e){this._hass=e,this._lang=Ve(e?.locale?.language??e?.language),this._updateClimateStates(),this.isConnected&&(e?.connection??null)!==this._feed.connection&&this._start()}_updateClimateStates(){let e={},t=!1;for(let n of Ye(this._climate))e[n]=this._hass?.states?.[n],e[n]!==this._climateStates[n]&&(t=!0);(t||Object.keys(e).length!==Object.keys(this._climateStates).length)&&(this._climateStates=e)}async _loadClimate(){let e=this._feed.connection;if(e&&!this._climateLoading){this._climateLoading=!0,this._climateStale=!1;try{let t=await G(e,`climate`);e===this._feed.connection&&(this._climate=t,this._updateClimateStates())}catch{this._climateStale=!0}finally{this._climateLoading=!1}}}get hass(){return this._hass}connectedCallback(){super.connectedCallback(),this._hass&&this._start()}disconnectedCallback(){super.disconnectedCallback(),this._stop()}_start(){this._climate=null,this._climateStale=!1,this._climateStates={},this._feed.start(this._hass?.connection),document.removeEventListener(`visibilitychange`,this._onVisibility),this._feed.connection&&document.addEventListener(`visibilitychange`,this._onVisibility)}_stop(){this._feed.stop(),document.removeEventListener(`visibilitychange`,this._onVisibility)}_open(){history.pushState(null,``,Be),window.dispatchEvent(new CustomEvent(`location-changed`,{detail:{replace:!1}}))}_onKeyDown(e){(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),this._open())}render(){let e=He(this._lang);return M`
      <ha-card
        role="link"
        tabindex="0"
        aria-label=${e(`open_panel`)}
        @click=${this._open}
        @keydown=${this._onKeyDown}
      >
        <div class="header">
          <span class="header-icon">${Z(X.glass)}</span>
          <span class="title">${this._config.title??e(`title`)}</span>
        </div>
        ${this._renderBody(e)}
      </ha-card>
    `}_renderBody(e){if(this._error===`not_loaded`)return M`<p class="message">${e(`not_loaded`)}</p>`;if(!this._data)return M`<p class="message">${e(this._error??`loading`)}</p>`;let t=this._data.summary,{value:n,unvalued:r}=Ke(t,e);return M`
      <div class="summary">
        <div class="tile">
          <span class="number">${t.bottles}</span>
          <span class="term">${e(`bottles`)}</span>
        </div>
        <div class="tile ${t.priority_bottles>0?`attention`:``}">
          <span class="number">${t.priority_bottles}</span>
          <span class="term">${e(`priority`)}</span>
        </div>
        <div class="tile value">
          <span class="number">${n}</span>
          <span class="term">${e(`value`)}</span>
          ${r?M`<span class="unvalued">${r}</span>`:P}
        </div>
      </div>
      ${this._renderClimate(e)} ${this._renderDue(e)}
      ${this._error?M`<p class="message">${e(this._error)}</p>`:P}
    `}_renderClimate(e){if(!this._config.show_climate)return P;let t=this._hass?.config?.time_zone,n=$e(this._climate,this._climateStates,e,typeof t==`string`&&t?t:void 0);return n?M`<p class="climate ${n.problem?`problem`:``}">${n.text}</p>`:P}_renderDue(e){if(this._config.max_items===0)return P;let t=Ge(this._data.wines,this._config.max_items,q(e.lang));return t.length===0?M`<p class="message">${e(`nothing_due`)}</p>`:M`
      <ul>
        ${t.map(t=>M`
            <li>
              ${Pe(t.wine_type,`small`)}
              <div class="wine">
                <span class="name">${t.name}</span>
                <span class="details">
                  <span class="vintage">${t.vintage??e(`no_vintage`)}</span>
                  ${Ie(t.status,e(`status_${t.status}`))}
                </span>
              </div>
              <span class="quantity">${e(`quantity`,{count:t.quantity})}</span>
            </li>
          `)}
      </ul>
    `}static styles=[Fe,o`
      :host {
        display: block;
        /* The card has no baseStyles of the panel; these are the theme values
           that lookStyles and the rules below read. */
        --wi-text: var(--primary-text-color, #212121);
        --wi-text-2: var(--secondary-text-color, #5f5f5f);
        --wi-primary: var(--primary-color, #03a9f4);
        --wi-divider: var(--divider-color, rgba(0, 0, 0, 0.12));
        --wi-error: var(--error-color, #db4437);
        --wi-warning: var(--warning-color, #ffa600);
        --wi-success: var(--success-color, #43a047);
      }

      ha-card {
        display: block;
        height: 100%;
        padding: 16px;
        cursor: pointer;
        box-sizing: border-box;
        color: var(--wi-text);
        container-type: inline-size;
      }

      ha-card:focus-visible {
        outline: 2px solid var(--wi-primary);
        outline-offset: 2px;
      }

      .header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 12px;
      }

      .header-icon {
        display: inline-flex;
        color: var(--wi-type-red);
      }

      .title {
        min-width: 0;
        font-size: var(--ha-card-header-font-size, 1.25rem);
        line-height: 1.3;
        overflow-wrap: anywhere;
      }

      .summary {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }

      .tile {
        display: flex;
        flex-direction: column;
        min-width: 0;
        padding: 8px 10px;
        border-radius: 12px;
        background: color-mix(in srgb, var(--wi-text) 5%, transparent);
      }

      .tile.attention {
        background: color-mix(in srgb, var(--wi-warning) 16%, transparent);
      }

      .number {
        font-size: 1.25rem;
        font-weight: 500;
        line-height: 1.3;
        font-variant-numeric: tabular-nums;
        overflow-wrap: anywhere;
      }

      .tile.value .number {
        font-size: 1rem;
        line-height: 1.6;
      }

      .tile.attention .number {
        color: color-mix(in srgb, var(--wi-warning) 70%, var(--wi-text));
      }

      .term,
      .unvalued,
      .vintage,
      .message {
        color: var(--wi-text-2);
        font-size: 0.875rem;
      }

      .unvalued {
        font-size: 0.75rem;
      }

      ul {
        list-style: none;
        margin: 12px 0 0;
        padding: 0;
      }

      li {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 0;
        border-top: 1px solid var(--wi-divider);
      }

      li:last-child {
        padding-bottom: 0;
      }

      .wine {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }

      .name {
        font-weight: 500;
        overflow-wrap: anywhere;
      }

      .details {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
        min-width: 0;
      }

      .quantity {
        flex: none;
        font-variant-numeric: tabular-nums;
      }

      .message {
        margin: 12px 0 0;
      }

      .climate {
        margin: 12px 0 0;
        font-size: 0.875rem;
        font-variant-numeric: tabular-nums;
        color: var(--wi-text-2);
        overflow-wrap: anywhere;
      }

      .climate.problem {
        color: color-mix(in srgb, var(--wi-warning) 70%, var(--wi-text));
        font-weight: 500;
      }

      .header + .message {
        margin-top: 0;
      }

      /* Narrow sections: the value gets a row of its own; in the narrowest
         the rows leave out the bottle symbol, which the panel still shows. */
      @container (max-width: 279px) {
        .summary {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .tile.value {
          grid-column: 1 / -1;
        }

        /* The status is the one word that carries the meaning; wrap it
           rather than cut it. */
        .wi-status {
          white-space: normal;
        }
      }

      @container (max-width: 199px) {
        li > .wi-bottle {
          display: none;
        }

        li {
          gap: 8px;
        }
      }
    `]}),window.customCards=window.customCards??[],window.customCards.some(e=>e.type===$)||window.customCards.push({type:$,name:`Wine Inventory`,description:`Bottles, priority, value and the wines to drink soon.`,preview:!0,documentationURL:`https://github.com/dotC0Re/wine-inventory`});