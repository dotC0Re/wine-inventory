/*!
 * Wine Inventory panel (MIT). Generated from frontend/ - do not edit by hand.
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
var e=globalThis,t=e.ShadowRoot&&(e.ShadyCSS===void 0||e.ShadyCSS.nativeShadow)&&`adoptedStyleSheets`in Document.prototype&&`replace`in CSSStyleSheet.prototype,n=Symbol(),r=new WeakMap,i=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==n)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,n=this.t;if(t&&e===void 0){let t=n!==void 0&&n.length===1;t&&(e=r.get(n)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),t&&r.set(n,e))}return e}toString(){return this.cssText}},a=e=>new i(typeof e==`string`?e:e+``,void 0,n),o=(e,...t)=>new i(e.length===1?e[0]:t.reduce((t,n,r)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if(typeof e==`number`)return e;throw Error(`Value passed to 'css' function must be a 'css' function result: `+e+`. Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.`)})(n)+e[r+1],e[0]),e,n),s=(n,r)=>{if(t)n.adoptedStyleSheets=r.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let t of r){let r=document.createElement(`style`),i=e.litNonce;i!==void 0&&r.setAttribute(`nonce`,i),r.textContent=t.cssText,n.appendChild(r)}},c=t?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t=``;for(let n of e.cssRules)t+=n.cssText;return a(t)})(e):e,{is:l,defineProperty:u,getOwnPropertyDescriptor:d,getOwnPropertyNames:f,getOwnPropertySymbols:p,getPrototypeOf:m}=Object,h=globalThis,ee=h.trustedTypes,te=ee?ee.emptyScript:``,ne=h.reactiveElementPolyfillSupport,g=(e,t)=>e,_={toAttribute(e,t){switch(t){case Boolean:e=e?te:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let n=e;switch(t){case Boolean:n=e!==null;break;case Number:n=e===null?null:Number(e);break;case Object:case Array:try{n=JSON.parse(e)}catch{n=null}}return n}},re=(e,t)=>!l(e,t),ie={attribute:!0,type:String,converter:_,reflect:!1,useDefault:!1,hasChanged:re};Symbol.metadata??=Symbol(`metadata`),h.litPropertyMetadata??=new WeakMap;var v=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=ie){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,t);r!==void 0&&u(this.prototype,e,r)}}static getPropertyDescriptor(e,t,n){let{get:r,set:i}=d(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:r,set(t){let a=r?.call(this);i?.call(this,t),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??ie}static _$Ei(){if(this.hasOwnProperty(g(`elementProperties`)))return;let e=m(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(g(`finalized`)))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(g(`properties`))){let e=this.properties,t=[...f(e),...p(e)];for(let n of t)this.createProperty(n,e[n])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[e,n]of t)this.elementProperties.set(e,n)}this._$Eh=new Map;for(let[e,t]of this.elementProperties){let n=this._$Eu(e,t);n!==void 0&&this._$Eh.set(n,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let e of n)t.unshift(c(e))}else e!==void 0&&t.push(c(e));return t}static _$Eu(e,t){let n=t.attribute;return!1===n?void 0:typeof n==`string`?n:typeof e==`string`?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return s(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&!0===n.reflect){let i=(n.converter?.toAttribute===void 0?_:n.converter).toAttribute(t,n.type);this._$Em=e,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(e,t){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let e=n.getPropertyOptions(r),i=typeof e.converter==`function`?{fromAttribute:e.converter}:e.converter?.fromAttribute===void 0?_:e.converter;this._$Em=r;let a=i.fromAttribute(t,e.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,t,n,r=!1,i){if(e!==void 0){let a=this.constructor;if(!1===r&&(i=this[e]),n??=a.getPropertyOptions(e),!((n.hasChanged??re)(i,t)||n.useDefault&&n.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(a._$Eu(e,n))))return;this.C(e,t,n)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:r,wrapped:i},a){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,a??t??this[e]),!0!==i||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),!0===r&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[t,n]of e){let{wrapped:e}=n,r=this[t];!0!==e||this._$AL.has(t)||r===void 0||this.C(t,void 0,n,r)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};v.elementStyles=[],v.shadowRootOptions={mode:`open`},v[g(`elementProperties`)]=new Map,v[g(`finalized`)]=new Map,ne?.({ReactiveElement:v}),(h.reactiveElementVersions??=[]).push(`2.1.2`);var ae=globalThis,oe=e=>e,se=ae.trustedTypes,ce=se?se.createPolicy(`lit-html`,{createHTML:e=>e}):void 0,le=`$lit$`,y=`lit$${Math.random().toFixed(9).slice(2)}$`,ue=`?`+y,de=`<${ue}>`,fe=document,pe=()=>fe.createComment(``),me=e=>e===null||typeof e!=`object`&&typeof e!=`function`,he=Array.isArray,ge=e=>he(e)||typeof e?.[Symbol.iterator]==`function`,_e=`[ 	
\f\r]`,ve=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,ye=/-->/g,be=/>/g,xe=RegExp(`>|${_e}(?:([^\\s"'>=/]+)(${_e}*=${_e}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,`g`),Se=/'/g,Ce=/"/g,we=/^(?:script|style|textarea|title)$/i,Te=e=>(t,...n)=>({_$litType$:e,strings:t,values:n}),b=Te(1),x=Te(2),S=Symbol.for(`lit-noChange`),C=Symbol.for(`lit-nothing`),Ee=new WeakMap,De=fe.createTreeWalker(fe,129);function Oe(e,t){if(!he(e)||!e.hasOwnProperty(`raw`))throw Error(`invalid template strings array`);return ce===void 0?t:ce.createHTML(t)}var ke=(e,t)=>{let n=e.length-1,r=[],i,a=t===2?`<svg>`:t===3?`<math>`:``,o=ve;for(let t=0;t<n;t++){let n=e[t],s,c,l=-1,u=0;for(;u<n.length&&(o.lastIndex=u,c=o.exec(n),c!==null);)u=o.lastIndex,o===ve?c[1]===`!--`?o=ye:c[1]===void 0?c[2]===void 0?c[3]!==void 0&&(o=xe):(we.test(c[2])&&(i=RegExp(`</`+c[2],`g`)),o=xe):o=be:o===xe?c[0]===`>`?(o=i??ve,l=-1):c[1]===void 0?l=-2:(l=o.lastIndex-c[2].length,s=c[1],o=c[3]===void 0?xe:c[3]===`"`?Ce:Se):o===Ce||o===Se?o=xe:o===ye||o===be?o=ve:(o=xe,i=void 0);let d=o===xe&&e[t+1].startsWith(`/>`)?` `:``;a+=o===ve?n+de:l>=0?(r.push(s),n.slice(0,l)+le+n.slice(l)+y+d):n+y+(l===-2?t:d)}return[Oe(e,a+(e[n]||`<?>`)+(t===2?`</svg>`:t===3?`</math>`:``)),r]},Ae=class e{constructor({strings:t,_$litType$:n},r){let i;this.parts=[];let a=0,o=0,s=t.length-1,c=this.parts,[l,u]=ke(t,n);if(this.el=e.createElement(l,r),De.currentNode=this.el.content,n===2||n===3){let e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;(i=De.nextNode())!==null&&c.length<s;){if(i.nodeType===1){if(i.hasAttributes())for(let e of i.getAttributeNames())if(e.endsWith(le)){let t=u[o++],n=i.getAttribute(e).split(y),r=/([.?@])?(.*)/.exec(t);c.push({type:1,index:a,name:r[2],strings:n,ctor:r[1]===`.`?Fe:r[1]===`?`?Ie:r[1]===`@`?Le:Pe}),i.removeAttribute(e)}else e.startsWith(y)&&(c.push({type:6,index:a}),i.removeAttribute(e));if(we.test(i.tagName)){let e=i.textContent.split(y),t=e.length-1;if(t>0){i.textContent=se?se.emptyScript:``;for(let n=0;n<t;n++)i.append(e[n],pe()),De.nextNode(),c.push({type:2,index:++a});i.append(e[t],pe())}}}else if(i.nodeType===8){if(i.data===ue)c.push({type:2,index:a});else{let e=-1;for(;(e=i.data.indexOf(y,e+1))!==-1;)c.push({type:7,index:a}),e+=y.length-1}}a++}}static createElement(e,t){let n=fe.createElement(`template`);return n.innerHTML=e,n}};function je(e,t,n=e,r){if(t===S)return t;let i=r===void 0?n._$Cl:n._$Co?.[r],a=me(t)?void 0:t._$litDirective$;return i?.constructor!==a&&(i?._$AO?.(!1),a===void 0?i=void 0:(i=new a(e),i._$AT(e,n,r)),r===void 0?n._$Cl=i:(n._$Co??=[])[r]=i),i!==void 0&&(t=je(e,i._$AS(e,t.values),i,r)),t}var Me=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,r=(e?.creationScope??fe).importNode(t,!0);De.currentNode=r;let i=De.nextNode(),a=0,o=0,s=n[0];for(;s!==void 0;){if(a===s.index){let t;s.type===2?t=new Ne(i,i.nextSibling,this,e):s.type===1?t=new s.ctor(i,s.name,s.strings,this,e):s.type===6&&(t=new Re(i,this,e)),this._$AV.push(t),s=n[++o]}a!==s?.index&&(i=De.nextNode(),a++)}return De.currentNode=fe,r}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings===void 0?n._$AI(e[t]):(n._$AI(e,n,t),t+=n.strings.length-2)),t++}},Ne=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,r){this.type=2,this._$AH=C,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=je(this,e,t),me(e)?e===C||e==null||e===``?(this._$AH!==C&&this._$AR(),this._$AH=C):e!==this._$AH&&e!==S&&this._(e):e._$litType$===void 0?e.nodeType===void 0?ge(e)?this.k(e):this._(e):this.T(e):this.$(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==C&&me(this._$AH)?this._$AA.nextSibling.data=e:this.T(fe.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,r=typeof n==`number`?this._$AC(e):(n.el===void 0&&(n.el=Ae.createElement(Oe(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(t);else{let e=new Me(r,this),n=e.u(this.options);e.p(t),this.T(n),this._$AH=e}}_$AC(e){let t=Ee.get(e.strings);return t===void 0&&Ee.set(e.strings,t=new Ae(e)),t}k(t){he(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,r,i=0;for(let a of t)i===n.length?n.push(r=new e(this.O(pe()),this.O(pe()),this,this.options)):r=n[i],r._$AI(a),i++;i<n.length&&(this._$AR(r&&r._$AB.nextSibling,i),n.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let t=oe(e).nextSibling;oe(e).remove(),e=t}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},Pe=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,r,i){this.type=1,this._$AH=C,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=i,n.length>2||n[0]!==``||n[1]!==``?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=C}_$AI(e,t=this,n,r){let i=this.strings,a=!1;if(i===void 0)e=je(this,e,t,0),a=!me(e)||e!==this._$AH&&e!==S,a&&(this._$AH=e);else{let r=e,o,s;for(e=i[0],o=0;o<i.length-1;o++)s=je(this,r[n+o],t,o),s===S&&(s=this._$AH[o]),a||=!me(s)||s!==this._$AH[o],s===C?e=C:e!==C&&(e+=(s??``)+i[o+1]),this._$AH[o]=s}a&&!r&&this.j(e)}j(e){e===C?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??``)}},Fe=class extends Pe{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===C?void 0:e}},Ie=class extends Pe{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==C)}},Le=class extends Pe{constructor(e,t,n,r,i){super(e,t,n,r,i),this.type=5}_$AI(e,t=this){if((e=je(this,e,t,0)??C)===S)return;let n=this._$AH,r=e===C&&n!==C||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,i=e!==C&&(n===C||r);r&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH==`function`?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Re=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){je(this,e)}},ze={M:le,P:y,A:ue,C:1,L:ke,R:Me,D:ge,V:je,I:Ne,H:Pe,N:Ie,U:Le,B:Fe,F:Re};(0,ae.litHtmlPolyfillSupport)?.(Ae,Ne),(ae.litHtmlVersions??=[]).push(`3.3.3`);var Be=(e,t,n)=>{let r=n?.renderBefore??t,i=r._$litPart$;if(i===void 0){let e=n?.renderBefore??null;r._$litPart$=i=new Ne(t.insertBefore(pe(),e),e,void 0,n??{})}return i._$AI(e),i},Ve=globalThis,w=class extends v{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Be(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return S}};w._$litElement$=!0,w.finalized=!0,Ve.litElementHydrateSupport?.({LitElement:w}),(0,Ve.litElementPolyfillSupport)?.({LitElement:w}),(Ve.litElementVersions??=[]).push(`4.2.2`);var T={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},He=e=>(...t)=>({_$litDirective$:e,values:t}),Ue=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}},{I:We}=ze,Ge=e=>e,Ke=e=>e.strings===void 0,qe=()=>document.createComment(``),Je=(e,t,n)=>{let r=e._$AA.parentNode,i=t===void 0?e._$AB:t._$AA;if(n===void 0)n=new We(r.insertBefore(qe(),i),r.insertBefore(qe(),i),e,e.options);else{let t=n._$AB.nextSibling,a=n._$AM,o=a!==e;if(o){let t;n._$AQ?.(e),n._$AM=e,n._$AP!==void 0&&(t=e._$AU)!==a._$AU&&n._$AP(t)}if(t!==i||o){let e=n._$AA;for(;e!==t;){let t=Ge(e).nextSibling;Ge(r).insertBefore(e,i),e=t}}}return n},E=(e,t,n=e)=>(e._$AI(t,n),e),Ye={},Xe=(e,t=Ye)=>e._$AH=t,Ze=e=>e._$AH,Qe=e=>{e._$AR(),e._$AA.remove()},$e=He(class extends Ue{constructor(){super(...arguments),this.key=C}render(e,t){return this.key=e,t}update(e,[t,n]){return t!==this.key&&(Xe(e),this.key=t),n}}),D=[`drunk`,`gifted`,`other`],et=`drunk`,O=[`bought`,`gift`,`other`];function tt(e){return D.includes(e)}function nt(e){let t=String(e??``).trim();return t===``?{note:null}:[...t].length>500||/[\u0000-\u001f\u007f-\u009f]/.test(t)?{error:`error_note`}:{note:t}}function rt(e){return e.map((e,t)=>({entry:e,index:t})).sort((e,t)=>e.entry.at===t.entry.at?e.index-t.index:e.entry.at<t.entry.at?1:-1).map(({entry:e})=>e)}function it(e){let t=new Map(D.map(e=>[e,0]));for(let n of e)t.has(n.reason)&&t.set(n.reason,t.get(n.reason)+n.count);return[...t].filter(([,e])=>e>0)}function at(e,t){return it(t).map(([t,n])=>e(`consumption_summary_${t}`,{count:n})).join(` · `)}function ot(e,t,n){let r=new Date(e);return Number.isNaN(r.getTime())?``:new Intl.DateTimeFormat(t,{timeZone:n,day:`2-digit`,month:`2-digit`,year:`numeric`}).format(r)}function k(e,t,n){let r=String(e??``).trim();if(!/^\d{1,6}$/.test(r))return null;let i=Number(r);return i>=t&&i<=n?i:null}function st(e){let t=String(e??``).replace(/€/g,``).trim();if(t===``)return{cents:null};let n=/^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(t);if(!n)return{error:!0};let r=Number(n[1])*100+Number((n[2]??``).padEnd(2,`0`));return r<=1e7?{cents:r}:{error:!0}}function ct(e,t){if(e==null)return``;let n=Math.floor(e/100),r=e%100;return r===0?String(n):`${n}${t===`de`?`,`:`.`}${String(r).padStart(2,`0`)}`}function A(e){return e===`de`?`de-DE`:`en-GB`}function lt(e,t){return new Intl.NumberFormat(A(t),{style:`currency`,currency:`EUR`,maximumFractionDigits:0}).format(e/100)}function ut(e,t){return`${new Intl.NumberFormat(A(t),{maximumFractionDigits:3}).format(e/1e3)} l`}var dt=`1900-01-01`,ft=new Map;function pt(e){let t=e??``;return ft.has(t)||ft.set(t,new Intl.DateTimeFormat(`en-US`,{timeZone:e,hourCycle:`h23`,year:`numeric`,month:`2-digit`,day:`2-digit`,hour:`2-digit`,minute:`2-digit`,second:`2-digit`})),ft.get(t)}function mt(e,t){let n=e instanceof Date?e:new Date(e),r={};for(let{type:e,value:i}of pt(t).formatToParts(n))e!==`literal`&&(r[e]=Number(i));return r}var ht=(e,t=2)=>String(e).padStart(t,`0`);function j(e,t){let n=new Date(e);if(Number.isNaN(n.getTime()))return``;let{year:r,month:i,day:a}=mt(n,t);return`${ht(r,4)}-${ht(i)}-${ht(a)}`}function gt(e,t){return j(e,t).slice(0,7)}function _t(e,t=new Date){return mt(t,e).year}function M(e,t=new Date){return j(t,e)}function vt(e){let t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(e??``));if(!t)return!1;let[n,r,i]=t.slice(1).map(Number),a=new Date(Date.UTC(n,r-1,i));return a.getUTCFullYear()===n&&a.getUTCMonth()===r-1&&a.getUTCDate()===i}function yt(e,t,n,r,i){let a=Date.UTC(e,t-1,n,r),o=a;for(let e=0;e<2;e+=1){let e=mt(o,i),t=Date.UTC(e.year,e.month-1,e.day,e.hour,e.minute);o+=a-t}return o}function bt(e,t,n=new Date){if(!vt(e)||e<`1900-01-01`||e>M(t,n))return null;let[r,i,a]=e.split(`-`).map(Number),o=yt(r,i,a,12,t);return new Date(Math.min(o,n.getTime())).toISOString()}var xt=`bought`,St=[`out`,`in`];function Ct(e){return O.includes(e)}function wt(e){let t=String(e??``).trim();return t===``?{source:null}:[...t].length>100||/[\u0000-\u001f\u007f-\u009f]/.test(t)?{error:`error_source`}:{source:t}}function Tt(e=``){return{type:xt,source:``,price:``,day:e,note:``}}function Et(e,t,n){let r={...e,[t]:n};return t===`type`&&n!==`bought`&&(r.price=``),r}function Dt(e,t,n){return{type:Ct(e?.source_type)?e.source_type:xt,source:e?.source??``,price:ct(e?.price_cents??null,t),day:e?.at?j(e.at,n):``,note:e?.note??``}}function Ot(e,{timeZone:t,unchangedDay:n=null,now:r=new Date}={}){let i={},a=Ct(e.type)?e.type:xt,{source:o,error:s}=wt(e.source);s&&(i.source=s);let c=null;if(a===`bought`){let t=st(e.price);t.error?i.price=`error_value`:c=t.cents}let{note:l,error:u}=nt(e.note);u&&(i.note=u);let d={source_type:a,source:o,price_cents:c,note:l},f=String(e.day??``).trim();if(f!==``&&f!==(n??M(t,r))){let e=bt(f,t,r);e?d.at=e:i.day=`error_date`}else f===``&&n!==null&&(i.day=`error_date`);return{origin:d,errors:i}}function kt(e){return e.source_type===`bought`&&e.source===null&&e.price_cents===null&&e.note===null&&e.at===void 0}function At(e){if(!e||kt(e))return{};let t={source_type:e.source_type};return e.source!==null&&(t.source=e.source),e.price_cents!==null&&(t.price_cents=e.price_cents),e.note!==null&&(t.origin_note=e.note),e.at!==void 0&&(t.at=e.at),t}function jt(e){if(!e||kt(e))return null;let t={source_type:e.source_type};for(let n of[`source`,`price_cents`,`note`,`at`])e[n]!==null&&e[n]!==void 0&&(t[n]=e[n]);return t}function Mt(e){let t={source_type:e.source_type,source:e.source,price_cents:e.price_cents,note:e.note};return e.at!==void 0&&(t.at=e.at),t}function Nt(e,t){return[`type`,`source`,`price`,`day`,`note`].some(n=>String(e[n]??``).trim()!==String(t[n]??``).trim())}function Pt(e){let t=Object.fromEntries(O.map(e=>[e,0]));for(let n of e??[])n?.source_type in t&&Number.isInteger(n.count)&&(t[n.source_type]+=n.count);return t}function Ft(e,t){let n=Pt(t),r=O.filter(e=>n[e]>0).map(t=>e(`origin_summary_${t}`,{count:n[t]}));return r.length?r.join(` · `):e(`origin_none`)}function It(e){let t=(e??[]).find(e=>e?.source_type===`bought`&&Number.isInteger(e.price_cents));return t?t.price_cents:null}function Lt(e,t){let n=e?.[t];return Array.isArray(n)?n.filter(e=>typeof e==`string`&&e!==``).slice(0,20):[]}function Rt(e){let t={};for(let n of O)t[n]=Lt(e,n);return t}function zt(e,t,n){let r=t.count,i=[];return t.source_type===`gift`&&t.source?i.push(e(`origin_line_gift_from`,{count:r,source:t.source})):(i.push(e(`origin_line_${Ct(t.source_type)?t.source_type:`other`}`,{count:r})),t.source&&i.push(t.source)),t.source_type===`bought`&&Number.isInteger(t.price_cents)&&i.push(n(t.price_cents)),i.join(` · `)}function Bt(e){return`origin_source_${Ct(e)?e:xt}`}function Vt(e,t,n){if(!Number.isInteger(n)||e?.value_cents!==null||t?.value_cents!==n)return!1;let{value_cents:r,updated_at:i,...a}=e,{value_cents:o,updated_at:s,...c}=t;return JSON.stringify(a)===JSON.stringify(c)}function N(e,t){customElements.get(e)||customElements.define(e,t)}function P(e){return String(e??``).normalize(`NFC`).toLowerCase().toUpperCase().toLowerCase().replace(/ς/g,`σ`).normalize(`NFC`).replace(/\s+/g,` `).trim()}function F(e){return P(String(e??``).normalize(`NFD`).replace(/\p{M}/gu,``))}function Ht(e){return JSON.stringify([P(e.name),P(e.producer),e.vintage??null,e.bottle_size_ml])}function Ut(e,t,n=null){let r=Ht(t);return e.filter(e=>e.id!==n&&Ht(e)===r)}function Wt(e,t){let n=F(t).split(` `).filter(Boolean);if(n.length===0)return!0;let r=F(`${e.name} ${e.producer??``} ${e.vintage??``} ${e.location??``} ${(e.tags??[]).join(` `)}`);return n.every(e=>r.includes(e))}function Gt(e,{name:t,producer:n,vintage:r},i=5){let a=F(t);if(a.length<2)return[];let o=a.split(` `),s=F(n),c=e=>{let t=F(`${e.name} ${e.producer??``}`),n=F(e.name);if(!(o.every(e=>t.includes(e))||n.length>=4&&a.includes(n)))return 0;let i=1;return n===a&&(i+=4),s&&F(e.producer).includes(s)&&(i+=2),r!=null&&e.vintage===r&&(i+=1),i};return e.map(e=>({wine:e,points:c(e)})).filter(e=>e.points>0).sort((e,t)=>t.points-e.points||e.wine.name.localeCompare(t.wine.name)).slice(0,i).map(e=>e.wine)}var Kt=[`standard`,`gas`],qt=`standard`,Jt={sparkling:{standard:[1,3],gas:[null,28]},dessert:{standard:[5,7],gas:[null,28]},fortified:{standard:[7,28],gas:[null,28]}},Yt={standard:[3,5],gas:[null,28]};function Xt(e,t){let[n,r]=(Jt[e]??Yt)[t===`gas`?`gas`:`standard`];return{min:n,max:r}}function Zt(e){return Array.isArray(e?.open_bottles)?e.open_bottles:[]}function Qt(e){return e.filter(e=>Zt(e).length>0)}function $t(e){let t=Zt(e);return t.length?t[0]:null}var en=e=>{let[t,n,r]=e.split(`-`).map(Number);return Math.round(Date.UTC(t,n-1,r)/864e5)};function tn(e,t,n=new Date){let r=j(e,t);return r===``?0:Math.max(0,en(M(t,n))-en(r))}var nn=[`fresh`,`last_day`,`past`];function rn(e,t){return!Number.isInteger(t)||e<t?`fresh`:e===t?`last_day`:`past`}function an(e,t,n=new Date){let r=tn(e.opened_at,t,n);return{record:e,days:r,state:rn(r,e.keeps_max_days)}}function on(e,t,n=new Date){let r=Zt(e).map(e=>an(e,t,n));if(r.length===0)return null;let i=r.reduce((e,t)=>nn.indexOf(t.state)>nn.indexOf(e)?t.state:e,`fresh`),a=r.reduce((e,t)=>t.days>e.days?t:e);return{records:r,count:r.length,oldestDays:a.days,state:i}}function sn(e){let t=e=>Date.parse($t(e)?.opened_at??``)||1/0;return[...e].sort((e,n)=>t(e)-t(n))}var cn={fresh:`◔`,last_day:`◑`,past:`◕`};function ln(e,t){return t===0?e(`opened_age_today`):e.count(`opened_age`,t)}function un(e,t){return t===0?e(`opened_label_today`):e.count(`opened_label`,t)}function dn(e,t){return e(`opened_state_${t}`)}function fn(e,t){let n=t.count>1?e(`opened_label_several`,{count:t.count,age:ln(e,t.oldestDays)}):un(e,t.oldestDays);return t.state===`fresh`?n:e(`opened_label_state`,{label:n,state:dn(e,t.state)})}function pn(e,t,n){return Number.isInteger(t)&&t!==n?e(`opened_span_range`,{min:t,max:n}):Number.isInteger(t)?e.count(`opened_span_days`,n):n>=14&&n%7==0?e(`opened_span_upto_weeks`,{weeks:n/7}):e(`opened_span_upto_days`,{max:n})}function mn(e,t,n,r=null){let i=Xt(t,n),a=Number.isInteger(r?.keeps_max_days),o=a?r.keeps_min_days??null:i.min,s=a?r.keeps_max_days:i.max;return Number.isInteger(s)?e(`opened_hint_${n===`gas`?`gas`:`standard`}`,{type:e(`opened_type_${t}`),span:pn(e,o,s)}):``}function hn(e,t,n,r=null){let i=mn(e,t,n,r);return i?`${i} ${e(`opened_hint_taste`)}`:``}function gn(e,t){return e(`opened_summary`,{count:t.count,age:ln(e,t.oldestDays)})}var _n=/[\u0000-\u001f\u007f-\u009f]/;function vn(e){return{day:e,preservation:qt,note:``,withdraw:!0}}function yn(e,t){return{day:j(e.opened_at,t),preservation:Kt.includes(e.preservation)?e.preservation:qt,note:e.note??``,withdraw:!1}}function bn(e,t){return e.day!==t.day||e.preservation!==t.preservation||e.note.trim()!==t.note.trim()}function xn(e,{timeZone:t,unchangedDay:n=null,now:r=new Date}={}){let i={},a={preservation:Kt.includes(e.preservation)?e.preservation:qt},o=String(e.note??``).trim();[...o].length>160||_n.test(o)?i.note=`error_opened_note`:o!==``&&(a.note=o);let s=e.day||(n===null?M(t,r):``);if(s===``)i.day=`error_date`;else if(s!==(n??M(t,r))){let e=bt(s,t,r);e===null?i.day=`error_date`:a.opened_at=e}return{fields:a,errors:i}}var Sn=[`quantity`,`open_bottles`,`updated_at`],Cn=[`reserved`,`reserved_note`];function wn(e,t){let n=Number.isInteger(e.reserved)&&e.reserved>0?e.reserved:0,r=Number.isInteger(t.quantity)&&t.quantity>0?t.quantity:0,i=Math.min(n,r);return{reserved:i,note:i>0?e.reserved_note??null:null}}function Tn(e,t){let n=e=>{let t={...e};for(let e of[...Sn,...Cn])delete t[e];return JSON.stringify(Object.entries(t).sort(([e],[t])=>e<t?-1:1))};if(n(e)!==n(t))return!1;let r=wn(e,t);return(Number.isInteger(t.reserved)&&t.reserved>0?t.reserved:0)===r.reserved&&(t.reserved_note??null)===r.note}var En=36e5;function Dn(e,t=new Date){let n=mt(t,e),r=((23-n.hour)*60+(59-n.minute))*6e4+(60-n.second)*1e3;return Math.min(Math.max(r,0)+1e3,En)}function On(){return x`<svg class="brand-logo" viewBox="4.625 3.500 907.000 247.500" aria-hidden="true" focusable="false">
    <g transform="translate(-18 0)"><g transform="translate(128 128) scale(.71) translate(-441 -222)">
    <g fill="none" stroke="currentColor" stroke-width="9" stroke-linejoin="round" stroke-linecap="round">
      <path d="M357 392 H296 V195 C296 115 361 50 441 50 C521 50 586 115 586 195 V392 H525 V238 C525 203 549 175 584 175 M298 175 C333 175 357 203 357 238 V392"/>
      <path d="M298 256 H357 M298 325 H357 M525 256 H584 M525 325 H584"/>
    </g>
    <g class="wine">
      <path d="M427 76 H455 Q461 76 461 82 V88 Q461 93 457 94 V143 C457 158 465 166 480 178 C499 194 507 212 507 238 V301 L499 296 V238 C499 216 492 200 475 185 C462 174 453 164 450 151 H432 C429 164 420 174 407 185 C390 200 383 216 383 238 V296 L375 301 V238 C375 212 383 194 402 178 C417 166 425 158 425 143 V94 Q421 93 421 88 V82 Q421 76 427 76 Z"/>
      <path d="M375 308 C414 276 468 276 507 308 L507 316 C463 289 419 289 375 316 Z"/>
      <path d="M375 348 C414 318 468 318 507 348 L507 356 C463 330 419 330 375 356 Z"/>
    </g>
    <path class="wine-low" d="M375 388 C414 359 468 359 507 388 L507 394 C463 375 419 375 375 394 Z"/>
    </g></g>
    <path d="M254 56 V200" class="rule" stroke-width="2.2" stroke-linecap="round"/>
    <g fill="currentColor">
    <path d="M302.97216796875 159.0H318.9755859375L328.716796875 121.28759765625C329.59814453125 117.9013671875 330.38671875 114.09765625 331.314453125 109.7373046875C332.2421875 114.09765625 333.0771484375 117.9013671875 333.912109375 121.28759765625L343.74609375 159.0H359.65673828125L378.2578125 89.8837890625H362.99658203125L354.87890625 124.2099609375C353.53369140625 130.240234375 352.28125 136.2705078125 351.12158203125 142.25439453125C349.91552734375 136.2705078125 348.5703125 130.240234375 347.13232421875 124.2099609375L338.6435546875 89.8837890625H324.078125L315.49658203125 124.2099609375C314.05859375 130.28662109375 312.71337890625 136.36328125 311.50732421875 142.43994140625C310.34765625 136.36328125 309.09521484375 130.28662109375 307.75 124.2099609375L299.63232421875 89.8837890625H284.41748046875Z"/>
    <path d="M382.79951171875 159.0H396.48359375V110.015625H382.79951171875ZM389.618359375 103.84619140625C394.11787109375 103.84619140625 397.411328125 100.73828125 397.411328125 96.5634765625C397.411328125 92.388671875 394.11787109375 89.28076171875 389.618359375 89.28076171875C385.11884765625 89.28076171875 381.825390625 92.388671875 381.825390625 96.5634765625C381.825390625 100.73828125 385.11884765625 103.84619140625 389.618359375 103.84619140625Z"/>
    <path d="M419.11611328125 131.77099609375C419.11611328125 124.16357421875 423.058984375 120.77734375 428.7181640625 120.77734375C434.42373046875 120.77734375 437.7171875 124.25634765625 437.7171875 130.84326171875V159.0H451.3548828125V128.33837890625C451.3548828125 115.953125 444.62880859375 108.9951171875 434.191796875 108.9951171875C427.141015625 108.9951171875 422.17763671875 112.1494140625 418.8841796875 117.7158203125V110.015625H405.43203125V159.0H419.11611328125Z"/>
    <path d="M482.70810546875003 160.11328125C494.58310546875003 160.11328125 504.04599609375003 153.3408203125 505.85507812500003 143.599609375H493.37705078125003C492.12460937500003 147.4033203125 488.46005859375003 149.86181640625 483.12558593750003 149.86181640625C475.93564453125003 149.86181640625 471.76083984375003 145.1767578125 471.52890625000003 137.9404296875H506.36533203125003V134.27587890625C506.36533203125003 119.33935546875 496.67050781250003 108.90234375 482.24423828125003 108.90234375C468.18906250000003 108.90234375 458.21591796875003 119.61767578125 458.21591796875003 134.55419921875C458.21591796875003 149.4443359375 467.86435546875003 160.11328125 482.70810546875003 160.11328125ZM471.62167968750003 129.2197265625C472.36386718750003 123.0966796875 476.39951171875003 119.29296875 482.52255859375003 119.29296875C488.69199218750003 119.29296875 492.77402343750003 123.0966796875 493.46982421875003 129.2197265625Z"/>
    <path d="M547.38505859375 89.8837890625H539.03544921875V159.0H547.38505859375Z"/>
    <path d="M567.28076171875 130.3330078125C567.28076171875 120.45263671875 573.03271484375 116.32421875 580.17626953125 116.32421875C587.50537109375 116.32421875 591.77294921875 120.63818359375 591.77294921875 129.126953125V159.0H599.65869140625V128.5703125C599.65869140625 115.53564453125 591.541015625 109.087890625 581.66064453125 109.087890625C575.44482421875 109.087890625 570.4814453125 111.63916015625 567.09521484375 117.20556640625V110.015625H559.39501953125V159.0H567.28076171875Z"/>
    <path d="M625.12080078125 159.0H633.09931640625L652.02509765625 110.015625H643.6291015625L633.19208984375 138.21875C631.80048828125 141.97607421875 630.548046875 145.7333984375 629.24921875 149.49072265625C627.99677734375 145.7333984375 626.69794921875 141.97607421875 625.30634765625 138.21875L614.73017578125 110.015625H606.19501953125Z"/>
    <path d="M678.7860351562499 160.11328125C689.4549804687499 160.11328125 697.8045898437499 153.7119140625 699.6600585937499 144.341796875H691.7743164062499C690.2899414062499 149.4443359375 685.7440429687499 152.9697265625 678.7860351562499 152.9697265625C669.5086914062499 152.9697265625 664.2206054687499 146.3828125 663.8495117187499 136.78076171875H700.4950195312499V134.6005859375C700.4950195312499 119.3857421875 691.8670898437499 108.90234375 678.2293945312499 108.90234375C665.2411132812499 108.90234375 656.0565429687499 119.71044921875 656.0565429687499 134.6005859375C656.0565429687499 149.3515625 664.4061523437499 160.11328125 678.7860351562499 160.11328125ZM663.9422851562499 130.00830078125C664.7772460937499 121.38037109375 670.2044921874999 115.953125 678.2293945312499 115.953125C686.3006835937499 115.953125 691.7743164062499 121.38037109375 692.6092773437499 130.00830078125Z"/>
    <path d="M716.6797851562499 130.3330078125C716.6797851562499 120.45263671875 722.4317382812499 116.32421875 729.5752929687499 116.32421875C736.9043945312499 116.32421875 741.1719726562499 120.63818359375 741.1719726562499 129.126953125V159.0H749.0577148437499V128.5703125C749.0577148437499 115.53564453125 740.9400390624999 109.087890625 731.0596679687499 109.087890625C724.8438476562499 109.087890625 719.8804687499999 111.63916015625 716.4942382812499 117.20556640625V110.015625H708.7940429687499V159.0H716.6797851562499Z"/>
    <path d="M781.4314453124998 110.015625H771.5046874999998V96.65625H763.6189453124998V110.015625H754.8982421874998V116.7880859375H763.6189453124998V147.9599609375C763.6189453124998 155.33544921875 767.7473632812498 159.0 776.1433593749998 159.0H781.4314453124998V152.2275390625H776.8855468749998C772.8499023437498 152.2275390625 771.5046874999998 150.9287109375 771.5046874999998 147.125V116.7880859375H781.4314453124998Z"/>
    <path d="M809.1201171874998 160.11328125C822.7114257812498 160.11328125 831.8496093749998 149.537109375 831.8496093749998 134.6005859375C831.8496093749998 119.5712890625 822.7114257812498 108.90234375 809.1201171874998 108.90234375C795.5288085937498 108.90234375 786.3906249999998 119.5712890625 786.3906249999998 134.6005859375C786.3906249999998 149.537109375 795.5288085937498 160.11328125 809.1201171874998 160.11328125ZM809.1201171874998 152.9697265625C799.8427734374998 152.9697265625 794.3691406249998 145.7333984375 794.3691406249998 134.6005859375C794.3691406249998 123.375 799.8891601562498 116.0458984375 809.1201171874998 116.0458984375C818.3510742187498 116.0458984375 823.8710937499998 123.42138671875 823.8710937499998 134.6005859375C823.8710937499998 145.68701171875 818.3974609374998 152.9697265625 809.1201171874998 152.9697265625Z"/>
    <path d="M840.3341796874997 159.0H848.2199218749997V128.8486328125C848.2199218749997 120.54541015625 852.9049804687497 116.880859375 858.3322265624997 116.880859375C860.6051757812497 116.880859375 862.5070312499997 117.251953125 863.1564453124997 117.4375V109.5517578125C862.5070312499997 109.458984375 861.2545898437497 109.2734375 859.8166015624997 109.2734375C853.6935546874997 109.2734375 849.8434570312497 112.65966796875 848.0343749999997 117.7158203125H847.8488281249997V110.015625H840.3341796874997Z"/>
    <path d="M870.6205078124997 178.3896484375H875.4447265624997C881.6141601562497 178.3896484375 886.4847656249997 174.6787109375 889.0360351562497 168.091796875L911.6263671874997 110.015625H903.2303710937497L892.8397460937497 138.21875C891.4945312499997 141.88330078125 890.1493164062497 145.5478515625 888.8504882812497 149.21240234375C887.5980468749997 145.5478515625 886.2992187499997 141.88330078125 884.9076171874997 138.21875L874.3314453124997 110.015625H865.7962890624997L884.7684570312497 158.58251953125L882.0780273437497 165.54052734375C880.5008789062497 169.62255859375 878.4598632812497 171.431640625 875.4447265624997 171.431640625H870.6205078124997Z"/>
    </g>
  </svg>`}var I={menu:`M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z`,more:`M12 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4z`,plus:`M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z`,minus:`M5 11h14v2H5z`,search:`M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z`,filter:`M3 5h18v2H3zm3 6h12v2H6zm4 6h4v2h-4z`,close:`M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6 10.6 12 5 6.4z`,sparkles:`M10 2l1.8 4.9L16.7 9l-4.9 1.8L10 15.7 8.2 10.8 3.3 9l4.9-1.9zm8 10 .9 2.4 2.4.9-2.4.9L18 18.6l-.9-2.4-2.4-.9 2.4-.9zM6 15l.7 1.8 1.8.7-1.8.7L6 20l-.7-1.8-1.8-.7 1.8-.7z`,text:`M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm1 9v2h10v-2zm0 4v2h10v-2zm0-8v2h6V7z`,camera:`M4 6h3.2l1.8-2h6l1.8 2H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm8 3.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z`,download:`M11 4h2v8.2l3.3-3.3 1.4 1.4L12 16l-5.7-5.7 1.4-1.4 3.3 3.3zM5 18h14v2H5z`,upload:`M11 16h2V7.8l3.3 3.3 1.4-1.4L12 4 6.3 9.7l1.4 1.4L11 7.8zM5 18h14v2H5z`,settings:`M3 6h10v2H3zm14 0h4v2h-4zm-2-2h2v6h-2zM3 16h4v2H3zm8 0h10v2H11zm-2-2h2v6H9z`,glass:`M6 2h12v6a6 6 0 0 1-5 5.92V20h4v2H7v-2h4v-6.08A6 6 0 0 1 6 8zm2 2v3h8V4z`,bottle:`M10 2h4v4.3c0 .8.4 1.5 1 2A4.6 4.6 0 0 1 17 12v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8a4.6 4.6 0 0 1 2-3.7c.6-.5 1-1.2 1-2zM9 13v5h6v-5z`,tag:`M4 3h7.2a2 2 0 0 1 1.4.6l8 8a2 2 0 0 1 0 2.8l-6.2 6.2a2 2 0 0 1-2.8 0l-8-8A2 2 0 0 1 2 11.2V5a2 2 0 0 1 2-2zm3.5 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z`,pencil:`M3 17.2V21h3.8L18 9.8 14.2 6zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7z`,trash:`M9 3h6l1 2h4v2H4V5h4zM6 8h12l-1 13H7z`,check:`M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z`,bottleSparkling:`M10 2h4v4.3c0 .8.4 1.5 1 2A4.6 4.6 0 0 1 17 12v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8a4.6 4.6 0 0 1 2-3.7c.6-.5 1-1.2 1-2zm.5 12a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm3-1.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zm-.5 3.8a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6z`},L=(e,t)=>b`<svg
    class="wi-icon"
    viewBox="0 0 24 24"
    role=${t?`img`:`presentation`}
    aria-label=${t??``}
    aria-hidden=${t?`false`:`true`}
  >
    ${x`<path fill-rule="evenodd" d=${e}></path>`}
  </svg>`,R=(e,t=`normal`)=>b`<span class="wi-bottle ${t}" data-type=${e??`unknown`} aria-hidden="true"
    >${L(e===`sparkling`?I.bottleSparkling:I.bottle)}</span
  >`,z=o`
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
`,kn=(e,t)=>b`<span class="wi-open" data-state=${t}
    ><span class="glyph" aria-hidden="true">${cn[t]}</span>${e}</span
  >`,An=(e,t)=>b`<span class="wi-status" data-status=${e}>${t}</span>`,jn=`wine_inventory/`,Mn=[2e3,5e3,1e4,3e4];function Nn(e,t,n={}){return e.sendMessagePromise({type:jn+t,...n})}function Pn(e,t){return e.subscribeMessage(t,{type:`${jn}subscribe`},{resubscribe:!1})}function Fn(e){Promise.resolve().then(e).catch(()=>{})}var In=class{constructor(){this.id=0}next(){this.id+=1}isCurrent(e){return e===this.id}},Ln=class{constructor(e=Mn){this._delays=e,this._timer=null,this._count=0}get armed(){return this._timer!==null}schedule(e){if(this._timer)return;let t=this._delays[Math.min(this._count,this._delays.length-1)];this._count+=1,this._timer=setTimeout(()=>{this._timer=null,e()},t)}cancel(){clearTimeout(this._timer),this._timer=null}reset(){this._count=0}},B=36e5,Rn=6e4,zn={"24h":24*B,"7d":168*B},Bn=[`24h`,`7d`],Vn=`wine_inventory.climate_range`,Hn={temperature_high:`too_warm`,temperature_low:`too_cold`,humidity_high:`too_humid`,humidity_low:`too_dry`,no_data:`no_data`},Un={temperature:.5,humidity:2},Wn=`\xA0`,Gn=e=>typeof e==`string`&&e!==``?e:null,V=e=>typeof e==`number`&&Number.isFinite(e)?e:null;function Kn(e){return!e||e.configured!==!0||!Gn(e.temperature_entity)?{configured:!1}:{configured:!0,temperature_entity:e.temperature_entity,humidity_entity:Gn(e.humidity_entity),temperature_min:V(e.temperature_min)??10,temperature_max:V(e.temperature_max)??15,temperature_unit:e.temperature_unit===`°F`?`°F`:`°C`,humidity_min:V(e.humidity_min)??50,humidity_max:V(e.humidity_max)??80,delay_minutes:V(e.delay_minutes)??30,problem_entity:Gn(e.problem_entity),warning_entity:Gn(e.warning_entity)}}function qn(e){return!!e?.configured}function Jn(e,t,n){return t===n?e:t===`°C`&&n===`°F`?e*9/5+32:t===`°F`&&n===`°C`?(e-32)*5/9:e}function Yn(e){let t=e?.state;if(typeof t!=`string`||t.trim()===``)return null;let n=Number(t);return Number.isFinite(n)?n:null}function Xn(e,t,n,r){return Number.isFinite(t)?t>r?e===`temperature`?`too_warm`:`too_humid`:t<n?e===`temperature`?`too_cold`:`too_dry`:`in_range`:`no_data`}function Zn(e,t,n){let r=e===`temperature`?n.temperature_unit:`%`,i=t?.attributes?.unit_of_measurement,a=Yn(t);a!==null&&e===`temperature`&&(i===`°C`||i===`°F`)&&(a=Jn(a,i,r));let o=n[`${e}_min`],s=n[`${e}_max`];return{kind:e,entityId:e===`temperature`?n.temperature_entity:n.humidity_entity,value:a,unit:r,sensorUnit:i??r,min:o,max:s,status:Xn(e,a,o,s)}}function Qn(e){if(typeof e!=`string`)return null;let t=Date.parse(e);return Number.isNaN(t)?null:t}function $n(e){return(Array.isArray(e?.active)?e.active.find(t=>t?.reason===e.reason):void 0)?.since??e?.since}function er(e,t){if(!qn(t))return null;let n=e?.states??{},r={temperature:Zn(`temperature`,n[t.temperature_entity],t),humidity:t.humidity_entity?Zn(`humidity`,n[t.humidity_entity],t):null},i=t.problem_entity?n[t.problem_entity]:void 0,a=null;if(i){let e=i.attributes??{},n=V(e.temperature);a={on:i.state===`on`,reason:Object.hasOwn(Hn,e.reason)?e.reason:null,sinceMs:Qn($n(e)),temperature:n===null?null:Jn(n,`°C`,t.temperature_unit),humidity:V(e.humidity)}}let o=t.warning_entity?n[t.warning_entity]?.state:void 0,s=null;return o===`on`?s=!0:o===`off`?s=!1:typeof i?.attributes?.warning==`boolean`&&(s=i.attributes.warning),{tiles:r,problem:a,warningOn:s,lastChanged:n[t.temperature_entity]?.last_changed}}function tr(e,t){if(!qn(t))return``;let n=e?.states??{},r=[t.temperature_entity,t.humidity_entity,t.problem_entity,t.warning_entity];return JSON.stringify(r.map(e=>{let t=e?n[e]:void 0;if(!t)return null;let{reason:r,since:i,temperature:a,humidity:o,warning:s,unit_of_measurement:c}=t.attributes??{};return[t.state,r,i,a,o,s,c]}))}function nr(e,t){return!e||!t?.on?!1:t.reason===`no_data`?e.status===`no_data`:t.reason?.startsWith(`${e.kind}_`)??!1}function rr(e,t){let n=(e?.startsWith(`humidity`)?`humidity`:`temperature`)==`temperature`?t.temperature_unit===`°F`?Un.temperature*9/5:Un.temperature:Un.humidity;return e===`temperature_high`?t.temperature_max-n:e===`temperature_low`?t.temperature_min+n:e===`humidity_high`?t.humidity_max-n:e===`humidity_low`?t.humidity_min+n:null}function ir(e,t,n=1){return new Intl.NumberFormat(A(t),{minimumFractionDigits:n,maximumFractionDigits:n}).format(e)}function H(e,t,n,r){return`${ir(t,r,e===`humidity`?0:1)}${Wn}${n}`}function ar(e,t){return new Intl.NumberFormat(A(t),{maximumFractionDigits:1}).format(e)}function or(e,t,n,r){return`${ar(e,r)}–${ar(t,r)}${Wn}${n}`}var sr=new Map;function cr(e,t){let n=`${e}|${t??``}`;return sr.has(n)||sr.set(n,new Intl.DateTimeFormat(A(e),{timeZone:t,hour:`2-digit`,minute:`2-digit`,hourCycle:`h23`})),sr.get(n)}function lr(e,t,n){return cr(t,n).format(new Date(e))}function ur(e,t,n){let r=e=>Date.parse(`${j(e,n)}T00:00:00Z`);return Math.round((r(t)-r(e))/(24*B))}function dr(e,t,n,r){let i=lr(t,e.lang,r),a=ur(t,n,r);return a<=0?i:a===1?e(`climate_yesterday`,{time:i}):e(`climate_dated`,{date:new Intl.DateTimeFormat(A(e.lang),{timeZone:r,day:`numeric`,month:`short`}).format(new Date(t)),time:i})}function fr(e,t){return Object.hasOwn(Hn,t)?e(`climate_reason_${t}`):``}function pr(e,t){let n=e?.problem;if(!n?.on||!n.reason)return null;let r=null;n.reason.startsWith(`temperature`)?r=`temperature`:n.reason.startsWith(`humidity`)&&(r=`humidity`);let i=r?n[r]:null;return{reason:n.reason,sinceMs:n.sinceMs,kind:r,value:i??null,unit:r===`humidity`?`%`:t.temperature_unit}}function mr(e,t,{nowMs:n,timeZone:r}){let i=fr(e,t.reason),a=t.sinceMs===null?null:dr(e,t.sinceMs,n,r),o=t.value===null?null:H(t.kind,t.value,t.unit,e.lang);return a===null?o===null?e(`climate_banner_bare`,{reason:i}):e(`climate_banner_value`,{reason:i,value:o}):o===null?e(`climate_banner_plain`,{reason:i,time:a}):e(`climate_banner`,{reason:i,time:a,value:o})}function hr(e,t,n,{nowMs:r,timeZone:i}){let a=t.sinceMs===null?null:dr(e,t.sinceMs,r,i),o;if(t.reason===`no_data`)o=a===null?e(`climate_no_data_line`):e(`climate_since_no_data`,{time:a});else{let n=fr(e,t.reason);o=a===null?e(`climate_out_of_range`,{reason:n}):e(`climate_since_line`,{time:a,reason:n})}let s=null;if(t.reason){let r=rr(t.reason,n),i=t.reason.startsWith(`humidity`)?`humidity`:`temperature`;s=r===null?e(`climate_end_no_data`):e(`climate_end_${t.reason}`,{limit:H(i,r,i===`humidity`?`%`:n.temperature_unit,e.lang)})}return{line:o,hint:s}}function gr(e,t,n,r,{nowMs:i,timeZone:a}){if(t.status!==`no_data`)return e(`climate_target`,{range:or(t.min,t.max,t.unit,e.lang)});let o=n.problem,s=o?.[t.kind]??null;if(s===null)return e(`climate_target`,{range:or(t.min,t.max,t.unit,e.lang)});let c=H(t.kind,s,t.unit,e.lang),l=o.reason===`no_data`?o.sinceMs:Qn(n.lastChanged);return l==null?e(`climate_last`,{value:c}):e(`climate_last_at`,{value:c,time:dr(e,l,i,a)})}function _r(e){try{let t=e?.getItem(Vn);return Bn.includes(t)?t:`24h`}catch{return`24h`}}function vr(e,t){try{e?.setItem(Vn,t)}catch{}}function yr(e,t,n=e=>e){let r=e?.[t];if(!Array.isArray(r))return[];let i=[];for(let e of r){let t=V(e?.lu)??V(e?.lc);if(t===null)continue;let r=typeof e.s==`string`&&e.s.trim()!==``?Number(e.s):NaN;i.push({t:Math.round(t*1e3),v:Number.isFinite(r)?n(r):null})}return i.sort((e,t)=>e.t-t.t)}function br(e,t){let n=[];if(e.length===0)return n;let r=t??e[e.length-1].t,i=0,a=null;for(let t=Math.floor(e[0].t/B)*B;t<=r;t+=B){let r=null,o=null,s=e=>{e!==null&&(r=r===null?e:Math.min(r,e),o=o===null?e:Math.max(o,e))};for(s(a);i<e.length&&e[i].t<t+36e5;)a=e[i].v,s(a),i+=1;r!==null&&n.push({t,min:r,max:o})}return n}function xr(e){let t=null,n=null;for(let r of e)r!=null&&(t=t===null?r:Math.min(t,r),n=n===null?r:Math.max(n,r));return t===null?null:{min:t,max:n}}function Sr(e,t=300){if(e.length<=t)return e;let n=e[0].t,r=(e[e.length-1].t-n)/(t/2)||1,i=new Set,a=new Map;e.forEach((o,s)=>{if(o.v===null){i.add(s);return}let c=Math.min(Math.floor((o.t-n)/r),t),l=a.get(c)??{low:s,high:s};o.v<e[l.low].v&&(l.low=s),o.v>e[l.high].v&&(l.high=s),a.set(c,l)});for(let{low:e,high:t}of a.values())i.add(e),i.add(t);return i.add(0),i.add(e.length-1),[...i].sort((e,t)=>e-t).map(t=>e[t])}function Cr(e,t,n){let r=n-zn[t],i=e.filter(e=>e.v!==null),a=i.length>0?i[0].t:null,o={range:t,startMs:r,nowMs:n,points:[],buckets:[],extremes:null,from:null,truncated:!1};if(a===null)return o;let s=e.filter(e=>e.t>=r&&e.t<=n),c=e.filter(e=>e.t<r).at(-1);c&&c.v!==null&&(s[0]?.t??n)>r&&(s=[{t:r,v:c.v},...s]);let l=s.at(-1);l&&l.v!==null&&l.t<n&&(s=[...s,{t:n,v:l.v}]);let u=s.find(e=>e.v!==null);if(!u)return o;let d=Math.max(r,u.t),f=t===`7d`?br(s,n):[],p=xr(t===`7d`?f.flatMap(e=>[e.min,e.max]):s.map(e=>e.v));return{range:t,startMs:r,nowMs:n,points:t===`7d`?[]:Sr(s),buckets:f,extremes:p,from:d,truncated:d-r>2*Rn}}var wr={width:330,height:130,left:30,right:6,top:8,bottom:20},U=e=>Math.round(e*10)/10;function Tr(e,t){let n=e.min,r=e.max;t&&(n=Math.min(n,t.min),r=Math.max(r,t.max));let i=Math.max((r-n)*.1,(e.max-e.min)*.1,.5);return{min:n-i,max:r+i}}function Er(e,t,n){let r=mt(e,t),i=n*60,a=(r.hour*60+r.minute)%i;return(a===0&&r.second===0?0:i-a)*Rn-r.second*1e3}function Dr(e,t){let n=[],r=[];for(let i of e)t(i)?(r.length&&n.push(r),r=[]):r.push(i);return r.length&&n.push(r),n}function Or(e,t,{timeZone:n,lang:r}){if(!e?.extremes||e.from===null)return null;let{width:i,height:a,left:o,right:s,top:c,bottom:l}=wr,u=Tr(t,e.extremes),d=Math.max(e.nowMs-e.from,1),f=i-o-s,p=t=>o+f*(t-e.from)/d,m=e=>c+(a-c-l)*(u.max-e)/(u.max-u.min),h=(e,t)=>`${U(p(e))},${U(m(t))}`,ee=null,te=null;if(e.range===`7d`){let t=[],n=[];for(let r of e.buckets){let e=n.at(-1);e&&r.t-e.t>36e5&&(t.push(n),n=[]),n.push(r)}n.length&&t.push(n),te=t.map(t=>{let n=t=>Math.min(Math.max(t.t+B/2,e.from),e.nowMs);if(t.length===1){let[n]=t,r=Math.max(n.t,e.from),i=Math.min(n.t+B,e.nowMs);return`M${h(r,n.max)}L${h(i,n.max)}L${h(i,n.min)}L${h(r,n.min)}Z`}let r=t.map(e=>h(n(e),e.max)),i=t.map(e=>h(n(e),e.min)).reverse();return`M${r.join(`L`)}L${i.join(`L`)}Z`}).join(``)}else ee=Dr(e.points,e=>e.v===null).map(e=>e.length===1?`M${h(e[0].t,e[0].v)}h0.1`:`M${e.map((t,n)=>n===0?h(t.t,t.v):`${h(t.t,e[n-1].v)}L${h(t.t,t.v)}`).join(`L`)}`).join(``);let ne=e=>`${ar(e,r)}°`,g=[t.min,t.max].map(e=>({y:U(m(e)),text:ne(e)})),_=(e,t)=>{let n=U(p(e)),r=`middle`;return n-o<16?r=`start`:i-s-n<16&&(r=`end`),{x:n,text:t,anchor:r}},re=[];if(e.range===`24h`)for(let t=e.from+Er(e.from,n,6);t<=e.nowMs;t+=6*B)re.push(_(t,lr(t,r,n)));else{let t=new Intl.DateTimeFormat(A(r),{timeZone:n,weekday:`short`}),i=e.from;for(;i<e.nowMs;){let r=Math.min(i+(i===e.from?Er(i,n,24)||864e5:24*B),e.nowMs);r-i>=432e5&&re.push({x:U(p((i+r)/2)),text:t.format(new Date(i+(r-i)/2)),anchor:`middle`}),i=r}}return{width:i,height:a,plot:{left:o,right:i-s,top:c,bottom:a-l},band:{y:U(m(t.max)),height:U(m(t.min)-m(t.max))},yLabels:g,xLabels:re,line:ee,area:te,domain:u}}var kr=[`invalid_input`,`forbidden`,`not_found`,`conflict`,`duplicate`,`undo_unavailable`,`storage_error`,`ai_unavailable`],Ar={invalid_format:`invalid_input`,unauthorized:`forbidden`,unknown_command:`not_loaded`},jr=3,Mr=class extends Error{constructor(e,t=``,{key:n=``,placeholders:r={}}={}){super(t||e),this.name=`InventoryError`,this.code=e,this.detail=t,this.key=n,this.placeholders=r}};function Nr(e){return typeof e==`object`&&e&&!Array.isArray(e)?e:{}}function W(e){if(e instanceof Mr)return e;let t=e?.error??e,n=typeof t==`number`?t:t?.code;if(n===jr)return new Mr(`connection_lost`);let r=Object.hasOwn(Ar,n)?Ar[n]:n;r===`not_found`&&t?.translation_key===`not_loaded`&&(r=`not_loaded`);let i=typeof t?.message==`string`?t.message:``,a={key:typeof t?.translation_key==`string`?t.translation_key:``,placeholders:Nr(t?.translation_placeholders)};return kr.includes(r)||r===`not_loaded`?new Mr(r,i,a):new Mr(`unknown`,i)}function Pr(e){let t=W(e);return t.code===`not_found`?new Mr(`not_loaded`,t.detail,t):t}var Fr={field:`fieldname_`,subject:`subject_`},Ir=new Set([`duplicate_wine_id`,`consumption_wine_unknown`,`duplicate_consumption_id`,`archive_wine_not_empty`,`archive_wine_unused`,`duplicate_acquisition_id`,`acquisition_wine_unknown`,`duplicate_opened_id`,`opened_wine_unknown`]);function Lr(e,t){let n=`exc_${t.key}`;if(!t.key||!e.has(n))return``;let r={...t.placeholders};for(let[t,n]of Object.entries(Fr)){let i=r[t];typeof i==`string`&&e.has(n+i)&&(r[t]=e(n+i))}let i=e(n,r),a=t.placeholders.position;return a!==void 0&&!Ir.has(t.key)?e(zr(t.placeholders.log,t.detail),{position:a,text:i}):i}var Rr={wine:`exc_in_wine`,archive:`exc_in_archived`,consumption:`exc_in_consumption`,acquisition:`exc_in_acquisition`,opened:`exc_in_opened`};function zr(e,t){return Object.hasOwn(Rr,e)?Rr[e]:/^Consumption entry \d/.test(t)?`exc_in_consumption`:/^Acquisition entry \d/.test(t)?`exc_in_acquisition`:/^Archived wine \d/.test(t)?`exc_in_archived`:`exc_in_wine`}function G(e,t){let n=t.placeholders?.item,r=Br(e,t);return n===void 0?r:e(`exc_in_item`,{item:n,text:r})}function Br(e,t){let n=Lr(e,t);if(n)return n;let r=e(`server_${t.code}`);return(t.code===`invalid_input`||t.code===`unknown`)&&t.detail?`${r} ${e(`server_detail`,{message:t.detail})}`:r}var Vr=1e4;function Hr(e){return e?.key===`toast_imported`&&e.undoRevision!==void 0}function Ur(e,t){return{entry:e[t],revision:e.undoRevision}}function Wr(e,{key:t,count:n},r,i,a={}){return e?.undoRevision>r.revision?null:{key:t,count:n,params:{wine:i,stock:r.quantity,...t===`toast_removed`?{reason:a.consumption?.reason??`drunk`}:{}},undoRevision:r.revision,...a}}function Gr(e,t,n,{reason:r,note:i}={},a){return!t||!n?.consumption_id?{}:{wineId:e,consumption:{id:n.consumption_id,at:a,count:t,reason:r??`drunk`,note:i??null,rating:null}}}function Kr(e,t,n,r,i){return!(t>0)||!n?.acquisition_id?{}:{wineId:e,acquisition:{id:n.acquisition_id,at:r?.at??i,count:t,source_type:r?.source_type??`bought`,source:r?.source??null,price_cents:r?.price_cents??null,note:r?.note??null,stock_neutral:!1}}}function qr(e,t,n,r){let i={wineId:e,opened:{id:n?.opened_id??null}};return t&&n?.consumption_id&&(i.consumption={id:n.consumption_id,at:r,count:1,reason:et,note:null,rating:null}),i}function Jr(e,t,n,{reason:r,note:i,at:a,rating:o}){return e?.consumption?.id!==t||e.undoRevision===void 0?null:{...e,undoRevision:n,consumption:{...e.consumption,reason:r,note:i,...a===void 0?{}:{at:a},...o===void 0?{}:{rating:o}},params:{...e.params,reason:r}}}function Yr(e,t,n,r,i){return e?.acquisition?.id===t&&e.undoRevision!==void 0?{message:{...e,undoRevision:r,acquisition:{...e.acquisition,...i}}}:Hr(e)&&e.undoRevision===n&&e.acquisitionIds?.includes(t)?{message:{...e,undoRevision:r}}:Hr(e)?{clear:!0}:null}function Xr(e,t,n){return e?.opened?.id!==t||e.undoRevision===void 0?null:{...e,undoRevision:n}}function Zr(e,t){let n={...t.params};if(t.error){let r=G(e,t.error);return n.wine?e(`toast_error`,{wine:n.wine,message:r}):r}return n.reason!==void 0&&(n.reason=e(`reason_inline_${n.reason}`)),t.bottles!==void 0&&(n.bottles=e.count(`bottles`,t.bottles)),t.count===void 0?e(t.key,n):e.count(t.key,t.count,n)}function Qr(e){return typeof e!=`object`||!e||Array.isArray(e)?{}:Object.fromEntries(Object.entries(e).filter(([,e])=>e===null||typeof e==`string`))}var $r=class{constructor(e){this._onChange=e,this.data=null,this.connected=!1,this.stale=!0,this.loadError=null,this.message=null,this.settings=null,this.vocabulary=null,this.climate=null,this._hass=null,this._connection=null,this._active=!1,this._session=new In,this._disconnects=0,this._unsubscribe=null,this._subscribing=null,this._loading=null,this._loadAgain=!1,this._retry=new Ln(Mn),this._messageTimer=null,this._messageId=0,this._messageHeld=!1,this._pending=new Map,this._vocabularyLoading=null,this.sources=null,this._sourcesFor=null,this._sourcesLoading=null,this._sourcesLoadingFor=null,this._onReady=()=>{this._syncConnected(!0)},this._onDisconnected=()=>{this._syncConnected(!1)},this.today=``,this._dayTimer=null,this._onVisibility=()=>{document.visibilityState===`visible`&&this._tickDay(),document.visibilityState===`visible`&&this.connected&&this.refresh().then(()=>Promise.all([this.loadSettings(),this.loadClimate()]))}}get timeZone(){let e=this._hass?.config?.time_zone;return typeof e==`string`&&e?e:void 0}get writable(){return this.connected&&!this.stale&&this.data!==null}setHass(e){if(this._hass=e,e?.connection!==this._connection){let t=this._active;t&&this.detach(),this._connection=e?.connection??null,t&&this.attach()}else this._active&&this._syncConnected()}attach(){this._active=!0,this._connection&&(this._connection.addEventListener(`ready`,this._onReady),this._connection.addEventListener(`disconnected`,this._onDisconnected),document.addEventListener(`visibilitychange`,this._onVisibility),this.connected=!1,this.stale=!0,this._tickDay(),this._syncConnected())}detach(){this._active=!1,this._connection?.removeEventListener(`ready`,this._onReady),this._connection?.removeEventListener(`disconnected`,this._onDisconnected),document.removeEventListener(`visibilitychange`,this._onVisibility),clearTimeout(this._dayTimer),this._dayTimer=null,this._endSession({unsubscribe:this.connected}),this.connected=!1,this.stale=!0,this.clearMessage()}_tickDay(){if(clearTimeout(this._dayTimer),this._dayTimer=null,!this._active)return;let e=M(this.timeZone);if(e!==this.today){let t=this.today!==``&&e.slice(0,4)!==this.today.slice(0,4);this.today=e,this._onChange(),t&&this.connected&&this.refresh()}this._dayTimer=setTimeout(()=>this._tickDay(),Dn(this.timeZone)),this._dayTimer.unref?.()}_syncConnected(e){let t=e??(this._connection.connected!==!1&&this._hass?.connected!==!1);t!==this.connected&&(this.connected=t,this.stale=!0,t?(this._retry.reset(),this._start()):(this._disconnects+=1,this._endSession({unsubscribe:!1})),this._onChange())}_endSession({unsubscribe:e}){this._session.next(),e&&this._unsubscribe&&Fn(this._unsubscribe),this._unsubscribe=null,this._subscribing=null,this._loading=null,this._loadAgain=!1,this._retry.cancel()}async _start(){let e=this._session.id;await this._subscribe(),this._session.isCurrent(e)&&(await this.refresh(),this._session.isCurrent(e)&&await Promise.all([this.loadSettings(),this.loadClimate()]))}async loadClimate(){let e=this._session.id,t;try{t=Kn(await this._send(`climate`))}catch{t={configured:!1}}this._session.isCurrent(e)&&JSON.stringify(t)!==JSON.stringify(this.climate)&&(this.climate=t,this._onChange())}async setClimateWarning(e){return(await this._send(`climate_warning`,{on:!!e}))?.on===!0}async climateHistory(e,t){if(!this.connected)throw new Mr(`offline`);try{let n=await this._connection.sendMessagePromise({type:`history/history_during_period`,start_time:new Date(t).toISOString(),entity_ids:e,minimal_response:!0,no_attributes:!0,significant_changes_only:!1});return n&&typeof n==`object`?n:{}}catch(e){throw W(e)}}async loadSettings(){let e=this._session.id,t=null;try{t=await this._send(`settings`)}catch{t=null}this._session.isCurrent(e)&&JSON.stringify(t)!==JSON.stringify(this.settings)&&(this.settings=t,this._onChange())}loadVocabulary(e){if(this.vocabulary)return Promise.resolve(this.vocabulary);if(this._vocabularyLoading)return this._vocabularyLoading;let t=this._send(`vocabulary`,{language:e}).then(e=>{let t=e=>Array.isArray(e)?e.filter(e=>typeof e==`string`):[];return this.vocabulary={grapes:t(e?.grapes),regions:t(e?.regions)},this.vocabulary}).catch(()=>null).finally(()=>{this._vocabularyLoading===t&&(this._vocabularyLoading=null)});return this._vocabularyLoading=t,t}loadSources(){let e=this.data?.revision??null;if(this.sources&&this._sourcesFor===e)return Promise.resolve(this.sources);if(this._sourcesLoading&&this._sourcesLoadingFor===e)return this._sourcesLoading;this._sourcesLoadingFor=e;let t=this._send(`acquisition_sources`).then(n=>(this._sourcesLoading===t&&(this.sources=Rt(n),this._sourcesFor=e),this.sources)).catch(()=>this.sources).finally(()=>{this._sourcesLoading===t&&(this._sourcesLoading=null)});return this._sourcesLoading=t,t}_subscribe(){if(this._unsubscribe)return Promise.resolve();if(this._subscribing)return this._subscribing;let e=this._session.id,t=this._disconnects,n=async()=>{try{let n=await Pn(this._connection,t=>{this._session.isCurrent(e)&&this._onEvent(t)});this._session.isCurrent(e)?this._unsubscribe=n:t===this._disconnects&&Fn(n)}catch(t){if(!this._session.isCurrent(e))return;this.loadError=Pr(t),this._scheduleRetry(),this._onChange()}finally{this._session.isCurrent(e)&&(this._subscribing=null)}};return this._subscribing=n(),this._subscribing}_onEvent(e){e?.revision!==this.data?.revision&&this.refresh()}_scheduleRetry(){this.connected&&this._retry.schedule(()=>this._start())}retry(){this._retry.cancel(),this._retry.reset(),this._start()}refresh(){if(!this.connected)return Promise.resolve();if(this._loading)return this._loadAgain=!0,this._loading;let e=this._session.id,t=async()=>{do{this._loadAgain=!1;try{let t=await this._send(`list`);if(!this._session.isCurrent(e))return;this.data=t,this.loadError=null,this.stale=!1,this._unsubscribe&&this._retry.reset()}catch(t){if(!this._session.isCurrent(e))return;this.loadError=Pr(t),this._scheduleRetry()}this._onChange()}while(this._loadAgain);this._loading=null};return this._loading=t(),this._loading}async _send(e,t={}){if(!this.connected)throw new Mr(`offline`);try{return await Nn(this._connection,e,t)}catch(e){throw W(e)}}async _change(e,t){try{let n=await this._send(e,t);return await this.refresh(),n}catch(e){throw e.code!==`offline`&&e.code!==`connection_lost`&&await this.refresh(),e}}pendingRemovals(e){return this._pending.get(e)??0}async adjust(e,t,n,{reason:r,note:i,origin:a}={}){let o=t<0?-t:0;o&&(this._pending.set(e,this.pendingRemovals(e)+o),this._onChange());try{let s={wine_id:e,delta:t};o&&r!==void 0&&(s.reason=r),o&&i!==void 0&&(s.note=i),t>0&&a&&Object.assign(s,At(a));let c=await this._change(`adjust`,s),l=new Date().toISOString(),u={...Gr(e,o,c,{reason:r,note:i},l),...Kr(e,t,c,a,l)};return this._showBooking({key:t>0?`toast_added`:`toast_removed`,count:Math.abs(t)},c,n,u),c}finally{if(o){let t=this.pendingRemovals(e)-o;t>0?this._pending.set(e,t):this._pending.delete(e),this._onChange()}}}async loadConsumption(e){let t=await this._send(`consumption`,{wine_id:e});return{revision:t?.revision,entries:rt(Array.isArray(t?.entries)?t.entries:[])}}async loadAcquisitions(e){let t=await this._send(`acquisitions`,{wine_id:e});return{revision:t?.revision,entries:rt(Array.isArray(t?.entries)?t.entries:[])}}async history(e,{before:t,limit:n}={}){let r={...e};t&&(r.before=t),n!==void 0&&(r.limit=n);let i=await this._send(`history`,r);return{revision:i?.revision,entries:Array.isArray(i?.entries)?i.entries:[],next:typeof i?.next==`string`?i.next:null,totals:i?.totals??null,years:Array.isArray(i?.years)?i.years:[],months:Array.isArray(i?.months)?i.months:null,users:Qr(i?.users)}}async historyStats(e={}){let t={};e?.start&&(t.start=e.start),e?.end&&(t.end=e.end);let n=await this._send(`history_stats`,t),r=e=>Array.isArray(e)?e:[];return{revision:n?.revision,start:typeof n?.start==`string`?n.start:null,end:typeof n?.end==`string`?n.end:null,months:Array.isArray(n?.months)?n.months:null,totals:n?.totals??null,by_type:r(n?.by_type),top_regions:r(n?.top_regions),top_grapes:r(n?.top_grapes),top_producers:r(n?.top_producers),best_rated:r(n?.best_rated),average_value_cents:Number.isInteger(n?.average_value_cents)?n.average_value_cents:null,by_user:r(n?.by_user),users:Qr(n?.users),runway:n?.runway??null,additions:n?.additions??null}}async historyYears(){let e=this.data?.revision;if(this._years&&this._years.revision===e)return this._years.years;let[t,n]=await Promise.all([this.history({},{limit:1}),this.history({direction:`in`},{limit:1}).catch(()=>({years:[]}))]),r=[...new Set([...t.years,...n.years])].filter(Number.isInteger).sort((e,t)=>t-e);return this._years={revision:e,years:r},r}async historyCsv(e,t){return this._send(`history_csv`,{...e,language:t===`de`?`de`:`en`})}async updateConsumption(e,t,n,r,{at:i,rating:a}={}){let o={revision:e,entry_id:t,reason:n,note:r};i!==void 0&&(o.at=i),a!==void 0&&(o.rating=a);let s=await this._change(`consumption_update`,o),c=Jr(this.message,t,s.revision,{reason:n,note:r,at:i,rating:a});return c&&(this.message=c,this._onChange()),s}async deleteConsumption(e,t){let n=await this._change(`consumption_delete`,{revision:e,entry_id:t});return this.message?.consumption?.id===t&&this.clearMessage(),n}async updateAcquisition(e,t,n){let r=this.data?.revision,i=await this._change(`acquisition_update`,{revision:e,entry_id:t,...Mt(n)}),a=Yr(this.message,t,r,i.revision,Mt(n));return a?.clear?this.clearMessage():a&&(this.message=a.message,this._onChange()),i}async deleteAcquisition(e,t){let n=await this._change(`acquisition_delete`,{revision:e,entry_id:t});return(this.message?.acquisition?.id===t||Hr(this.message))&&this.clearMessage(),n}async addAcquisition(e,t,n,r,i){let a=await this._change(`acquisition_add`,{revision:e,wine_id:t,count:n,...Mt(r)});return this.showMessage({key:`toast_origin_recorded`,params:{wine:i}}),a}async open(e,t,{withdraw:n=!0,...r}={}){let i=await this._change(`open`,{wine_id:e,withdraw:n,...r}),a=qr(e,n,i,new Date().toISOString());return this._showBooking({key:n?`toast_opened`:`toast_marked_open`},i,t,a),i}async updateOpened(e,t,n){let r=await this._change(`opened_update`,{revision:e,entry_id:t,...n}),i=Xr(this.message,t,r.revision);return i&&(this.message=i,this._onChange()),r}async finishOpened(e,t,n){let r=await this._change(`opened_finish`,{revision:e,entry_id:t});return this.message?.opened?.id===t&&this.clearMessage(),this.showMessage({key:`toast_finished`,params:{wine:n}}),r}async renameTag(e,t,n){let r=await this._change(`tag_rename`,{revision:e,from:t,to:n});return this.showMessage({key:`toast_tag_renamed`,params:{from:t,to:n}}),r}async deleteTag(e,t){let n=await this._change(`tag_delete`,{revision:e,tag:t});return this.showMessage({key:`toast_tag_deleted`,params:{tag:t}}),n}async setQuantity(e,t,n,r){let i=await this._change(`set_quantity`,{revision:e,wine_id:t,quantity:n});return this._showBooking({key:`toast_set`},i,r),i}async count(e,t,n){return this._change(`count`,{wine_id:e,quantity:t,expected:n})}async create(e,{confirmDuplicate:t=!1,origin:n=null}={}){let r=jt(n),i=await this._change(`create`,{wine:e,...r?{origin:r}:{},...t?{confirm_duplicate:!0}:{}});return this.showMessage({key:`toast_created`,params:{wine:K(e)},bottles:e.quantity}),i}async save(e,t,n,r,{confirmDuplicate:i=!1}={}){let a=await this._change(`save`,{revision:e,wine_id:t,fields:n,...i?{confirm_duplicate:!0}:{}});return this.showMessage({key:`toast_saved`,params:{wine:r}}),a}async delete(e,t,n,{withHistory:r=!1}={}){let i=await this._change(`delete`,{revision:e,wine_id:t,...r?{with_history:!0}:{}});return this.showMessage({key:i.archived?`toast_archived`:`toast_deleted`,params:{wine:n}}),i}async analyze(e){return this._send(`analyze`,e)}async enrich(e){return this._send(`enrich`,e)}async pair(e){return this._send(`pair`,e)}async suggest(e){return this._send(`suggest`,e)}async importItems(e,t){let n=await this._change(`import`,{items:e});return this._showBooking({key:`toast_imported`,count:e.length},n,void 0,{bottles:t,acquisitionIds:Array.isArray(n?.acquisition_ids)?n.acquisition_ids:null}),n}async undo(e){this.clearMessage();try{let t=await this._change(`undo`,{revision:e.undoRevision});if(t?.imported){this.showMessage({key:`toast_import_undone`});return}this.showMessage({key:`toast_undone`,params:{wine:e.params.wine,stock:t.quantity}})}catch(t){this.showError(t,e.params.wine)}}async export(){return this._send(`export`)}async restore(e,t){let n=typeof t==`string`?{json:t}:t,r=await this._change(`restore`,{revision:e,...n,confirmed:!0});return this.showMessage({key:`toast_restored`}),r}_showBooking({key:e,count:t},n,r,i={}){let a=Wr(this.message,{key:e,count:t},n,r,i);a&&this.showMessage(a)}showError(e,t){this.showMessage({error:W(e),params:{wine:t}})}showMessage(e){this._messageId+=1,this.message={id:this._messageId,...e},this._messageHeld=!1,this._armMessageTimer(),this._onChange()}clearMessage(){clearTimeout(this._messageTimer),this.message!==null&&(this.message=null,this._onChange())}holdMessage(e){this._messageHeld=e,this._armMessageTimer()}_armMessageTimer(){clearTimeout(this._messageTimer),this.message&&!this._messageHeld&&(this._messageTimer=setTimeout(()=>this.clearMessage(),Vr))}};function K(e){return e.vintage?`${e.name} ${e.vintage}`:e.name}var ei=/[\u0000-\u001f\u007f-\u009f\p{Cf}]/u;function ti(e){return String(e??``).replace(/\s+/gu,` `).trim()}function q(e){return P(e)}function ni(e){return e.map(e=>[q(e),e]).sort((e,t)=>e[0]<t[0]?-1:+(e[0]>t[0])).map(([,e])=>e)}function ri(e){let t=ti(e);return t===``?{tag:``,error:``}:t.includes(`,`)?{tag:t,error:`error_tag_comma`}:[...t].length>24?{tag:t,error:`error_tag_too_long`}:ei.test(t)?{tag:t,error:`error_control_chars`}:{tag:t,error:``}}function ii(e,t){let{tag:n,error:r}=ri(t);return r?{tags:e,error:r}:n===``||e.some(e=>q(e)===q(n))?{tags:e,error:``}:e.length>=8?{tags:e,error:`error_tags_max`}:{tags:ni([...e,n]),error:``}}function ai(e,t){return e.filter(e=>q(e)!==q(t))}function oi(e,t){let n=String(t??``).split(`,`),r=e;for(let e=0;e<n.length-1;e+=1){let t=ii(r,n[e]);if(t.error)return{tags:r,rest:n.slice(e).join(`,`),error:t.error};r=t.tags}return{tags:r,rest:n.at(-1),error:``}}function si(e,t){if(!t||t.length===0)return!0;let n=new Set((e.tags??[]).map(q));return t.every(e=>n.has(q(e)))}function ci(e,t=`de-DE`){let n=new Map;for(let t of e){let e=new Set;for(let r of t.tags??[]){let t=q(r);if(e.has(t))continue;e.add(t);let i=n.get(t)??{count:0,spellings:new Map};i.count+=1,i.spellings.set(r,(i.spellings.get(r)??0)+1),n.set(t,i)}}let r=new Intl.Collator(t,{sensitivity:`base`,numeric:!0});return[...n.values()].map(({count:e,spellings:t})=>({count:e,tag:[...t].sort((e,t)=>t[1]-e[1]||r.compare(e[0],t[0]))[0][0]})).sort((e,t)=>t.count-e.count||r.compare(e.tag,t.tag))}function li(e,t,n=``,r=8){if(t.length>=8)return[];let i=new Set(t.map(q)),a=e=>P(String(e).normalize(`NFD`).replace(/\p{M}/gu,``)),o=a(n);return e.filter(e=>!i.has(q(e.tag))&&a(e.tag).includes(o)).slice(0,r)}function ui(e,t){let n=new Map(e.map(e=>[q(e.tag),e.tag])),r=[];for(let e of t??[]){let t=n.get(q(e));t!==void 0&&!r.includes(t)&&r.push(t)}return ni(r)}function di(e,t){let n=q(t);return e.some(e=>q(e)===n)?e.filter(e=>q(e)!==n):ni([...e,t])}function fi(e){return(e.tags??[]).join(`, `)}var pi=[187,200,375,500,620,750,1e3,1500,3e3,6e3],mi=`custom`,hi=[[`name`],[`producer`],[`vintage`,`vintageKind`],[`size`,`customSize`],[`wineType`],[`value`],[`drinkFrom`,`drinkUntil`],[`region`],[`grape`],[`note`],[`location`],[`tags`]],gi=[[`name`],[`producer`],[`vintage`,`vintage_kind`],[`bottle_size_ml`],[`wine_type`],[`value_cents`],[`drink_from`,`drink_until`,`maturity_source`],[`region`],[`grape`],[`note`],[`location`],[`tags`]];function _i(){return{name:``,producer:``,vintage:``,vintageKind:`unknown`,quantity:`1`,size:`750`,customSize:``,wineType:`unknown`,value:``,drinkFrom:``,drinkUntil:``,region:``,grape:``,note:``,location:``,tags:[],tagInput:``}}function vi(e,t){let n=pi.includes(e.bottle_size_ml);return{name:e.name,producer:e.producer??``,vintage:e.vintage===null?``:String(e.vintage),vintageKind:e.vintage_kind,size:n?String(e.bottle_size_ml):mi,customSize:n?``:String(e.bottle_size_ml),wineType:e.wine_type,value:ct(e.value_cents,t),drinkFrom:e.drink_from===null?``:String(e.drink_from),drinkUntil:e.drink_until===null?``:String(e.drink_until),region:e.region??``,grape:e.grape??``,note:e.note??``,location:e.location??``,tags:ni(e.tags??[]),tagInput:``}}function yi(e,t){return{..._i(),...vi(e,t),vintage:``,vintageKind:`unknown`,quantity:`1`,value:``,drinkFrom:``,drinkUntil:``,note:``}}function bi(e,t,n){let r={...e,[t]:n};return t===`vintage`?n.trim()===``?e.vintageKind===`known`&&(r.vintageKind=`unknown`):r.vintageKind=`known`:t===`vintageKind`&&n!==`known`&&(r.vintage=``),r}var xi=/[\u0000-\u001f\u007f-\u009f]/;function Si(e,{withQuantity:t=!1,baseWine:n=null}={}){let r={},i=(t,n,{required:i=!1}={})=>{let a=e[t].trim();return i&&a===``?r[t]=`error_name_required`:[...a].length>n?r[t]=`error_too_long`:xi.test(a)&&(r[t]=`error_control_chars`),a===``?null:a},a=t=>{if(e[t].trim()===``)return null;let n=k(e[t],1900,2200);return n===null&&(r[t]=`error_year`),n},o=i(`name`,160,{required:!0})??``,s=i(`producer`,160),c=i(`region`,160),l=i(`grape`,160),u=i(`location`,60);r.location===`error_too_long`&&(r.location=`error_location_too_long`);let d=ii(e.tags??[],e.tagInput??``);d.error&&(r.tags=d.error);let f=d.tags,p=e.note.replace(/\r\n?/g,`
`).trim();[...p].length>500?r.note=`error_note_too_long`:xi.test(p.replace(/[\n\t]/g,` `))&&(r.note=`error_control_chars`);let m=p===``?null:p,h=a(`vintage`),ee=e.vintageKind;ee===`known`&&e.vintage.trim()===``&&(r.vintage=`error_vintage_required`);let te=e.size===`custom`?k(e.customSize,50,3e4):k(e.size,50,3e4);te===null&&(r.customSize=`error_size`);let ne=st(e.value);ne.error&&(r.value=`error_value`);let g=a(`drinkFrom`),_=a(`drinkUntil`),re=e.drinkFrom.trim()!==``;re===(e.drinkUntil.trim()!==``)?g!==null&&_!==null&&g>_&&(r.drinkUntil=`error_window_order`):r[re?`drinkUntil`:`drinkFrom`]=`error_window_incomplete`;let ie=`unknown`;g!==null&&(ie=n&&n.drink_from===g&&n.drink_until===_?n.maturity_source:`manual`);let v;return t&&(v=k(e.quantity,1,1e3),v===null&&(r.quantity=`error_quantity_create`)),{fields:{name:o,producer:s,vintage:ee===`known`?h:null,vintage_kind:ee,wine_type:e.wineType,bottle_size_ml:te,value_cents:ne.cents??null,drink_from:g,drink_until:_,maturity_source:ie,region:c,grape:l,note:m,location:u,tags:f},quantity:v,errors:r}}function Ci(e,t){return Array.isArray(e)&&Array.isArray(t)?JSON.stringify(e)===JSON.stringify(t):e===t}function wi(e,t){return t===`tags`?ni(e.tags??[]):e[t]??null}function Ti(e,t){let n={};for(let r of gi)if(r.some(n=>!Ci(t[n],wi(e,n))))for(let e of r)n[e]=t[e];return n}function Ei(e,t,n){let r={...t};for(let i of hi)if(i.every(n=>Ci(t[n],e[n])))for(let e of i)r[e]=n[e];return r}function Di(e,t){return e.drink_from===null||t.drink_from!==e.drink_from||t.drink_until!==e.drink_until?!1:Ht(t)!==Ht(e)||t.wine_type!==e.wine_type}function J(e,t){return[t.vintage??e(`no_vintage`),t.producer,t.bottle_size_ml===750?null:ut(t.bottle_size_ml,e.lang)].filter(e=>e!=null&&e!==``).join(` · `)}function Oi(e,t){return[J(e,t),t.location].filter(Boolean).join(` · `)}function ki(e,t,n){return t.status===`too_early`&&t.drink_from===n+1?e(`status_too_early_next`):e(`status_${t.status}`)}function Ai(e,t){if(t.drink_from===null)return``;let n=[`${t.drink_from}–${t.drink_until}`];return t.maturity_source!==`unknown`&&n.push(e(`source_${t.maturity_source}`)),n.join(` · `)}function ji(e,t){return new Intl.NumberFormat(A(t),{minimumFractionDigits:1,maximumFractionDigits:1}).format(e)}function Mi(e,t){return new Intl.NumberFormat(A(t),{style:`currency`,currency:`EUR`,minimumFractionDigits:2,maximumFractionDigits:2}).format(e/100)}function Ni(e,t){return Number.isInteger(t)&&t>=0?Mi(t,e.lang):`–`}function Pi(e,t){return!t||!Number.isFinite(t.years)?e(`stats_runway_none`):t.bottles>0?e(`stats_runway`,{years:ji(t.years,e.lang)}):e(`stats_runway_empty`)}function Fi(e,t){return!t||!Number.isInteger(t.bottles)?``:e(`stats_runway_basis`,{stock:e.count(`bottles`,t.bottles),consumed:e.count(`bottles`,t.consumed_365??0)})}function Ii(e){let t=(Array.isArray(e)?e:[]).filter(e=>typeof e?.wine_type==`string`&&Number.isInteger(e.bottles)&&e.bottles>0),n=t.reduce((e,t)=>e+t.bottles,0),r=0;return{total:n,segments:t.map(e=>{let t=e.bottles/n*100,i={wine_type:e.wine_type,bottles:e.bottles,start:r,width:t};return r+=t,i})}}function Li(e,t=`name`){let n=(Array.isArray(e)?e:[]).filter(e=>e&&Number.isInteger(e.bottles)&&e.bottles>0&&e[t]!==void 0),r=Math.max(1,...n.map(e=>e.bottles));return n.map(e=>({name:e[t],bottles:e.bottles,share:e.bottles/r*100}))}function Ri(e){if(!Number.isFinite(e))return``;let t=Math.min(5,Math.max(1,Math.round(e)));return`★`.repeat(t)+`☆`.repeat(5-t)}function zi(e){return typeof e==`string`?e.trim().split(/\s+/)[0]??``:``}function Bi(e){let t=Object.entries(e??{}).filter(([,e])=>typeof e==`string`),n=new Map;for(let[,e]of t){let t=zi(e).toLocaleLowerCase();n.set(t,(n.get(t)??0)+1)}return Object.fromEntries(t.map(([e,t])=>{let r=zi(t);return[e,n.get(r.toLocaleLowerCase())>1?t.trim():r]}))}function Vi(e,{users:t={},ids:n=[]}={}){let r={users:{...e?.users??{}},unknown:!!e?.unknown};for(let[e,n]of Object.entries(t??{}))typeof n!=`string`&&e in r.users||(r.users[e]=n??null);for(let e of n??[])e==null||e===``?r.unknown=!0:e in r.users||(r.users[e]=null);return r}function Hi(e){return Object.keys(e?.users??{}).length>1}function Ui(e,t,n){if(t==null||t===``)return e(`history_person_unknown`);let r=n?.[t];return typeof r==`string`&&r.trim()?r.trim():e(`history_person_removed`)}function Wi(e,t,n=null,r=`en-GB`){let i=new Intl.Collator(r,{sensitivity:`base`}),a={...t?.users??{}};typeof n==`string`&&n!==``&&!(n in a)&&(a[n]=null);let o=Object.keys(a).map(t=>({value:t,label:Ui(e,t,a)})).sort((e,t)=>i.compare(e.label,t.label)),s=[{value:null,label:e(`history_all_people`)},...o];return(t?.unknown||n===``)&&s.push({value:``,label:e(`history_person_unknown`)}),s}function Gi(e,t,n){return t==null||t===``?``:Bi(n)[t]||e(`history_person_removed`)}var Ki=o`
  .origin-fields {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .origin-types {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }

  .origin-types legend {
    margin-bottom: 6px;
    padding: 0;
  }

  .type-chip {
    min-width: 0;
    min-height: 44px;
    padding: 0 4px;
    overflow: hidden;
    border: 1px solid var(--wi-divider);
    border-radius: 22px;
    background: var(--wi-card);
    font-size: clamp(0.8125rem, 3.7vw, 1rem);
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .type-chip:focus-visible {
    outline-offset: -2px;
  }

  .type-chip[aria-pressed="true"] {
    border-color: var(--wi-primary);
    box-shadow: inset 0 0 0 1px var(--wi-primary);
    background: color-mix(in srgb, var(--wi-primary) 12%, var(--wi-card));
  }

  .origin-details {
    border-bottom: 0;
  }
`;function qi(e,t,n){return t===`bought`?Number.isInteger(n)?e(`origin_price_keeps`,{value:Mi(n,e.lang)}):e(`origin_price_sets`):``}function Ji(e,t){let n=e.t,{id:r,form:i,errors:a={},disabled:o=!1,fields:s={},onChange:c}=t,l=s.price!==!1&&i.type===`bought`,u=s.day!==!1,d=s.note!==!1,f=Lt(e.store?.sources,i.type),p=(e,t)=>t?b`<span class="field-error" id="${r}-${e}-error">${n(t)}</span>`:C,m=(e,t)=>a[e]?`${r}-${e}-error`:t?`${r}-${t}`:C;return b`
    <div class="origin-fields">
      <fieldset class="origin-types">
        <legend>${n(`origin_legend`)}</legend>
        ${O.map(e=>b`<button
            type="button"
            class="type-chip"
            data-type=${e}
            aria-pressed=${i.type===e?`true`:`false`}
            ?disabled=${o}
            @click=${()=>c(`type`,e)}
          >
            ${n(`origin_type_${e}`)}
          </button>`)}
      </fieldset>
      <div class="field">
        <label for="${r}-source">${n(Bt(i.type))}</label>
        <input
          id="${r}-source"
          type="text"
          autocomplete="off"
          maxlength="100"
          list=${f.length?`${r}-sources`:C}
          aria-invalid=${a.source?`true`:`false`}
          aria-describedby=${m(`source`,`source-hint`)}
          ?disabled=${o}
          .value=${i.source}
          @input=${e=>c(`source`,e.target.value)}
        />
        ${f.length?b`<datalist id="${r}-sources">
              ${f.map(e=>b`<option value=${e}></option>`)}
            </datalist>`:C}
        ${a.source?p(`source`,a.source):b`<span class="hint" id="${r}-source-hint">${n(`origin_source_hint`)}</span>`}
      </div>
      ${l?b`<div class="field">
            <label for="${r}-price">${n(`origin_price`)}</label>
            <input
              id="${r}-price"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              aria-invalid=${a.price?`true`:`false`}
              aria-describedby=${m(`price`,t.priceHint?`price-hint`:``)}
              ?disabled=${o}
              .value=${i.price}
              @input=${e=>c(`price`,e.target.value)}
            />
            ${a.price?p(`price`,a.price):t.priceHint?b`<span class="hint" id="${r}-price-hint">${t.priceHint}</span>`:C}
          </div>`:C}
      ${u?b`<div class="field">
            <label for="${r}-day">${t.dayLabel??n(`origin_date`)}</label>
            <input
              id="${r}-day"
              type="date"
              min=${dt}
              max=${M(t.timeZone)}
              aria-invalid=${a.day?`true`:`false`}
              aria-describedby=${m(`day`,``)}
              ?disabled=${o}
              .value=${i.day}
              @input=${e=>c(`day`,e.target.value)}
            />
            ${p(`day`,a.day)}
          </div>`:C}
      ${d?b`<div class="field">
            <label for="${r}-note">${n(`origin_note`)}</label>
            <input
              id="${r}-note"
              type="text"
              autocomplete="off"
              maxlength=${500}
              aria-invalid=${a.note?`true`:`false`}
              aria-describedby=${m(`note`,`note-hint`)}
              ?disabled=${o}
              .value=${i.note}
              @input=${e=>c(`note`,e.target.value)}
            />
            ${a.note?p(`note`,a.note):b`<span class="hint" id="${r}-note-hint">${n(`origin_note_hint`)}</span>`}
          </div>`:C}
    </div>
  `}function Yi(e){e.store?.loadSources().then(t=>{t&&e.isConnected&&e.requestUpdate()})}function Xi(e,t){let n=[`source`,`price`,`day`,`note`].find(e=>t[e]);return n?`#${e}-${n}`:``}var Y=He(class extends Ue{constructor(e){if(super(e),e.type!==T.PROPERTY&&e.type!==T.ATTRIBUTE&&e.type!==T.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!Ke(e))throw Error("`live` bindings can only contain a single expression")}render(e){return e}update(e,[t]){if(t===S||t===C)return t;let n=e.element,r=e.name;if(e.type===T.PROPERTY){if(t===n[r])return S}else if(e.type===T.BOOLEAN_ATTRIBUTE){if(!!t===n.hasAttribute(r))return S}else if(e.type===T.ATTRIBUTE&&n.getAttribute(r)===t+``)return S;return Xe(e),t}}),Zi=[`unknown`,`red`,`white`,`rose`,`sparkling`,`dessert`,`fortified`,`orange`,`other`],Qi=new Set([`due_soon`,`past_window`]),$i={past_window:0,due_soon:1,ready:2,too_early:3,unknown:4},ea=`\0none`;function ta(e,t){return t===`\0none`?!e.location:e.location?P(e.location)===P(t):!1}function na(e,t,n=`de-DE`){let r=new Map;for(let n of e){let e=String(n[t]??``).trim();if(!e)continue;let i=P(e),a=r.get(i)??{count:0,spellings:new Map};a.count+=1,a.spellings.set(e,(a.spellings.get(e)??0)+1),r.set(i,a)}let i=new Intl.Collator(n,{sensitivity:`base`,numeric:!0});return[...r.values()].map(({count:e,spellings:t})=>({count:e,text:[...t].sort((e,t)=>t[1]-e[1]||i.compare(e[0],t[0]))[0][0]})).sort((e,t)=>t.count-e.count||i.compare(e.text,t.text)).map(e=>e.text)}function ra(e,t=`de-DE`){return na(e,`location`,t)}function ia(e,t){let n=new Set(e.map(P)),r=[...e];for(let e of Array.isArray(t)?t:[]){if(typeof e!=`string`||e.trim()===``)continue;let t=P(e);n.has(t)||(n.add(t),r.push(e.trim()))}return r}function aa(e,{query:t=``,scope:n=`all`,wineType:r=``,location:i=``,tags:a=[]}){let o=t.trim()!==``;return e.filter(e=>{if(r&&e.wine_type!==r||i&&!ta(e,i)||!si(e,a))return!1;let s=Array.isArray(e.open_bottles)&&e.open_bottles.length>0;if(n===`open`){if(!s)return!1}else if(n===`priority`){let t=Number.isInteger(e.reserved)?e.reserved:0;if(e.quantity-t<=0||!Qi.has(e.status))return!1}else if(n===`ready`){if(e.quantity===0||e.status!==`ready`)return!1}else if(n===`taken`){if(e.quantity!==0)return!1}else if(n===`all`&&e.quantity===0&&!o&&!s)return!1;return Wt(e,t)})}function oa(e,t,n=`de-DE`){let r=new Intl.Collator(n,{sensitivity:`base`,numeric:!0}),i=(e,t)=>e===t?0:e===null?1:t===null?-1:e-t,a=(e,t)=>r.compare(e.name,t.name)||i(e.vintage,t.vintage)||r.compare(e.producer??``,t.producer??``)||e.bottle_size_ml-t.bottle_size_ml,o={name:a,vintage:(e,t)=>i(e.vintage,t.vintage)||a(e,t),priority:(e,t)=>$i[e.status]-$i[t.status]||i(e.drink_until,t.drink_until)||a(e,t)}[t];return[...e].sort(o)}async function sa(e,t,n){if(!e.has(t)){e.add(t);try{await n()}finally{e.delete(t)}}}var ca=[`Riesling`,`Sauvignon Blanc`,`Silvaner`,`Sylvaner`,`Müller-Thurgau`,`Rivaner`,`Grüner Veltliner`,`Albariño`,`Muscadet`,`Melon de Bourgogne`,`Pinot Grigio`,`Vermentino`,`Picpoul`,`Kerner`,`Scheurebe`,`Bacchus`],la=[`Chardonnay`,`Viognier`,`Weißburgunder`,`Pinot Blanc`,`Grauburgunder`,`Pinot Gris`,`Sémillon`,`Marsanne`,`Roussanne`,`Chenin Blanc`,`Gewürztraminer`],ua=[`Pinot Noir`,`Spätburgunder`,`Frühburgunder`,`Gamay`,`Trollinger`,`Vernatsch`,`Schiava`,`St. Laurent`,`Zweigelt`,`Cinsault`],da=[`Cabernet Sauvignon`,`Syrah`,`Shiraz`,`Nebbiolo`,`Malbec`,`Tempranillo`,`Aglianico`,`Tannat`,`Mourvèdre`,`Monastrell`,`Primitivo`,`Zinfandel`,`Petite Sirah`,`Sagrantino`,`Touriga Nacional`],fa={sparkling_aged:{min:8,max:10,glass:`tulip`},sparkling:{min:6,max:8,glass:`tulip`},fino:{min:7,max:9,glass:`sherry`},tawny:{min:13,max:16,glass:`port`},fortified:{min:15,max:18,glass:`port`},dessert:{min:8,max:11,glass:`dessert`},rose:{min:8,max:10,glass:`white`},orange:{min:12,max:14,glass:`white_large`},white_full:{min:10,max:13,glass:`white_large`},white_light:{min:7,max:10,glass:`white`},white:{min:8,max:11,glass:`white`},red_light:{min:14,max:16,glass:`burgundy`},red_full:{min:16,max:18,glass:`bordeaux`},red:{min:15,max:17,glass:`red`}},pa=e=>` ${F(e).replace(/[^\p{L}\p{N}]+/gu,` `).trim()} `;function ma(e,t){let n=pa(e);return t.some(e=>{let t=pa(e);return t.trim()!==``&&n.includes(t)})}function ha(e,t){let n=e?.vintage;return e?.vintage_kind!==`known`||!Number.isInteger(n)||!Number.isInteger(t)?null:t-n}var ga=(e,t)=>e!==null&&e>=t;function _a(e,t){let n=ha(e,t),r=e?.grape??``,i=e?.name??``;switch(e?.wine_type){case`sparkling`:return ga(n,8)?`sparkling_aged`:`sparkling`;case`fortified`:return ma(i,[`fino`,`manzanilla`])?`fino`:ma(i,[`tawny`])?`tawny`:`fortified`;case`dessert`:return`dessert`;case`rose`:return`rose`;case`orange`:return`orange`;case`white`:return ma(r,la)||ga(n,8)?`white_full`:ma(r,ca)?`white_light`:`white`;case`red`:return ma(r,da)?`red_full`:ma(r,ua)?`red_light`:`red`;default:return null}}function va(e,t,n){return e===`red_full`&&n!==null&&n<8?`hour`:(e===`red_full`||e===`red`||e===`red_light`)&&ga(n,15)||[`fino`,`tawny`,`fortified`].includes(e)&&ma(t?.name??``,[`vintage`])?`sediment`:(e===`red_full`||e===`red`)&&ga(n,8)?`half_hour`:null}function ya(e,t){let n=_a(e,t);if(!n)return null;let r=fa[n];return{style:n,min:r.min,max:r.max,glass:r.glass,decant:va(n,e,ha(e,t))}}function ba(e,t=`°C`){let n=t===`°F`?`°F`:`°C`,r=e=>Math.round(Jn(e,`°C`,n));return`${r(e.min)}–${r(e.max)} ${n}`}function xa(e,t,n=`°C`){if(!t)return``;let r=[e(`serving_temperature`,{range:ba(t,n)})];return t.decant&&r.push(e(`serving_decant_${t.decant}`)),r.push(e(`serving_glass_${t.glass}`)),r.join(` · `)}function Sa(e,t,n,r=`°C`){let i=xa(e,ya(t,n),r);return i?`${i}. ${e(`serving_rule_of_thumb`)}`:``}function Ca(e){let t=String(e?.vintage??``).trim(),n=/^\d{4}$/.test(t)?Number(t):null;return{wine_type:e?.wineType,grape:e?.grape??``,name:e?.name??``,vintage:e?.vintageKind===`known`?n:null,vintage_kind:e?.vintageKind}}function wa(e){return e?.config?.unit_system?.temperature===`°F`?`°F`:`°C`}var Ta=o`
  :host {
    --wi-bg: var(--primary-background-color, #fafafa);
    --wi-card: var(--ha-card-background, var(--card-background-color, #fff));
    --wi-text: var(--primary-text-color, #212121);
    --wi-text-2: var(--secondary-text-color, #5f5f5f);
    --wi-primary: var(--primary-color, #03a9f4);
    --wi-on-primary: var(--text-primary-color, #fff);
    --wi-divider: var(--divider-color, rgba(0, 0, 0, 0.12));
    --wi-error: var(--error-color, #db4437);
    --wi-warning: var(--warning-color, #ffa600);
    --wi-success: var(--success-color, #43a047);
    --wi-radius: var(--ha-card-border-radius, 12px);
    font-family: var(--ha-font-family-body, Roboto, system-ui, sans-serif);
    color: var(--wi-text);
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  [hidden] {
    display: none !important;
  }

  button {
    font: inherit;
    color: inherit;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  button:disabled {
    cursor: default;
    opacity: 0.4;
  }

  :focus-visible {
    outline: 2px solid var(--wi-primary);
    outline-offset: 2px;
  }

  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 44px;
    min-width: 44px;
    padding: 8px 16px;
    border: 1px solid var(--wi-divider);
    border-radius: 22px;
    background: var(--wi-card);
    font-weight: 500;
  }

  .btn.primary {
    border-color: var(--wi-primary);
    background: var(--wi-primary);
    color: var(--wi-on-primary);
  }

  .btn.danger {
    border-color: var(--wi-error);
    color: var(--wi-error);
  }

  .btn.danger.filled {
    background: var(--wi-error);
    color: #fff;
  }

  /* The emphasized action besides the one primary button: tinted, not filled. */
  .btn.tinted {
    border-color: transparent;
    background: color-mix(in srgb, var(--wi-primary) 14%, transparent);
    color: color-mix(in srgb, var(--wi-primary) 75%, var(--wi-text));
  }

  /* Quiet actions: no frame, only the text. */
  .btn.text {
    border-color: transparent;
    background: none;
    color: color-mix(in srgb, var(--wi-primary) 75%, var(--wi-text));
  }

  .btn.text.danger {
    color: var(--wi-error);
  }

  .btn.text:hover:not(:disabled),
  .btn.tinted:hover:not(:disabled) {
    background: color-mix(in srgb, currentColor 10%, transparent);
  }

  /* A square icon-only button. */
  .btn.icon-only {
    width: 44px;
    height: 44px;
    padding: 0;
  }

  .btn .wi-icon {
    width: 20px;
    height: 20px;
    margin-inline-start: -4px;
  }

  .btn.icon-only .wi-icon {
    margin: 0;
  }

  input,
  select,
  textarea {
    width: 100%;
    min-height: 44px;
    padding: 8px 12px;
    border: 1px solid var(--wi-divider);
    border-radius: 8px;
    background: var(--wi-card);
    color: var(--wi-text);
    font: inherit;
    /* At least 16px, otherwise iOS zooms into focused fields. */
    font-size: 16px;
  }

  textarea {
    resize: vertical;
  }

  input[aria-invalid="true"],
  textarea[aria-invalid="true"] {
    border-color: var(--wi-error);
  }

  .notice {
    margin: 0;
    padding: 10px 12px;
    border: 1px solid var(--wi-divider);
    border-left: 4px solid var(--wi-warning);
    border-radius: 8px;
    background: var(--wi-card);
  }

  .notice.error {
    border-left-color: var(--wi-error);
  }

  .secondary {
    color: var(--wi-text-2);
  }
`,Ea=o`
  form,
  .stack {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin: 0;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  label,
  legend {
    font-size: 0.875rem;
    color: var(--wi-text-2);
  }

  .field-error {
    font-size: 0.875rem;
    color: var(--wi-error);
  }

  .hint {
    font-size: 0.875rem;
    color: var(--wi-text-2);
  }

  /* The serving line (B.8.14) wraps instead of widening the dialog at 375 px. */
  .serving-hint {
    display: block;
    overflow-wrap: anywhere;
  }

  .columns {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: 12px;
  }

  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }

  legend {
    padding: 0 0 4px;
  }

  details {
    border-top: 1px solid var(--wi-divider);
    border-bottom: 1px solid var(--wi-divider);
  }

  summary {
    min-height: 44px;
    padding: 12px 0;
    cursor: pointer;
    font-weight: 500;
  }

  details > .stack {
    padding-bottom: 14px;
  }

  .size-line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  p {
    margin: 0;
    overflow-wrap: anywhere;
  }

  h3 {
    margin: 0;
    font-size: 1rem;
    font-weight: 500;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }

  /* Stays reachable while a long form is scrolled. The dialog body sets
     --wi-pad; the offset counts from inside its padding. */
  .actions.sticky {
    position: sticky;
    bottom: calc(-1 * var(--wi-pad, 16px));
    margin: 0 calc(-1 * var(--wi-pad, 16px)) calc(-1 * var(--wi-pad, 16px));
    padding: 12px var(--wi-pad, 16px);
    border-top: 1px solid var(--wi-divider);
    background: var(--wi-card);
  }

  .actions .start {
    margin-right: auto;
  }

  .matches {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .matches li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 12px;
    border: 1px solid var(--wi-divider);
    border-radius: 8px;
  }

  .similar-title {
    margin: 0;
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--wi-text-2);
  }

  .matches .wine-line {
    flex: 1 1 12rem;
  }

  /* Sections of a form, each with a small heading. */
  .section {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .section + .section,
  details .section:first-child {
    padding-top: 4px;
  }

  .section-title {
    margin: 0;
    font-size: 0.8125rem;
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--wi-text-2);
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* The wine a dialog is about: bottle symbol, name, description, status. */
  .wine-head {
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 0;
  }

  .wine-head .wi-bottle {
    width: 48px;
    height: 48px;
  }

  .wine-head .wi-bottle .wi-icon {
    width: 28px;
    height: 28px;
  }

  .wine-head .about,
  .wine-line .about {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .wine-head .name {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 500;
  }

  .wine-line {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    text-align: start;
  }

  .wine-line .name {
    font-weight: 500;
  }

  .wine-head .meta,
  .wine-line .meta {
    font-size: 0.875rem;
    color: var(--wi-text-2);
  }

  .wine-head .wi-status,
  .wine-line .wi-status {
    margin-top: 2px;
  }

  /* Secondary actions at the end of a form. */
  .quiet {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    margin: 0 -12px;
    padding-top: 8px;
    border-top: 1px solid var(--wi-divider);
  }

  .quiet .hint {
    flex-basis: 100%;
    padding: 0 12px;
  }

  /* Waiting for an AI answer. */
  .progress {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 8px 0;
  }

  .spinner {
    flex: none;
    width: 32px;
    height: 32px;
    border: 3px solid var(--wi-divider);
    border-top-color: var(--wi-primary);
    border-radius: 50%;
    animation: wi-spin 1s linear infinite;
  }

  @keyframes wi-spin {
    to {
      transform: rotate(360deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation-duration: 3s;
    }
  }
`,X=class extends w{static properties={store:{attribute:!1},t:{attribute:!1},data:{attribute:!1},writable:{type:Boolean},connected:{type:Boolean},_busy:{state:!0},_error:{state:!0},_notice:{state:!0}};static styles=[Ta,z,Ea];constructor(){super(),this._busy=!1,this._error=null,this._notice=``}get canWrite(){return this.writable&&!this._busy}async send(e,t){if(this._busy)return!1;this._busy=!0,this._error=null,this._notice=``;try{return await e(),!0}catch(e){let n=W(e);return await t?.(n)||(this._error=n),!1}finally{this._busy=!1}}close({changed:e=!1}={}){this.dispatchEvent(new CustomEvent(`wi-close`,{bubbles:!0,composed:!0,detail:{changed:e}}))}async focusLater(e){await this.updateComplete,this.renderRoot.querySelector(e)?.focus()}renderStatus(){return b`
      ${this.connected?C:b`<p class="notice" role="status">${this.t(`connection_lost`)}</p>`}
      <div role="alert">
        ${this._notice?b`<p class="notice">${this._notice}</p>`:C}
        ${this._error?b`<p class="notice error">${G(this.t,this._error)}</p>`:C}
      </div>
    `}statusText(e){let t=e.status===`too_early`&&e.drink_from===(this.data?.as_of_year??0)+1;return this.t(t?`status_too_early_next`:`status_${e.status}`)}renderWineLine(e,{meta:t=J(this.t,e),extra:n=C}={}){return b`
      <span class="wine-line">
        ${R(e.wine_type,`small`)}
        <span class="about">
          <span class="name">${e.name}</span>
          <span class="meta">${t}</span>
          ${e.status?An(e.status,this.statusText(e)):C} ${n}
        </span>
      </span>
    `}renderFrame(e,t){return b`
      <wine-inventory-dialog
        .heading=${e}
        .closeLabel=${this.t(`close`)}
        .locked=${this._busy}
      >
        ${t}
      </wine-inventory-dialog>
    `}},Da=o`
  .tag-box {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 4px 8px;
    border: 1px solid var(--wi-divider);
    border-radius: 8px;
    background: var(--wi-card);
  }

  .tag-box:focus-within {
    border-color: var(--wi-primary);
    box-shadow: 0 0 0 1px var(--wi-primary);
  }

  .tag-box[data-invalid] {
    border-color: var(--wi-error);
  }

  .tag-box input {
    flex: 1 1 8rem;
    width: auto;
    min-width: 6rem;
    min-height: 36px;
    padding: 0 4px;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    outline: none;
  }

  .tag-chip {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-height: 32px;
    padding: 0 2px 0 10px;
    border-radius: 16px;
    background: color-mix(in srgb, var(--wi-primary) 14%, transparent);
    color: var(--wi-text);
    max-width: 100%;
    overflow-wrap: anywhere;
  }

  .tag-chip button {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    color: var(--wi-text-2);
    font-size: 1.1rem;
    line-height: 1;
  }

  .tag-chip button:hover:not(:disabled) {
    background: color-mix(in srgb, currentColor 12%, transparent);
    color: var(--wi-text);
  }

  .tag-suggestions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 6px 0 0;
    padding: 0;
    list-style: none;
  }

  .tag-suggestions button {
    min-height: 36px;
    padding: 0 12px;
    border: 1px solid var(--wi-divider);
    border-radius: 18px;
    background: var(--wi-card);
    font-size: 0.9375rem;
  }

  .tag-suggestions button:hover:not(:disabled) {
    background: color-mix(in srgb, var(--wi-primary) 10%, var(--wi-card));
  }

  .tag-suggestions .count {
    margin-left: 6px;
    color: var(--wi-text-2);
    font-size: 0.8125rem;
  }
`,Oa=[`customSize`,`wineType`,`value`,`drinkFrom`,`drinkUntil`,`region`,`grape`,`location`,`tags`,`note`],ka=class extends X{static styles=[...X.styles,Da];static properties={_form:{state:!0},_errors:{state:!0},_detailsOpen:{state:!0}};constructor(){super(),this._form=null,this._errors={},this._detailsOpen=!1}_set(e,t){if(this._form=bi(this._form,e,t),this._errors[e]){let{[e]:t,...n}=this._errors;this._errors=n}}showFieldErrors(e){this._errors=e;let t=Object.keys(e);return t.length!==0&&(t.some(t=>Oa.includes(t)||t===`vintage`&&e[t]===`error_vintage_required`)&&(this._detailsOpen=!0),this.focusLater(`[aria-invalid='true']`),!0)}_errorFor(e){return this._errors[e]?b`<span class="field-error" id="${e}-error"
          >${this.t(this._errors[e])}</span
        >`:C}renderInput(e,t,{inputmode:n=`text`,autofocus:r=!1,hint:i=``,list:a=``}={}){let o=!!this._errors[e];return b`
      <div class="field">
        <label for=${e}>${t}</label>
        <input
          id=${e}
          name=${e}
          type="text"
          inputmode=${n}
          autocomplete="off"
          list=${a||C}
          ?data-autofocus=${r}
          aria-invalid=${o?`true`:`false`}
          aria-describedby=${o?`${e}-error`:C}
          .value=${Y(this._form[e])}
          @input=${t=>this._set(e,t.target.value)}
        />
        ${i?b`<span class="hint">${i}</span>`:C} ${this._errorFor(e)}
      </div>
    `}renderSelect(e,t,n){return b`
      <div class="field">
        <label for=${e}>${t}</label>
        <select id=${e} @change=${t=>this._set(e,t.target.value)}>
          ${n.map(([t,n])=>b`<option value=${t} .selected=${Y(this._form[e]===t)}>
                ${n}
              </option>`)}
        </select>
        ${this._errorFor(e)}
      </div>
    `}renderServing(){let e=this.data?.as_of_year??Number(String(this.today??``).slice(0,4)),t=Sa(this.t,Ca(this._form),e,wa(this.hass));return t?b`<span class="hint serving-hint">${t}</span>`:C}renderVintage(e,{autofocus:t=!1}={}){let n=Number(this._form.vintage),r=/^\d{4}$/.test(this._form.vintage.trim())&&n>e+1;return this.renderInput(`vintage`,this.t(`field_vintage`),{inputmode:`numeric`,autofocus:t,hint:r?this.t(`hint_future_vintage`):``})}renderSection(e,t,n){return b`
      <section class="section ${e}" aria-labelledby="${e}-title">
        <h3 class="section-title" id="${e}-title">${t}</h3>
        ${n}
      </section>
    `}connectedCallback(){super.connectedCallback(),this.store?.loadVocabulary(this.t.lang).then(e=>{e&&this.isConnected&&this.requestUpdate()})}renderSuggested(e,t,n){let r=ia(na(this.data?.wines??[],e,A(this.t.lang)),this.store?.vocabulary?.[n]),i=`${e}-options`;return b`
      ${this.renderInput(e,t,{list:r.length?i:``})}
      ${r.length?b`<datalist id=${i}>
            ${r.map(e=>b`<option value=${e}></option>`)}
          </datalist>`:C}
    `}_setTags(e,t=``,n=``){this._form={...this._form,tags:e,tagInput:t};let{tags:r,...i}=this._errors;this._errors=n?{...i,tags:n}:i}_addTag(e){let{tags:t,error:n}=ii(this._form.tags,e);n?this._setTags(this._form.tags,e,n):this._setTags(t),this.focusLater(`#tagInput`)}_onTagInput(e){let t=e.target.value;if(!t.includes(`,`)){this._setTags(this._form.tags,t);return}let{tags:n,rest:r,error:i}=oi(this._form.tags,t);e.target.value=r,this._setTags(n,r,i)}_onTagKey(e){e.key===`Enter`?(e.preventDefault(),this._form.tagInput.trim()!==``&&this._addTag(this._form.tagInput)):e.key===`Backspace`&&this._form.tagInput===``&&this._form.tags.length&&this._setTags(this._form.tags.slice(0,-1))}renderTags(){let e=this.t,{tags:t,tagInput:n}=this._form,r=li(ci(this.data?.wines??[],A(e.lang)),t,n),i=this._errors.tags,a=t.length>=8;return b`
      <div class="field tag-field">
        <label for="tagInput">${e(`field_tags`)}</label>
        <div class="tag-box" ?data-invalid=${!!i}>
          ${t.map(r=>b`<span class="tag-chip"
              ><span>${r}</span
              ><button
                type="button"
                aria-label=${e(`tags_remove`,{tag:r})}
                title=${e(`tags_remove`,{tag:r})}
                ?disabled=${this._busy}
                @click=${()=>{this._setTags(ai(t,r),n),this.focusLater(`#tagInput`)}}
              >
                ×
              </button></span
            >`)}
          <input
            id="tagInput"
            name="tagInput"
            type="text"
            autocomplete="off"
            enterkeyhint="done"
            aria-invalid=${i?`true`:`false`}
            aria-describedby=${i?`tags-error`:`tags-hint`}
            .value=${Y(n)}
            @input=${this._onTagInput}
            @keydown=${this._onTagKey}
          />
        </div>
        ${r.length?b`<ul class="tag-suggestions" aria-label=${e(`tags_suggestions`)}>
              ${r.map(t=>b`<li>
                  <button
                    type="button"
                    aria-label=${e(`tags_suggestion`,{tag:t.tag,wines:e.count(`tags_wines`,t.count)})}
                    ?disabled=${this._busy}
                    @click=${()=>this._addTag(t.tag)}
                  >
                    ${t.tag}<span class="count" aria-hidden="true">${t.count}</span>
                  </button>
                </li>`)}
            </ul>`:C}
        ${i?b`<span class="field-error" id="tags-error">${e(i)}</span>`:b`<span class="hint" id="tags-hint">${e(a?`tags_max_hint`:`tags_hint`)}</span>`}
      </div>
    `}renderLocation(){let e=ra(this.data?.wines??[],A(this.t.lang));return b`
      ${this.renderInput(`location`,this.t(`field_location`),{list:e.length?`location-options`:``})}
      ${e.length?b`<datalist id="location-options">
            ${e.map(e=>b`<option value=${e}></option>`)}
          </datalist>`:C}
    `}renderVintageKind(){let e=this.t;return this.renderSelect(`vintageKind`,e(`field_vintage_kind`),[[`known`,e(`vintage_kind_known`)],[`non_vintage`,e(`vintage_kind_non_vintage`)],[`unknown`,e(`vintage_kind_unknown`)]])}renderDetails(e=``,{collapsible:t=!0,vintageKind:n=!0,valueExtra:r=C}={}){let i=this.t,a=b`
      ${this.renderSection(`details-section`,i(`section_details`),b`
          <div class="columns">
            ${this.renderSelect(`wineType`,i(`field_type`),Zi.map(e=>[e,i(`type_${e}`)]))}
            ${this.renderSelect(`size`,i(`field_size`),[...pi.map(e=>[String(e),ut(e,i.lang)]),[mi,i(`size_custom`)]])}
          </div>
          ${this._form.size===`custom`||n?b`<div class="columns">
                ${this._form.size===`custom`?this.renderInput(`customSize`,i(`field_custom_size`),{inputmode:`numeric`}):C}
                ${n?this.renderVintageKind():C}
              </div>`:C}
          <div class="columns">
            ${this.renderSuggested(`region`,i(`field_region`),`regions`)}
            ${this.renderSuggested(`grape`,i(`field_grape`),`grapes`)}
          </div>
          ${this.renderLocation()} ${this.renderTags()}
        `)}
      ${this.renderSection(`window-section`,i(`section_window_value`),b`
          <fieldset>
            <legend class="visually-hidden">${i(`field_window`)}</legend>
            <div class="columns">
              ${this.renderInput(`drinkFrom`,i(`field_drink_from`),{inputmode:`numeric`})}
              ${this.renderInput(`drinkUntil`,i(`field_drink_until`),{inputmode:`numeric`})}
            </div>
            ${e?b`<span class="hint window-hint">${e}</span>`:C}
            ${this.renderServing()}
          </fieldset>
          ${this.renderInput(`value`,i(`field_value`),{inputmode:`decimal`})}
          ${r}
        `)}
      <section class="section note-section">
        <label class="section-title" for="note">${i(`field_note`)}</label>
        <textarea
          id="note"
          rows="3"
          aria-invalid=${this._errors.note?`true`:`false`}
          aria-describedby=${this._errors.note?`note-error`:C}
          .value=${Y(this._form.note)}
          @input=${e=>this._set(`note`,e.target.value)}
        ></textarea>
        ${this._errorFor(`note`)}
      </section>
    `;return t?b`
      <details
        ?open=${this._detailsOpen}
        @toggle=${e=>this._detailsOpen=e.target.open}
      >
        <summary>${i(`more_fields`)}</summary>
        <div class="stack">${a}</div>
      </details>
    `:a}};N(`wine-inventory-add-dialog`,class extends ka{static properties={templateWineId:{attribute:!1},location:{attribute:!1},hass:{attribute:!1},_duplicate:{state:!0},_origin:{state:!0},_originErrors:{state:!0},_originOpen:{state:!0}};static styles=[...ka.styles,Ki];constructor(){super(),this._form=_i(),this._duplicate=null,this._prefilled=!1,this._origin=null,this._originErrors={},this._originOpen=!1,this._parsedOrigin=null}connectedCallback(){super.connectedCallback(),Yi(this)}willUpdate(){if(this._origin??=Tt(M(this.store?.timeZone)),this._prefilled)return;let e=this.data?.wines.find(e=>e.id===this.templateWineId);if(e)this._prefilled=!0,this._form=yi(e,this.t.lang);else{if(!this.location)return;this._prefilled=!0,this._form={...this._form,location:this.location}}}get _size(){return k(this._form.size===`custom`?this._form.customSize:this._form.size,50,3e4)}async _submit(e){if(e.preventDefault(),!this.canWrite)return;let{fields:t,quantity:n,errors:r}=Si(this._form,{withQuantity:!0});if(this.showFieldErrors(r))return;let i=Ot(this._origin,{timeZone:this.store?.timeZone});this._originErrors=i.errors;let a=Xi(`add-origin`,i.errors);a?(this._originOpen=!0,this.focusLater(a)):(this._parsedOrigin=i.origin,await this._create({...t,quantity:n},!1))}async _create(e,t){await this.send(()=>this.store.create(e,{confirmDuplicate:t,origin:this._parsedOrigin}),n=>n.code!==`duplicate`||t?!1:(this._duplicate=e,this.focusLater(`[data-autofocus]`),!0))&&this.close()}async _takeOver(e){if(!this.canWrite)return;let t=k(this._form.quantity,1,1e3);if(t===null){this.showFieldErrors({quantity:`error_quantity_create`});return}let n=Ot(this._origin,{timeZone:this.store?.timeZone});this._originErrors=n.errors;let r=Xi(`add-origin`,n.errors);r?(this._originOpen=!0,this.focusLater(r)):await this.send(()=>this.store.adjust(e.id,t,K(e),{origin:n.origin}))&&this.close()}_renderMatches(e){let t=this.t,n=k(this._form.quantity,1,1e3);return b`
      <ul class="matches">
        ${e.map(e=>b`
            <li>
              ${this.renderWineLine(e,{meta:`${Oi(t,e)} · ${t(`similar_stock`,{count:e.quantity})}`})}
              <button
                type="button"
                class="btn take-over"
                aria-label=${t(`take_over_label`,{count:n??``,wine:K(e)})}
                ?disabled=${!this.canWrite||n===null}
                @click=${()=>this._takeOver(e)}
              >
                ${t(`take_over`,{count:n??`?`})}
              </button>
            </li>
          `)}
      </ul>
    `}_renderDuplicate(){let e=this.t,t=Ut(this.data?.wines??[],this._duplicate);return b`
      <div class="stack">
        <p>${e(`duplicate_create_text`)}</p>
        ${this.renderStatus()}
        ${t.length?this._renderMatches(t):b`<p>${e(`duplicate_unlisted`)}</p>`}
        <div class="actions sticky">
          <button
            type="button"
            class="btn start"
            data-autofocus
            ?disabled=${this._busy}
            @click=${()=>{this._duplicate=null,this._error=null,this.focusLater(`#name`)}}
          >
            ${e(`back`)}
          </button>
          <button
            type="button"
            class="btn primary"
            ?disabled=${!this.canWrite}
            @click=${()=>this._create(this._duplicate,!0)}
          >
            ${e(`duplicate_create_anyway`)}
          </button>
        </div>
      </div>
    `}_formValueCents(){let e=st(this._form.value);return e.error?null:e.cents}_renderOrigin(){let e=this.t;return k(this._form.quantity,1,1e3)===null?C:b`<details
      class="origin-details"
      ?open=${this._originOpen}
      @toggle=${e=>this._originOpen=e.target.open}
    >
      <summary>${e(`origin_section_create`)}</summary>
      <div class="stack">
        ${Ji(this,{id:`add-origin`,form:this._origin,errors:this._originErrors,disabled:this._busy,priceHint:qi(e,this._origin.type,this._formValueCents()),timeZone:this.store?.timeZone,onChange:(e,t)=>{this._origin=Et(this._origin,e,t);let{[e]:n,...r}=this._originErrors;this._originErrors=r}})}
      </div>
    </details>`}_renderForm(){let e=this.t,t=Gt(this.data?.wines??[],{name:this._form.name,producer:this._form.producer,vintage:k(this._form.vintage,1900,2200)}),n=this._size,r=this._prefilled;return b`
      <form novalidate @submit=${this._submit}>
        ${this.renderSection(`identity-section`,e(`section_wine`),b`
            ${this.renderInput(`name`,e(`field_name`),{autofocus:!r})}
            ${t.length?b`<section class="stack similar" aria-live="polite">
                  <h4 class="similar-title">${e(`similar_title`)}</h4>
                  ${this._renderMatches(t)}
                </section>`:C}
            ${this.renderInput(`producer`,e(`field_producer`))}
            <div class="columns">
              ${this.renderVintage(this.data?.as_of_year,{autofocus:r})}
              ${this.renderInput(`quantity`,e(`field_quantity`),{inputmode:`numeric`})}
            </div>
            <div class="size-line">
              <span>${e(`size_line`,{size:n?ut(n,e.lang):`–`})}</span>
              <button
                type="button"
                class="btn text"
                @click=${()=>{this._detailsOpen=!0,this.focusLater(`#size`)}}
              >
                ${e(`change`)}
              </button>
            </div>
          `)}
        ${this._renderOrigin()} ${this.renderDetails()} ${this.renderStatus()}
        <div class="actions sticky">
          <button type="button" class="btn" ?disabled=${this._busy} @click=${this.close}>
            ${e(`cancel`)}
          </button>
          <button type="submit" class="btn primary" ?disabled=${!this.canWrite}>
            ${L(I.plus)} ${e(`add_submit`)}
          </button>
        </div>
      </form>
    `}render(){return this.renderFrame(this.t(this._duplicate?`duplicate_title`:`add_title`),this._duplicate?this._renderDuplicate():this._renderForm())}});var Aa=65536,ja=1600,Ma=[.85,.75,.65,.5];function Na(e){let t=!!e?.ai_entity;return{text:t,photo:t&&e?.photo?.primary===!0}}function Pa(e){let t=0;for(let n of String(e??``))t+=1;return t}function Fa(e){return String(e??``).trim()!==``&&Pa(e)<=65536}function Ia(e){return(Math.trunc(e)%4+4)%4}function La(e,t,n=0,r=ja){let i=Math.min(1,r/Math.max(e,t)),a=Math.max(1,Math.round(e*i)),o=Math.max(1,Math.round(t*i));return Ia(n)%2==0?{width:a,height:o}:{width:o,height:a}}function Ra(e,t,n){switch(Ia(n)){case 1:return{x:t,y:0,angle:Math.PI/2};case 2:return{x:e,y:t,angle:Math.PI};case 3:return{x:0,y:e,angle:-Math.PI/2};default:return{x:0,y:0,angle:0}}}function za(e){let t=String(e??``).replace(/\s/g,``);if(t===``)return 0;let n=t.endsWith(`==`)?2:+!!t.endsWith(`=`);return Math.floor(t.length*3/4)-n}function Ba(e,t){return e<=1048576?null:Ma.find(e=>e<t)??null}function Va(e,{kind:t,attempt:n,error:r}){if(r?.code!==`ai_unavailable`||n!==`primary`)return null;let i=e?.ai_fallback_entity;return!i||t===`photo`&&e?.photo?.fallback!==!0?null:i}function Ha({text:e,images:t},n){return t?{images:t.map(({mimeType:e,data:t})=>({mime_type:e,data:t})),ai_entity:n}:{text:e,ai_entity:n}}function Z(e,t){let n=e?.states?.[t]?.attributes?.friendly_name;return n&&n!==t?`${n} (${t})`:t}var Ua=/[\u0000-\u001f\u007f-\u009f]/;function Q(e){let t=e?.reserved;return Number.isInteger(t)&&t>0?t:0}function Wa(e){let t=Number.isInteger(e?.quantity)?e.quantity:0;return Math.max(0,t-Q(e))}function Ga(e,t){let n=Number.isInteger(t)&&t>0?t:0;return Math.min(Math.max(Number.isInteger(e)?e:0,0),n)}function Ka(e,t,n){return Ga(Ga(e,n)+t,n)}function qa(e,t){let n=Ga(e,t);return{down:n>0,up:n<Ga(t,t)}}function Ja(e){return Number.isInteger(e)&&e>=1}function Ya(e){return{reserved:Q(e),reservedNote:e?.reserved_note??``}}function Xa(e,t){let n={},r=Number.isInteger(e?.reserved)?e.reserved:0;(r<0||r>(t??0))&&(n.reserved=`error_reserved_above`);let i=null;if(Ja(r)){let t=String(e?.reservedNote??``).trim();([...t].length>160||Ua.test(t))&&(n.reservedNote=`error_reserved_note`),i=t===``?null:t}return{fields:{reserved:r,reserved_note:i},errors:n}}function Za(e,t){return`reserved`in t?t.reserved===Q(e)&&(t.reserved_note??null)===(e?.reserved_note??null)?{}:{reserved:t.reserved,reserved_note:t.reserved_note??null}:{}}function Qa(e,t,n,r){let i=t.reserved===e.reserved&&t.reservedNote===e.reservedNote?{...n}:{...t};return{...i,reserved:Ga(i.reserved,r)}}var $a=[`name`,`producer`,`vintage`,`vintage_kind`,`wine_type`,`bottle_size_ml`,`region`,`grape`],eo=new Set([`name`,`producer`,`vintage`,`customSize`,`region`,`grape`]),to=[`producer`,`wineType`,`window`,`region`,`grape`];function no(e,t){return!!e?.ai_entity&&String(t?.name??``).trim()!==``}function ro(e,t){return!!e?.ai_entity&&(t??[]).some(e=>Wa(e)>0)}function io(e,t,n=null){let{fields:r,errors:i}=Si(e),a=Object.fromEntries(Object.entries(i).filter(([e])=>eo.has(e)));return Object.keys(a).length?{payload:null,errors:a}:{payload:{wine:Object.fromEntries($a.map(e=>[e,r[e]])),ai_entity:t,...n?{wine_id:n}:{}},errors:{}}}var ao=e=>typeof e==`string`?e.trim():``,oo=e=>Number.isInteger(e);function so(e,t,n){if(t){if(e===`window`){let e=t.drinkFrom.trim(),n=t.drinkUntil.trim();return e===``&&n===``?null:{from:e,until:n}}if(e===`wineType`)return t.wineType===`unknown`?null:t.wineType;let n=ao(t[e]);return n===``?null:n}if(e===`window`){let{drink_from:e,drink_until:t}=n;return oo(e)&&oo(t)&&e<=t?{from:String(e),until:String(t)}:null}if(e===`wineType`){let e=n.wine_type;return typeof e==`string`&&e!==`unknown`?e:null}let r=ao(n[e]);return r===``?null:r}var co=(e,t)=>JSON.stringify(e)===JSON.stringify(t);function lo(e,t){let n=[];if(!t||typeof t!=`object`)return n;for(let r of to){let i=so(r,null,t);if(i===null)continue;let a=so(r,e,null);r===`producer`&&a!==null||co(a,i)||n.push({field:r,current:a,suggested:i,checked:a===null})}return n}function uo(e,t,n){let r={...e},i=null;for(let e of t)n.has(e.field)&&(e.field===`window`?(r.drinkFrom=e.suggested.from,r.drinkUntil=e.suggested.until,i={from:Number(e.suggested.from),until:Number(e.suggested.until)}):r[e.field]=e.suggested);return{form:r,aiWindow:i}}function fo(e,t){return t?e.drinkFrom.trim()===String(t.from)&&e.drinkUntil.trim()===String(t.until):!1}function po(e,t){return!t||e.drink_from!==t.from||e.drink_until!==t.until?e:{...e,maturity_source:`ai_estimate`}}function mo(e){let t=e?.hint;if(!t||typeof t!=`object`)return null;let n=ao(t.style).replace(/\s+/g,` `);return n===``||!oo(t.drink_from)||!oo(t.drink_until)?null:{style:n,from:t.drink_from,until:t.drink_until,differs:t.fits===!1}}function ho(e){return ao(e?.reason).replace(/\s+/g,` `)}function go(e){let t=Pa(String(e??``).trim());return t>=1&&t<=500}function _o(e,t){return{dish:String(e??``).trim(),ai_entity:t}}function vo(e,t){let n=new Map((t??[]).map(e=>[e.id,e])),r=new Set,i=[];for(let t of Array.isArray(e)?e:[]){let e=n.get(t?.wine_id);if(e&&!r.has(e.id)&&(r.add(e.id),i.push({wine:e,reason:ho(t)}),i.length===3))break}return i}var yo=3145728,bo=33554432,xo=[7,8];function So(e){let t;try{t=JSON.parse(e)}catch{return null}let n=t?.format_version;if(!Array.isArray(t?.wines))return null;if(Number.isInteger(n)&&n>=1&&n<xo[0])return{tooOld:n};if(!xo.includes(n))return null;let r=t.wines.reduce((e,t)=>e+(Number.isInteger(t?.quantity)?t.quantity:0),0);return{wines:t.wines.length,bottles:r}}function Co(){return typeof globalThis.CompressionStream==`function`}function wo(e=Co()){return e?bo:yo}function To(e){let t=``,n=32768;for(let r=0;r<e.length;r+=n)t+=String.fromCharCode.apply(null,e.subarray(r,r+n));return btoa(t)}async function Eo(e){let t=new Blob([e]).stream().pipeThrough(new CompressionStream(`gzip`));return To(new Uint8Array(await new Response(t).arrayBuffer()))}async function Do(e,t=Co()){if(t){let t=await Eo(e);return t.length>3145728?null:{json_gzip:t}}return new Blob([e]).size>3145728?null:{json:e}}function Oo(e,t,n=`application/json`){let r=URL.createObjectURL(new Blob([t],{type:n})),i=document.createElement(`a`);i.href=r,i.download=e,i.style.display=`none`,document.body.append(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(r),6e4)}var ko=[`all`,`priority`,`open`,`ready`,`taken`],Ao=[`name`,`vintage`,`priority`],jo=`name`;function Mo(e,{query:t=``,wineType:n=``,location:r=``,tags:i=[]}={}){return Object.fromEntries(ko.map(a=>[a,aa(e,{query:t,scope:a,wineType:n,location:r,tags:i}).length]))}function No(e){let t=Qt(e).length>0;return ko.filter(e=>e!==`open`||t)}function Po(e,t){return No(e).includes(t)?t:`all`}function Fo(e,t){if(!t||e.length===0)return``;if(t===`\0none`)return t;let n=P(t);return e.find(e=>P(e)===n)??``}function Io(e){return aa(e,{scope:`priority`}).length}function Lo({hasData:e=!1,isAdmin:t=!1,hasTags:n=!1,canBook:r=!1}={}){let i=[];return e&&r&&i.push(`stocktake`),n&&i.push(`tags`),e&&i.push(`export`),e&&t&&i.push(`restore`),t&&i.push(`settings`),i}function Ro({wineType:e=``,sort:t=jo,location:n=``,tags:r=[]}={}){return e!==``||t!==`name`||n!==``||r.length>0}function zo(e){return e?.photo?.primary===!0&&!!e?.ai_entity}function Bo(e,t){let n=new Map((t??[]).map(e=>[e.id,e]));return(Array.isArray(e?.candidates)?e.candidates:[]).map(e=>({wine:n.get(e.wine_id),kind:e.kind,sameVintage:e.same_vintage===!0})).filter(e=>e.wine)}function Vo(e,t){let n=Bo(e,t);return n.filter(({wine:e})=>e.quantity>0).length===0?{kind:`none`}:n.length===1?{kind:`wine`,wine:n[0].wine}:{kind:`list`,candidates:n}}function Ho(e){let t=e?.wine??{};return String(t.name??t.producer??``).trim()}function Uo(e,t){return!!t&&(e?.quantity??0)>0}function Wo(e,t,n,{open:r=!0}={}){if(e.target.classList.contains(`menu-button`))return e.key===`ArrowDown`||e.key===`ArrowUp`?r?{prevent:!0}:{prevent:!0,open:e.key===`ArrowUp`?`last`:`first`}:e.key===`Escape`&&r?{prevent:!0,close:{refocus:!0}}:null;if(n<0)return null;let i=t.length-1,a={ArrowDown:(n+1)%t.length,ArrowUp:(n-1+t.length)%t.length,Home:0,End:i}[e.key];return a===void 0?e.key===`Escape`?{prevent:!0,close:{refocus:!0}}:e.key===`Tab`?{prevent:!1,close:{refocus:!1}}:null:{prevent:!0,focus:a}}var Go=`/config/integrations/integration/wine_inventory`;N(`wine-inventory-app-bar`,class extends w{static properties={store:{attribute:!1},t:{attribute:!1},state:{attribute:!1},_menu:{state:!0}};constructor(){super(),this._menu=null,this._onOutsidePointer=e=>{let t=this.renderRoot.querySelector(`.menu-host.${this._menu}`);e.composedPath().includes(t)||(this._menu=null)}}createRenderRoot(){return this}connectedCallback(){super.connectedCallback(),this.style.display=`contents`}disconnectedCallback(){this._menu=null,window.removeEventListener(`pointerdown`,this._onOutsidePointer,!0),super.disconnectedCallback()}willUpdate(){this._menu!==`ai`||this.store.writable&&this._aiEntries().length!==0||(this._menu=null),this._menu===`more`&&this._moreEntries().length===0&&(this._menu=null)}updated(e){if(e.has(`_menu`)){let e=this._menu?`addEventListener`:`removeEventListener`;window[e](`pointerdown`,this._onOutsidePointer,!0)}}_open(e){this.dispatchEvent(new CustomEvent(`wi-open`,{bubbles:!0,composed:!0,detail:{type:e,wineId:null,payload:null}}))}_toggleSidebar(){this.dispatchEvent(new Event(`hass-toggle-menu`,{bubbles:!0,composed:!0}))}_aiEntries(){let e=this.t,t=this.store,n=Na(t.settings),r=[];return n.text&&r.push({type:`text`,path:I.text,label:e(`capture_text`)}),n.photo&&r.push({type:`photo`,path:I.camera,label:e(`capture_photo`)}),zo(t.settings)&&r.push({type:`scan`,path:I.camera,label:e(`scan_button`)}),t.data&&ro(t.settings,t.data.wines)&&r.push({type:`pair`,path:I.glass,label:e(`pair_button`)}),r}_moreEntries(){let e=this.t,t={export:{path:I.download,label:e(`export_button`)},restore:{path:I.upload,label:e(`restore_menu`)},settings:{path:I.settings,label:e(`settings_menu`)},tags:{path:I.tag,label:e(`tags_manage`)},stocktake:{path:I.check,label:e(`stocktake_menu`)}};return Lo({hasData:!!this.store.data,isAdmin:!!this.state.isAdmin,hasTags:!!this.state.hasTags,canBook:!!this.store.writable}).map(e=>({type:e,...t[e]}))}_chooseMore(e){e===`stocktake`?this._open(`stocktake`):e===`tags`?this._open(`tags`):e===`export`?this._export():e===`restore`?this._open(`restore`):e===`settings`&&this._navigate(Go)}async _export(){try{let{json:e,filename:t}=await this.store.export();Oo(t,e),this.store.showMessage({key:`toast_exported`,params:{filename:t}})}catch(e){this.store.showError(e)}}_navigate(e){history.pushState(null,``,e),window.dispatchEvent(new CustomEvent(`location-changed`,{detail:{replace:!1}}))}_renderMenu(e,{label:t,path:n,entries:r,disabled:i,choose:a}){if(r.length===0)return C;let o=this._menu===e;return b`<div class="menu-host ${e}" @keydown=${t=>this._onMenuKey(t,e)}>
      <button
        type="button"
        class="icon-button menu-button"
        aria-label=${t}
        title=${t}
        aria-haspopup="menu"
        aria-expanded=${o?`true`:`false`}
        aria-controls="${e}-menu"
        ?disabled=${i}
        @click=${()=>this._toggleMenu(e)}
      >
        ${L(n)}
      </button>
      ${o?b`<div class="menu-popup" id="${e}-menu" role="menu" aria-label=${t}>
              ${r.map(t=>b`<button
                    type="button"
                    class="menu-item ${t.type}"
                    role="menuitem"
                    tabindex="-1"
                    @click=${()=>{this._closeMenu(e,!0),a(t.type)}}
                  >
                    ${L(t.path)}<span>${t.label}</span>
                  </button>`)}
            </div>`:C}
    </div>`}async _toggleMenu(e,t=`first`){if(this._menu=this._menu===e?null:e,this._menu!==e)return;await this.updateComplete;let n=this._menuItems(e);(t===`last`?n.at(-1):n[0])?.focus()}_menuItems(e){return[...this.renderRoot.querySelectorAll(`.menu-host.${e} .menu-item`)]}_closeMenu(e,t){this._menu===e&&(this._menu=null),t&&this.renderRoot.querySelector(`.menu-host.${e} .menu-button`)?.focus()}_onMenuKey(e,t){let n=this._menuItems(t),r=Wo(e,n,n.indexOf(e.target),{open:this._menu===t});r&&(r.prevent&&e.preventDefault(),r.open?this._toggleMenu(t,r.open):r.close?this._closeMenu(t,r.close.refocus):r.focus!==void 0&&n[r.focus].focus())}render(){let e=this.t;return b`
      <header class="appbar">
        <div class="appbar-row">
          ${this.state.showMenu?b`<button
                  type="button"
                  class="icon-button menu"
                  aria-label=${e(`open_menu`)}
                  @click=${this._toggleSidebar}
                >
                  ${L(I.menu)}
                </button>`:C}
          <h1>${On()}<span class="sr-only">${e(`title`)}</span></h1>
          <button
            type="button"
            class="icon-button add"
            aria-label=${e(`add`)}
            title=${e(`add`)}
            ?disabled=${!this.store.writable}
            @click=${()=>this._open(`add`)}
          >
            ${L(I.plus)}
          </button>
          ${this._renderMenu(`ai`,{label:e(`ai_menu`),path:I.sparkles,entries:this._aiEntries(),disabled:!this.store.writable,choose:e=>this._open(e)})}
          ${this._renderMenu(`more`,{label:e(`more_menu`),path:I.more,entries:this._moreEntries(),disabled:!1,choose:e=>this._chooseMore(e)})}
        </div>
      </header>
    `}});var Ko=class extends Error{constructor(e){super(e),this.key=e}};async function qo(e){try{return await createImageBitmap(e,{imageOrientation:`from-image`})}catch{throw new Ko(`photo_unreadable`)}}function Jo(e,t){return new Promise(n=>e.toBlob(n,`image/jpeg`,t))}function Yo(e){return new Promise((t,n)=>{let r=new FileReader;r.onload=()=>t(String(r.result).split(`,`,2)[1]??``),r.onerror=()=>n(r.error),r.readAsDataURL(e)})}async function Xo(e,t){let n=La(e.width,e.height,0),r=La(e.width,e.height,t),i=document.createElement(`canvas`);i.width=r.width,i.height=r.height;let a=i.getContext(`2d`),{x:o,y:s,angle:c}=Ra(n.width,n.height,t);a.translate(o,s),a.rotate(c),a.imageSmoothingQuality=`high`,a.drawImage(e,0,0,n.width,n.height);let l=Ma[0],u=await Jo(i,l);for(;u;){let e=Ba(u.size,l);if(e===null)break;l=e,u=await Jo(i,l)}if(i.width=0,i.height=0,!u)throw new Ko(`photo_unreadable`);let d=await Yo(u),f=za(d);if(f>2097152)throw new Ko(`photo_too_large`);return{mimeType:`image/jpeg`,data:d,url:URL.createObjectURL(u),width:r.width,height:r.height,bytes:f}}var Zo=[`front`,`back`];N(`wine-inventory-capture-dialog`,class extends X{static properties={kind:{attribute:!1},settings:{attribute:!1},hass:{attribute:!1},_text:{state:!0},_photos:{state:!0},_step:{state:!0},_attempt:{state:!0},_failure:{state:!0},_manual:{state:!0}};static styles=[...X.styles,o`
      textarea {
        min-height: 12rem;
      }

      .counter {
        align-self: flex-end;
        font-variant-numeric: tabular-nums;
      }

      .counter.over {
        color: var(--wi-error);
      }

      .photo {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px;
        border: 1px solid var(--wi-divider);
        border-radius: 8px;
      }

      .photo img {
        display: block;
        max-width: 100%;
        max-height: 40vh;
        margin: 0 auto;
        border-radius: 4px;
        object-fit: contain;
      }

      .photo .buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .photo .placeholder {
        padding: 16px 0;
        text-align: center;
      }
    `];constructor(){super(),this.kind=`text`,this._text=``,this._photos={front:null,back:null},this._step=`input`,this._attempt=`primary`,this._failure=null,this._manual=!1,this._request=0}disconnectedCallback(){this._request+=1;for(let e of Zo)this._dropPhoto(e);super.disconnectedCallback()}_entity(e){let t=e===`fallback`?this.settings?.ai_fallback_entity:this.settings?.ai_entity;return t?Z(this.hass,t):``}_dropPhoto(e){let t=this._photos[e];t&&(t.image&&URL.revokeObjectURL(t.image.url),t.bitmap?.close?.(),this._photos={...this._photos,[e]:null})}_pick(e,t){this.renderRoot.querySelector(`#${e}-${t?`camera`:`file`}`)?.click()}async _chosen(e,t){let n=t.target,r=n.files?.[0];if(n.value=``,r){this._dropPhoto(e),this._error=null,this._photos={...this._photos,[e]:{busy:!0,turns:0}};try{let t=await qo(r);if(!this.isConnected){t.close?.();return}await this._render(e,{bitmap:t,turns:0})}catch(t){this._photos={...this._photos,[e]:{error:t instanceof Ko?t.key:`photo_unreadable`}}}}}async _render(e,{bitmap:t,turns:n}){this._photos={...this._photos,[e]:{bitmap:t,turns:n,busy:!0}};try{let r=await Xo(t,n);if(!this.isConnected||this._photos[e]?.bitmap!==t){URL.revokeObjectURL(r.url);return}this._photos={...this._photos,[e]:{bitmap:t,turns:n,image:r}}}catch(n){t.close?.(),this._photos={...this._photos,[e]:{error:n instanceof Ko?n.key:`photo_unreadable`}}}}async _turn(e,t){let n=this._photos[e];n?.image&&!n.busy&&(URL.revokeObjectURL(n.image.url),await this._render(e,{bitmap:n.bitmap,turns:Ia(n.turns+t)}))}get _ready(){return this.kind===`text`?Fa(this._text):!!this._photos.front?.image&&!this._photos.back?.busy}_input(){return this.kind===`text`?{text:this._text}:{images:Zo.map(e=>this._photos[e]?.image).filter(Boolean)}}async _analyze(e){if(!this.writable||!this._ready)return;this._request+=1;let t=this._request;this._step=`analyzing`,this._attempt=e,this._error=null,this._notice=``,this._manual=!1,this._failure=null;let n;try{n=await this.store.analyze(Ha(this._input(),e))}catch(n){if(t!==this._request||!this.isConnected)return;let r=W(n);if(Va(this.settings,{kind:this.kind,attempt:e,error:r})){this._failure=r,this._step=`fallback`,this.focusLater(`[data-autofocus]`);return}this._step=`input`,this._error=r,this._manual=r.code===`ai_unavailable`,this._manual&&this.focusLater(`.add-manually`);return}if(t!==this._request||!this.isConnected)return;let r=Array.isArray(n?.items)?n.items:[];if(r.length===0)this._step=`input`,this._notice=this.t(this.kind===`text`?`analyze_nothing_text`:`analyze_nothing_photo`);else{for(let e of Zo)this._dropPhoto(e);this.dispatchEvent(new CustomEvent(`wi-open`,{bubbles:!0,composed:!0,detail:{type:`import`,payload:{items:r,kind:this.kind,skipped:Number.isInteger(n.skipped)?n.skipped:0,entity:Z(this.hass,n.entity_id??``)}}}))}}_stop(){this._request+=1,this._step=`input`,this.focusLater(`.analyze`)}_openManual(){this.dispatchEvent(new CustomEvent(`wi-open`,{bubbles:!0,composed:!0,detail:{type:`add`}}))}_renderText(){let e=this.t,t=Pa(this._text),n=t>Aa,r=t=>t.toLocaleString(e.lang===`de`?`de-DE`:`en-GB`);return b`
      <p>${e(`text_intro`)}</p>
      <p class="notice">${e(`text_privacy`)}</p>
      <div class="field">
        <label for="text">${e(`text_label`)}</label>
        <textarea
          id="text"
          rows="10"
          data-autofocus
          spellcheck="false"
          aria-invalid=${n?`true`:`false`}
          aria-describedby="counter"
          .value=${this._text}
          @input=${e=>{this._text=e.target.value,this._notice=``}}
        ></textarea>
        <span id="counter" class="hint counter ${n?`over`:``}">
          ${e(`text_counter`,{count:r(t),max:r(Aa)})}
        </span>
        ${n?b`<span class="field-error">${e(`text_over_limit`)}</span>`:C}
      </div>
      <p class="secondary">${e(`text_send_note`,{entity:this._entity(`primary`)})}</p>
    `}_renderSlot(e){let t=this.t,n=this._photos[e],r=t(e===`front`?`photo_front`:`photo_back`),i;return i=n?.image?b`
        <img src=${n.image.url} alt=${r} />
        <div class="buttons">
          <button
            type="button"
            class="btn turn-left"
            aria-label=${t(`photo_turn_left`)}
            title=${t(`photo_turn_left`)}
            @click=${()=>this._turn(e,-1)}
          >
            ⟲
          </button>
          <button
            type="button"
            class="btn turn-right"
            aria-label=${t(`photo_turn_right`)}
            title=${t(`photo_turn_right`)}
            @click=${()=>this._turn(e,1)}
          >
            ⟳
          </button>
          <button type="button" class="btn remove" @click=${()=>this._dropPhoto(e)}>
            ${t(`photo_remove`)}
          </button>
        </div>
      `:n?.busy?b`<p class="placeholder secondary">${t(`photo_preparing`)}</p>`:b`
        <div class="buttons">
          <button
            type="button"
            class="btn ${e===`front`?`primary`:``} take"
            ?data-autofocus=${e===`front`}
            @click=${()=>this._pick(e,!0)}
          >
            ${L(I.camera)} ${t(`photo_take`)}
          </button>
          <button type="button" class="btn choose" @click=${()=>this._pick(e,!1)}>
            ${t(`photo_choose`)}
          </button>
        </div>
        ${n?.error?b`<span class="field-error" role="alert">${t(n.error)}</span>`:C}
      `,b`
      <section class="photo ${e}" aria-label=${r}>
        <h3>${r}</h3>
        ${i}
        <input
          id="${e}-camera"
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          @change=${t=>this._chosen(e,t)}
        />
        <input
          id="${e}-file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          hidden
          @change=${t=>this._chosen(e,t)}
        />
      </section>
    `}_renderPhoto(){let e=this.t;return b`
      <p>${e(`photo_intro`)}</p>
      ${this._renderSlot(`front`)} ${this._renderSlot(`back`)}
      <p class="secondary">${e(`photo_send_note`,{entity:this._entity(`primary`)})}</p>
    `}_renderInput(){let e=this.t;return b`
      <div class="stack">
        ${this.kind===`text`?this._renderText():this._renderPhoto()} ${this.renderStatus()}
        ${this._manual?b`<div class="stack manual">
              <p>${e(`ai_manual_hint`)}</p>
              <div>
                <button type="button" class="btn add-manually" @click=${this._openManual}>
                  ${L(I.plus)} ${e(`ai_manual_button`)}
                </button>
              </div>
            </div>`:C}
        <div class="actions sticky">
          <button type="button" class="btn" @click=${this.close}>${e(`cancel`)}</button>
          <button
            type="button"
            class="btn primary analyze"
            ?disabled=${!this.writable||!this._ready}
            @click=${()=>this._analyze(`primary`)}
          >
            ${L(I.sparkles)} ${e(`analyze`)}
          </button>
        </div>
      </div>
    `}_renderAnalyzing(){let e=this.t;return b`
      <div class="stack">
        <div class="progress" role="status">
          <span class="spinner" aria-hidden="true"></span>
          <p>${e(`analyzing`,{entity:this._entity(this._attempt)})}</p>
        </div>
        <p class="secondary">${e(`analyzing_close`)}</p>
        <div class="actions sticky">
          <button type="button" class="btn stop" data-autofocus @click=${this._stop}>
            ${e(`cancel`)}
          </button>
        </div>
      </div>
    `}_renderFallback(){let e=this.t,t=this._entity(`fallback`);return b`
      <div class="stack">
        <p class="notice error" role="alert">${G(e,this._failure)}</p>
        <p>
          ${e(this.kind===`text`?`fallback_question_text`:`fallback_question_photo`,{entity:t})}
        </p>
        <div class="actions sticky">
          <button
            type="button"
            class="btn start"
            data-autofocus
            @click=${()=>{this._step=`input`,this._error=this._failure,this._manual=!0}}
          >
            ${e(`back`)}
          </button>
          <button
            type="button"
            class="btn primary use-fallback"
            ?disabled=${!this.writable}
            @click=${()=>this._analyze(`fallback`)}
          >
            ${e(`fallback_confirm`)}
          </button>
        </div>
      </div>
    `}render(){let e=this.t,t={input:()=>this._renderInput(),analyzing:()=>this._renderAnalyzing(),fallback:()=>this._renderFallback()}[this._step]();return this.renderFrame(e(this._step===`fallback`?`fallback_title`:`${this.kind}_title`),t)}}),N(`wine-inventory-data-dialog`,class extends X{static properties={_file:{state:!0},_fileError:{state:!0}};static styles=[...X.styles,o`
      input[type="file"] {
        padding: 9px 12px;
      }
    `];constructor(){super(),this._file=null,this._fileError=``}async _choose(e){let t=e.target,n=t.files?.[0];if(t.value=``,!n)return;this._fileError=``,this._error=null;let r=wo(),i=()=>{this._fileError=this.t(`restore_too_large`,{max:r/1048576})};if(n.size>r)i();else{this._busy=!0;try{let e=await n.text(),t=So(e);if(!t){this._fileError=this.t(`restore_bad_file`);return}if(t.tooOld){this._fileError=this.t(`exc_backup_too_old`,{version:t.tooOld});return}let r=await Do(e);if(!r){i();return}this._file={name:n.name,payload:r,revision:this.data.revision,...t},this.focusLater(`[data-autofocus]`)}catch{this._fileError=this.t(`restore_bad_file`)}finally{this._busy=!1}}}async _restore(){this.canWrite&&await this.send(()=>this.store.restore(this._file.revision,this._file.payload),e=>e.code===`conflict`&&(this._file={...this._file,revision:this.store.data.revision},this._notice=this.t(`conflict_notice`),!0))&&this.close()}_renderConfirmation(){let e=this.t;return b`
      <div class="stack">
        <p>
          ${e(`restore_confirm_text`,{file:this._file.name,fileWines:this._file.wines,fileBottles:this._file.bottles,wines:this.data.wines.length,bottles:this.data.summary.bottles})}
        </p>
        ${this.renderStatus()}
        <div class="actions sticky">
          <button
            type="button"
            class="btn"
            data-autofocus
            ?disabled=${this._busy}
            @click=${()=>{this._file=null,this._error=null,this._notice=``}}
          >
            ${e(`cancel`)}
          </button>
          <button
            type="button"
            class="btn danger filled confirm-restore"
            ?disabled=${!this.canWrite}
            @click=${this._restore}
          >
            ${e(`restore_confirm`)}
          </button>
        </div>
      </div>
    `}_renderChoice(){let e=this.t;return b`
      <div class="stack">
        <p>${e(`restore_text`)}</p>
        <div class="field">
          <label for="restore-file">${e(`restore_file`)}</label>
          <input
            id="restore-file"
            type="file"
            accept=".json,application/json"
            ?disabled=${!this.canWrite}
            @change=${this._choose}
          />
          ${this._fileError?b`<span class="field-error" role="alert">${this._fileError}</span>`:C}
        </div>
        ${this.renderStatus()}
      </div>
    `}render(){return this.renderFrame(this.t(this._file?`restore_confirm_title`:`restore_title`),this._file?this._renderConfirmation():this._renderChoice())}}),N(`wine-inventory-dialog`,class extends w{static properties={heading:{type:String},closeLabel:{type:String},locked:{type:Boolean},_scrolled:{state:!0}};static styles=[Ta,z,o`
      :host {
        /* Inherited by the slotted content, which aligns to it. */
        --wi-pad: 20px;
      }

      dialog {
        width: min(560px, calc(100vw - 32px));
        max-height: calc(100vh - 48px);
        max-height: calc(100dvh - 48px);
        padding: 0;
        overflow: hidden;
        border: 0;
        border-radius: var(--wi-radius);
        background: var(--wi-card);
        color: var(--wi-text);
      }

      dialog:focus {
        outline: none;
      }

      dialog[open] {
        display: flex;
        flex-direction: column;
      }

      dialog::backdrop {
        background: rgba(0, 0, 0, 0.5);
      }

      header {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 8px 4px var(--wi-pad);
        border-bottom: 1px solid transparent;
        transition: border-color 0.15s;
      }

      header.scrolled {
        border-bottom-color: var(--wi-divider);
      }

      h2 {
        flex: 1;
        min-width: 0;
        margin: 0;
        font-size: 1.25rem;
        font-weight: 400;
        line-height: 1.3;
        overflow-wrap: anywhere;
      }

      .close {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: none;
        color: var(--wi-text-2);
      }

      .close:hover:not(:disabled) {
        background: color-mix(in srgb, currentColor 10%, transparent);
        color: var(--wi-text);
      }

      .body {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 8px var(--wi-pad) var(--wi-pad);
      }

      @media (max-width: 600px) {
        :host {
          --wi-pad: 16px;
        }

        dialog {
          width: 100vw;
          max-width: 100vw;
          height: 100vh;
          height: 100dvh;
          max-height: 100vh;
          max-height: 100dvh;
          margin: 0;
          border-radius: 0;
          padding-top: var(--safe-area-inset-top, env(safe-area-inset-top, 0px));
          padding-bottom: var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
        }
      }
    `];firstUpdated(){this._dialog.showModal(),(this.querySelector(`[data-autofocus]`)??this._dialog).focus()}disconnectedCallback(){this._dialog?.close(),super.disconnectedCallback()}_onScroll(e){let t=e.target.scrollTop>0;t!==this._scrolled&&(this._scrolled=t)}get _dialog(){return this.renderRoot.querySelector(`dialog`)}_requestClose(){!this.locked&&this.isConnected&&this.dispatchEvent(new CustomEvent(`wi-close`,{bubbles:!0,composed:!0}))}_onCancel(e){e.preventDefault(),this._requestClose()}_onNativeClose(){this.isConnected&&!this._dialog.open&&(this.locked?this._dialog.showModal():this._requestClose())}render(){return b`
      <dialog
        tabindex="-1"
        aria-labelledby="heading"
        @cancel=${this._onCancel}
        @close=${this._onNativeClose}
      >
        <header class=${this._scrolled?`scrolled`:``}>
          <h2 id="heading">${this.heading}</h2>
          <button
            type="button"
            class="close"
            aria-label=${this.closeLabel}
            title=${this.closeLabel}
            ?disabled=${this.locked}
            @click=${this._requestClose}
          >
            ${L(I.close)}
          </button>
        </header>
        <div class="body" @scroll=${this._onScroll}><slot></slot></div>
      </dialog>
    `}});function Qo(e,t,n){let r=vi(e,n),i=Ya(e);return{base:{revision:t,wine:e},baseForm:r,baseReservation:i,form:{...r,...i}}}function $o(e){return JSON.stringify(Object.entries(e).sort(([e],[t])=>e<t?-1:1))}function es(e,t,n,r,{withReservation:i}){let a=vi(t,n),o=Ya(t),s=Ei(e.baseForm,e.form,a);return{base:{revision:r,wine:t},baseForm:a,baseReservation:i?o:e.baseReservation,form:i?{...s,...Qa(e.baseReservation,e.form,o,t.quantity)}:s}}function ts(e,t,n,r){return t?es(e,t,n,r,{withReservation:!0}):null}function ns(e,t,n,{kind:r,bookedCents:i=null,revision:a}){return t?r===`opened`?Tn(e.base.wine,t)?es(e,t,n,a,{withReservation:!0}):null:$o(t)===$o(e.base.wine)?{...e,base:{revision:a,wine:e.base.wine}}:Vt(e.base.wine,t,i)?es(e,t,n,a,{withReservation:!1}):null:null}function rs(e,t,n){return n===null?e(`enrich_empty_value`):t===`wineType`?e(`type_${n}`):t===`window`?`${n.from}–${n.until}`:n}function is(e){return{producer:e(`field_producer`),wineType:e(`field_type`),window:e(`field_window`),region:e(`field_region`),grape:e(`field_grape`)}}function as(e,t,n){let r=lo(e,t?.suggestions);return{rows:r,chosen:new Set(r.filter(e=>e.checked).map(e=>e.field)),entity:n,reason:ho(t),hint:mo(t)}}function os(e,t,n){let r=new Set(e.chosen);return n?r.add(t):r.delete(t),{...e,chosen:r}}var ss=o`
  .suggestions {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .suggestion {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    min-height: 44px;
    padding: 10px 12px;
    border: 1px solid var(--wi-divider);
    border-radius: 8px;
    cursor: pointer;
  }

  .suggestion input {
    flex: none;
    width: 24px;
    height: 24px;
    margin: 0;
  }

  .suggestion .about {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .suggestion .label {
    font-weight: 500;
  }

  .rule-of-thumb {
    margin: 0;
    padding: 0 12px;
    color: var(--wi-text-2);
    overflow-wrap: anywhere;
  }

  .rule-of-thumb.differs {
    color: color-mix(in srgb, var(--wi-warning) 70%, var(--wi-text));
  }
`;function cs(e,t){let n=e.settings,r=t===`fallback`?n?.ai_fallback_entity:n?.ai_entity;return r?Z(e.hass,r):``}async function ls(e,t){if(!e.canWrite)return;let{payload:n,errors:r}=io(e._form,t,e.wineId);if(!n){e.showFieldErrors(r);return}e._request+=1;let i=e._request;e._enrichAttempt=t,e._enrichFailure=null,e._notice=``,e._goTo(`enriching`,`.stop`);let a;try{a=await e.store.enrich({...n,language:e.t.lang})}catch(n){if(i!==e._request||!e.isConnected)return;let r=W(n);if(Va(e.settings,{kind:`text`,attempt:t,error:r})){e._enrichFailure=r,e._goTo(`enrich_fallback`);return}e._goTo(`form`,`.enrich`),e._error=r;return}if(i!==e._request||!e.isConnected)return;let o=Z(e.hass,a?.entity_id??cs(e,t));e._enrich=as(e._form,a,o),e._goTo(`enrich`,e._enrich.rows.length?`.suggestion input`:`[data-autofocus]`)}function us(e){e._request+=1,e._goTo(`form`,`.enrich`)}function ds(e){let{rows:t,chosen:n,reason:r}=e._enrich,{form:i,aiWindow:a}=uo(e._form,t,n);e._form=i,a&&(e._aiWindow=a,e._aiReason=r),e._enrich=null,e._goTo(`form`,`.enrich`),e._notice=e.t(`enrich_applied`)}function fs(e){return no(e.settings,e._form)?b`<div>
    <button
      type="button"
      class="btn tinted enrich"
      ?disabled=${!e.canWrite}
      @click=${()=>ls(e,`primary`)}
    >
      ${L(I.sparkles)} ${e.t(`enrich_button`)}
    </button>
  </div>`:C}function ps(e){let t=e.t,n=cs(e,e._enrichAttempt);return b`
    <div class="stack">
      <div class="progress" role="status">
        <span class="spinner" aria-hidden="true"></span>
        <p>${t(`ai_asking`,{entity:n})}</p>
      </div>
      <p class="secondary">${t(`enrich_send_note`,{entity:n})}</p>
      <p class="secondary">${t(`ai_asking_cancel`)}</p>
      <div class="actions sticky">
        <button type="button" class="btn stop" @click=${()=>us(e)}>
          ${t(`cancel`)}
        </button>
      </div>
    </div>
  `}function ms(e){let t=e.t;return b`
    <div class="stack">
      <p class="notice error" role="alert">${G(t,e._enrichFailure)}</p>
      <p>${t(`fallback_question_enrich`,{entity:cs(e,`fallback`)})}</p>
      <div class="actions sticky">
        <button
          type="button"
          class="btn start"
          data-autofocus
          @click=${()=>{let t=e._enrichFailure;e._goTo(`form`,`.enrich`),e._error=t}}
        >
          ${t(`back`)}
        </button>
        <button
          type="button"
          class="btn primary use-fallback"
          ?disabled=${!e.canWrite}
          @click=${()=>ls(e,`fallback`)}
        >
          ${t(`fallback_confirm`)}
        </button>
      </div>
    </div>
  `}function hs(e,t){return b`<p class="rule-of-thumb ${t.differs?`differs`:``}">
    ${e(`enrich_hint`,{style:t.style,from:t.from,until:t.until})}
    ${t.differs?e(`enrich_hint_differs`):C}
  </p>`}function gs(e){let t=e.t,{rows:n,chosen:r,entity:i,reason:a,hint:o}=e._enrich,s=is(t);return b`
    <div class="stack">
      <p class="secondary">${t(`enrich_source`,{entity:i})}</p>
      ${n.length?b`<ul class="suggestions">
            ${n.map(n=>b`<li>
                <label class="suggestion ${n.field}">
                  <input
                    type="checkbox"
                    .checked=${r.has(n.field)}
                    @change=${t=>{e._enrich=os(e._enrich,n.field,t.target.checked)}}
                  />
                  <span class="about">
                    <span class="label">${s[n.field]}</span>
                    <span>
                      ${t(`enrich_suggested`)}: ${rs(t,n.field,n.suggested)}
                    </span>
                    <span class="secondary">
                      ${t(`enrich_current`)}: ${rs(t,n.field,n.current)}
                    </span>
                    ${n.field===`window`&&a?b`<span class="secondary reason">${a}</span>`:C}
                  </span>
                </label>
                ${n.field===`window`&&o?hs(t,o):C}
              </li>`)}
          </ul>`:b`<p>${t(`enrich_nothing_new`)}</p>`}
      ${o&&!n.some(e=>e.field===`window`)?hs(t,o):C}
      <div class="actions sticky">
        <button
          type="button"
          class="btn"
          ?data-autofocus=${n.length===0}
          @click=${()=>{e._enrich=null,e._goTo(`form`,`.enrich`)}}
        >
          ${t(n.length?`cancel`:`back`)}
        </button>
        ${n.length?b`<button
              type="button"
              class="btn primary apply"
              ?disabled=${r.size===0}
              @click=${()=>ds(e)}
            >
              ${t(`enrich_apply`)}
            </button>`:C}
      </div>
    </div>
  `}N(`wine-inventory-origin-dialog`,class extends X{static properties={wineId:{attribute:!1},entry:{attribute:!1},revision:{attribute:!1},deletable:{type:Boolean},linkable:{type:Boolean},adding:{type:Boolean},_form:{state:!0},_errors:{state:!0},_count:{state:!0},_countError:{state:!0},_confirmDelete:{state:!0},_gone:{state:!0},_fresh:{state:!0}};static styles=[...X.styles,Ki,o`
      .archived {
        font-size: 0.875rem;
        color: var(--wi-text-2);
        font-style: italic;
      }
    `];constructor(){super(),this.adding=!1,this._form=null,this._original=null,this._errors={},this._count=`1`,this._countError=``,this._confirmDelete=!1,this._gone=!1,this._revision=null,this._fresh=null}get _entry(){return this._fresh??this.entry}connectedCallback(){super.connectedCallback(),Yi(this)}get _zone(){return this.store?.timeZone}willUpdate(){!this._form&&this.data&&(this.adding?this._form=Tt(M(this._zone)):this._entry&&(this._form=Dt(this.entry,this.t.lang,this._zone),this._original={...this._form}),this._revision=this.revision??this.data.revision)}get _wine(){return this.data?.wines.find(e=>e.id===this.wineId)}_change(e,t){if(this._form=Et(this._form,e,t),this._errors[e]){let{[e]:t,...n}=this._errors;this._errors=n}}async _onError(e){if(e.code!==`conflict`)return!1;if(this.adding)return this._revision=this.store.data.revision,this._notice=this.t(`conflict_notice`),!0;try{let e=await this.store.loadAcquisitions(this._entry.wine_id??this.wineId),t=e.entries.find(e=>e.id===this._entry.id);if(this._confirmDelete=!1,this._revision=e.revision,!t)return this._gone=!0,!0;this._fresh={...this._entry,...t},this._form=Dt(this._fresh,this.t.lang,this._zone),this._original={...this._form},this._errors={},this._notice=this.t(`entry_conflict_notice`)}catch(e){this._error=W(e)}return!0}async _save(e){if(e.preventDefault(),!this.canWrite||!this._form)return;let t=this._wine,n=null;this.adding&&(n=t?k(this._count,1,Math.min(t.quantity,1e3)):null,this._countError=n===null?`error_origin_count`:``);let{origin:r,errors:i}=Ot(this._form,{timeZone:this._zone,unchangedDay:this.adding?null:this._original.day});if(this._errors=i,this._countError){this.focusLater(`#origin-count`);return}let a=Xi(`origin`,i);a?this.focusLater(a):!this.adding&&!Nt(this._form,this._original)?this.close():await this.send(()=>this.adding?this.store.addAcquisition(this._revision,this.wineId,n,r,K(t)):this.store.updateAcquisition(this._revision,this._entry.id,r),e=>this._onError(e))&&this._closeSaved(r)}_closeSaved(e){this.dispatchEvent(new CustomEvent(`wi-close`,{bubbles:!0,composed:!0,detail:{priceCents:e.price_cents??null}}))}async _delete(){this.canWrite&&this._entry&&await this.send(()=>this.store.deleteAcquisition(this._revision,this._entry.id),e=>this._onError(e))&&this.close()}_goToWine(){this.dispatchEvent(new CustomEvent(`wi-open`,{detail:{type:`edit`,wineId:this.wineId},bubbles:!0,composed:!0}))}_renderWine(){let e=this._wine;if(e)return this.renderWineLine(e);let t=this._entry?.wine;return t?this.renderWineLine({...t,status:null},{meta:J(this.t,t),extra:t.archived?b`<span class="archived">${this.t(`history_archived`)}</span>`:C}):C}_renderConfirm(){let e=this.t;return b`
      <div class="stack">
        <p>${e(`origin_delete_text`)}</p>
        ${this.renderStatus()}
        <div class="actions sticky">
          <button
            type="button"
            class="btn"
            data-autofocus
            ?disabled=${this._busy}
            @click=${()=>{this._confirmDelete=!1,this._error=null}}
          >
            ${e(`cancel`)}
          </button>
          <button
            type="button"
            class="btn danger filled confirm-delete-entry"
            ?disabled=${!this.canWrite}
            @click=${this._delete}
          >
            ${e(`reason_delete_entry`)}
          </button>
        </div>
      </div>
    `}_priceHint(){let e=this._wine;return e?qi(this.t,this._form.type,e.value_cents):``}_renderCount(e){let t=this.t;return b`<div class="field">
      <label for="origin-count">${t(`origin_count`)}</label>
      <input
        id="origin-count"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        aria-invalid=${this._countError?`true`:`false`}
        aria-describedby=${this._countError?`origin-count-error`:`origin-count-hint`}
        ?disabled=${this._busy}
        .value=${this._count}
        @input=${e=>{this._count=e.target.value,this._countError=``}}
      />
      ${this._countError?b`<span class="field-error" id="origin-count-error">${t(this._countError)}</span>`:b`<span class="hint" id="origin-count-hint"
            >${t(`origin_count_hint`,{quantity:e?.quantity??0})}</span
          >`}
    </div>`}render(){let e=this.t,t=this.adding?e(`origin_add_title`):e(`origin_title`);if(this._gone||!this.adding&&!this._entry)return this.renderFrame(t,b`<p class="notice error" role="alert">${e(`exc_acquisition_not_found`)}</p>`);if(this.adding&&!this._wine)return this.renderFrame(t,b`<p class="notice error" role="alert">${e(`wine_gone`)}</p>`);if(!this._form)return this.renderFrame(t,C);if(this._confirmDelete)return this.renderFrame(e(`origin_delete_title`),this._renderConfirm());let n=this._wine,r=this.adding?``:e.count(this._entry.stock_neutral?`origin_entry_line_afterwards`:`origin_entry_line`,this._entry.count,{date:ot(this._entry.at,A(e.lang),this._zone)}),i=this.linkable&&!!n;return this.renderFrame(t,b`
        <form class="stack" novalidate @submit=${this._save}>
          ${this._renderWine()} ${r?b`<p class="secondary">${r}</p>`:C}
          ${this.renderStatus()}
          ${Ji(this,{id:`origin`,form:this._form,errors:this._errors,disabled:this._busy,priceHint:this._priceHint(),timeZone:this._zone,onChange:(e,t)=>this._change(e,t)})}
          ${this.adding?this._renderCount(n):C}
          ${i?b`<div>
                <button type="button" class="btn text go-to-wine" @click=${this._goToWine}>
                  ${e(`reason_go_to_wine`)}
                </button>
              </div>`:C}
          <div class="actions sticky">
            ${this.deletable&&!this.adding?b`<button
                  type="button"
                  class="btn text danger start delete-entry"
                  ?disabled=${!this.canWrite}
                  @click=${()=>{this._error=null,this._notice=``,this._confirmDelete=!0,this.focusLater(`[data-autofocus]`)}}
                >
                  ${e(`reason_delete_entry`)}
                </button>`:C}
            <button type="button" class="btn" ?disabled=${this._busy} @click=${this.close}>
              ${e(`cancel`)}
            </button>
            <button type="submit" class="btn primary" data-autofocus ?disabled=${!this.canWrite}>
              ${e(`save`)}
            </button>
          </div>
        </form>
      `)}});function _s(e,t,n){let r=new Date(e);return Number.isNaN(r.getTime())?``:new Intl.DateTimeFormat(t,{timeZone:n,day:`2-digit`,month:`2-digit`}).format(r)}function vs(e,t){let[n,r]=e.split(`-`).map(Number);return new Intl.DateTimeFormat(t,{timeZone:`UTC`,month:`long`,year:`numeric`}).format(new Date(Date.UTC(n,r-1,15)))}function ys(e,t){return new Intl.DateTimeFormat(t,{timeZone:`UTC`,month:`short`}).format(new Date(Date.UTC(2e3,e-1,15)))}function bs({year:e=null,range:t={},reason:n=``,wineId:r=``,query:i=``,person:a=null,direction:o=`out`,sourceType:s=``}={}){let c={};Number.isInteger(e)&&(c.year=e),t?.start&&(c.start=t.start),t?.end&&(c.end=t.end),o===`in`?(c.direction=`in`,O.includes(s)&&(c.source_type=s)):D.includes(n)&&(c.reason=n),r&&(c.wine_id=r),typeof a==`string`&&(c.user_id=a);let l=String(i??``).trim();return l&&(c.query=l),c}function xs(e){return Object.keys(e).some(e=>e!==`direction`)}function Ss(e){return Number.isInteger(e)&&e>=1&&e<=5}function Cs(e){return Ss(e)?`★`.repeat(e)+`☆`.repeat(5-e):``}function ws(e,t,n){let r=new Map((t??[]).map(e=>[e.month,e.bottles])),i=[],a=null;for(let t of e){let e=gt(t.at,n);a&&a.month===e||(a={month:e,bottles:0,counted:0,entries:[]},i.push(a)),a.entries.push(t),a.counted+=t.count}for(let e of i)e.bottles=r.get(e.month)??e.counted,delete e.counted;return i}var Ts=()=>Object.fromEntries(D.map(e=>[e,0]));function Es(e,t){for(let n of D){let r=t?.[n];Number.isInteger(r)&&(e[n]+=r)}}function Ds({year:e=null,months:t=[],years:n=[]}={}){if(Number.isInteger(e)){let n=Array.from({length:12},(t,n)=>({key:`${e}-${ht(n+1)}`,label:n+1,total:0,by_reason:Ts()}));for(let r of t??[]){let[t,i]=String(r.month).split(`-`).map(Number);t===e&&i>=1&&i<=12&&Es(n[i-1].by_reason,r.by_reason)}for(let e of n)e.total=D.reduce((t,n)=>t+e.by_reason[n],0);return n}let r=new Map;for(let e of t??[]){let t=Number(String(e.month).slice(0,4));Number.isInteger(t)&&(r.has(t)||r.set(t,Ts()),Es(r.get(t),e.by_reason))}let i=[...new Set([...n??[],...r.keys()])].filter(Number.isInteger).sort((e,t)=>e-t);if(i.length===0)return[];let a=i[0],o=i.at(-1);return(o-a>20?i:Array.from({length:o-a+1},(e,t)=>a+t)).map(e=>{let t=r.get(e)??Ts();return{key:String(e),label:e,total:D.reduce((e,n)=>e+t[n],0),by_reason:t}})}function Os(e,t=[]){let n=new Map((t??[]).map(e=>[String(e.month),e.by_reason]));return e.map(e=>{let t=Ts();return Es(t,n.get(e)),{key:e,label:Number(e.slice(5,7)),total:D.reduce((e,n)=>e+t[n],0),by_reason:t}})}function ks(e){let t=Math.max(100,e),n=[];for(;t>0;){let e=Math.min(t,500);n.push(e),t-=e}return n}var As=o`
  .reason-fields {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }

  .reason-option {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    font-size: 1rem;
    color: var(--wi-text);
    cursor: pointer;
  }

  .reason-option input {
    flex: none;
    width: 22px;
    min-height: 22px;
    height: 22px;
    margin: 0;
    accent-color: var(--wi-primary);
  }

  .reason-note {
    margin-top: 8px;
  }
`;function js(e,t){let n=e.t,{id:r,legend:i,reason:a,note:o,noteError:s,disabled:c=!1}=t;return b`
    <fieldset class="reason-fields">
      <legend>${i}</legend>
      ${D.map(e=>b`<label class="reason-option">
          <input
            type="radio"
            name="${r}-reason"
            value=${e}
            .checked=${a===e}
            ?disabled=${c}
            @change=${()=>t.onReason(e)}
          />
          ${n(`reason_${e}`)}
        </label>`)}
      <div class="field reason-note">
        <label for="${r}-note">${n(`reason_note`)}</label>
        <input
          id="${r}-note"
          type="text"
          autocomplete="off"
          maxlength=${500}
          aria-invalid=${s?`true`:`false`}
          aria-describedby=${s?`${r}-note-error`:`${r}-note-hint`}
          ?disabled=${c}
          .value=${o}
          @input=${e=>t.onNote(e.target.value)}
        />
        ${s?b`<span class="field-error" id="${r}-note-error">${n(s)}</span>`:b`<span class="hint" id="${r}-note-hint">${n(`reason_note_hint`)}</span>`}
      </div>
    </fieldset>
  `}N(`wine-inventory-reason-dialog`,class extends X{static properties={wineId:{attribute:!1},entry:{attribute:!1},revision:{attribute:!1},deletable:{type:Boolean},linkable:{type:Boolean},_reason:{state:!0},_note:{state:!0},_noteError:{state:!0},_day:{state:!0},_dayError:{state:!0},_rating:{state:!0},_confirmDelete:{state:!0},_gone:{state:!0},_fresh:{state:!0}};static styles=[...X.styles,As,o`
      .rating {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin: 0;
        padding: 0;
        border: 0;
        min-width: 0;
      }

      .stars {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
      }

      .star {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        font-size: 1.75rem;
        line-height: 1;
        color: var(--wi-text-2);
        cursor: pointer;
      }

      .star.on {
        color: var(--wi-warning);
      }

      .star input {
        position: absolute;
        width: 1px;
        height: 1px;
        min-height: 0;
        margin: 0;
        padding: 0;
        opacity: 0;
      }

      .star span {
        border-radius: 8px;
        padding: 2px;
      }

      .star input:focus-visible + span {
        outline: 2px solid var(--wi-primary);
        outline-offset: 1px;
      }

      .star input:disabled + span {
        opacity: 0.4;
      }

      .rating .clear {
        margin-inline-start: 4px;
      }

      .archived {
        font-size: 0.875rem;
        color: var(--wi-text-2);
        font-style: italic;
      }
    `];constructor(){super(),this._reason=et,this._note=``,this._noteError=``,this._day=``,this._dayError=``,this._rating=null,this._confirmDelete=!1,this._revision=null,this._ready=!1,this._gone=!1,this._fresh=null}get _entry(){return this._fresh??this.entry}willUpdate(){!this._ready&&this._entry&&(this._ready=!0,this._load(this._entry),this._revision=this.revision??this.data?.revision??null)}get _zone(){return this.store?.timeZone}get _wine(){return this.data?.wines.find(e=>e.id===this.wineId)}async _onError(e){if(e.code!==`conflict`)return!1;try{let e=await this.store.loadConsumption(this._entry.wine_id??this.wineId),t=e.entries.find(e=>e.id===this._entry.id);if(this._confirmDelete=!1,this._revision=e.revision,!t)return this._gone=!0,!0;this._fresh={...this._entry,...t},this._load(this._fresh),this._notice=this.t(`entry_conflict_notice`)}catch(e){this._error=W(e)}return!0}_load(e){this._reason=tt(e.reason)?e.reason:et,this._note=e.note??``,this._noteError=``,this._day=e.at?j(e.at,this._zone):``,this._dayError=``,this._rating=Ss(e.rating)?e.rating:null}async _save(e){if(e.preventDefault(),!this.canWrite||!this._entry)return;let{note:t,error:n}=nt(this._note);this._noteError=n??``;let r=this._entry.at?j(this._entry.at,this._zone):``,i=this._day!==r,a;if(i?(a=bt(this._day,this._zone),this._dayError=a?``:`error_date`):this._dayError=``,this._dayError){this.focusLater(`#reason-date`);return}if(n){this.focusLater(`#reason-note`);return}let o=Ss(this._entry.rating)?this._entry.rating:null,s=this._rating!==o;if(this._reason===this._entry.reason&&t===(this._entry.note??null)&&!i&&!s){this.close();return}let c={};i&&(c.at=a),s&&(c.rating=this._rating),await this.send(()=>this.store.updateConsumption(this._revision,this._entry.id,this._reason,t,c),e=>this._onError(e))&&this.close()}async _delete(){this.canWrite&&this._entry&&await this.send(()=>this.store.deleteConsumption(this._revision,this._entry.id),e=>this._onError(e))&&this.close()}_goToWine(){this.dispatchEvent(new CustomEvent(`wi-open`,{detail:{type:`edit`,wineId:this.wineId},bubbles:!0,composed:!0}))}_renderConfirm(){let e=this.t;return b`
      <div class="stack">
        <p>${e(`reason_delete_text`)}</p>
        ${this.renderStatus()}
        <div class="actions sticky">
          <button
            type="button"
            class="btn"
            data-autofocus
            ?disabled=${this._busy}
            @click=${()=>{this._confirmDelete=!1,this._error=null}}
          >
            ${e(`cancel`)}
          </button>
          <button
            type="button"
            class="btn danger filled confirm-delete-entry"
            ?disabled=${!this.canWrite}
            @click=${this._delete}
          >
            ${e(`reason_delete_entry`)}
          </button>
        </div>
      </div>
    `}_renderWine(){let e=this._wine;if(e)return this.renderWineLine(e);let t=this._entry.wine;return t?this.renderWineLine({...t,status:null},{meta:J(this.t,t),extra:t.archived?b`<span class="archived">${this.t(`history_archived`)}</span>`:C}):C}_renderDate(){let e=this.t;return this._entry.at?b`<div class="field">
      <label for="reason-date">${e(`reason_date`)}</label>
      <input
        id="reason-date"
        type="date"
        min=${dt}
        max=${M(this._zone)}
        required
        aria-invalid=${this._dayError?`true`:`false`}
        aria-describedby=${this._dayError?`reason-date-error`:C}
        ?disabled=${this._busy}
        .value=${this._day}
        @input=${e=>{this._day=e.target.value,this._dayError=``}}
      />
      ${this._dayError?b`<span class="field-error" id="reason-date-error">${e(this._dayError)}</span>`:C}
    </div>`:C}_renderRating(){let e=this.t,t=Array.from({length:5},(e,t)=>t+1);return b`<fieldset class="rating">
      <legend>${e(`reason_rating`)}</legend>
      <div class="stars">
        ${t.map(t=>b`<label
            class="star ${this._rating!==null&&t<=this._rating?`on`:``}"
            title=${e.count(`reason_rating_stars`,t)}
          >
            <input
              type="radio"
              name="reason-rating"
              value=${t}
              aria-label=${e.count(`reason_rating_stars`,t)}
              .checked=${this._rating===t}
              ?disabled=${this._busy}
              @change=${()=>{this._rating=t}}
            /><span aria-hidden="true"
              >${this._rating!==null&&t<=this._rating?`★`:`☆`}</span
            >
          </label>`)}
        ${this._rating===null?C:b`<button
              type="button"
              class="btn text clear"
              ?disabled=${this._busy}
              @click=${()=>{this._rating=null,this.focusLater(`input[name='reason-rating']`)}}
            >
              ${e(`reason_rating_clear`)}
            </button>`}
      </div>
    </fieldset>`}render(){let e=this.t;if(this._gone||!this._entry)return this.renderFrame(e(`reason_title`),b`<p class="notice error" role="alert">${e(`exc_consumption_not_found`)}</p>`);if(this._confirmDelete)return this.renderFrame(e(`reason_delete_title`),this._renderConfirm());let t=this._entry.at?e(`reason_entry_line`,{count:this._entry.count,date:ot(this._entry.at,A(e.lang),this._zone)}):e.count(`bottles`,this._entry.count),n=this.linkable&&!!this._wine;return this.renderFrame(e(`reason_title`),b`
        <form class="stack" novalidate @submit=${this._save}>
          ${this._renderWine()}
          <p class="secondary">${t}</p>
          ${this.renderStatus()}
          ${js(this,{id:`reason`,legend:e(`reason_legend`),reason:this._reason,note:this._note,noteError:this._noteError,disabled:this._busy,onReason:e=>{this._reason=e},onNote:e=>{this._note=e,this._noteError=``}})}
          ${this._renderDate()} ${this._renderRating()}
          ${n?b`<div>
                <button type="button" class="btn text go-to-wine" @click=${this._goToWine}>
                  ${e(`reason_go_to_wine`)}
                </button>
              </div>`:C}
          <div class="actions sticky">
            ${this.deletable?b`<button
                  type="button"
                  class="btn text danger start delete-entry"
                  ?disabled=${!this.canWrite}
                  @click=${()=>{this._error=null,this._notice=``,this._confirmDelete=!0,this.focusLater(`[data-autofocus]`)}}
                >
                  ${e(`reason_delete_entry`)}
                </button>`:C}
            <button type="button" class="btn" ?disabled=${this._busy} @click=${this.close}>
              ${e(`cancel`)}
            </button>
            <button type="submit" class="btn primary" data-autofocus ?disabled=${!this.canWrite}>
              ${e(`save`)}
            </button>
          </div>
        </form>
      `)}});function Ms(e){let t=e.t,n=e._log?.entries??[];if(n.length===0)return C;let r=A(t.lang);return b`
    <details class="consumed">
      <summary>
        ${t(`consumption_title`)}
        <span class="summary-text">${at(t,n)}</span>
      </summary>
      <ul>
        ${n.map(n=>{let i=t(`consumption_entry`,{date:ot(n.at,r,e.store.timeZone),count:n.count,reason:t(`reason_${n.reason}`)});return b`<li>
            <button
              type="button"
              class="entry"
              aria-label=${t(`consumption_entry_open`,{entry:n.note?`${i}, ${n.note}`:i})}
              ?disabled=${!e.canWrite}
              @click=${()=>{e._entry=n}}
            >
              <span>${i}</span>
              ${n.note?b`<span class="note">${n.note}</span>`:C}
            </button>
          </li>`})}
      </ul>
      <div class="history-link">
        <button type="button" class="btn text show-history" @click=${()=>e._showInHistory()}>
          ${L(I.search)} ${t(`consumption_show_history`)}
        </button>
      </div>
    </details>
  `}function Ns(e){let t=e.t,n=It(e._acquisitions?.entries);if(n===null)return C;let r=st(e._form.value);return!r.error&&r.cents===n?C:b`<div class="last-paid">
    <span>${t(`origin_last_paid`,{price:Mi(n,t.lang)})}</span>
    <button
      type="button"
      class="btn text use-paid"
      ?disabled=${!e.canWrite}
      @click=${()=>e._set(`value`,ct(n,t.lang))}
    >
      ${t(`origin_use_value`)}
    </button>
  </div>`}function Ps(e,t){let n=e.t,r=e._acquisitions?.entries;if(!r||r.length===0&&t<=0)return C;let i=A(n.lang),a=e=>Mi(e,n.lang);return b`
    <details class="consumed origin">
      <summary>
        ${n(`origin_title`)}
        <span class="summary-text">${Ft(n,r)}</span>
      </summary>
      ${r.length?b`<ul>
            ${r.map(t=>{let r=`${ot(t.at,i,e.store.timeZone)}: ${zt(n,t,a)}`,o=[r,t.stock_neutral?n(`origin_afterwards`):``,t.note].filter(Boolean).join(`, `);return b`<li>
                <button
                  type="button"
                  class="entry"
                  aria-label=${n(`origin_entry_open`,{entry:o})}
                  ?disabled=${!e.canWrite}
                  @click=${()=>{e._originEntry=t}}
                >
                  <span>${r}</span>
                  ${t.stock_neutral?b`<span class="note">${n(`origin_afterwards`)}</span>`:C}
                  ${t.note?b`<span class="note">${t.note}</span>`:C}
                </button>
              </li>`})}
          </ul>`:C}
      ${t>0?b`<div class="history-link">
            <button
              type="button"
              class="btn text add-origin"
              ?disabled=${!e.canWrite}
              @click=${()=>{e._originAdd=!0}}
            >
              ${L(I.plus)} ${n(`origin_add`)}
            </button>
          </div>`:C}
    </details>
  `}function Fs(e){return!e._originEntry&&!e._originAdd?C:b`<wine-inventory-origin-dialog
    .store=${e.store}
    .t=${e.t}
    .data=${e.data}
    .writable=${e.writable}
    .connected=${e.connected}
    .wineId=${e.wineId}
    .entry=${e._originEntry}
    .adding=${e._originAdd}
    .revision=${e._originAdd?void 0:e._acquisitions?.revision}
    .deletable=${!0}
    @wi-close=${t=>{t.stopPropagation(),e._originEntry=null,e._originAdd=!1,e._followLogChange(t.detail?.priceCents)}}
  ></wine-inventory-origin-dialog>`}function Is(e){return e._entry?b`<wine-inventory-reason-dialog
    .store=${e.store}
    .t=${e.t}
    .data=${e.data}
    .writable=${e.writable}
    .connected=${e.connected}
    .wineId=${e.wineId}
    .entry=${e._entry}
    .revision=${e._log?.revision}
    .deletable=${!0}
    @wi-close=${t=>{t.stopPropagation(),e._entry=null,e._followLogChange()}}
  ></wine-inventory-reason-dialog>`:C}function Ls(e,t,n,r){let i=an(n,r),a=ot(n.opened_at,A(e.lang),r),o=un(e,i.days),s=dn(e,i.state),c=mn(e,t.wine_type,n.preservation,n);return{item:i,date:a,days:o,state:s,hint:c,label:[a,o,s,c].concat(n.note?[n.note]:[]).join(`, `)}}function Rs(e){return e.code===`conflict`||e.key===`opened_not_found`}N(`wine-inventory-open-dialog`,class extends X{static properties={wineId:{attribute:!1},hass:{attribute:!1},entry:{attribute:!1},revision:{attribute:!1},today:{type:String},_form:{state:!0},_errors:{state:!0},_gone:{state:!0},_fresh:{state:!0}};static styles=[...X.styles,Ki,o`
      .preservation {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .days-line {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
      }

      .switch-row {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        min-height: 44px;
        cursor: pointer;
      }

      .switch-row input[role="switch"] {
        position: relative;
        flex: none;
        width: 44px;
        min-height: 24px;
        height: 24px;
        margin: 2px 0 0;
        padding: 0;
        border: 0;
        border-radius: 12px;
        background: color-mix(in srgb, var(--wi-text-2) 45%, transparent);
        appearance: none;
        cursor: pointer;
        transition: background 0.15s;
      }

      .switch-row input[role="switch"]::after {
        content: "";
        position: absolute;
        top: 3px;
        left: 3px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #fff;
        transition: transform 0.15s;
      }

      .switch-row input[role="switch"]:checked {
        background: var(--wi-primary);
      }

      .switch-row input[role="switch"]:checked::after {
        transform: translateX(20px);
      }

      .switch-row input[role="switch"]:disabled {
        opacity: 0.5;
        cursor: default;
      }

      .switch-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
    `];constructor(){super(),this.today=``,this._form=null,this._original=null,this._errors={},this._gone=!1,this._revision=null,this._fresh=null}get _adding(){return!this.entry}get _zone(){return this.store?.timeZone}get _wine(){return this.data?.wines.find(e=>e.id===this.wineId)}get _record(){if(this._adding)return null;let e=this.entry.id;return this._fresh??Zt(this._wine).find(t=>t.id===e)??this.entry}willUpdate(){if(this._form||!this.data)return;let e=this._wine;e&&(this._adding?this._form={...vn(M(this._zone)),withdraw:e.quantity>0}:(this._form=yn(this.entry,this._zone),this._original={...this._form}),this._revision=this.revision??this.data.revision)}_change(e,t){if(this._form={...this._form,[e]:t},this._errors[e]){let{[e]:t,...n}=this._errors;this._errors=n}}_onError(e){if(e.key===`opened_not_found`)return this._gone=!0,!0;if(e.code!==`conflict`)return!1;if(this._revision=this.store.data.revision,this._adding)return this._notice=this.t(`conflict_notice`),!0;let t=Zt(this.store.data.wines.find(e=>e.id===this.wineId)).find(e=>e.id===this.entry.id);return t?(this._fresh=t,this._form=yn(t,this._zone),this._original={...this._form},this._errors={},this._notice=this.t(`entry_conflict_notice`),!0):(this._gone=!0,!0)}async _save(e){e.preventDefault();let t=this._wine;if(!this.canWrite||!this._form||!t)return;let{fields:n,errors:r}=xn(this._form,{timeZone:this._zone,unchangedDay:this._adding?null:this._original.day});if(this._errors=r,Object.keys(r).length){this.focusLater(r.day?`#open-day`:`#open-note`);return}if(!this._adding&&!bn(this._form,this._original)){this.close();return}let i=K(t),a=this._form.withdraw&&t.quantity>0;await this.send(()=>this._adding?this.store.open(this.wineId,i,{withdraw:a,...n}):this.store.updateOpened(this._revision,this._record.id,n),e=>this._onError(e))&&this.close({changed:!0})}async _finish(){let e=this._wine;this.canWrite&&e&&!this._adding&&await this.send(()=>this.store.finishOpened(this._revision,this._record.id,K(e)),e=>this._onError(e))&&this.close({changed:!0})}_renderSwitch(e){let t=this.t,n=e.quantity>0,r=this._form.withdraw&&n,i=t(`open_withdraw_none`);return n&&(i=r?t(`open_withdraw_on`,{stock:e.quantity-1}):t(`open_withdraw_off`,{stock:e.quantity})),b`<label class="switch-row">
      <input
        type="checkbox"
        role="switch"
        id="open-withdraw"
        aria-describedby="open-withdraw-hint"
        ?disabled=${!n||this._busy}
        .checked=${r}
        @change=${e=>this._change(`withdraw`,e.target.checked)}
      />
      <span class="switch-text">
        <span>${t(`open_withdraw`)}</span>
        <span class="hint" id="open-withdraw-hint">${i}</span>
      </span>
    </label>`}_renderPreservation(){let e=this.t;return b`<fieldset class="origin-types preservation">
      <legend>${e(`open_preservation`)}</legend>
      ${Kt.map(t=>b`<button
          type="button"
          class="type-chip"
          data-preservation=${t}
          aria-pressed=${this._form.preservation===t?`true`:`false`}
          ?disabled=${this._busy}
          @click=${()=>this._change(`preservation`,t)}
        >
          ${e(`opened_preservation_${t}`)}
        </button>`)}
    </fieldset>`}_renderDays(){let e=this.t,t=this._record;if(!t)return C;let n=an(t,this._zone);return b`<div class="days-line">
      <span>${ot(t.opened_at,A(e.lang),this._zone)} · ${un(e,n.days)}</span>
      ${kn(dn(e,n.state),n.state)}
    </div>`}render(){let e=this.t,t=this._adding?e(`open_title`):e(`open_edit_title`),n=this._wine;if(this._gone)return this.renderFrame(t,b`<p class="notice error" role="alert">${e(`exc_opened_not_found`)}</p>`);if(this.data&&!n)return this.renderFrame(t,b`<p class="notice error" role="alert">${e(`wine_gone`)}</p>`);if(!this._form||!n)return this.renderFrame(t,C);let r=this._form,i=hn(e,n.wine_type,r.preservation,this._record?.preservation===r.preservation?this._record:null),a=Sa(e,n,this.data?.as_of_year??Number(String(this.today??``).slice(0,4)),wa(this.hass));return this.renderFrame(t,b`
        <form class="stack" novalidate @submit=${this._save}>
          ${this.renderWineLine(n,{meta:e(`open_stock_line`,{type:e(`opened_type_${n.wine_type}`),bottles:e.count(`bottles`,n.quantity)})})}
          ${this._renderDays()} ${this.renderStatus()}
          <div class="field">
            <label for="open-day">${e(`open_date`)}</label>
            <input
              id="open-day"
              type="date"
              min=${dt}
              max=${M(this._zone)}
              aria-invalid=${this._errors.day?`true`:`false`}
              aria-describedby=${this._errors.day?`open-day-error`:C}
              ?disabled=${this._busy}
              .value=${r.day}
              @input=${e=>this._change(`day`,e.target.value)}
            />
            ${this._errors.day?b`<span class="field-error" id="open-day-error">${e(this._errors.day)}</span>`:C}
          </div>
          ${this._renderPreservation()}
          ${i?b`<p class="hint open-hint" aria-live="polite">${i}</p>`:C}
          ${a?b`<p class="hint serving-hint">${a}</p>`:C}
          <div class="field">
            <label for="open-note">${e(`open_note`)}</label>
            <input
              id="open-note"
              type="text"
              autocomplete="off"
              maxlength=${160}
              aria-invalid=${this._errors.note?`true`:`false`}
              aria-describedby=${this._errors.note?`open-note-error`:`open-note-hint`}
              ?disabled=${this._busy}
              .value=${r.note}
              @input=${e=>this._change(`note`,e.target.value)}
            />
            ${this._errors.note?b`<span class="field-error" id="open-note-error">${e(this._errors.note)}</span>`:b`<span class="hint" id="open-note-hint">${e(`open_note_hint`)}</span>`}
          </div>
          ${this._adding?this._renderSwitch(n):C}
          <div class="actions sticky">
            ${this._adding?C:b`<button
                  type="button"
                  class="btn text start finish-opened"
                  ?disabled=${!this.canWrite}
                  @click=${this._finish}
                >
                  ${e(`opened_finish`)}
                </button>`}
            <button type="button" class="btn" ?disabled=${this._busy} @click=${this.close}>
              ${e(`cancel`)}
            </button>
            <button type="submit" class="btn primary" data-autofocus ?disabled=${!this.canWrite}>
              ${this._adding?e(`open_submit`):e(`save`)}
            </button>
          </div>
        </form>
      `)}});var zs=o`
  /* Open bottles (B.8.12): each record with its own Finished button. */
  .opened-record {
    display: flex;
    align-items: center;
    gap: 8px;
    border-bottom: 1px solid var(--wi-divider);
  }

  .consumed .opened-record .entry {
    flex: 1;
    min-width: 0;
    border-bottom: 0;
  }

  .opened-record .when {
    font-weight: 500;
  }

  .opened-record .finish {
    flex: none;
  }
`;async function Bs(e,t){e.canWrite&&await e.send(()=>e.store.finishOpened(e.store.data.revision,t.id,e._label),t=>Rs(t)?(e._notice=e.t(`conflict_notice`),!0):!1)&&e._followOpenedChange()}function Vs(e,t){let n=e.t,r=e._currentWine??e._base.wine,i=e.store.timeZone,a=on(r,i);return!a&&t<=0?C:b`
    <details class="consumed opened">
      <summary>
        ${n(`section_opened`)}
        ${a?b`<span class="summary-text">${gn(n,a)}</span>`:C}
      </summary>
      ${a?b`<ul>
            ${a.records.map(({record:t})=>{let{item:a,date:o,days:s,state:c,hint:l,label:u}=Ls(n,r,t,i);return b`<li class="opened-record" data-id=${t.id}>
                <button
                  type="button"
                  class="entry"
                  aria-label=${n(`opened_record_open`,{entry:u})}
                  ?disabled=${!e.canWrite}
                  @click=${()=>{e._openedRecord=t}}
                >
                  <span class="when">${o} · ${s}</span>
                  ${kn(c,a.state)}
                  ${l?b`<span class="note">${l}</span>`:C}
                  ${t.note?b`<span class="note">${t.note}</span>`:C}
                </button>
                <button
                  type="button"
                  class="btn finish"
                  aria-label=${n(`opened_finish_label`,{entry:u})}
                  ?disabled=${!e.canWrite}
                  @click=${()=>Bs(e,t)}
                >
                  ${n(`opened_finish`)}
                </button>
              </li>`})}
          </ul>`:C}
      <div class="history-link">
        <button
          type="button"
          class="btn text add-opened"
          ?disabled=${!e.canWrite}
          @click=${()=>{e._openedAdd=!0}}
        >
          ${L(I.glass)} ${n(`opened_add`)}
        </button>
      </div>
    </details>
  `}function Hs(e){return!e._openedRecord&&!e._openedAdd?C:b`<wine-inventory-open-dialog
    .store=${e.store}
    .t=${e.t}
    .data=${e.data}
    .writable=${e.writable}
    .connected=${e.connected}
    .wineId=${e.wineId}
    .entry=${e._openedRecord??void 0}
    .today=${e.today}
    @wi-close=${t=>{t.stopPropagation(),e._openedRecord=null,e._openedAdd=!1,t.detail?.changed&&e._followOpenedChange()}}
  ></wine-inventory-open-dialog>`}N(`wine-inventory-editor-dialog`,class extends ka{static properties={wineId:{attribute:!1},settings:{attribute:!1},hass:{attribute:!1},_step:{state:!0},_gone:{state:!0},_enrich:{state:!0},_enrichAttempt:{state:!0},_enrichFailure:{state:!0},_log:{state:!0},_entry:{state:!0},_acquisitions:{state:!0},_originEntry:{state:!0},_originAdd:{state:!0},today:{type:String},_openedRecord:{state:!0},_openedAdd:{state:!0}};static styles=[...ka.styles,ss,zs,o`
      .consumed summary .summary-text {
        margin-left: 8px;
        font-weight: 400;
        color: var(--wi-text-2);
      }

      .consumed ul {
        display: flex;
        flex-direction: column;
        margin: 0;
        padding: 0 0 8px;
        list-style: none;
      }

      .consumed .entry {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        width: 100%;
        min-height: 44px;
        padding: 8px 4px;
        border: 0;
        border-bottom: 1px solid var(--wi-divider);
        border-radius: 0;
        background: none;
        color: var(--wi-text);
        font: inherit;
        text-align: start;
        cursor: pointer;
      }

      .consumed .entry:hover:not(:disabled) {
        background: color-mix(in srgb, currentColor 6%, transparent);
      }

      .consumed .history-link {
        padding-bottom: 8px;
      }

      .last-paid {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0 8px;
        margin-top: -6px;
        font-size: 0.875rem;
        color: var(--wi-text-2);
      }

      .consumed .entry .note {
        color: var(--wi-text-2);
        overflow-wrap: anywhere;
      }

      /* Reserved bottles (B.8.9): label and stepper on one line. */
      .reserved-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px 12px;
      }

      .reserved-stepper {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .reserved-stepper .btn {
        width: 44px;
        height: 44px;
        padding: 0;
        font-size: 1.4rem;
        line-height: 1;
      }

      .reserved-stepper output {
        min-width: 4.5em;
        text-align: center;
        font-variant-numeric: tabular-nums;
      }

      .reserved-stepper output strong {
        font-size: 1.15rem;
      }
    `];constructor(){super(),this._step=`form`,this._gone=!1,this._base=null,this._baseForm=null,this._baseReservation=null,this._windowAnswered=!1,this._duplicateFields=null,this._enrich=null,this._enrichAttempt=`primary`,this._enrichFailure=null,this._log=null,this._entry=null,this._acquisitions=null,this._originEntry=null,this._originAdd=!1,this.today=``,this._openedRecord=null,this._openedAdd=!1,this._logFor=null,this._logRequest=0,this._aiWindow=null,this._aiReason=``,this._request=0}disconnectedCallback(){this._request+=1,this._logRequest+=1,super.disconnectedCallback()}willUpdate(){if(!this._base&&this.data){let e=this.data.wines.find(e=>e.id===this.wineId);if(!e){this._gone=!0;return}this._takeSession(Qo(e,this.data.revision,this.t.lang))}else if(this._form&&this.data){let e=this._currentWine?.quantity;Number.isInteger(e)&&this._form.reserved>e&&(this._form={...this._form,reserved:Ga(this._form.reserved,e)})}}updated(e){if(!this.store||!this.data||this._gone)return;let t=this.data.revision;(this._logFor===null||e.has(`data`)&&t!==this._logFor||e.has(`connected`)&&this.connected&&this._log===null)&&this._loadLog(t)}async _loadLog(e){this._logFor=e,this._logRequest+=1;let t=this._logRequest;try{let[e,n]=await Promise.all([this.store.loadConsumption(this.wineId),this.store.loadAcquisitions(this.wineId).catch(()=>null)]);t===this._logRequest&&this.isConnected&&(this._log=e,this._acquisitions=n)}catch{t===this._logRequest&&(this._logFor=-1)}}get _currentWine(){return this.data?.wines.find(e=>e.id===this.wineId)}get _label(){return K(this._base.wine)}_goTo(e,t=`[data-autofocus]`){this._step=e,this._error=null,this.focusLater(t)}get _session(){return{base:this._base,baseForm:this._baseForm,baseReservation:this._baseReservation,form:this._form}}_takeSession(e){e&&(this._base=e.base,this._baseForm=e.baseForm,this._baseReservation=e.baseReservation,this._form=e.form)}_rebase(){let e=this.store.data?.wines.find(e=>e.id===this.wineId);this._goTo(`form`,`[type='submit']`),e?(this._takeSession(ts(this._session,e,this.t.lang,this.store.data.revision)),this._windowAnswered=!1,this._notice=this.t(`conflict_notice`)):this._gone=!0}_handleChangeError(e){return e.code===`conflict`||e.code===`not_found`?(this._rebase(),!0):!1}_parse(){let{fields:e,errors:t}=Si(this._form,{baseWine:this._base.wine}),n=this._currentWine?.quantity??this._base.wine.quantity,r=Xa(this._form,n),i={...t,...r.errors};return Object.keys(i).length&&this._goTo(`form`,`[aria-invalid='true']`),this.showFieldErrors(i)?null:{...po(e,this._aiWindow),...r.fields}}async _submit(e){if(e.preventDefault(),!this.canWrite)return;let t=this._parse();t&&(!this._windowAnswered&&Di(this._base.wine,t)?(this._notice=``,this._goTo(`window`)):await this._save(t,!1))}async _save(e,t){let n={...Ti(this._base.wine,e),...Za(this._base.wine,e)};(Object.keys(n).length===0||await this.send(()=>this.store.save(this._base.revision,this.wineId,n,this._label,{confirmDuplicate:t}),n=>n.code===`duplicate`&&!t?(this._duplicateFields=e,this._goTo(`duplicate`),!0):this._handleChangeError(n)))&&this.close()}async _answerWindow(e){if(this._windowAnswered=!0,e===`change`){this._goTo(`form`,`#drinkFrom`);return}e===`remove`&&(this._form={...this._form,drinkFrom:``,drinkUntil:``});let t=this._parse();t&&(this._goTo(`form`,`[type='submit']`),await this._save(t,!1))}async _delete(e=!1){this.canWrite&&await this.send(()=>this.store.delete(this._base.revision,this.wineId,this._label,{withHistory:e}),e=>this._handleChangeError(e))&&this.close()}_renderWindowQuestion(){let e=this.t,{drink_from:t,drink_until:n}=this._base.wine;return b`
      <div class="stack">
        <p>${e(`window_text`,{from:t,until:n})}</p>
        ${this.renderStatus()}
        <button
          type="button"
          class="btn primary"
          data-autofocus
          ?disabled=${!this.canWrite}
          @click=${()=>this._answerWindow(`keep`)}
        >
          ${e(`window_keep`)}
        </button>
        <button type="button" class="btn" @click=${()=>this._answerWindow(`change`)}>
          ${e(`window_change`)}
        </button>
        <button
          type="button"
          class="btn danger"
          ?disabled=${!this.canWrite}
          @click=${()=>this._answerWindow(`remove`)}
        >
          ${e(`window_remove`)}
        </button>
        <div class="actions">
          <button type="button" class="btn" @click=${()=>this._goTo(`form`,`[type='submit']`)}>
            ${e(`back`)}
          </button>
        </div>
      </div>
    `}_renderDuplicate(){let e=this.t,t=Ut(this.data.wines,this._duplicateFields,this.wineId);return b`
      <div class="stack">
        <p>${e(`duplicate_save_text`)}</p>
        ${this.renderStatus()}
        ${t.length?b`<ul class="matches">
                ${t.map(t=>b`<li>
                    ${this.renderWineLine(t,{meta:`${Oi(e,t)} · ${e(`similar_stock`,{count:t.quantity})}`})}
                    <button type="button" class="btn open" @click=${()=>this._open(t)}>
                      ${e(`duplicate_open_existing`)}
                    </button>
                  </li>`)}
              </ul>
              <p class="hint">${e(`duplicate_open_hint`)}</p>`:b`<p>${e(`duplicate_unlisted`)}</p>`}
        <div class="actions sticky">
          <button
            type="button"
            class="btn start"
            data-autofocus
            ?disabled=${this._busy}
            @click=${()=>this._goTo(`form`,`#name`)}
          >
            ${e(`back`)}
          </button>
          <button
            type="button"
            class="btn primary"
            ?disabled=${!this.canWrite}
            @click=${()=>this._save(this._duplicateFields,!0)}
          >
            ${e(`duplicate_save_anyway`)}
          </button>
        </div>
      </div>
    `}_stepReserved(e,t){this._set(`reserved`,Ka(this._form.reserved,e,t))}_renderReserved(e){let t=this.t;if(e<=0&&Q(this._base.wine)===0)return C;let n=Ga(this._form.reserved,e),r=qa(n,e);return this.renderSection(`reserved-section`,t(`section_reserved`),b`
        <div class="reserved-row">
          <span id="reserved-label">${t(`reserved_count`)}</span>
          <div class="reserved-stepper" role="group" aria-labelledby="reserved-label">
            <button
              type="button"
              class="btn reserved-minus"
              aria-label=${t(`reserved_decrease`)}
              ?disabled=${!this.canWrite||!r.down}
              @click=${()=>this._stepReserved(-1,e)}
            >
              −
            </button>
            <output aria-live="polite" aria-atomic="true">
              <strong>${n}</strong>
              <span class="hint">${t(`reserved_of_stock`,{quantity:e})}</span>
            </output>
            <button
              type="button"
              class="btn reserved-plus"
              aria-label=${t(`reserved_increase`)}
              ?disabled=${!this.canWrite||!r.up}
              @click=${()=>this._stepReserved(1,e)}
            >
              +
            </button>
          </div>
        </div>
        ${this._errors.reserved?this._errorFor(`reserved`):C}
        ${Ja(n)?this.renderInput(`reservedNote`,t(`reserved_note`),{hint:t(`reserved_note_hint`)}):C}
        <span class="hint">${t(`reserved_hint`)}</span>
      `)}_followOpenedChange(){let e=this.store.data,t=e?.wines.find(e=>e.id===this.wineId);t&&this._takeSession(ns(this._session,t,this.t.lang,{kind:`opened`,revision:e.revision}))}_followLogChange(e=null){let t=this.store.data,n=t?.wines.find(e=>e.id===this.wineId);n&&this._takeSession(ns(this._session,n,this.t.lang,{kind:`log`,bookedCents:e,revision:t.revision}))}_showInHistory(){this.dispatchEvent(new CustomEvent(`wi-show-history`,{detail:{wineId:this.wineId,label:this._label},bubbles:!0,composed:!0}))}_open(e){this.dispatchEvent(new CustomEvent(`wi-open`,{detail:{type:`quantity`,wineId:e.id},bubbles:!0,composed:!0}))}_newVintage(){this.dispatchEvent(new CustomEvent(`wi-open`,{detail:{type:`add`,wineId:this.wineId},bubbles:!0,composed:!0}))}_renderDeleteQuestion(){let e=this.t,t=(this._log?.entries.length??0)+(this._acquisitions?.entries.length??0),n=Zt(this._currentWine??this._base.wine).length;return b`
      <div class="stack">
        <p>
          ${t?e.count(`delete_text_history`,t,{wine:this._label}):e(`delete_text`,{wine:this._label})}
        </p>
        ${n?b`<p>${e.count(`delete_text_opened`,n)}</p>`:C}
        ${this.renderWineLine(this._currentWine??this._base.wine)}
        ${this.renderStatus()}
        <div class="actions sticky">
          <button
            type="button"
            class="btn"
            data-autofocus
            ?disabled=${this._busy}
            @click=${()=>this._goTo(`form`,`[type='submit']`)}
          >
            ${e(`cancel`)}
          </button>
          ${t?b`
                <button
                  type="button"
                  class="btn primary confirm-archive"
                  ?disabled=${!this.canWrite}
                  @click=${()=>this._delete(!1)}
                >
                  ${e(`delete_archive`)}
                </button>
                <button
                  type="button"
                  class="btn danger filled confirm-delete"
                  ?disabled=${!this.canWrite}
                  @click=${()=>this._delete(!0)}
                >
                  ${e(`delete_with_history`)}
                </button>
              `:b`
                <button
                  type="button"
                  class="btn danger filled confirm-delete"
                  ?disabled=${!this.canWrite}
                  @click=${()=>this._delete(!1)}
                >
                  ${e(`delete_confirm`)}
                </button>
              `}
        </div>
      </div>
    `}_renderForm(){let e=this.t,t=this._currentWine,n=t?.quantity??this._base.wine.quantity,r=this._base.wine.maturity_source,i=r===`unknown`?``:`${e(`window_origin`,{source:e(`source_${r}`)})}. ${e(`window_origin_changed`)}`;fo(this._form,this._aiWindow)&&(i=`${this._aiReason?e(`enrich_window_reason`,{reason:this._aiReason}):`${e(`window_origin`,{source:e(`source_ai_estimate`)})}.`} ${e(`window_origin_changed`)}`);let a=t??this._base.wine;return b`
      <form novalidate @submit=${this._submit}>
        <div class="wine-head">
          ${R(a.wine_type)}
          <div class="about">
            <p class="name">${a.name}</p>
            <p class="meta">${J(e,a)}</p>
            <p class="meta stock">
              ${e(`stock_line`,{bottles:e.count(`bottles`,n)})}${Q(a)>0?b` · ${e(`reserved_label`,{count:Q(a)})}`:C}
            </p>
            ${An(a.status,this.statusText(a))}
          </div>
        </div>
        ${this.renderSection(`identity-section`,e(`section_wine`),b`
            ${this.renderInput(`name`,e(`field_name`))}
            ${this.renderInput(`producer`,e(`field_producer`))}
            <div class="columns">
              ${this.renderVintage(this.data.as_of_year)} ${this.renderVintageKind()}
            </div>
            ${fs(this)}
          `)}
        ${this.renderDetails(i,{collapsible:!1,vintageKind:!1,valueExtra:Ns(this)})}
        ${this._renderReserved(n)} ${Vs(this,n)}
        ${Ms(this)}
        ${Ps(this,n)}
        <div class="quiet">
          <button
            type="button"
            class="btn text new-vintage"
            ?disabled=${!this.canWrite}
            @click=${this._newVintage}
          >
            ${L(I.plus)} ${e(`new_vintage`)}
          </button>
          <button
            type="button"
            class="btn text danger delete"
            aria-describedby=${n>0?`delete-hint`:C}
            ?disabled=${!this.canWrite||n>0}
            @click=${()=>{this._notice=``,this._goTo(`delete`)}}
          >
            ${e(`delete`)}
          </button>
          ${n>0?b`<span class="hint" id="delete-hint">${e(`delete_only_zero`)}</span>`:C}
        </div>
        ${this.renderStatus()}
        <div class="actions sticky">
          <button type="button" class="btn" ?disabled=${this._busy} @click=${this.close}>
            ${e(`cancel`)}
          </button>
          <button type="submit" class="btn primary" ?disabled=${!this.canWrite}>
            ${e(`save`)}
          </button>
        </div>
      </form>
    `}render(){let e=this.t;if(this._gone||!this._base)return this.renderFrame(e(`edit_title`),b`<div class="stack">
          <p class="notice error" role="alert">${e(`wine_gone`)}</p>
          <div class="actions">
            <button type="button" class="btn" @click=${this.close}>${e(`close`)}</button>
          </div>
        </div>`);let[t,n]={form:()=>[e(`edit_title`),this._renderForm()],window:()=>[e(`window_title`),this._renderWindowQuestion()],duplicate:()=>[e(`duplicate_title`),this._renderDuplicate()],delete:()=>[e(`delete_title`),this._renderDeleteQuestion()],enriching:()=>[e(`enrich_title`),ps(this)],enrich_fallback:()=>[e(`fallback_title`),ms(this)],enrich:()=>[e(`enrich_title`),gs(this)]}[this._step]();return b`${this.renderFrame(t,n)}${Is(this)}${Fs(this)}${Hs(this)}`}});var Us={type:`wineType`,location:`location`,sort:`sort`};N(`wine-inventory-filter-sheet`,class extends X{static properties={wineType:{type:String},location:{type:String},locations:{attribute:!1},tags:{attribute:!1},tagList:{attribute:!1},sort:{type:String}};static styles=[Ta,Ea,z,o`
      .options {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
        gap: 4px 12px;
      }

      .option {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 44px;
        padding: 2px 8px 2px 4px;
        border-radius: 8px;
        font-size: 1rem;
        color: var(--wi-text);
        cursor: pointer;
      }

      .option:has(input:checked) {
        background: color-mix(in srgb, var(--wi-primary) 12%, transparent);
        font-weight: 500;
      }

      .option input {
        flex: none;
        width: 20px;
        min-height: 20px;
        height: 20px;
        margin: 0;
        accent-color: var(--wi-primary);
      }

      .tag-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .tag-chips .chip {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 44px;
        padding: 0 8px 0 14px;
        border: 1px solid var(--wi-divider);
        border-radius: 22px;
        background: var(--wi-card);
        font-weight: 500;
      }

      .tag-chips .chip[aria-pressed="true"] {
        border-color: var(--wi-primary);
        box-shadow: inset 0 0 0 1px var(--wi-primary);
        background: color-mix(in srgb, var(--wi-primary) 12%, var(--wi-card));
      }

      .tag-chips .chip-count {
        min-width: 24px;
        padding: 0 7px;
        border-radius: 11px;
        background: color-mix(in srgb, var(--wi-text-2) 16%, transparent);
        color: var(--wi-text-2);
        font-size: 0.8125rem;
        line-height: 22px;
        text-align: center;
        font-variant-numeric: tabular-nums;
      }

      .tag-chips .chip[aria-pressed="true"] .chip-count {
        background: var(--wi-primary);
        color: var(--wi-on-primary);
      }

      .option .all {
        width: 32px;
        height: 32px;
        flex: none;
      }
    `];constructor(){super(),this.wineType=``,this.location=``,this.locations=[],this.tags=[],this.tagList=[],this.sort=jo}_emit(e){let t={wineType:this.wineType,location:this.location,tags:this.tags,sort:this.sort,...e};this.wineType=t.wineType,this.location=t.location,this.tags=t.tags,this.sort=t.sort,this.dispatchEvent(new CustomEvent(`wi-filter`,{detail:t,bubbles:!0,composed:!0}))}_option(e,t,n,r,i){return b`<label class="option">
      <input
        type="radio"
        name=${e}
        .value=${t}
        .checked=${n}
        ?data-autofocus=${n&&e===`type`}
        @change=${()=>this._emit({[Us[e]]:t})}
      />
      ${i}<span>${r}</span>
    </label>`}_renderLocations(){let e=this.t;return b`<fieldset>
      <legend>${e(`field_location`)}</legend>
      <div class="options">
        ${this._option(`location`,``,this.location===``,e(`location_all`))}
        ${this.locations.map(e=>this._option(`location`,e,this.location===e,e))}
        ${this._option(`location`,ea,this.location===ea,e(`location_none`))}
      </div>
    </fieldset>`}_renderTags(){let e=this.t,t=this.tags,n=this.data?.wines??[],r=t.length?n.filter(e=>si(e,t)).length:0,i=t.map(t=>e(`tag_quoted`,{tag:t})).join(` ${e(`filter_tags_and`)} `);return b`<fieldset class="tag-filter">
      <legend>${e(`filter_tags`)}</legend>
      <div class="tag-chips">
        ${this.tagList.map(({tag:e,count:n})=>b`<button
            type="button"
            class="chip"
            data-tag=${e}
            aria-pressed=${t.includes(e)?`true`:`false`}
            @click=${()=>this._emit({tags:di(t,e)})}
          >
            <span>${e}</span><span class="chip-count">${n}</span>
          </button>`)}
      </div>
      <p class="hint" aria-live="polite">
        ${t.length?e.count(`filter_tags_result`,r,{tags:i}):e(`filter_tags_none`)}
      </p>
    </fieldset>`}render(){let e=this.t;return this.renderFrame(e(`filter_sheet`),b`<div class="stack">
        <fieldset>
          <legend>${e(`type_filter`)}</legend>
          <div class="options">
            ${this._option(`type`,``,this.wineType===``,e(`type_all`),b`<span class="all" aria-hidden="true"></span>`)}
            ${Zi.map(t=>this._option(`type`,t,this.wineType===t,e(`type_${t}`),R(t,`small`)))}
          </div>
        </fieldset>
        ${this.locations.length?this._renderLocations():C}
        ${this.tagList.length?this._renderTags():C}
        <fieldset>
          <legend>${e(`sort`)}</legend>
          <div class="options">
            ${Ao.map(t=>this._option(`sort`,t,this.sort===t,e(`sort_${t}`)))}
          </div>
        </fieldset>
        <div class="actions">
          <button
            type="button"
            class="btn start reset"
            ?disabled=${!Ro({wineType:this.wineType,location:this.location,tags:this.tags,sort:this.sort})}
            @click=${()=>this._emit({wineType:``,location:``,tags:[],sort:jo})}
          >
            ${e(`filter_reset`)}
          </button>
          <button type="button" class="btn primary done" @click=${()=>this.close()}>
            ${e(`filter_done`)}
          </button>
        </div>
      </div>`)}});var Ws=(e,t,n)=>{let r=new Map;for(let i=t;i<=n;i++)r.set(e[i],i);return r},Gs=He(class extends Ue{constructor(e){if(super(e),e.type!==T.CHILD)throw Error(`repeat() can only be used in text expressions`)}dt(e,t,n){let r;n===void 0?n=t:t!==void 0&&(r=t);let i=[],a=[],o=0;for(let t of e)i[o]=r?r(t,o):o,a[o]=n(t,o),o++;return{values:a,keys:i}}render(e,t,n){return this.dt(e,t,n).values}update(e,[t,n,r]){let i=Ze(e),{values:a,keys:o}=this.dt(t,n,r);if(!Array.isArray(i))return this.ut=o,a;let s=this.ut??=[],c=[],l,u,d=0,f=i.length-1,p=0,m=a.length-1;for(;d<=f&&p<=m;)if(i[d]===null)d++;else if(i[f]===null)f--;else if(s[d]===o[p])c[p]=E(i[d],a[p]),d++,p++;else if(s[f]===o[m])c[m]=E(i[f],a[m]),f--,m--;else if(s[d]===o[m])c[m]=E(i[d],a[m]),Je(e,c[m+1],i[d]),d++,m--;else if(s[f]===o[p])c[p]=E(i[f],a[p]),Je(e,i[d],i[f]),f--,p++;else if(l===void 0&&(l=Ws(o,p,m),u=Ws(s,d,f)),l.has(s[d])){if(l.has(s[f])){let t=u.get(o[p]),n=t===void 0?null:i[t];if(n===null){let t=Je(e,i[d]);E(t,a[p]),c[p]=t}else c[p]=E(n,a[p]),Je(e,i[d],n),i[t]=null;p++}else Qe(i[f]),f--}else Qe(i[d]),d++;for(;p<=m;){let t=Je(e,c[m+1]);E(t,a[p]),c[p++]=t}for(;d<=f;){let e=i[d++];e!==null&&Qe(e)}return this.ut=o,Xe(e,c),S}}),Ks=o`
  :host {
    display: block;
    min-height: 100vh;
    background: var(--wi-bg);
  }

  /* Home Assistant pads the custom panel by the safe area at the top
     (ha-panel-custom). The bar reaches up into that padding, so that the
     inset is counted once both at rest and when the bar sticks while the
     page scrolls. */
  .appbar {
    position: sticky;
    top: 0;
    z-index: 2;
    margin-top: calc(-1 * var(--safe-area-inset-top, 0px));
    padding-top: var(--safe-area-inset-top, 0px);
    border-bottom: 1px solid var(--wi-divider);
    background: var(--app-header-background-color, var(--wi-primary));
    color: var(--app-header-text-color, var(--wi-on-primary));
  }

  .appbar-row {
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: var(--header-height, 56px);
    padding: 4px 8px;
  }

  /* The title wraps rather than being cut off (spec B.6). */
  h1 {
    flex: 1;
    min-width: 0;
    margin: 0 8px;
    font-size: 1.25rem;
    font-weight: 400;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }

  /* The logo stands for the title (docs/brand); the title stays for screen readers. */
  .appbar h1 {
    display: flex;
    align-items: center;
  }

  .brand-logo {
    flex: none;
    width: auto;
    height: 48px;
    max-width: 100%;
  }

  .brand-logo .wine {
    fill: light-dark(#990d35, #ed7893);
  }

  .brand-logo .wine-low {
    fill: light-dark(#aa344e, #d96580);
  }

  .brand-logo .rule {
    stroke: light-dark(#990d35, #ed7893);
  }

  .icon-button {
    position: relative;
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
  }

  .icon-button:not(:disabled):hover {
    background: color-mix(in srgb, currentColor 10%, transparent);
  }

  .appbar :focus-visible {
    outline-color: currentColor;
  }

  /* Header menus (AI and more): a menu button with a popup list. */
  .menu-host {
    position: relative;
    flex: none;
  }

  .menu-button[aria-expanded="true"] {
    background: color-mix(in srgb, currentColor 14%, transparent);
  }

  .menu-popup {
    position: absolute;
    top: calc(100% + 4px);
    right: 0;
    z-index: 4;
    display: flex;
    flex-direction: column;
    min-width: 15rem;
    max-width: calc(100vw - 16px);
    padding: 6px 0;
    border: 1px solid var(--wi-divider);
    border-radius: 8px;
    background: var(--wi-card);
    color: var(--wi-text);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3);
  }

  .menu-item {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 48px;
    padding: 0 16px;
    border: 0;
    background: none;
    text-align: left;
  }

  .menu-item span {
    white-space: nowrap;
  }

  .menu-item .wi-icon {
    color: var(--wi-text-2);
  }

  .menu-item:hover,
  .menu-item:focus {
    background: color-mix(in srgb, var(--wi-primary) 12%, transparent);
  }

  .appbar .menu-popup :focus-visible {
    outline: 2px solid var(--wi-primary);
    outline-offset: -2px;
  }

  main {
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-width: 760px;
    margin: 0 auto;
    /* Room so the message never covers the last row. */
    padding: 12px 12px calc(160px + var(--safe-area-inset-bottom, 0px));
  }

  .card {
    border: 1px solid var(--wi-divider);
    border-radius: var(--wi-radius);
    background: var(--wi-card);
  }

  /* Stock | History (B.8.8): a segmented switch above the tiles. */
  /* Four views (B.8.9 revision): one row also at 375 px, the labels shrink. */
  .view-switch {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0;
    padding: 0;
    border: 1px solid var(--wi-divider);
    border-radius: 22px;
    background: var(--wi-card);
  }

  .view-switch .segment {
    min-width: 0;
    min-height: 44px;
    padding: 0 4px;
    overflow: hidden;
    font-size: clamp(0.75rem, 3.4vw, 0.875rem);
    text-overflow: ellipsis;
    white-space: nowrap;
    border: 0;
    border-radius: 21px;
    background: none;
    color: var(--wi-text-2);
    font-weight: 500;
  }

  .view-switch .segment:focus-visible {
    outline-offset: -2px;
  }

  .view-switch .segment[aria-pressed="true"] {
    background: color-mix(in srgb, var(--wi-primary) 16%, var(--wi-card));
    color: color-mix(in srgb, var(--wi-primary) 75%, var(--wi-text));
  }

  @media (min-width: 560px) {
    .view-switch {
      justify-self: start;
      align-self: flex-start;
      width: 34rem;
      max-width: 100%;
    }
  }

  /* "What shall we open?" (B.8.14): one quiet full-width button below the tiles. */
  .suggest-open {
    justify-content: center;
    width: 100%;
  }

  /* Summary: three tiles; the value tile gets the most room. */
  .summary {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.5fr);
    gap: 8px;
  }

  .tile {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 2px;
    min-width: 0;
    min-height: 68px;
    margin: 0;
    padding: 10px 12px;
    border: 1px solid var(--wi-divider);
    border-radius: var(--wi-radius);
    background: var(--wi-card);
    text-align: left;
    overflow-wrap: anywhere;
  }

  .tile .term {
    font-size: 0.8125rem;
    color: var(--wi-text-2);
  }

  .tile .number {
    font-size: 1.375rem;
    font-weight: 500;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
  }

  .tile.value .number {
    font-size: 1.125rem;
  }

  .tile .sub {
    font-size: 0.8125rem;
    color: var(--wi-text-2);
  }

  .tile.priority:hover {
    border-color: color-mix(in srgb, var(--wi-text) 30%, transparent);
  }

  .tile.priority.attention {
    border-color: color-mix(in srgb, var(--wi-warning) 50%, transparent);
    background: color-mix(in srgb, var(--wi-warning) 14%, var(--wi-card));
  }

  .tile.priority.attention .number {
    color: color-mix(in srgb, var(--wi-warning) 70%, var(--wi-text));
  }

  .tile.priority[aria-pressed="true"] {
    border-color: var(--wi-primary);
    box-shadow: inset 0 0 0 1px var(--wi-primary);
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Search with a leading icon, and the button for the filter sheet. */
  .search-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .search-field {
    position: relative;
    flex: 1;
    min-width: 0;
  }

  .search-field .wi-icon {
    position: absolute;
    top: 50%;
    left: 12px;
    transform: translateY(-50%);
    color: var(--wi-text-2);
    pointer-events: none;
  }

  .search {
    padding-left: 44px;
    border-radius: 22px;
  }

  /* The scan button sits inside the search field, at its end (B.8.14). */
  .search-field .scan {
    position: absolute;
    top: 50%;
    right: 0;
    transform: translateY(-50%);
    color: var(--wi-text-2);
  }

  .search-field:has(.scan) .search {
    padding-right: 44px;
  }

  .search-field .scan .wi-icon {
    position: static;
    transform: none;
  }

  .filter {
    border: 1px solid var(--wi-divider);
    background: var(--wi-card);
  }

  .filter.changed {
    border-color: var(--wi-primary);
    color: var(--wi-primary);
  }

  .filter .dot {
    position: absolute;
    top: 7px;
    right: 7px;
    width: 10px;
    height: 10px;
    border: 2px solid var(--wi-card);
    border-radius: 50%;
    background: var(--wi-primary);
  }

  /* One row of scope chips; scrolls sideways where it does not fit. */
  .chips {
    display: flex;
    gap: 8px;
    margin: 0 -12px;
    padding: 0 12px;
    overflow-x: auto;
    scrollbar-width: none;
    scroll-padding: 0 12px;
  }

  .chips::-webkit-scrollbar {
    display: none;
  }

  .chip {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 8px 0 14px;
    border: 1px solid var(--wi-divider);
    border-radius: 22px;
    background: var(--wi-card);
    font-weight: 500;
    white-space: nowrap;
  }

  .chip:focus-visible {
    outline-offset: -2px;
  }

  .chip-count {
    min-width: 24px;
    padding: 0 7px;
    border-radius: 11px;
    background: color-mix(in srgb, var(--wi-text-2) 16%, transparent);
    color: var(--wi-text-2);
    font-size: 0.8125rem;
    line-height: 22px;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }

  .chip[aria-pressed="true"] {
    border-color: var(--wi-primary);
    box-shadow: inset 0 0 0 1px var(--wi-primary);
    background: color-mix(in srgb, var(--wi-primary) 12%, var(--wi-card));
  }

  .chip[aria-pressed="true"] .chip-count {
    background: var(--wi-primary);
    color: var(--wi-on-primary);
  }

  /* The scope chips of the list share the width by the length of their
     names, so all of them fit on a phone without scrolling: the name above,
     the count below. */
  .chips.scopes {
    gap: 6px;
    margin: 0;
    padding: 0;
    overflow: visible;
  }

  .scopes .chip {
    flex: 1 1 auto;
    flex-direction: column;
    justify-content: center;
    gap: 2px;
    min-width: 0;
    min-height: 52px;
    padding: 4px;
    border-radius: 12px;
    font-size: 0.8125rem;
    line-height: 1.2;
  }

  .scopes .chip > span:first-child {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .scopes .chip-count {
    font-size: 0.75rem;
    line-height: 18px;
  }

  .count {
    margin: 0;
    font-size: 0.8rem;
  }

  .banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .empty {
    margin: 0;
    padding: 32px 12px;
    text-align: center;
  }

  /* Empty stock: an invitation instead of an empty list. */
  .invite {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 40px 16px;
    text-align: center;
  }

  .invite p {
    margin: 0;
    max-width: 28rem;
  }

  .invite .wi-bottle {
    width: 96px;
    height: 96px;
    margin-bottom: 8px;
  }

  .invite .wi-bottle .wi-icon {
    width: 56px;
    height: 56px;
  }

  .invite-title {
    font-size: 1.125rem;
    font-weight: 500;
  }

  .invite-add {
    margin-top: 8px;
  }

  .invite-add .wi-icon {
    width: 20px;
    height: 20px;
  }

  .wines {
    margin: 0;
    padding: 0;
    overflow: hidden;
    list-style: none;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 4px;
    padding-right: 8px;
    /* Skips layout of rows out of view; matters with many wines. */
    content-visibility: auto;
    contain-intrinsic-size: auto 84px;
  }

  .row + .row {
    border-top: 1px solid var(--wi-divider);
  }

  .info {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 12px;
    min-width: 0;
    min-height: 64px;
    padding: 10px 6px 10px 12px;
    border: 0;
    background: none;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .info:focus-visible {
    outline-offset: -2px;
  }

  .info .text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .name {
    font-weight: 500;
  }

  .meta,
  .window {
    font-size: 0.875rem;
    color: var(--wi-text-2);
  }

  /* Reserved bottles (B.8.9): an outlined label, the note as its tooltip. */
  .reserved-label {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    padding: 0 8px;
    border-radius: 10px;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wi-primary) 55%, transparent);
    color: color-mix(in srgb, var(--wi-primary) 65%, var(--wi-text));
    font-size: 0.8125rem;
    line-height: 1.5;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Open bottles (B.8.12): the label sits in the status line and may wrap. */
  .open-label {
    display: inline-flex;
    max-width: 100%;
  }

  .open-label .wi-open {
    white-space: normal;
  }

  /* A wine with an open bottle stays readable at stock 0: only its name dims. */
  .row.out-of-stock.has-open .info {
    opacity: 1;
  }

  .row.out-of-stock.has-open .info .name,
  .row.out-of-stock.has-open .info .meta,
  .row.out-of-stock.has-open .info .wi-bottle {
    opacity: 0.6;
  }

  /* In the scope Open: "Finished" on a line of its own under the row. */
  .row.open-row {
    flex-wrap: wrap;
  }

  .row.open-row .info {
    flex: 1 1 100%;
  }

  .finish-line {
    display: flex;
    flex: 1 1 100%;
    justify-content: flex-end;
    padding: 0 0 8px;
  }

  .open-hint {
    margin: 8px 2px;
    font-size: 0.8rem;
  }

  /* The chosen tags under the search field (B.8.12). */
  .active-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .active-tags .tag-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 0 12px;
    border: 1px solid var(--wi-primary);
    border-radius: 18px;
    background: color-mix(in srgb, var(--wi-primary) 12%, var(--wi-card));
    font-size: 0.9375rem;
    font-weight: 500;
  }

  .active-tags .tag-chip .x {
    color: var(--wi-text-2);
    font-size: 1.1rem;
    line-height: 1;
  }

  .status-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 8px;
    margin-top: 2px;
  }

  .row.out-of-stock .info {
    opacity: 0.6;
  }

  /* Phones: a smaller bottle leaves the text more room beside the stepper. */
  @media (max-width: 420px) {
    .info {
      gap: 10px;
      padding-left: 10px;
    }

    .row .wi-bottle {
      width: 32px;
      height: 32px;
    }

    .row .wi-bottle .wi-icon {
      width: 20px;
      height: 20px;
    }
  }

  .stepper {
    display: flex;
    flex: none;
    align-items: center;
    gap: 2px;
  }

  .stepper .btn {
    width: 44px;
    height: 44px;
    padding: 0;
  }

  .stepper .step {
    font-size: 1.4rem;
    line-height: 1;
  }

  .stepper .quantity {
    width: auto;
    min-width: 48px;
    padding: 0 4px;
    border-color: transparent;
    border-radius: 8px;
    font-size: 1.15rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    text-decoration: underline dotted;
    text-underline-offset: 4px;
  }

  .toast-area {
    position: fixed;
    right: 0;
    bottom: calc(12px + var(--safe-area-inset-bottom, 0px));
    left: var(--wi-panel-left, 0px);
    z-index: 3;
    display: flex;
    justify-content: center;
    padding: 0 12px;
    pointer-events: none;
  }

  .toast {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 4px 8px;
    width: min(560px, 100%);
    padding: 6px 6px 6px 16px;
    border: 1px solid var(--wi-divider);
    border-left: 4px solid var(--wi-primary);
    border-radius: 8px;
    background: var(--wi-card);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
    pointer-events: auto;
  }

  .toast.error {
    border-left-color: var(--wi-error);
  }

  .toast .text {
    /* On a phone the buttons move below the text instead of squeezing it. */
    flex: 1 1 15rem;
    min-width: 0;
    padding: 6px 0;
    overflow-wrap: anywhere;
  }
`,qs=[`stock`,`history`,`stats`,`review`],Js={history:`all`,review:`12m`},Ys=1900;function Xs(e,t=1/0){let n=String(e??``).trim();if(n===`12m`||n===`all`)return n;if(!/^\d{4}$/.test(n))return null;let r=Number(n);return r>=Ys&&r<=t?r:null}function Zs(e){return String(e)}function Qs(e,t,n=new Date){if(e===`all`)return[];if(Number.isInteger(e))return Array.from({length:12},(t,n)=>`${e}-${ht(n+1)}`);let[r,i]=M(t,n).split(`-`).map(Number);return Array.from({length:12},(e,t)=>{let n=i-12+t,a=Math.floor(n/12);return`${r+a}-${ht(n-a*12+1)}`})}function $s(e,t,n=new Date){let r=M(t,n);if(e===`12m`)return{start:`${Qs(e,t,n)[0]}-01`,end:r};if(Number.isInteger(e)){let i=e===_t(t,n)?r:`${e}-12-31`;return{start:`${e}-01-01`,end:i}}return{}}function ec(e,t,n=null){let r=new Set((Array.isArray(e)?e:[]).filter(e=>Number.isInteger(e)&&e<t));return Number.isInteger(n)&&n<t&&r.add(n),[`12m`,t,...[...r].sort((e,t)=>t-e),`all`]}function tc(e,t,n){return t===`12m`?e(`period_12m`):t===`all`?e(`period_all`):t===n?e(`period_year_to_date`,{year:t}):String(t)}function nc(e,t){let n=new URLSearchParams(e),r=n.get(`view`),i=qs.includes(r)?r:`stock`;return{view:i,period:i in Js?Xs(n.get(`period`),t):null,direction:i===`history`&&n.get(`dir`)===`in`?`in`:`out`}}function rc(e,t,n,r=`out`){let i=new URLSearchParams(e);t===`stock`?i.delete(`view`):i.set(`view`,t),t in Js&&n!==null&&n!==Js[t]?i.set(`period`,Zs(n)):i.delete(`period`),t===`history`&&r===`in`?i.set(`dir`,`in`):i.delete(`dir`);let a=i.toString();return a?`?${a}`:``}var ic=`important`,ac=` !`+ic,oc=He(class extends Ue{constructor(e){if(super(e),e.type!==T.ATTRIBUTE||e.name!==`style`||e.strings?.length>2)throw Error("The `styleMap` directive must be used in the `style` attribute and must be the only part in the attribute.")}render(e){return Object.keys(e).reduce((t,n)=>{let r=e[n];return r==null?t:t+`${n=n.includes(`-`)?n:n.replace(/(?:^(webkit|moz|ms|o)|)(?=[A-Z])/g,`-$&`).toLowerCase()}:${r};`},``)}update(e,[t]){let{style:n}=e.element;if(this.ft===void 0)return this.ft=new Set(Object.keys(t)),this.render(t);for(let e of this.ft)t[e]??(this.ft.delete(e),e.includes(`-`)?n.removeProperty(e):n[e]=null);for(let e in t){let r=t[e];if(r!=null){this.ft.add(e);let t=typeof r==`string`&&r.endsWith(ac);e.includes(`-`)||t?n.setProperty(e,t?r.slice(0,-11):r,t?ic:``):n[e]=r}}return S}});function sc(e){return e?e.vintage?`${e.name} ${e.vintage}`:e.name:``}var cc=o`
  :host {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 0;
    background: none;
    /* Reason colours, checked for colour vision deficiencies and 3:1 contrast. */
    --wi-reason-drunk: #c0354d;
    --wi-reason-gifted: #257de0;
    --wi-reason-other: #b37a00;
    /* Origin colours of the additions (B.8.10); "other" shares the reason's ochre. */
    --wi-origin-bought: #23806e;
    --wi-origin-gift: #b23f7d;
    --wi-origin-other: var(--wi-reason-other);
  }

  :host([hidden]) {
    display: none;
  }

  :host([dark]) {
    --wi-reason-drunk: #d9485f;
    --wi-reason-gifted: #338ced;
    --wi-reason-other: #d28e05;
    --wi-origin-bought: #3aa38e;
    --wi-origin-gift: #d45e9e;
  }

  .period-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .period-row select {
    width: auto;
    min-width: 9rem;
    max-width: 100%;
    border-radius: 22px;
    padding-inline: 16px;
  }

  /* A card of one figure or list, with a small heading. */
  .panel-card {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
  }

  .panel-card h2,
  .panel-card h3 {
    margin: 0;
    font-size: 0.8125rem;
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--wi-text-2);
  }

  .cards {
    display: grid;
    gap: 12px;
  }

  @media (min-width: 720px) {
    .cards {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .cards .wide {
      grid-column: 1 / -1;
    }
  }

  .review {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .sentence {
    margin: 0;
  }

  /* Statistics: bottles and wines side by side, the value below on phones. */
  .tiles.stock-tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (min-width: 560px) {
    .tiles.stock-tiles {
      grid-template-columns: repeat(2, minmax(0, 1fr)) minmax(0, 1.5fr);
    }
  }

  /* Additions of the Review (B.8.10): a heading, tiles and two lists. */
  .additions {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .additions > h2 {
    margin: 8px 0 0;
    font-size: 1rem;
    font-weight: 500;
  }

  .additions .empty-period {
    padding: 8px 0;
  }

  .empty-period {
    margin: 0;
    padding: 24px 0;
    text-align: center;
    color: var(--wi-text-2);
  }

  /* Maturity bar: the status colours of the labels (look.js). */
  [data-status="ready"] {
    --wi-type: var(--wi-success);
  }
  [data-status="due_soon"] {
    --wi-type: var(--wi-warning);
  }
  [data-status="past_window"] {
    --wi-type: var(--wi-error);
  }
  [data-status="too_early"] {
    --wi-type: var(--wi-primary);
  }
  [data-status="unknown"] {
    --wi-type: var(--wi-text-2);
  }

  .reservations {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .reservations li {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 0.875rem;
    overflow-wrap: anywhere;
  }

  .reservations .about {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .reservations .note {
    color: var(--wi-text-2);
  }

  .facts {
    display: grid;
    gap: 12px;
  }

  .fact {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .fact .term,
  .fact .basis {
    font-size: 0.8125rem;
    color: var(--wi-text-2);
  }

  .fact .figure {
    font-size: 1.25rem;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  .fact .sentence {
    margin: 0;
  }

  @media (min-width: 560px) {
    .facts {
      grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    }
  }

  .type-bar {
    display: flex;
    height: 16px;
    overflow: hidden;
    border-radius: 8px;
    background: var(--wi-divider);
  }

  .type-bar span {
    min-width: 3px;
    background: var(--wi-type);
  }

  .type-bar span + span {
    border-inline-start: 2px solid var(--wi-card);
  }

  [data-type="red"] {
    --wi-type: var(--wi-type-red);
  }
  [data-type="white"] {
    --wi-type: var(--wi-type-white);
  }
  [data-type="rose"] {
    --wi-type: var(--wi-type-rose);
  }
  [data-type="sparkling"] {
    --wi-type: var(--wi-type-sparkling);
  }
  [data-type="dessert"] {
    --wi-type: var(--wi-type-dessert);
  }
  [data-type="fortified"] {
    --wi-type: var(--wi-type-fortified);
  }
  [data-type="orange"] {
    --wi-type: var(--wi-type-orange);
  }
  [data-type="other"] {
    --wi-type: var(--wi-type-other);
  }
  [data-type="unknown"] {
    --wi-type: var(--wi-type-unknown);
  }

  .type-legend .swatch {
    background: var(--wi-type);
  }

  .type-legend {
    margin-top: 8px;
  }

  .rankings {
    display: grid;
    gap: 16px;
  }

  @media (min-width: 720px) {
    .rankings {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  .ranking {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .ranking li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 2px 8px;
    font-size: 0.875rem;
  }

  .ranking .label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .ranking .count {
    color: var(--wi-text-2);
    font-variant-numeric: tabular-nums;
  }

  .ranking .meter {
    grid-column: 1 / -1;
    height: 6px;
    border-radius: 3px;
    background: color-mix(in srgb, var(--wi-reason-drunk) 14%, transparent);
  }

  .ranking .meter span {
    display: block;
    height: 100%;
    min-width: 3px;
    border-radius: inherit;
    background: var(--wi-reason-drunk);
  }

  .ranking.bought .meter {
    background: color-mix(in srgb, var(--wi-origin-bought) 14%, transparent);
  }

  .ranking.bought .meter span {
    background: var(--wi-origin-bought);
  }

  .ranking.gift .meter {
    background: color-mix(in srgb, var(--wi-origin-gift) 14%, transparent);
  }

  .ranking.gift .meter span {
    background: var(--wi-origin-gift);
  }

  .ranking.people .meter {
    background: color-mix(in srgb, var(--wi-primary) 14%, transparent);
  }

  .ranking.people .meter span {
    background: var(--wi-primary);
  }

  .best {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .best li {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .best .about {
    display: flex;
    flex-direction: column;
    min-width: 0;
    font-size: 0.875rem;
    overflow-wrap: anywhere;
  }

  .best .score {
    display: flex;
    flex-wrap: wrap;
    gap: 0 8px;
    color: var(--wi-text-2);
  }

  .stars {
    color: var(--wi-warning);
    letter-spacing: 1px;
  }

  .stats-state {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin: 0;
  }

  .tiles {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  .tiles .tile.value {
    grid-column: 1 / -1;
  }

  @media (min-width: 560px) {
    .tiles {
      grid-template-columns: repeat(3, minmax(0, 1fr)) minmax(0, 1.5fr);
    }

    .tiles .tile.value {
      grid-column: auto;
    }
  }

  .swatch {
    display: inline-block;
    flex: none;
    width: 10px;
    height: 10px;
    border-radius: 3px;
    background: var(--wi-reason, var(--wi-text-2));
  }

  [data-reason="drunk"] {
    --wi-reason: var(--wi-reason-drunk);
  }
  [data-reason="gifted"] {
    --wi-reason: var(--wi-reason-gifted);
  }
  [data-reason="other"] {
    --wi-reason: var(--wi-reason-other);
  }
  [data-origin="bought"] {
    --wi-reason: var(--wi-origin-bought);
  }
  [data-origin="gift"] {
    --wi-reason: var(--wi-origin-gift);
  }
  [data-origin="other"] {
    --wi-reason: var(--wi-origin-other);
  }

  .tile .term {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  /* Chart: one column per month or year; the bars are SVG, the labels text. */
  .chart {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
  }

  .chart h2 {
    margin: 0;
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--wi-text-2);
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 0.8125rem;
    color: var(--wi-text-2);
  }

  .legend li {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .bars {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 2px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .bar {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    min-width: 0;
  }

  .bar-value,
  .bar-label {
    overflow: hidden;
    font-size: 0.6875rem;
    line-height: 16px;
    text-align: center;
    white-space: nowrap;
    color: var(--wi-text-2);
    font-variant-numeric: tabular-nums;
  }

  .bar-value {
    color: var(--wi-text);
  }

  .bar svg {
    display: block;
    width: 100%;
    max-width: 48px;
    margin: 0 auto;
    height: 96px;
    border-bottom: 1px solid var(--wi-divider);
  }

  .bar rect {
    stroke: var(--wi-card);
    stroke-width: 2px;
    vector-effect: non-scaling-stroke;
  }

  .bar rect.drunk {
    fill: var(--wi-reason-drunk);
  }
  .bar rect.gifted {
    fill: var(--wi-reason-gifted);
  }
  .bar rect.other {
    fill: var(--wi-reason-other);
  }
`;function lc(e,{id:t,period:n,years:r,current:i,onChange:a}){let o=ec(r,i,n),s=String(n);return b`<label class="sr-only" for=${t}>${e(`period_label`)}</label>
    <select id=${t} .value=${s} @change=${e=>a(e.target.value)}>
      ${o.map(t=>b`<option value=${String(t)} ?selected=${s===String(t)}>
            ${tc(e,t,i)}
          </option>`)}
    </select>`}function uc(e,t,n){let r=t?.by_reason??{};return b`<section class="tiles" aria-label=${e(`review_tiles`)}>
    ${D.map(t=>b`<div class="tile" data-reason=${t}>
        <span class="term"><span class="swatch"></span>${e(`reason_${t}`)}</span>
        <span class="number">${r[t]?.bottles??0}</span>
      </div>`)}
    <div class="tile value">
      <span class="term">${e(`summary_value`)}</span>
      <span class="number">${dc(e,t)}</span>
      ${t?.unvalued>0?b`<span class="sub">${e(`value_unvalued`,{count:t.unvalued})}</span>`:C}
      <span class="sub">${e(`review_average`,{amount:n})}</span>
    </div>
  </section>`}function dc(e,t,n=null){let r=t?.bottles??0,i=t?.unvalued??0;return r>0&&i>=r?e(`value_unknown`):r===0?`–`:e(`value_approx`,{amount:(n??fc)(t.value_cents??0,e.lang)})}function fc(e,t){return new Intl.NumberFormat(A(t),{style:`currency`,currency:`EUR`,maximumFractionDigits:0}).format(e/100)}function pc(e,t,n){let r=D.filter(e=>t.by_reason[e]>0).map(n=>e(`consumption_summary_${n}`,{count:t.by_reason[n]})).join(`, `),i=e.count(`bottles`,t.total);return r?e(`history_chart_bar_detail`,{period:n,bottles:i,details:r}):e(`history_chart_bar`,{period:n,bottles:i})}function mc(e,t,{title:n,perYear:r=!1}){if(t.length===0)return C;let i=A(e.lang),a=Math.max(1,...t.map(e=>e.total));return b`<section class="card chart" aria-labelledby="chart-title">
    <h2 id="chart-title">${n}</h2>
    <ul class="legend" aria-hidden="true">
      ${D.map(t=>b`<li data-reason=${t}><span class="swatch"></span>${e(`reason_${t}`)}</li>`)}
    </ul>
    <ul class="bars">
      ${t.map(t=>{let n=r?String(t.label):vs(t.key,i),o=r?String(t.label):ys(t.label,i).replace(/\.$/,``),s=pc(e,t,n),c=100,l=D.map(e=>{let n=t.by_reason[e]/a*100;return n<=0?C:(c-=n,x`<rect class=${e} x="1" width="8" y=${c} height=${n}></rect>`)});return b`<li class="bar" role="img" aria-label=${s} title=${s}>
          <span class="bar-value" aria-hidden="true">${t.total>0?t.total:` `}</span>
          <svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true">${l}</svg>
          <span class="bar-label" aria-hidden="true">${o}</span>
        </li>`})}
    </ul>
  </section>`}function hc(e,{id:t,title:n,items:r,attribute:i,label:a}){let{segments:o}=Ii(r.map(e=>({wine_type:e.key,bottles:e.bottles})));if(o.length===0)return C;let s=o.map(t=>e(`stats_type_item`,{type:a(t.wine_type),bottles:e.count(`bottles`,t.bottles)}));return b`<section class="card panel-card" aria-labelledby=${t}>
    <h2 id=${t}>${n}</h2>
    <div class="type-bar" role="img" aria-label=${s.join(`, `)}>
      ${o.map((e,t)=>b`<span
            data-type=${i===`type`?e.wine_type:C}
            data-status=${i===`status`?e.wine_type:C}
            title=${s[t]}
            style=${oc({flex:`${e.width} 0 0`})}
          ></span>`)}
    </div>
    <ul class="legend type-legend" aria-hidden="true">
      ${o.map(e=>b`<li
            data-type=${i===`type`?e.wine_type:C}
            data-status=${i===`status`?e.wine_type:C}
          >
            <span class="swatch"></span>${a(e.wine_type)} ${e.bottles}
          </li>`)}
    </ul>
  </section>`}function $(e,{id:t,title:n,items:r,key:i=`name`,label:a=e=>e,tone:o=``}){let s=Li(r,i);return s.length===0?C:b`<section class="card panel-card" aria-labelledby=${t}>
    <h2 id=${t}>${n}</h2>
    <ol class="ranking ${o}">
      ${s.map(t=>b`<li>
          <span class="label" title=${a(t.name)}>${a(t.name)}</span>
          <span class="count"
            ><span aria-hidden="true">${t.bottles}</span
            ><span class="sr-only">${e.count(`bottles`,t.bottles)}</span></span
          >
          <span class="meter" aria-hidden="true"
            ><span style=${oc({width:`${t.share}%`})}></span
          ></span>
        </li>`)}
    </ol>
  </section>`}function gc(e,t){let n=(t??[]).filter(e=>Number.isFinite(e?.average));return n.length===0?C:b`<section class="card panel-card" aria-labelledby="best-rated">
    <h2 id="best-rated">${e(`stats_best_rated`)}</h2>
    <ol class="best">
      ${n.map(t=>{let n=e(`stats_rating_average`,{average:ji(t.average,e.lang)});return b`<li>
          ${R(t.wine?.wine_type,`small`)}
          <span class="about">
            <span class="name">${sc(t.wine)||`–`}</span>
            <span class="score">
              <span class="stars" aria-hidden="true">${Ri(t.average)}</span>
              <span>${n} · ${e.count(`stats_ratings`,t.ratings??0)}</span>
            </span>
          </span>
        </li>`})}
    </ol>
  </section>`}function _c(e,t){let n=t?.totals,r=n?.by_type??{};if(!(n?.bottles>0))return b`<section class="additions" aria-labelledby="additions-title">
      <h2 id="additions-title">${e(`additions_title`)}</h2>
      <p class="empty-period">${e(`additions_empty`)}</p>
    </section>`;let i=t.average_price_cents,a=dc(e,{bottles:r.bought??0,unvalued:n.unpriced??0,value_cents:n.price_cents??0});return b`<section class="additions" aria-labelledby="additions-title">
    <h2 id="additions-title">${e(`additions_title`)}</h2>
    <div class="tiles" role="group" aria-label=${e(`additions_tiles`)}>
      ${O.map(t=>b`<div class="tile" data-origin=${t}>
          <span class="term"><span class="swatch"></span>${e(`origin_type_${t}`)}</span>
          <span class="number">${r[t]??0}</span>
        </div>`)}
      <div class="tile value">
        <span class="term">${e(`additions_spent`)}</span>
        <span class="number">${a}</span>
        ${n.unpriced>0?b`<span class="sub">${e(`additions_unpriced`,{count:n.unpriced})}</span>`:C}
        ${Number.isInteger(i)?b`<span class="sub"
              >${e(`additions_average`,{amount:Ni(e,i)})}</span
            >`:C}
      </div>
    </div>
    <div class="cards">
      ${$(e,{id:`additions-shops`,title:e(`additions_shops`),items:t.top_shops,tone:`bought`})}
      ${$(e,{id:`additions-givers`,title:e(`additions_givers`),items:t.givers,tone:`gift`})}
    </div>
  </section>`}function vc(e,t){let n=t?.by_user??[],r=n.map(e=>e.user_id).filter(e=>typeof e==`string`);return new Set(r).size<2?C:$(e,{id:`who`,title:e(`stats_who`),items:n.map(e=>({name:e.user_id??``,bottles:e.bottles})),label:n=>Ui(e,n,t.users),tone:`people`})}N(`wine-inventory-history-view`,class extends w{static properties={store:{attribute:!1},t:{attribute:!1},data:{attribute:!1},writable:{type:Boolean},connected:{type:Boolean},active:{type:Boolean},dark:{type:Boolean,reflect:!0},wine:{attribute:!1},direction:{attribute:!1},_reason:{state:!0},_type:{state:!0},_query:{state:!0},_result:{state:!0},_loading:{state:!0},_loadingMore:{state:!0},_error:{state:!0},_exporting:{state:!0},period:{attribute:!1},_person:{state:!0},_people:{state:!0}};static styles=[Ta,Ea,z,Ks,cc,o`
      .entry .person {
        font-size: 0.8125rem;
        color: var(--wi-text-2);
      }

      .chip .swatch {
        margin-inline-end: -2px;
      }

      .chip.wine-chip {
        max-width: 16rem;
        padding-inline-end: 4px;
      }

      .chip.wine-chip .label {
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .chip.wine-chip .wi-icon {
        width: 18px;
        height: 18px;
      }

      .dir-switch {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        border: 1px solid var(--wi-divider);
        border-radius: 22px;
        background: var(--wi-card);
      }

      .dir-switch .segment {
        min-width: 0;
        min-height: 44px;
        padding: 0 4px;
        overflow: hidden;
        border: 0;
        border-radius: 21px;
        background: none;
        color: var(--wi-text-2);
        font-weight: 500;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .dir-switch .segment:focus-visible {
        outline-offset: -2px;
      }

      .dir-switch .segment[aria-pressed="true"] {
        background: color-mix(in srgb, var(--wi-primary) 16%, var(--wi-card));
        color: color-mix(in srgb, var(--wi-primary) 75%, var(--wi-text));
      }

      @media (min-width: 871px) {
        .dir-switch {
          align-self: flex-start;
          width: 20rem;
          max-width: 100%;
        }
      }

      .tools {
        display: flex;
        justify-content: flex-end;
        margin-top: -4px;
      }

      .month {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .month-head {
        position: sticky;
        top: var(--wi-appbar-height, 57px);
        z-index: 1;
        margin: 0 -12px;
        padding: 8px 12px 6px;
        background: var(--wi-bg);
        font-size: 0.875rem;
        font-weight: 500;
        color: var(--wi-text-2);
      }

      .entries {
        margin: 0;
        padding: 0;
        overflow: hidden;
        list-style: none;
      }

      .entries li + li {
        border-top: 1px solid var(--wi-divider);
      }

      .entry {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        width: 100%;
        min-height: 60px;
        padding: 10px 12px;
        border: 0;
        background: none;
        text-align: left;
        overflow-wrap: anywhere;
      }

      .entry:hover:not(:disabled) {
        background: color-mix(in srgb, currentColor 6%, transparent);
      }

      .entry:focus-visible {
        outline-offset: -2px;
      }

      .entry:disabled {
        opacity: 1;
      }

      .entry .day {
        flex: none;
        min-width: 3.25em;
        padding-top: 6px;
        font-size: 0.875rem;
        color: var(--wi-text-2);
        font-variant-numeric: tabular-nums;
      }

      .entry .text {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }

      .entry .line {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 2px 8px;
        font-size: 0.875rem;
        color: var(--wi-text-2);
      }

      .entry .stars {
        color: var(--wi-warning);
        letter-spacing: 1px;
      }

      .entry .note {
        font-size: 0.875rem;
        color: var(--wi-text);
      }

      .archived {
        padding: 0 8px;
        border-radius: 10px;
        box-shadow: inset 0 0 0 1px var(--wi-divider);
        font-size: 0.8125rem;
        line-height: 1.5;
        color: var(--wi-text-2);
      }

      .more {
        align-self: center;
      }

      .history-empty .wi-bottle {
        opacity: 0.8;
      }
    `];constructor(){super(),this.active=!1,this.dark=!1,this.wine=null,this.period=`all`,this.direction=`out`,this._periodFor=void 0,this._directionFor=void 0,this._reason=``,this._type=``,this._query=``,this._sentQuery=``,this._result=null,this._loading=!1,this._loadingMore=!1,this._error=null,this._exporting=!1,this._loadedFor=null,this._request=0,this._searchTimer=null,this._observer=null,this._observed=null,this._lastOpened=null,this._wineFor=void 0,this._person=null,this._people={users:{},unknown:!1}}disconnectedCallback(){clearTimeout(this._searchTimer),this._observer?.disconnect(),this._observer=null,this._observed=null,this._request+=1,super.disconnectedCallback()}get _zone(){return this.store?.timeZone}willUpdate(){let e=this.wine?.id??null;if(e===this._wineFor&&this.period===this._periodFor&&this.direction===this._directionFor)return;let t=e!==this._wineFor,n=this._directionFor!==void 0&&this.direction!==this._directionFor;this._wineFor=e,this._periodFor=this.period,this._directionFor=this.direction,n&&(this._reason=``,this._type=``,this._result=null),t&&e&&(this._reason=``,this._type=``,this._query=``,this._sentQuery=``,this._person=null,clearTimeout(this._searchTimer)),this._request+=1,this._loading=!1,this._loadedFor=null}updated(e){this._error&&e.has(`connected`)&&this.connected&&(this._loadedFor=-1),this._wantsLoad()&&this._reload({keep:this._result!==null&&this._loadedFor!==null}),this._observeMore()}_wantsLoad(){return!this.active||!this.connected||!this.store||!this.data||this._loading||this._error&&this._loadedFor===this.data.revision?!1:this._loadedFor!==this.data.revision}_filters(){return bs({range:$s(this.period,this._zone),reason:this._reason,sourceType:this._type,direction:this.direction,wineId:this.wine?.id??``,query:this._sentQuery,person:this._person})}get _incoming(){return this.direction===`in`}async _reload({keep:e=!1}={}){if(!this.store||!this.data)return;this._request+=1;let t=this._request;this._loadedFor=this.data.revision,this._loading=!0,this._error=null;try{let n=e?ks(this._result?.entries.length??0):[100],r=null;for(let e of n){let n=await this.store.history(this._filters(),{before:r?.next??void 0,limit:e});if(t!==this._request)return;if(r=r?{...n,entries:[...r.entries,...n.entries]}:n,!n.next)break}this._result=r,this._learnPeople(r)}catch(e){if(t!==this._request)return;this._error=W(e)}finally{t===this._request&&(this._loading=!1)}}async _loadMore(){let e=this._result;if(!e?.next||this._loading||this._loadingMore||!this.connected)return;let t=this._request;this._loadingMore=!0;try{let n=await this.store.history(this._filters(),{before:e.next,limit:100});if(t!==this._request||this._result!==e)return;this._result={...n,entries:[...e.entries,...n.entries],users:{...e.users,...n.users}},this._learnPeople(n)}catch(e){t===this._request&&(this._error=W(e));return}finally{this._loadingMore=!1}await this.updateComplete;let n=this.renderRoot.querySelector(`.more`);n&&n.getBoundingClientRect().top<window.innerHeight+400&&this._loadMore()}_observeMore(){let e=this.renderRoot.querySelector(`.more`);e!==this._observed&&(this._observer?.disconnect(),this._observed=e,e&&typeof IntersectionObserver==`function`&&(this._observer=new IntersectionObserver(e=>{e.some(e=>e.isIntersecting)&&this._loadMore()},{rootMargin:`0px 0px 400px 0px`}),this._observer.observe(e)))}_learnPeople(e){this._people=Vi(this._people,{users:e.users,ids:e.entries.map(e=>e.user_id??null)})}_setPeriod(e){let t=Xs(e,_t(this._zone));t!==null&&t!==this.period&&this.dispatchEvent(new CustomEvent(`wi-period`,{detail:{view:`history`,period:t},bubbles:!0,composed:!0}))}_setPerson(e){this._person=e===`*`?null:e===`~`?``:e,this._reload()}_setDirection(e){e!==this.direction&&this.dispatchEvent(new CustomEvent(`wi-direction`,{detail:{direction:e},bubbles:!0,composed:!0}))}_setType(e){e!==this._type&&(this._type=e,this._reload())}_setReason(e){e!==this._reason&&(this._reason=e,this._reload())}_onSearch(e){this._query=e,clearTimeout(this._searchTimer),this._searchTimer=setTimeout(()=>{this._query.trim()!==this._sentQuery.trim()&&(this._sentQuery=this._query,this._reload())},300)}_clearWine(){this.dispatchEvent(new CustomEvent(`wi-history-wine`,{detail:null,bubbles:!0,composed:!0}))}_open(e){this._lastOpened=e.id,this.dispatchEvent(new CustomEvent(`wi-open`,{detail:{type:this._incoming?`origin`:`reason`,wineId:e.wine_id,payload:{entry:e,revision:this._result?.revision,deletable:!0}},bubbles:!0,composed:!0}))}restoreFocus(){((this._lastOpened?this.renderRoot.querySelector(`.entry[data-id="${CSS.escape(this._lastOpened)}"]`):null)??this.renderRoot.querySelector(`select, input, button`))?.focus()}async _exportCsv(){if(!this._exporting){this._exporting=!0;try{let{filename:e,csv:t}=await this.store.historyCsv(this._filters(),this.t.lang);Oo(e,t,`text/csv;charset=utf-8`),this.store.showMessage({key:`toast_exported`,params:{filename:e}})}catch(e){this.store.showError(e)}finally{this._exporting=!1}}}_renderPerson(){let e=this.t;if(!Hi(this._people)&&this._person===null)return C;let t=e=>e===null?`*`:e===``?`~`:e,n=t(this._person),r=Wi(e,this._people,this._person,A(e.lang));return b`<label class="sr-only" for="history-person">${e(`history_person`)}</label>
      <select
        id="history-person"
        .value=${n}
        @change=${e=>this._setPerson(e.target.value)}
      >
        ${r.map(e=>b`<option value=${t(e.value)} ?selected=${n===t(e.value)}>
              ${e.label}
            </option>`)}
      </select>`}_renderPeriodRow(e){return b`<div class="period-row">
      ${lc(this.t,{id:`history-period`,period:this.period,years:e,current:_t(this._zone),onChange:e=>this._setPeriod(e)})}
      ${this._renderPerson()}
    </div>`}_renderDirection(){let e=this.t;return b`<div class="dir-switch" role="group" aria-label=${e(`dir_label`)}>
      ${St.map(t=>b`<button
          type="button"
          class="segment dir-${t}"
          aria-pressed=${this.direction===t?`true`:`false`}
          @click=${()=>this._setDirection(t)}
        >
          ${e(`dir_${t}`)}
        </button>`)}
    </div>`}_renderSearch(){let e=this.t;return b`<div class="search-row">
      <div class="search-field">
        ${L(I.search)}
        <input
          type="search"
          class="search"
          aria-label=${e(`search`)}
          placeholder=${e(this._incoming?`history_in_search_placeholder`:`history_search_placeholder`)}
          autocomplete="off"
          enterkeyhint="search"
          .value=${this._query}
          @input=${e=>this._onSearch(e.target.value)}
        />
      </div>
    </div>`}_renderChips(e){if(this._incoming)return this._renderTypeChips(e);let t=this.t,n=e?.by_reason??{},r=e=>n[e]?.bottles??0,i=D.reduce((e,t)=>e+r(t),0),a=(e,t,n)=>b`<button
        type="button"
        class="chip"
        data-reason=${e||C}
        aria-pressed=${this._reason===e?`true`:`false`}
        @click=${()=>this._setReason(e)}
      >
        ${e?b`<span class="swatch"></span>`:C}<span>${t}</span
        ><span class="chip-count">${n}</span>
      </button>`;return b`<div class="chips" role="group" aria-label=${t(`history_reasons`)}>
      ${this.wine?b`<button
            type="button"
            class="chip wine-chip"
            aria-pressed="true"
            aria-label=${t(`history_wine_remove`,{wine:this.wine.label})}
            title=${t(`history_wine_remove`,{wine:this.wine.label})}
            @click=${this._clearWine}
          >
            <span class="label">${this.wine.label}</span>${L(I.close)}
          </button>`:C}
      ${a(``,t(`filter_all`),i)}
      ${D.map(e=>a(e,t(`reason_${e}`),r(e)))}
    </div>`}_renderTypeChips(e){let t=this.t,n=e?.by_type??{},r=e=>n[e]??0,i=O.reduce((e,t)=>e+r(t),0),a=(e,t,n)=>b`<button
        type="button"
        class="chip"
        data-origin=${e||C}
        aria-pressed=${this._type===e?`true`:`false`}
        @click=${()=>this._setType(e)}
      >
        ${e?b`<span class="swatch"></span>`:C}<span>${t}</span><span class="chip-count">${n}</span>
      </button>`;return b`<div class="chips" role="group" aria-label=${t(`history_in_types`)}>
      ${this.wine?b`<button
            type="button"
            class="chip wine-chip"
            aria-pressed="true"
            aria-label=${t(`history_wine_remove`,{wine:this.wine.label})}
            title=${t(`history_wine_remove`,{wine:this.wine.label})}
            @click=${this._clearWine}
          >
            <span class="label">${this.wine.label}</span>${L(I.close)}
          </button>`:C}
      ${a(``,t(`filter_all`),i)}
      ${O.map(e=>a(e,t(`origin_type_${e}`),r(e)))}
    </div>`}_renderTools(){let e=this.t;return b`<div class="tools">
      <button
        type="button"
        class="btn text export-csv"
        ?disabled=${!this.connected||this._exporting}
        @click=${this._exportCsv}
      >
        ${L(I.download)}<span>${e(`history_export_csv`)}</span>
      </button>
    </div>`}_renderAddition(e){let t=this.t,n=A(t.lang),r=e.wine??{},i=sc(r)||`–`,a=_s(e.at,n,this._zone),o=zt(t,e,e=>Mi(e,t.lang)),s=Hi(this._people)?Gi(t,e.user_id,this._people.users):``,c=e.stock_neutral?t(`origin_afterwards`):``,l=[a,i,o,c,s?t(`history_by_person`,{person:s}):``,e.note??``,r.archived?t(`history_archived`):``].filter(Boolean).join(`, `);return b`<li>
      <button
        type="button"
        class="entry"
        data-id=${e.id}
        aria-label=${t(`history_in_entry_open`,{entry:l})}
        ?disabled=${!this.writable}
        @click=${()=>this._open(e)}
      >
        <span class="day">${a}</span>
        ${R(r.wine_type,`small`)}
        <span class="text">
          <span class="name">${i}</span>
          <span class="line">
            <span>${o}</span>
            ${c?b`<span class="archived">${c}</span>`:C}
            ${r.archived?b`<span class="archived">${t(`history_archived`)}</span>`:C}
            ${s?b`<span class="person">${s}</span>`:C}
          </span>
          ${e.note?b`<span class="note">${e.note}</span>`:C}
        </span>
      </button>
    </li>`}_renderEntry(e){if(this._incoming)return this._renderAddition(e);let t=this.t,n=A(t.lang),r=e.wine??{},i=sc(r)||`–`,a=t(`history_count`,{count:e.count}),o=t(`reason_${e.reason}`),s=Ss(e.rating)?e.rating:null,c=_s(e.at,n,this._zone),l=Hi(this._people)?Gi(t,e.user_id,this._people.users):``,u=[c,i,`${a} ${o}`,l?t(`history_by_person`,{person:l}):``,s?t(`history_rating`,{rating:s}):``,e.note??``,r.archived?t(`history_archived`):``].filter(Boolean).join(`, `);return b`<li>
      <button
        type="button"
        class="entry"
        data-id=${e.id}
        aria-label=${t(`history_entry_open`,{entry:u})}
        ?disabled=${!this.writable}
        @click=${()=>this._open(e)}
      >
        <span class="day">${c}</span>
        ${R(r.wine_type,`small`)}
        <span class="text">
          <span class="name">${i}</span>
          <span class="line">
            <span>${a} ${o}</span>
            ${s?b`<span class="stars">${Cs(s)}</span>`:C}
            ${r.archived?b`<span class="archived">${t(`history_archived`)}</span>`:C}
            ${l?b`<span class="person">${l}</span>`:C}
          </span>
          ${e.note?b`<span class="note">${e.note}</span>`:C}
        </span>
      </button>
    </li>`}_renderTimeline(e){let t=this.t,n=A(t.lang);return e.entries.length===0?b`<p class="empty secondary">${t(`history_no_matches`)}</p>`:b`
      ${Gs(ws(e.entries,e.months,this._zone),e=>e.month,e=>b`<section class="month">
          <h3 class="month-head">
            ${t(`history_month`,{month:vs(e.month,n),bottles:t.count(`bottles`,e.bottles)})}
          </h3>
          <ul class="card entries">
            ${Gs(e.entries,e=>e.id,e=>this._renderEntry(e))}
          </ul>
        </section>`)}
      ${e.next?b`<button
            type="button"
            class="btn more"
            ?disabled=${this._loadingMore||!this.connected}
            @click=${this._loadMore}
          >
            ${t(this._loadingMore?`history_loading_more`:`history_more`)}
          </button>`:C}
    `}_renderError(){let e=this.t;return this._error?b`<div class="notice error banner" role="alert">
      <span>${e(`history_load_failed`)} ${G(e,this._error)}</span>
      <button
        type="button"
        class="btn"
        ?disabled=${!this.connected}
        @click=${()=>this._reload({keep:this._result!==null})}
      >
        ${e(`retry`)}
      </button>
    </div>`:C}render(){let e=this.t;if(!e)return C;let t=this._result,n=this._renderDirection();if(!t)return this._error?b`${n}${this._renderError()}`:b`${n}<p class="empty secondary">${e(`history_loading`)}</p>`;let r=this._filters();return t.years.length===0&&!this.wine?b`${n}${this._renderError()}
        <div class="invite history-empty">
          ${R(`red`)}
          <p class="invite-title">${e(this._incoming?`history_in_empty`:`history_empty`)}</p>
        </div>`:b`
      ${n} ${this._renderError()} ${this._renderPeriodRow(t.years)}
      ${this._renderSearch()}
      ${this._renderChips(t.totals)}
      ${xs(r)||t.entries.length>0?this._renderTools():C}
      <div aria-busy=${this._loading?`true`:`false`}>${this._renderTimeline(t)}</div>
    `}});var yc=1e3;function bc(e){return{name:``,producer:null,vintage:null,vintage_kind:`unknown`,wine_type:`unknown`,bottle_size_ml:750,value_cents:null,drink_from:null,drink_until:null,maturity_source:`unknown`,region:null,grape:null,note:null,location:null,...e}}function xc(e,t,n=new Date,r=`text`){let i=r===`photo`?[]:Array.isArray(e)?e:[],a=i.find(e=>typeof e?.shop==`string`&&e.shop.trim()!==``)?.shop,o=i.find(e=>typeof e?.order_date==`string`&&vt(e.order_date))?.order_date,s=Tt(o??M(t,n));return a&&(s.source=a.trim()),{form:s,read:!!(a||o)}}function Sc(e,t){if(!e)return null;let n=e.source_type===`bought`&&Number.isInteger(t)?t:null;return jt({...e,price_cents:n})}var Cc={name:`name`,producer:`producer`,vintage:`vintage`,non_vintage:`vintageKind`,vintage_kind:`vintageKind`,wine_type:`wineType`,bottle_size_ml:`size`,quantity:`quantity`,price_per_bottle:`value`,value_cents:`value`,region:`region`,grape:`grape`,drink_from:`drinkFrom`,drink_until:`drinkUntil`};function wc(e){let t=new Set;for(let n of Array.isArray(e)?e:[]){let e=Cc[n];e&&t.add(e)}return t}function Tc(e,t,n,r){let i=bc(e.wine),a=Number.isInteger(e.quantity)?e.quantity:1,o=n.find(t=>t.id===e.match_wine_id)??null;return{key:t,base:i,form:{..._i(),...vi(i,r),quantity:String(a)},dropped:wc(e.dropped),mode:o?`add`:`new`,targetId:o?.id??null,similarId:o&&e.match_kind===`similar`?o.id:null,overwrite:!1}}function Ec(e,t){return e.mode===`add`?e.similarId&&e.similarId===e.targetId?`import_similar_match`:null:t.length?`import_similar_exists`:null}function Dc(e){return Si(e.form,{withQuantity:!0,baseWine:e.base})}function Oc(e,t,n=8){let{fields:r}=Dc(e),i=[],a=e=>{e&&!i.includes(e)&&i.push(e)};if(a(t.find(t=>t.id===e.targetId)),r.bottle_size_ml!==null)for(let e of Ut(t,r))a(e);let o=Gt(t,{name:e.form.name,producer:e.form.producer,vintage:r.vintage},n);for(let e of o)a(e);return i.slice(0,n)}function kc(e,t){let n={};t.wine_type!==`unknown`&&t.wine_type!==e.wine_type&&(n.wine_type=t.wine_type),t.value_cents!==null&&t.value_cents!==e.value_cents&&(n.value_cents=t.value_cents),t.drink_from!==null&&(t.drink_from!==e.drink_from||t.drink_until!==e.drink_until)&&(n.drink_from=t.drink_from,n.drink_until=t.drink_until,n.maturity_source=t.maturity_source);for(let r of[`region`,`grape`])t[r]!==null&&t[r]!==e[r]&&(n[r]=t[r]);return n}function Ac(e,t){let n=[];return{entries:e.map(e=>{if(e.mode!==`new`)return e;let{fields:r,errors:i}=Dc(e);if(i.name||i.vintage||i.customSize)return e;let[a]=Ut(t,r);return a?(n.push(e.key),{...e,mode:`add`,targetId:a.id,overwrite:!1}):e}),changed:n}}function jc(e,t,n=null){let r=[],i=[],a=new Map,o=new Map,s=new Map,c=(e,t,n=null)=>{(Object.keys(t).length||n)&&a.set(e,{fields:t,entry:n})};return e.forEach((e,a)=>{let{fields:l,quantity:u,errors:d}=Dc(e);if(e.mode===`add`){let a=t.find(t=>t.id===e.targetId),o=d.quantity?{quantity:d.quantity}:{};if(!a){c(e.key,o,{key:`import_target_missing`});return}let f=(s.get(a.id)??a.quantity)+(u??0);if(s.set(a.id,f),e.overwrite&&Object.keys(d).length){c(e.key,d);return}if(n?.source_type===`bought`&&d.value){c(e.key,{...o,value:d.value});return}if(d.quantity){c(e.key,o);return}if(f>yc){c(e.key,{},{key:`import_too_many`,params:{maximum:yc}});return}let p=e.overwrite?kc(a,l):{},m=Sc(n,l?.value_cents);r.push({wine_id:a.id,add:u,...Object.keys(p).length?{fields:p}:{},...m?{origin:m}:{}}),i.push(e.key);return}if(Object.keys(d).length){c(e.key,d);return}if(Ut(t,l).length){c(e.key,{},{key:`import_exists`});return}let f=Ht(l);if(o.has(f)){c(e.key,{},{key:`import_twice`,params:{item:o.get(f)}});return}o.set(f,a+1);let p=Sc(n,l.value_cents),{tags:m,...h}=l;r.push({wine:{...h,quantity:u},...p?{origin:p}:{}}),i.push(e.key)}),r.length>100&&a.size===0&&a.set(null,{fields:{},entry:{key:`import_too_large`,params:{maximum:100}}}),{items:r,keys:i,problems:a}}function Mc(e){return e.reduce((e,t)=>e+(t.add??t.wine?.quantity??0),0)}var Nc=[`region`,`grape`];N(`wine-inventory-import-dialog`,class extends X{static properties={result:{attribute:!1},_entries:{state:!0},_problems:{state:!0},_origin:{state:!0},_originErrors:{state:!0}};static styles=[...X.styles,Ki,o`
      .origin-all {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px;
        border: 1px solid var(--wi-divider);
        border-radius: var(--wi-radius);
      }

      .origin-all h3 {
        margin: 0;
      }

      .items {
        display: flex;
        flex-direction: column;
        gap: 16px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .item {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px;
        border: 1px solid var(--wi-divider);
        border-radius: var(--wi-radius);
      }

      .item.invalid {
        border-color: var(--wi-error);
      }

      .item-head {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .item-head .about {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .item-head .meta {
        font-size: 0.875rem;
        color: var(--wi-text-2);
      }

      .btn.remove {
        margin: -6px -6px -6px 0;
        color: var(--wi-text-2);
      }

      .target {
        padding: 8px 12px;
        border-radius: 8px;
        background: color-mix(in srgb, var(--wi-text) 4%, transparent);
      }

      .unrecognized input,
      .unrecognized select {
        border-style: dashed;
        border-color: var(--wi-warning);
      }

      .badge {
        display: inline-block;
        margin-left: 6px;
        padding: 0 6px;
        border: 1px solid var(--wi-warning);
        border-radius: 8px;
        font-size: 0.75rem;
        color: var(--wi-text);
      }

      .choice {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding-top: 12px;
        border-top: 1px solid var(--wi-divider);
      }

      .radio,
      .toggle {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 44px;
        font-size: 1rem;
        color: var(--wi-text);
        cursor: pointer;
      }

      .radio input,
      .toggle input {
        flex: none;
        width: 22px;
        min-height: 22px;
        height: 22px;
        margin: 0;
        accent-color: var(--wi-primary);
      }

      .radio:has(input:disabled) {
        cursor: default;
        opacity: 0.5;
      }

      .stock {
        font-variant-numeric: tabular-nums;
      }

      details {
        border-bottom: 0;
      }
    `];constructor(){super(),this.result=null,this._entries=null,this._problems=new Map,this._origin=null,this._originRead=!1,this._originErrors={}}connectedCallback(){super.connectedCallback(),Yi(this)}willUpdate(){if(this._origin===null&&this.result){let{form:e,read:t}=xc(this.result.items,this.store?.timeZone,new Date,this.result.kind);this._origin=e,this._originRead=t}this._entries===null&&this.result&&this.data&&(this._entries=this.result.items.map((e,t)=>Tc(e,t,this.data.wines,this.t.lang)))}_update(e,t){this._entries=this._entries.map(n=>n.key===e?{...n,...t(n)}:n)}_clearProblem(e,t=null){let n=this._problems.get(e);if(!n)return;let r=new Map(this._problems);if(t){let{[t]:i,...a}=n.fields;r.set(e,{...n,fields:a})}else r.delete(e);r.delete(null),this._problems=r}_set(e,t,n){this._update(e,e=>{let r=new Set(e.dropped);return r.delete(t),t===`vintage`&&r.delete(`vintageKind`),{form:bi(e.form,t,n),dropped:r}}),this._clearProblem(e,t)}_setMode(e,t,n){this._update(e,e=>({mode:t,turned:!1,targetId:t===`add`?e.targetId??n[0]?.id??null:e.targetId})),this._clearProblem(e)}_remove(e){this._entries=this._entries.filter(t=>t.key!==e),this._clearProblem(e),this.focusLater(`.import`)}_position(e){return this._entries.findIndex(t=>t.key===e)+1}_resolve(e){let{entries:t,changed:n}=Ac(this._entries,e);return n.length!==0&&(this._entries=t.map(e=>n.includes(e.key)?{...e,turned:!0}:e),this._notice=this.t(`import_turned`,{items:n.map(e=>this._position(e)).join(`, `)}),this.focusLater(`li[data-key="${n[0]}"] input[value="add"]`),!0)}async _import(){if(!this.canWrite||!this._entries?.length||(this._error=null,this._notice=``,this._resolve(this.data.wines)))return;let e=Ot(this._origin,{timeZone:this.store?.timeZone});this._originErrors=e.errors;let t=Xi(`import-origin`,e.errors);if(t){this.focusLater(t);return}let{items:n,keys:r,problems:i}=jc(this._entries,this.data.wines,e.origin);this._problems=i,i.size?this.focusLater(`.item.invalid [aria-invalid='true'], .item.invalid input[type='radio']`):await this.send(()=>this.store.importItems(n,Mc(n)),e=>{if(e.code===`duplicate`&&this._resolve(this.store.data.wines))return!0;let t=e.placeholders?.item;return Number.isInteger(t)&&r[t-1]!==void 0&&(e.placeholders={...e.placeholders,item:this._position(r[t-1])}),!1})?this.close():this._error&&this._reveal(`[role='alert'] .error`)}async _reveal(e){await this.updateComplete,this.renderRoot.querySelector(e)?.scrollIntoView({block:`nearest`})}_label(e,t,n){return b`<label for=${`e${e.key}-${t}`}
      >${n}${e.dropped.has(t)?b`<span class="badge">${this.t(`not_recognized`)}</span>`:C}</label
    >`}_fieldError(e,t){let n=this._problems.get(e.key)?.fields?.[t];return n?b`<span class="field-error" id="e${e.key}-${t}-error">${this.t(n)}</span>`:C}_input(e,t,n,{inputmode:r=`text`}={}){let i=`e${e.key}-${t}`,a=!!this._problems.get(e.key)?.fields?.[t];return b`
      <div class="field ${e.dropped.has(t)?`unrecognized`:``}">
        ${this._label(e,t,n)}
        <input
          id=${i}
          type="text"
          inputmode=${r}
          autocomplete="off"
          aria-invalid=${a?`true`:`false`}
          aria-describedby=${a?`${i}-error`:C}
          .value=${Y(e.form[t])}
          @input=${n=>this._set(e.key,t,n.target.value)}
        />
        ${this._fieldError(e,t)}
      </div>
    `}_select(e,t,n,r){return b`
      <div class="field ${e.dropped.has(t)?`unrecognized`:``}">
        ${this._label(e,t,n)}
        <select
          id="e${e.key}-${t}"
          @change=${n=>this._set(e.key,t,n.target.value)}
        >
          ${r.map(([n,r])=>b`<option value=${n} .selected=${Y(e.form[t]===n)}>
                ${r}
              </option>`)}
        </select>
        ${this._fieldError(e,t)}
      </div>
    `}_renderFields(e){let t=this.t,n=this._problems.get(e.key)?.fields??{},r=Nc.some(t=>e.dropped.has(t)||n[t]);return b`
      ${this._input(e,`name`,t(`field_name`))}
      ${this._input(e,`producer`,t(`field_producer`))}
      <div class="columns">
        ${this._input(e,`vintage`,t(`field_vintage`),{inputmode:`numeric`})}
        ${this._select(e,`vintageKind`,t(`field_vintage_kind`),[[`known`,t(`vintage_kind_known`)],[`non_vintage`,t(`vintage_kind_non_vintage`)],[`unknown`,t(`vintage_kind_unknown`)]])}
      </div>
      <div class="columns">
        ${this._input(e,`quantity`,t(`field_quantity`),{inputmode:`numeric`})}
        ${this._select(e,`wineType`,t(`field_type`),Zi.map(e=>[e,t(`type_${e}`)]))}
      </div>
      <div class="columns">
        ${this._select(e,`size`,t(`field_size`),[...pi.map(e=>[String(e),ut(e,t.lang)]),[mi,t(`size_custom`)]])}
        ${e.form.size===`custom`?this._input(e,`customSize`,t(`field_custom_size`),{inputmode:`numeric`}):this._input(e,`value`,t(`field_value`),{inputmode:`decimal`})}
      </div>
      ${e.form.size===`custom`?this._input(e,`value`,t(`field_value`),{inputmode:`decimal`}):C}
      <fieldset>
        <legend>${t(`field_window`)}</legend>
        <div class="columns">
          ${this._input(e,`drinkFrom`,t(`field_drink_from`),{inputmode:`numeric`})}
          ${this._input(e,`drinkUntil`,t(`field_drink_until`),{inputmode:`numeric`})}
        </div>
      </fieldset>
      <details ?open=${r}>
        <summary>${t(`more_fields`)}</summary>
        <div class="stack">
          ${this._input(e,`region`,t(`field_region`))}
          ${this._input(e,`grape`,t(`field_grape`))}
        </div>
      </details>
    `}_candidateText(e){return`${e.name} · ${J(this.t,e)} · ${this.t(`similar_stock`,{count:e.quantity})}`}_renderChoice(e,t){let n=this.t,r=`mode-${e.key}`,i=t.find(t=>t.id===e.targetId),a=e.mode===`add`,o=k(e.form.quantity,1,1e3),s=this._problems.get(e.key)?.entry,c=Ec(e,t);return b`
      <fieldset class="choice">
        <legend>${n(`import_choice`)}</legend>
        ${e.turned?b`<p class="notice turned">${n(`import_turned_here`)}</p>`:C}
        ${c===`import_similar_match`?b`<p class="notice similar">${n(c)}</p>`:c?b`<p class="hint similar">${n(c)}</p>`:C}
        <label class="radio">
          <input
            type="radio"
            name=${r}
            value="add"
            .checked=${Y(a)}
            ?disabled=${t.length===0}
            @change=${()=>this._setMode(e.key,`add`,t)}
          />
          ${n(t.length?`import_add`:`import_add_none`)}
        </label>
        ${a?b`
              <div class="field">
                <label for="e${e.key}-target">${n(`import_target`)}</label>
                <select
                  id="e${e.key}-target"
                  @change=${t=>{this._update(e.key,()=>({targetId:t.target.value,turned:!1})),this._clearProblem(e.key)}}
                >
                  ${t.map(t=>b`<option value=${t.id} .selected=${Y(t.id===e.targetId)}>
                        ${this._candidateText(t)}
                      </option>`)}
                </select>
              </div>
              ${i?b`<div class="target">
                    ${this.renderWineLine(i,{extra:b`<span class="stock">
                        ${n(`import_stock_change`,{from:i.quantity,to:o===null?`?`:i.quantity+o})}
                      </span>`})}
                  </div>`:C}
              <label class="toggle">
                <input
                  type="checkbox"
                  role="switch"
                  .checked=${Y(e.overwrite)}
                  @change=${t=>{this._update(e.key,()=>({overwrite:t.target.checked})),this._clearProblem(e.key)}}
                />
                ${n(`import_overwrite`)}
              </label>
              <span class="hint">
                ${n(e.overwrite?`import_overwrite_on`:`import_overwrite_off`)}
              </span>
            `:C}
        <label class="radio">
          <input
            type="radio"
            name=${r}
            value="new"
            .checked=${Y(!a)}
            @change=${()=>this._setMode(e.key,`new`,t)}
          />
          ${n(`import_new`)}
        </label>
        ${s?b`<p class="notice error" role="alert">${n(s.key,s.params)}</p>`:C}
      </fieldset>
    `}_renderEntry(e,t){let n=this.t,r=Oc(e,this.data.wines),i=this._problems.has(e.key),a=t+1;return b`
      <li class="item ${i?`invalid`:``}" data-key=${e.key}>
        <div class="item-head">
          ${R(e.form.wineType,`small`)}
          <div class="about">
            <h3>${n(`import_item`,{item:a})}</h3>
            ${e.form.name.trim()?b`<span class="meta">${e.form.name}</span>`:C}
          </div>
          <button
            type="button"
            class="btn text icon-only remove"
            aria-label=${n(`import_remove`,{item:a})}
            title=${n(`import_remove`,{item:a})}
            ?disabled=${this._busy}
            @click=${()=>this._remove(e.key)}
          >
            ${L(I.close)}
          </button>
        </div>
        ${this._renderFields(e)} ${this._renderChoice(e,r)}
      </li>
    `}_originHint(){return this._originRead?`origin_all_hint_read`:this.result?.kind===`photo`?`origin_all_hint_empty`:`origin_all_hint_none`}_renderOriginAll(){let e=this.t;return this._origin?b`<section class="origin-all" aria-labelledby="origin-all-title">
      <h3 class="section-title" id="origin-all-title">${e(`origin_all`)}</h3>
      ${Ji(this,{id:`import-origin`,form:this._origin,errors:this._originErrors,disabled:this._busy,fields:{price:!1,note:!1},dayLabel:e(`origin_all_date`),timeZone:this.store?.timeZone,onChange:(e,t)=>{this._origin=Et(this._origin,e,t);let{[e]:n,...r}=this._originErrors;this._originErrors=r}})}
      <span class="hint"
        >${e(this._originHint())}</span
      >
    </section>`:C}render(){let e=this.t,t=this._entries??[],n=this._problems.get(null)?.entry,r=t.length;return this.renderFrame(e(`import_title`),b`
        <div class="stack">
          <p class="secondary">
            ${this.result?.entity?e(`import_source`,{entity:this.result.entity}):C}
            ${e(`import_intro`)}
          </p>
          ${this.result?.skipped>0?b`<p class="notice skipped">
                ${e.count(`import_skipped`,this.result.skipped)}
              </p>`:C}
          ${r?this._renderOriginAll():C}
          ${r?b`<ol class="items">
                ${Gs(t,e=>e.key,(e,t)=>this._renderEntry(e,t))}
              </ol>`:b`<p class="empty">${e(`import_empty`)}</p>`}
          ${n?b`<p class="notice error">${e(n.key,n.params)}</p>`:C}
          ${this.renderStatus()}
          <div class="actions sticky">
            <button type="button" class="btn" ?disabled=${this._busy} @click=${this.close}>
              ${e(`cancel`)}
            </button>
            <button
              type="button"
              class="btn primary import"
              ?disabled=${!this.canWrite||r===0}
              @click=${this._import}
            >
              ${r?e.count(`import_submit`,r):e(`import_submit_none`)}
            </button>
          </div>
        </div>
      `)}}),N(`wine-inventory-message-bar`,class extends w{static properties={store:{attribute:!1},t:{attribute:!1},state:{attribute:!1}};createRenderRoot(){return this}connectedCallback(){super.connectedCallback(),this.style.display=`contents`}_open(e,t,n){this.dispatchEvent(new CustomEvent(`wi-open`,{bubbles:!0,composed:!0,detail:{type:e,wineId:t,payload:n}}))}_pendingOpen(){return this._pendingOpenKeys??=new Set,this._pendingOpenKeys}async _markOpen(e){let t=this.store.data?.wines.find(t=>t.id===e.wineId);if(!t||!this.store.writable)return;let n=K(t),r=`open:${e.consumption?.id??t.id}`;await sa(this._pendingOpen(),r,async()=>{try{await this.store.open(t.id,n,{withdraw:!1})}catch(e){this.store.showError(e,n)}})}render(){let e=this.t,t=this.store,n=t.message;return b`
      <div class="toast-area" role="status">
        ${n?b`<div
                class="toast ${n.error?`error`:``}"
                @pointerenter=${()=>t.holdMessage(!0)}
                @pointerleave=${()=>t.holdMessage(!1)}
                @focusin=${()=>t.holdMessage(!0)}
                @focusout=${()=>t.holdMessage(!1)}
              >
                <span class="text">${Zr(e,n)}</span>
                ${n.undoRevision===void 0?C:b`<button
                        type="button"
                        class="btn undo"
                        ?disabled=${!t.writable}
                        @click=${()=>t.undo(n)}
                      >
                        ${e(`undo`)}
                      </button>`}
                ${n.key===`toast_removed`&&n.consumption?b`<button
                        type="button"
                        class="btn mark-open"
                        ?disabled=${!t.writable}
                        @click=${()=>this._markOpen(n)}
                      >
                        ${e(`toast_mark_open`)}
                      </button>`:C}
                ${n.acquisition?b`<button
                        type="button"
                        class="btn origin"
                        ?disabled=${!t.writable}
                        @click=${()=>this._open(`origin`,n.wineId,Ur(n,`acquisition`))}
                      >
                        ${e(`toast_origin`)}
                      </button>`:C}
                ${n.consumption?b`<button
                        type="button"
                        class="btn reason"
                        ?disabled=${!t.writable}
                        @click=${()=>this._open(`reason`,n.wineId,Ur(n,`consumption`))}
                      >
                        ${e(`toast_reason`)}
                      </button>`:C}
                <button
                  type="button"
                  class="icon-button dismiss"
                  aria-label=${e(`dismiss`)}
                  @click=${()=>t.clearMessage()}
                >
                  ×
                </button>
              </div>`:C}
      </div>
    `}}),N(`wine-inventory-pair-dialog`,class extends X{static properties={settings:{attribute:!1},hass:{attribute:!1},_dish:{state:!0},_step:{state:!0},_attempt:{state:!0},_failure:{state:!0},_answer:{state:!0}};static styles=[...X.styles,o`
      .pairings {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .pairing {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
        width: 100%;
        min-height: 44px;
        padding: 10px 12px;
        border: 1px solid var(--wi-divider);
        border-radius: 8px;
        background: var(--wi-card);
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
        overflow-wrap: anywhere;
      }

      .pairing:hover {
        border-color: color-mix(in srgb, var(--wi-primary) 50%, var(--wi-divider));
      }

      /* Aligned with the text next to the bottle symbol. */
      .pairing .reason {
        padding-inline-start: 44px;
      }

      .dish {
        overflow-wrap: anywhere;
      }
    `];constructor(){super(),this._dish=``,this._step=`input`,this._attempt=`primary`,this._failure=null,this._answer=null,this._request=0}disconnectedCallback(){this._request+=1,super.disconnectedCallback()}_entity(e){let t=this.settings,n=e===`fallback`?t?.ai_fallback_entity:t?.ai_entity;return n?Z(this.hass,n):``}_goTo(e,t=`[data-autofocus]`){this._step=e,this.focusLater(t)}async _suggest(e){if(!this.writable||!go(this._dish))return;this._request+=1;let t=this._request,n=_o(this._dish,e);this._attempt=e,this._error=null,this._notice=``,this._failure=null,this._goTo(`asking`,`.stop`);let r;try{r=await this.store.pair({...n,language:this.t.lang})}catch(n){if(t!==this._request||!this.isConnected)return;let r=W(n);if(Va(this.settings,{kind:`text`,attempt:e,error:r})){this._failure=r,this._goTo(`fallback`);return}this._goTo(`input`),this._error=r;return}t===this._request&&this.isConnected&&(this._answer={entity:Z(this.hass,r?.entity_id??``),dish:n.dish,suggestions:Array.isArray(r?.suggestions)?r.suggestions:[]},this._goTo(`result`,`.pairing, [data-autofocus]`))}_stop(){this._request+=1,this._goTo(`input`)}_openWine(e){this.dispatchEvent(new CustomEvent(`wi-open`,{bubbles:!0,composed:!0,detail:{type:`edit`,wineId:e}}))}_renderInput(){let e=this.t,t=Pa(this._dish.trim())>500;return b`
      <form
        class="stack"
        novalidate
        @submit=${e=>{e.preventDefault(),this._suggest(`primary`)}}
      >
        <p>${e(`pair_intro`)}</p>
        <div class="field">
          <label for="dish">${e(`pair_label`)}</label>
          <input
            id="dish"
            type="text"
            autocomplete="off"
            enterkeyhint="send"
            data-autofocus
            placeholder=${e(`pair_placeholder`)}
            aria-invalid=${t?`true`:`false`}
            aria-describedby=${t?`dish-error`:C}
            .value=${this._dish}
            @input=${e=>this._dish=e.target.value}
          />
          ${t?b`<span class="field-error" id="dish-error">
                ${e(`pair_over_limit`,{max:500})}
              </span>`:C}
        </div>
        <p class="secondary">${e(`pair_send_note`,{entity:this._entity(`primary`)})}</p>
        ${this.renderStatus()}
        <div class="actions sticky">
          <button type="button" class="btn" @click=${this.close}>${e(`cancel`)}</button>
          <button
            type="submit"
            class="btn primary suggest"
            ?disabled=${!this.writable||!go(this._dish)}
          >
            ${L(I.sparkles)} ${e(`pair_suggest`)}
          </button>
        </div>
      </form>
    `}_renderAsking(){let e=this.t;return b`
      <div class="stack">
        <div class="progress" role="status">
          <span class="spinner" aria-hidden="true"></span>
          <p>${e(`ai_asking`,{entity:this._entity(this._attempt)})}</p>
        </div>
        <p class="secondary">${e(`ai_asking_cancel`)}</p>
        <div class="actions sticky">
          <button type="button" class="btn stop" @click=${this._stop}>${e(`cancel`)}</button>
        </div>
      </div>
    `}_renderFallback(){let e=this.t;return b`
      <div class="stack">
        <p class="notice error" role="alert">${G(e,this._failure)}</p>
        <p>${e(`fallback_question_pair`,{entity:this._entity(`fallback`)})}</p>
        <div class="actions sticky">
          <button
            type="button"
            class="btn start"
            data-autofocus
            @click=${()=>{this._error=this._failure,this._goTo(`input`)}}
          >
            ${e(`back`)}
          </button>
          <button
            type="button"
            class="btn primary use-fallback"
            ?disabled=${!this.writable}
            @click=${()=>this._suggest(`fallback`)}
          >
            ${e(`fallback_confirm`)}
          </button>
        </div>
      </div>
    `}_windowText(e){let t=this.t;if(e.drink_from===null)return C;let n=[`${e.drink_from}–${e.drink_until}`];return e.maturity_source!==`unknown`&&n.push(t(`source_${e.maturity_source}`)),b`<span class="meta window">${n.join(` · `)}</span>`}_renderResult(){let e=this.t,{entity:t,dish:n,suggestions:r}=this._answer,i=vo(r,this.data?.wines);return b`
      <div class="stack">
        <p class="secondary dish">${e(`pair_result_intro`,{entity:t,dish:n})}</p>
        ${i.length?b`<ul class="pairings">
                ${i.map(({wine:t,reason:n})=>b`<li>
                    <button
                      type="button"
                      class="pairing"
                      data-id=${t.id}
                      @click=${()=>this._openWine(t.id)}
                    >
                      ${this.renderWineLine(t,{meta:`${J(e,t)} · ${e.count(`bottles`,t.quantity)}`,extra:this._windowText(t)})}
                      ${n?b`<span class="reason">${n}</span>`:C}
                    </button>
                  </li>`)}
              </ul>
              <p class="hint">${e(`pair_open_hint`)}</p>`:b`<p class="none">${e(`pair_none`)}</p>`}
        <div class="actions sticky">
          <button
            type="button"
            class="btn again"
            ?data-autofocus=${i.length===0}
            @click=${()=>this._goTo(`input`)}
          >
            ${e(`pair_again`)}
          </button>
          <button type="button" class="btn primary" @click=${this.close}>${e(`close`)}</button>
        </div>
      </div>
    `}render(){let e=this.t,t={input:()=>this._renderInput(),asking:()=>this._renderAsking(),fallback:()=>this._renderFallback(),result:()=>this._renderResult()}[this._step]();return this.renderFrame(e(this._step===`fallback`?`fallback_title`:`pair_title`),t)}});var Pc=o`
  .take {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border: 1px solid var(--wi-divider);
    border-radius: 8px;
    background: var(--wi-card);
    overflow-wrap: anywhere;
  }

  .take .open-now,
  .take .serving-hint {
    padding-inline-start: 44px;
  }

  .take-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .take-actions .btn {
    flex: 1 1 auto;
  }
`;function Fc(e,t,n){e.dispatchEvent(new CustomEvent(`wi-open`,{bubbles:!0,composed:!0,detail:{type:t,wineId:n}}))}async function Ic(e,t){Uo(t,e.writable)&&await e.send(()=>e.store.adjust(t.id,-1,K(t)))&&e.close({changed:!0})}function Lc(e,t){let n=e.t,r=e.data?.wines?.find(e=>e.id===t);if(!r)return b`<p class="none">${n(`scan_wine_gone`)}</p>`;let i=r.location?` · ${r.location}`:``,a=on(r,e.store?.timeZone),o=Sa(n,r,e.data?.as_of_year,wa(e.hass));return b`
    <div class="take" data-id=${r.id}>
      ${e.renderWineLine(r,{meta:`${J(n,r)}${i} · ${n.count(`bottles`,r.quantity)}`})}
      ${a?b`<span class="open-now">${fn(n,a)}</span>`:C}
      ${o?b`<span class="hint serving-hint">${o}</span>`:C}
    </div>
    <div class="take-actions">
      <button
        type="button"
        class="btn primary take-one"
        data-autofocus
        ?disabled=${!Uo(r,e.writable)||!e.connected}
        @click=${()=>Ic(e,r)}
      >
        ${n(`scan_take_one`)}
      </button>
      <button
        type="button"
        class="btn open-bottle"
        ?disabled=${!e.writable}
        @click=${()=>Fc(e,`open`,r.id)}
      >
        ${n(`scan_open`)}
      </button>
      <button type="button" class="btn details" @click=${()=>Fc(e,`edit`,r.id)}>
        ${n(`scan_details`)}
      </button>
    </div>
  `}N(`wine-inventory-scan-dialog`,class extends X{static properties={settings:{attribute:!1},hass:{attribute:!1},file:{attribute:!1},_step:{state:!0},_attempt:{state:!0},_failure:{state:!0},_item:{state:!0},_entity:{state:!0},_wineId:{state:!0}};static styles=[...X.styles,Pc,o`
      .pick {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .pick .btn {
        flex: 1 1 auto;
      }

      .candidates {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .candidate {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        width: 100%;
        min-height: 44px;
        padding: 10px 12px;
        border: 1px solid var(--wi-divider);
        border-radius: 8px;
        background: var(--wi-card);
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
        overflow-wrap: anywhere;
      }

      .candidate:hover {
        border-color: color-mix(in srgb, var(--wi-primary) 50%, var(--wi-divider));
      }
    `];constructor(){super(),this.file=null,this._step=`pick`,this._attempt=`primary`,this._failure=null,this._item=null,this._entity=``,this._wineId=null,this._photo=null,this._request=0}connectedCallback(){if(super.connectedCallback(),this.file){let e=this.file;this.file=null,this._read(e)}}disconnectedCallback(){this._request+=1,this._dropPhoto(),super.disconnectedCallback()}_dropPhoto(){this._photo&&URL.revokeObjectURL(this._photo.url),this._photo=null}_entityName(e){let t=e===`fallback`?this.settings?.ai_fallback_entity:this.settings?.ai_entity;return t?Z(this.hass,t):``}_pick(e){this.renderRoot.querySelector(e?`#scan-camera`:`#scan-file`)?.click()}_chosen(e){let t=e.target,n=t.files?.[0];t.value=``,n&&this._read(n)}async _read(e){this._request+=1;let t=this._request;this._dropPhoto(),this._error=null,this._notice=``,this._step=`reading`;let n;try{n=await qo(e);let r=await Xo(n,0);if(t!==this._request||!this.isConnected){URL.revokeObjectURL(r.url);return}this._photo=r}catch(e){if(t!==this._request||!this.isConnected)return;this._step=`pick`,this._notice=this.t(e instanceof Ko?e.key:`photo_unreadable`);return}finally{n?.close?.()}await this._ask(`primary`,t)}async _ask(e,t=++this._request){if(!this._photo||!this.writable)return;this._attempt=e,this._step=`reading`,this._error=null;let n;try{n=await this.store.analyze(Ha({images:[this._photo]},e))}catch(n){if(t!==this._request||!this.isConnected)return;let r=W(n);if(Va(this.settings,{kind:`photo`,attempt:e,error:r})){this._failure=r,this._step=`fallback`,this.focusLater(`[data-autofocus]`);return}this._dropPhoto(),this._step=`pick`,this._error=r;return}if(t!==this._request||!this.isConnected)return;this._dropPhoto();let r=Array.isArray(n?.items)?n.items[0]:null;r?(this._item=r,this._entity=Z(this.hass,n.entity_id??``),this._wineId=null,this._step=`result`,this.focusLater(`[data-autofocus]`)):(this._step=`pick`,this._notice=this.t(`analyze_nothing_photo`))}_cancel(){this._request+=1,this._dropPhoto(),this._step=`pick`}_add(){this.dispatchEvent(new CustomEvent(`wi-open`,{bubbles:!0,composed:!0,detail:{type:`import`,payload:{items:[this._item],kind:`photo`,skipped:0,entity:this._entity}}}))}_search(){this.dispatchEvent(new CustomEvent(`wi-list-filter`,{bubbles:!0,composed:!0,detail:{query:Ho(this._item),scope:`all`}})),this.close()}_renderPick(){let e=this.t;return b`
      <div class="stack">
        <p>${e(`scan_intro`)}</p>
        <div class="pick">
          <button
            type="button"
            class="btn primary camera"
            data-autofocus
            ?disabled=${!this.writable}
            @click=${()=>this._pick(!0)}
          >
            ${L(I.camera)} ${e(`photo_take`)}
          </button>
          <button
            type="button"
            class="btn choose"
            ?disabled=${!this.writable}
            @click=${()=>this._pick(!1)}
          >
            ${e(`photo_choose`)}
          </button>
        </div>
        <p class="secondary">${e(`scan_send_note`,{entity:this._entityName(`primary`)})}</p>
        ${this.renderStatus()}
        <input
          id="scan-camera"
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          @change=${this._chosen}
        />
        <input
          id="scan-file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          hidden
          @change=${this._chosen}
        />
        <div class="actions sticky">
          <button type="button" class="btn" @click=${this.close}>${e(`cancel`)}</button>
        </div>
      </div>
    `}_renderReading(){let e=this.t;return b`
      <div class="stack">
        <div class="progress" role="status">
          <span class="spinner" aria-hidden="true"></span>
          <p>${e(`scan_reading`)}</p>
        </div>
        <div class="actions sticky">
          <button type="button" class="btn stop" @click=${this._cancel}>${e(`cancel`)}</button>
        </div>
      </div>
    `}_renderFallback(){let e=this.t;return b`
      <div class="stack">
        <p class="notice error" role="alert">${G(e,this._failure)}</p>
        <p>${e(`fallback_question_photo`,{entity:this._entityName(`fallback`)})}</p>
        <div class="actions sticky">
          <button type="button" class="btn" data-autofocus @click=${this._cancel}>
            ${e(`back`)}
          </button>
          <button
            type="button"
            class="btn primary use-fallback"
            ?disabled=${!this.writable}
            @click=${()=>this._ask(`fallback`)}
          >
            ${e(`fallback_confirm`)}
          </button>
        </div>
      </div>
    `}_renderList(e){let t=this.t;return b`
      <p>${t(`scan_several`)}</p>
      <ul class="candidates">
        ${e.map(({wine:e,sameVintage:n})=>{let r=[J(t,e)];return e.location&&r.push(e.location),r.push(t.count(`bottles`,e.quantity)),n||r.push(t(`scan_other_vintage`)),b`<li>
            <button
              type="button"
              class="candidate"
              data-id=${e.id}
              @click=${()=>{this._wineId=e.id,this.focusLater(`[data-autofocus]`)}}
            >
              ${this.renderWineLine(e,{meta:r.join(` · `)})}
            </button>
          </li>`})}
      </ul>
    `}_renderNone(){let e=this.t,t=Ho(this._item);return b`
      <p class="none">${e(`scan_not_in_stock`)}</p>
      ${t?b`<p class="secondary">${e(`scan_recognized`,{name:t})}</p>`:C}
      <div class="take-actions">
        <button
          type="button"
          class="btn primary add"
          data-autofocus
          ?disabled=${!this.writable}
          @click=${this._add}
        >
          ${e(`scan_add`)}
        </button>
        <button type="button" class="btn search" ?disabled=${!t} @click=${this._search}>
          ${e(`scan_search`)}
        </button>
      </div>
    `}_renderResult(){let e=this.t,t=Vo(this._item,this.data?.wines),n,r=C;return this._wineId?(n=Lc(this,this._wineId),t.kind===`list`&&(r=b`<button
          type="button"
          class="btn back"
          @click=${()=>{this._wineId=null}}
        >
          ${e(`back`)}
        </button>`)):n=t.kind===`wine`?Lc(this,t.wine.id):t.kind===`list`?this._renderList(t.candidates):this._renderNone(),b`
      <div class="stack">
        ${n} ${this.renderStatus()}
        <div class="actions sticky">
          ${r}
          <button type="button" class="btn again" @click=${this._cancel}>
            ${e(`scan_again`)}
          </button>
          <button type="button" class="btn" @click=${this.close}>${e(`close`)}</button>
        </div>
      </div>
    `}render(){let e=this.t,t={pick:()=>this._renderPick(),reading:()=>this._renderReading(),fallback:()=>this._renderFallback(),result:()=>this._renderResult()}[this._step]();return this.renderFrame(e(this._step===`fallback`?`fallback_title`:`scan_title`),t)}});var Rc=`\0all`,zc=864e5;function Bc(e,t){return t===`\0all`||ta(e,t)}function Vc(e,t){let n=Date.parse(e);return Number.isNaN(n)?null:Math.max(0,Math.floor((Number(t)-n)/zc))}function Hc(e,t,n){let r=e.filter(e=>e.quantity>0&&Bc(e,t)),i=r.reduce((e,t)=>e+t.quantity,0);if(r.length===0)return{place:t,wines:0,bottles:0,days:null,complete:!0,due:!1};let a=r.every(e=>e.counted_at),o=a?Math.max(...r.map(e=>Vc(e.counted_at,n)??1/0)):null;return{place:t,wines:r.length,bottles:i,days:o,complete:a,due:!a||o>180}}function Uc(e,t,n=`de-DE`){let r=ra(e,n);return e.some(e=>e.quantity>0&&!e.location)&&r.push(ea),r.push(Rc),r.map(n=>Hc(e,n,t))}function Wc(e,t,{showEmpty:n=!1,keep:r=new Set}={},i=`de-DE`){let a=new Intl.Collator(i,{sensitivity:`base`,numeric:!0});return e.filter(e=>Bc(e,t)&&(n||e.quantity>0||r.has(e.id))).sort((e,t)=>a.compare(e.name??``,t.name??``)||(e.vintage??0)-(t.vintage??0)||a.compare(e.producer??``,t.producer??``))}function Gc(e,t){return!t||!e||e.counted_at!==t.countedAt?null:t}function Kc(e,t=[]){let n=new Set([...t,...e.keys()]),r=0,i=0,a=0;for(let{expected:t,counted:n}of e.values())n!==t&&(r+=1,n<t?i+=t-n:a+=n-t);return{counted:e.size,total:n.size,corrected:r,minus:i,plus:a}}function qc(e){return(e?.summary?.bottles??0)>0}function Jc({wineType:e=null,tags:t=[],exclude:n=[]}={}){let r={count:3};return e&&(r.wine_type=e),t.length&&(r.tags=[...t]),n.length&&(r.exclude=n.slice(-50)),r}function Yc(e,t){let n=new Set((e??[]).filter(e=>e.quantity-(e.reserved??0)>0).map(e=>e.wine_type));return t.filter(e=>n.has(e))}function Xc(e,t){let n=q(t);return e.some(e=>q(e)===n)?e.filter(e=>q(e)!==n):[...e,t]}function Zc(e,t){let n=new Map((t??[]).map(e=>[e.id,e]));return(e??[]).map(e=>({...e,wine:n.get(e.wine_id)})).filter(e=>e.wine)}function Qc(e,t){return Zc(e,t)}function $c(e,t){return t<=0?e(`suggest_since_today`):t===1?e(`suggest_since_yesterday`):t<45?e.count(`suggest_since_days`,t):t<730?e.count(`suggest_since_months`,Math.round(t/30.44)):e.count(`suggest_since_years`,Math.round(t/365.25))}function el(e,t){switch(t?.code){case`past_window`:return e(`suggest_reason_past_window`,{year:t.drink_until});case`due_soon`:return e(`suggest_reason_due_soon`,{year:t.drink_until});case`ready`:return e(`suggest_reason_ready`,{year:t.drink_from});case`no_window`:return e(`suggest_reason_no_window`);case`last_drunk`:return e(`suggest_reason_last_drunk`,{since:$c(e,t.days)});case`never_drunk`:return e(`suggest_reason_never_drunk`);case`bottles`:return e.count(`suggest_reason_bottles`,t.count);default:return``}}function tl(e,t){return(t??[]).map(t=>el(e,t)).filter(Boolean).slice(0,2).join(` · `)}function nl(){return{place:null,showEmpty:!1,startIds:[],counts:new Map,results:new Map,changed:new Map,finished:!1}}var rl=1e3;N(`wine-inventory-stocktake-dialog`,class extends X{static properties={session:{attribute:!1},_tick:{state:!0}};static styles=[...X.styles,o`
      .places,
      .rows {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .place {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        width: 100%;
        padding: 10px 12px;
        border: 1px solid var(--wi-divider);
        border-radius: 8px;
        background: var(--wi-card);
        color: inherit;
        font: inherit;
        text-align: start;
        cursor: pointer;
      }

      .place .name {
        font-weight: 500;
      }

      .place .meta,
      .row .meta {
        color: var(--wi-text-2);
        font-size: 0.875rem;
      }

      .place.due .age {
        color: var(--wi-warning, #b26a00);
        font-weight: 500;
      }

      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        padding: 8px 0;
        border-bottom: 1px solid var(--wi-divider);
      }

      .row .about {
        flex: 1 1 12rem;
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .row .name {
        background: none;
        border: 0;
        padding: 0;
        color: inherit;
        font: inherit;
        font-weight: 500;
        text-align: start;
        cursor: pointer;
      }

      .count {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .count .btn {
        width: 44px;
        height: 44px;
        padding: 0;
      }

      .count .step {
        font-size: 1.4rem;
        line-height: 1;
      }

      .show-empty {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        min-height: 44px;
        cursor: pointer;
      }

      .show-empty input {
        flex: none;
        width: 22px;
        min-height: 22px;
        height: 22px;
        margin: 0;
        padding: 0;
        accent-color: var(--wi-primary);
      }

      .row .name,
      .row .meta {
        display: block;
      }

      .count .value {
        min-width: 2.5rem;
        text-align: center;
        font-variant-numeric: tabular-nums;
      }

      .row .done {
        color: var(--wi-success, #2e7d32);
        font-weight: 500;
      }

      .row .changed {
        flex-basis: 100%;
        color: var(--wi-error, #b00020);
        font-size: 0.875rem;
      }

      .toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .summary {
        margin: 0;
        font-size: 1.05rem;
      }
    `];constructor(){super(),this.session=null,this._tick=0}willUpdate(){this.session??=nl()}firstUpdated(){this.focusLater(`[data-autofocus]`)}get _wines(){return this.data?.wines??[]}_touch(){this._tick+=1}_placeName(e){return e===`\0all`?this.t(`stocktake_all`):e===`\0none`?this.t(`location_none`):e}_choose(e){let t=this.session;Object.assign(t,nl(),{place:e}),t.startIds=Wc(this._wines,e,{},this.t.lang).map(e=>e.id),this._touch(),this.focusLater(`.row .name`)}_back(){Object.assign(this.session,nl()),this._touch(),this.focusLater(`[data-autofocus]`)}_value(e){return this.session.counts.get(e.id)??e.quantity}_step(e,t){let n=Math.min(rl,Math.max(0,this._value(e)+t));this.session.counts.set(e.id,n),this._touch()}async _confirm(e){let t=this.session,n=this._value(e),r=e.quantity,i=null;if(await this.send(async()=>{i=await this.store.count(e.id,n,r)},n=>n.key===`count_changed`&&(t.changed.set(e.id,Number(n.placeholders?.quantity)),t.counts.delete(e.id),this._touch(),!0)),!i)return;let a=t.results.get(e.id);t.results.set(e.id,{expected:a&&Gc(e,a)?a.expected:r,counted:i.quantity,countedAt:i.counted_at}),t.changed.delete(e.id),t.counts.delete(e.id),this._touch()}_openOther(e,t,n={}){this.dispatchEvent(new CustomEvent(`wi-open`,{bubbles:!0,composed:!0,detail:{type:e,wineId:t,payload:{...n,returnTo:{type:`stocktake`,wineId:null,payload:{session:this.session}}}}}))}render(){let e=this.t,t=this.session??nl(),n;return n=t.finished?this._renderSummary():t.place===null?this._renderPlaces():this._renderCount(),this.renderFrame(e(`stocktake_title`),b`${this.renderStatus()}${n}`)}_renderPlaces(){let e=this.t,t=Uc(this._wines,Date.now(),e.lang);return b`
      <p class="hint">${e(`stocktake_intro`)}</p>
      <ul class="places">
        ${t.map((t,n)=>b`<li>
            <button
              type="button"
              class="place ${t.due?`due`:``}"
              ?data-autofocus=${n===0}
              @click=${()=>this._choose(t.place)}
            >
              <span class="name">${this._placeName(t.place)}</span>
              <span class="meta">
                ${t.wines===0?e(`stocktake_nothing`):b`${e.count(`stocktake_wines`,t.wines)} ·
                      ${e.count(`bottles`,t.bottles)} ·
                      <span class="age">${this._ageText(t)}</span>`}
              </span>
            </button>
          </li>`)}
      </ul>
      <div class="actions sticky">
        <button type="button" class="btn" @click=${this.close}>${e(`close`)}</button>
      </div>
    `}_ageText(e){let t=this.t;return e.complete?t(`stocktake_counted`,{since:$c(t,e.days)}):t(`stocktake_not_counted`)}_renderCount(){let e=this.t,t=this.session,n=new Set([...t.startIds,...t.results.keys()]),r=Wc(this._wines,t.place,{showEmpty:t.showEmpty,keep:n},e.lang);return b`
      <div class="toolbar">
        <strong>${this._placeName(t.place)}</strong>
        <label class="show-empty">
          <input
            type="checkbox"
            .checked=${t.showEmpty}
            @change=${e=>{t.showEmpty=e.target.checked,this._touch()}}
          />
          ${e(`stocktake_show_empty`)}
        </label>
      </div>
      ${r.length===0?b`<p class="none">${e(`stocktake_empty_place`)}</p>`:b`<ul class="rows">
            ${r.map(e=>this._renderRow(e))}
          </ul>`}
      <div class="actions sticky">
        <button type="button" class="btn start" @click=${this._back}>${e(`back`)}</button>
        <button
          type="button"
          class="btn add-wine"
          ?disabled=${!this.canWrite}
          @click=${()=>this._openOther(`add`,null,{location:[`\0all`,`\0none`].includes(t.place)?null:t.place})}
        >
          ${e(`stocktake_add`)}
        </button>
        <button
          type="button"
          class="btn primary finish"
          @click=${()=>{t.finished=!0,this._touch(),this.focusLater(`[data-autofocus]`)}}
        >
          ${e(`stocktake_finish`)}
        </button>
      </div>
    `}_renderRow(e){let t=this.t,n=this.session,r=K(e),i=Gc(e,n.results.get(e.id)),a=n.changed.get(e.id),o=this._value(e),s=n.place===`\0all`&&e.location?` · ${e.location}`:``;return b`<li class="row" data-id=${e.id}>
      <span class="about">
        <button
          type="button"
          class="name"
          title=${t(`scan_details`)}
          @click=${()=>this._openOther(`edit`,e.id)}
        >
          ${e.name}
        </button>
        <span class="meta">${J(t,e)}${s} · ${t.count(`bottles`,e.quantity)}</span>
      </span>
      ${i?b`<span class="done"
            >${i.expected===i.counted?`${i.counted} ✓`:`${i.expected} → ${i.counted} ✓`}</span
          >`:C}
      <span class="count">
        <button
          type="button"
          class="btn step minus"
          aria-label=${t(`quantity_decrease`,{wine:r})}
          ?disabled=${!this.canWrite||o<=0}
          @click=${()=>this._step(e,-1)}
        >
          −
        </button>
        <span class="value" aria-live="polite">${o}</span>
        <button
          type="button"
          class="btn step plus"
          aria-label=${t(`quantity_increase`,{wine:r})}
          ?disabled=${!this.canWrite||o>=rl}
          @click=${()=>this._step(e,1)}
        >
          +
        </button>
        <button
          type="button"
          class="btn primary confirm"
          aria-label=${t(`stocktake_confirm`,{wine:r})}
          ?disabled=${!this.canWrite}
          @click=${()=>this._confirm(e)}
        >
          ✓
        </button>
      </span>
      ${Number.isInteger(a)?b`<span class="changed" role="status">${t(`stocktake_changed`,{quantity:a})}</span>`:C}
    </li>`}_renderSummary(){let e=this.t,t=this.session,n=Kc(t.results,t.startIds);return b`
      <p class="summary" role="status">
        ${e(`stocktake_summary`,{counted:n.counted,total:n.total})}
        ${n.corrected>0?b` · ${e(`stocktake_corrected`,{corrected:n.corrected,minus:n.minus,plus:n.plus})}`:C}
      </p>
      <div class="actions sticky">
        <button type="button" class="btn start" @click=${this._back}>${e(`stocktake_other_place`)}</button>
        <button type="button" class="btn primary" data-autofocus @click=${this.close}>${e(`close`)}</button>
      </div>
    `}}),N(`wine-inventory-suggest-dialog`,class extends X{static properties={hass:{attribute:!1},_wineType:{state:!0},_tags:{state:!0},_shown:{state:!0},_answer:{state:!0},_loading:{state:!0}};static styles=[...X.styles,o`
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .chip {
        min-height: 44px;
        padding: 0 14px;
        border: 1px solid var(--wi-divider);
        border-radius: 22px;
        background: var(--wi-card);
        color: inherit;
        font: inherit;
        font-weight: 500;
        cursor: pointer;
      }

      .chip[aria-pressed="true"] {
        border-color: var(--wi-primary);
        box-shadow: inset 0 0 0 1px var(--wi-primary);
        background: color-mix(in srgb, var(--wi-primary) 12%, var(--wi-card));
      }

      .suggestions {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .suggestion {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 6px;
        width: 100%;
        min-height: 44px;
        padding: 10px 12px;
        border: 1px solid var(--wi-divider);
        border-radius: 8px;
        background: var(--wi-card);
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
        overflow-wrap: anywhere;
      }

      .suggestion:hover {
        border-color: color-mix(in srgb, var(--wi-primary) 50%, var(--wi-divider));
      }

      /* Aligned with the text next to the bottle symbol. */
      .suggestion .reasons,
      .suggestion .serving-hint {
        padding-inline-start: 44px;
      }

      .still-open {
        margin: 0;
        padding: 0;
        list-style: none;
      }
    `];constructor(){super(),this._wineType=null,this._tags=[],this._shown=[],this._answer=null,this._loading=!1,this._request=0}connectedCallback(){super.connectedCallback(),this._ask()}disconnectedCallback(){this._request+=1,super.disconnectedCallback()}async _ask({exclude:e=[]}={}){this._request+=1;let t=this._request;this._loading=!0,this._error=null;try{let n=await this.store.suggest(Jc({wineType:this._wineType,tags:this._tags,exclude:e}));if(t!==this._request||!this.isConnected)return;this._answer={open:Array.isArray(n?.open)?n.open:[],suggestions:Array.isArray(n?.suggestions)?n.suggestions:[],excluded:e.length>0},this._shown=[...e,...this._answer.suggestions.map(e=>e.wine_id)]}catch(e){if(t!==this._request||!this.isConnected)return;this._error=W(e)}finally{t===this._request&&(this._loading=!1)}}_chooseType(e){this._wineType=this._wineType===e?null:e,this._ask()}_chooseTag(e){this._tags=Xc(this._tags,e),this._ask()}_openWine(e){this.dispatchEvent(new CustomEvent(`wi-open`,{bubbles:!0,composed:!0,detail:{type:`take`,wineId:e}}))}_renderChips(){let e=this.t,t=this.data?.wines??[],n=Yc(t,Zi),r=ci(t,e.lang===`de`?`de-DE`:`en-GB`);if(n.length<2&&!r.length)return C;let i=new Set(this._tags.map(q));return b`
      <div class="chips" role="group" aria-label=${e(`suggest_narrow`)}>
        ${n.length>1?n.map(t=>b`<button
                type="button"
                class="chip type"
                aria-pressed=${this._wineType===t?`true`:`false`}
                @click=${()=>this._chooseType(t)}
              >
                ${e(`type_${t}`)}
              </button>`):C}
        ${r.map(({tag:e})=>b`<button
            type="button"
            class="chip tag"
            aria-pressed=${i.has(q(e))?`true`:`false`}
            @click=${()=>this._chooseTag(e)}
          >
            ${e}
          </button>`)}
      </div>
    `}_renderOpen(e){let t=this.t;if(!e.length)return C;let n=this.store?.timeZone;return b`
      <ul class="still-open">
        ${e.map(({wine:e,opened_at:r})=>b`<li class="notice open-first">
            ${t(`suggest_still_open`,{wine:e.name,days:un(t,tn(r,n))})}
          </li>`)}
      </ul>
    `}_renderSuggestion({wine:e,reasons:t}){let n=this.t,r=Sa(n,e,this.data?.as_of_year,wa(this.hass)),i=e.location?` · ${e.location}`:``;return b`<li>
      <button
        type="button"
        class="suggestion"
        data-id=${e.id}
        @click=${()=>this._openWine(e.id)}
      >
        ${this.renderWineLine(e,{meta:`${J(n,e)}${i} · ${n.count(`bottles`,e.quantity)}`})}
        <span class="reasons">${tl(n,t)}</span>
        ${r?b`<span class="hint serving-hint">${r}</span>`:C}
      </button>
    </li>`}_renderBody(){let e=this.t;if(!this._answer)return this._loading?b`<div class="progress" role="status">
            <span class="spinner" aria-hidden="true"></span>
            <p>${e(`suggest_loading`)}</p>
          </div>`:C;let t=this.data?.wines,n=Qc(this._answer.open,t),r=Zc(this._answer.suggestions,t),i=C;return r.length||(i=b`<p class="none">
        ${e(this._answer.excluded?`suggest_all_shown`:`suggest_none`)}
      </p>`),b`
      ${this._renderOpen(n)}
      ${r.length?b`<ul class="suggestions">
              ${r.map(e=>this._renderSuggestion(e))}
            </ul>
            <p class="hint">${e(`suggest_open_hint`)}</p>`:i}
    `}render(){let e=this.t,t=!!this._answer?.suggestions.length,n=!t&&this._answer?.excluded,r=b`
      <div class="stack" aria-busy=${this._loading?`true`:`false`}>
        ${this._renderChips()} ${this._renderBody()} ${this.renderStatus()}
        <div class="actions sticky">
          ${t||n?b`<button
                type="button"
                class="btn others"
                ?disabled=${this._loading||!this.connected}
                @click=${()=>this._ask(n?{}:{exclude:this._shown})}
              >
                ${e(n?`suggest_start_again`:`suggest_others`)}
              </button>`:C}
          <button type="button" class="btn primary" data-autofocus @click=${this.close}>
            ${e(`close`)}
          </button>
        </div>
      </div>
    `;return this.renderFrame(e(`suggest_title`),r)}}),N(`wine-inventory-take-dialog`,class extends X{static properties={wineId:{attribute:!1},hass:{attribute:!1}};static styles=[...X.styles,Pc];firstUpdated(){this.focusLater(`[data-autofocus]`)}render(){let e=this.t;return this.renderFrame(e(`take_title`),b`<div class="stack">
        ${Lc(this,this.wineId)} ${this.renderStatus()}
        <div class="actions sticky">
          <button type="button" class="btn" @click=${this.close}>${e(`close`)}</button>
        </div>
      </div>`)}}),N(`wine-inventory-quantity-dialog`,class extends X{static properties={wineId:{attribute:!1},_count:{state:!0},_target:{state:!0},_countError:{state:!0},_targetError:{state:!0},_reason:{state:!0},_note:{state:!0},_noteError:{state:!0},_origin:{state:!0},_originErrors:{state:!0},_originOpen:{state:!0}};static styles=[...X.styles,As,Ki,o`
      form.multi,
      form.set {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
    `];constructor(){super(),this._count=`1`,this._target=``,this._countError=``,this._targetError=``,this._reason=et,this._note=``,this._noteError=``,this._origin=null,this._originErrors={},this._originOpen=!1,this._revision=null}connectedCallback(){super.connectedCallback(),Yi(this)}willUpdate(){this._revision===null&&this.data&&(this._revision=this.data.revision),this._origin??=Tt(M(this.store?.timeZone))}get _wine(){return this.data?.wines.find(e=>e.id===this.wineId)}async _book(e){let t=this._wine;if(!this.canWrite||!t)return;let n=k(this._count,1,1e3),r=``;if(n===null?r=`error_quantity_multi`:e<0&&n>t.quantity?r=`error_quantity_remove`:e>0&&t.quantity+n>1e3&&(r=`error_quantity_max`),this._countError=r,r){this.focusLater(`#count`);return}let i;if(e>0){let{origin:e,errors:t}=Ot(this._origin,{timeZone:this.store?.timeZone});this._originErrors=t;let n=Xi(`count-origin`,t);if(n){this._originOpen=!0,this.focusLater(n);return}i={origin:e}}if(e<0){let{note:e,error:t}=nt(this._note);if(this._noteError=t??``,t){this.focusLater(`#count-reason-note`);return}i={reason:this._reason,note:e}}await this.send(()=>this.store.adjust(t.id,e*n,K(t),i))&&this.close()}async _setQuantity(e){e.preventDefault();let t=this._wine;if(!this.canWrite||!t)return;let n=k(this._target,0,1e3);this._targetError=n===null?`error_quantity_set`:``,n===null?this.focusLater(`#target`):await this.send(()=>this.store.setQuantity(this._revision,t.id,n,K(t)),e=>e.code===`conflict`&&(this._revision=this.store.data.revision,this._notice=this.t(`conflict_notice`),!0))&&this.close()}_renderCount(e,t,n,r,i,a=``){return b`
      <div class="field">
        <label for=${e}>${t}</label>
        <input
          id=${e}
          type="text"
          inputmode="numeric"
          autocomplete="off"
          placeholder=${a}
          aria-invalid=${r?`true`:`false`}
          aria-describedby=${r?`${e}-error`:C}
          .value=${n}
          @input=${e=>i(e.target.value)}
        />
        ${r?b`<span class="field-error" id="${e}-error">${this.t(r)}</span>`:C}
      </div>
    `}render(){let e=this.t,t=this._wine;return t?this.renderFrame(e(`quantity_title`),b`
        <div class="stack">
          ${this.renderWineLine(t,{extra:b`<span class="stock"
              >${e(`stock_line`,{bottles:e.count(`bottles`,t.quantity)})}</span
            >`})}
          ${this.renderStatus()}
          <form
            class="multi"
            novalidate
            @submit=${e=>{e.preventDefault(),this._book(1)}}
          >
            <h3 class="section-title">${e(`multi_title`)}</h3>
            ${this._renderCount(`count`,e(`multi_count`),this._count,this._countError,e=>{this._count=e,this._countError=``})}
            ${js(this,{id:`count-reason`,legend:e(`reason_when_removing`),reason:this._reason,note:this._note,noteError:this._noteError,disabled:this._busy,onReason:e=>{this._reason=e},onNote:e=>{this._note=e,this._noteError=``}})}
            <details
              class="origin-details"
              ?open=${this._originOpen}
              @toggle=${e=>this._originOpen=e.target.open}
            >
              <summary>${e(`origin_section_quantity`)}</summary>
              <div class="stack">
                ${Ji(this,{id:`count-origin`,form:this._origin,errors:this._originErrors,disabled:this._busy,priceHint:this._wine?qi(e,this._origin.type,this._wine.value_cents):``,timeZone:this.store?.timeZone,onChange:(e,t)=>{this._origin=Et(this._origin,e,t);let{[e]:n,...r}=this._originErrors;this._originErrors=r}})}
              </div>
            </details>
            <div class="columns">
              <!-- First in order, so that Enter adds; shown on the right. -->
              <button
                type="submit"
                class="btn primary add-bottles"
                style="order: 2"
                ?disabled=${!this.canWrite}
              >
                ${L(I.plus)} ${e(`multi_add`)}
              </button>
              <button
                type="button"
                class="btn remove-bottles"
                style="order: 1"
                ?disabled=${!this.canWrite||t.quantity===0}
                @click=${()=>this._book(-1)}
              >
                ${L(I.minus)} ${e(`multi_remove`)}
              </button>
            </div>
          </form>
          <form class="set" novalidate @submit=${this._setQuantity}>
            <h3 class="section-title">${e(`set_title`)}</h3>
            ${this._renderCount(`target`,e(`set_label`),this._target,this._targetError,e=>{this._target=e,this._targetError=``},String(t.quantity))}
            <button type="submit" class="btn" ?disabled=${!this.canWrite}>
              ${e(`set_submit`)}
            </button>
          </form>
        </div>
      `):this.renderFrame(e(`quantity_title`),b`<p class="notice error" role="alert">${e(`wine_gone`)}</p>`)}}),N(`wine-inventory-review-view`,class extends w{static properties={store:{attribute:!1},t:{attribute:!1},data:{attribute:!1},connected:{type:Boolean},active:{type:Boolean},dark:{type:Boolean,reflect:!0},period:{attribute:!1},_stats:{state:!0},_years:{state:!0},_loading:{state:!0},_error:{state:!0}};static styles=[Ta,Ea,z,Ks,cc];constructor(){super(),this.active=!1,this.dark=!1,this.period=`12m`,this._stats=null,this._years=[],this._loading=!1,this._error=null,this._loadedFor=null,this._request=0}disconnectedCallback(){this._request+=1,this._loading=!1,super.disconnectedCallback()}get _zone(){return this.store?.timeZone}_key(){return`${this.data?.revision}|${this.period}|${M(this._zone)}`}updated(e){this.active&&this.connected&&this.store&&this.data&&!this._loading&&(this._error&&e.has(`connected`)&&(this._loadedFor=null),this._error&&this._loadedFor===this._key()||this._loadedFor!==this._key()&&this._load())}async _load(){this._request+=1;let e=this._request;this._loadedFor=this._key(),this._loading=!0,this._error=null;try{let[t,n]=await Promise.all([this.store.historyYears().catch(()=>this._years),this.store.historyStats($s(this.period,this._zone))]);if(e!==this._request)return;this._years=t,this._stats=n}catch(t){e===this._request&&(this._error=W(t))}finally{e===this._request&&(this._loading=!1)}}_setPeriod(e){let t=Xs(e,_t(this._zone));t!==null&&t!==this.period&&this.dispatchEvent(new CustomEvent(`wi-period`,{detail:{view:`review`,period:t},bubbles:!0,composed:!0}))}_renderChart(e){let t=this.t;return Array.isArray(e.months)?this.period===`all`?mc(t,Ds({year:null,months:e.months,years:this._years}),{title:t(`history_chart_years`),perYear:!0}):mc(t,Os(Qs(this.period,this._zone),e.months),{title:t(`review_chart_months`)}):C}_renderBody(e){return b`${this._renderConsumption(e)}
    ${e.additions?_c(this.t,e.additions):C}`}_renderConsumption(e){let t=this.t;return e.totals?.bottles>0?b`
      ${uc(t,e.totals,Ni(t,e.average_value_cents))}
      ${this._renderChart(e)}
      <div class="cards">
        ${hc(t,{id:`review-types`,title:t(`stats_by_type`),items:e.by_type.map(e=>({key:e.wine_type,bottles:e.bottles})),attribute:`type`,label:e=>t(`type_${e}`)})}
        ${$(t,{id:`review-regions`,title:t(`stats_top_regions`),items:e.top_regions})}
        ${$(t,{id:`review-grapes`,title:t(`stats_top_grapes`),items:e.top_grapes})}
        ${$(t,{id:`review-producers`,title:t(`stats_top_producers`),items:e.top_producers})}
        ${gc(t,e.best_rated)} ${vc(t,e)}
      </div>
    `:b`<p class="empty-period">${t(`review_empty`)}</p>`}render(){let e=this.t;if(!e)return C;let t=this._stats;return b`
      <div class="period-row">
        ${lc(e,{id:`review-period`,period:this.period,years:this._years,current:_t(this._zone),onChange:e=>this._setPeriod(e)})}
      </div>
      ${this._error?b`<div class="notice error banner" role="alert">
            <span>${e(`review_load_failed`)} ${G(e,this._error)}</span>
            <button
              type="button"
              class="btn"
              ?disabled=${!this.connected}
              @click=${()=>this._load()}
            >
              ${e(`retry`)}
            </button>
          </div>`:C}
      <div class="review" aria-busy=${this._loading?`true`:`false`}>
        ${t?this._renderBody(t):this._error?C:b`<p class="empty secondary">${e(`stats_loading`)}</p>`}
      </div>
    `}});var il=o`
  .climate {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .climate > h2 {
    margin: 4px 2px 0;
    font-size: 0.9375rem;
    font-weight: 500;
  }

  .climate-tiles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .climate-tile.alert {
    border-color: color-mix(in srgb, var(--wi-error) 45%, transparent);
    background: color-mix(in srgb, var(--wi-error) 8%, var(--wi-card));
  }

  .climate-tile .number {
    font-size: 1.625rem;
  }

  .climate-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-top: 4px;
    padding: 1px 8px;
    border-radius: 999px;
    font-size: 0.75rem;
    background: color-mix(in srgb, var(--wi-text-2) 14%, var(--wi-card));
    color: var(--wi-text-2);
  }

  .climate-chip.ok {
    background: color-mix(in srgb, var(--wi-success) 16%, var(--wi-card));
    color: color-mix(in srgb, var(--wi-success) 70%, var(--wi-text));
  }

  .climate-chip.out {
    border: 1px solid color-mix(in srgb, var(--wi-error) 45%, transparent);
    background: color-mix(in srgb, var(--wi-error) 10%, var(--wi-card));
    color: color-mix(in srgb, var(--wi-error) 80%, var(--wi-text));
  }

  .climate-note {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    margin: 0;
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 0.8125rem;
    line-height: 1.4;
    background: color-mix(in srgb, var(--wi-text-2) 10%, var(--wi-card));
    color: var(--wi-text-2);
  }

  .climate-note.alert {
    background: color-mix(in srgb, var(--wi-error) 10%, var(--wi-card));
    color: color-mix(in srgb, var(--wi-error) 80%, var(--wi-text));
  }

  .climate-chart {
    gap: 6px;
  }

  .climate-chart .top {
    display: flex;
    align-items: center;
    gap: 8px;
    justify-content: space-between;
  }

  .climate-chart .title {
    font-size: 0.8125rem;
    color: var(--wi-text-2);
  }

  .climate-range {
    display: inline-flex;
    padding: 3px;
    border: 1px solid var(--wi-divider);
    border-radius: 999px;
    background: var(--wi-card);
  }

  .climate-range button {
    min-height: 32px;
    padding: 0 12px;
    border: 0;
    border-radius: 999px;
    background: none;
    font-size: 0.78rem;
    color: var(--wi-text-2);
  }

  .climate-range button[aria-pressed="true"] {
    background: color-mix(in srgb, var(--wi-primary) 16%, var(--wi-card));
    color: color-mix(in srgb, var(--wi-primary) 75%, var(--wi-text));
  }

  .climate-svg {
    display: block;
    width: 100%;
    height: auto;
  }

  .climate-svg .band {
    fill: color-mix(in srgb, var(--wi-success) 18%, transparent);
  }

  .climate-svg .band-line {
    stroke: color-mix(in srgb, var(--wi-success) 60%, transparent);
    stroke-dasharray: 3 3;
  }

  .climate-svg .series {
    fill: none;
    stroke: var(--wi-primary);
    stroke-width: 1.8;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  .climate-svg .spread {
    fill: color-mix(in srgb, var(--wi-primary) 35%, transparent);
  }

  .climate-svg.alert .series {
    stroke: var(--wi-error);
  }

  .climate-svg.alert .spread {
    fill: color-mix(in srgb, var(--wi-error) 35%, transparent);
  }

  .climate-svg text {
    font-size: 10px;
    fill: var(--wi-text-2);
  }

  .climate-empty {
    margin: 0;
    padding: 24px 0;
    text-align: center;
    font-size: 0.875rem;
    color: var(--wi-text-2);
  }

  .climate-extremes {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 2px 8px;
    font-size: 0.75rem;
    color: var(--wi-text-2);
  }

  .climate-switch {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 56px;
    padding: 8px 12px;
    border: 1px solid var(--wi-divider);
    border-radius: var(--wi-radius);
    background: var(--wi-card);
    text-align: left;
  }

  .climate-switch .label {
    flex: 1;
    min-width: 0;
  }

  .climate-switch .sub {
    display: block;
    font-size: 0.75rem;
    color: var(--wi-text-2);
  }

  .climate-switch .track {
    position: relative;
    flex: none;
    width: 40px;
    height: 22px;
    border-radius: 11px;
    background: color-mix(in srgb, var(--wi-text-2) 40%, var(--wi-card));
    transition: background 0.15s;
  }

  .climate-switch .track::after {
    content: "";
    position: absolute;
    top: 3px;
    left: 3px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--wi-card);
    transition: transform 0.15s;
  }

  .climate-switch[aria-checked="true"] .track {
    background: var(--wi-primary);
  }

  .climate-switch[aria-checked="true"] .track::after {
    transform: translateX(18px);
  }

  .climate-hint {
    margin: 0;
    font-size: 0.75rem;
    color: var(--wi-text-2);
  }

  /* Stock view: a thin line above the tiles while the problem is on. */
  .climate-banner {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 40px;
    padding: 8px 12px;
    border: 1px solid color-mix(in srgb, var(--wi-error) 45%, transparent);
    border-radius: 10px;
    background: color-mix(in srgb, var(--wi-error) 10%, var(--wi-card));
    color: color-mix(in srgb, var(--wi-error) 80%, var(--wi-text));
    font-size: 0.84rem;
    text-align: left;
  }

  .climate-banner .text {
    flex: 1;
    min-width: 0;
  }
`,al=[`too_early`,`ready`,`due_soon`,`past_window`,`unknown`];function ol(e,t){let n=new Map;for(let[t,r]of e){let e=String(t??``).trim();if(!e||r<=0)continue;let i=P(e);n.has(i)||n.set(i,{bottles:0,spellings:new Map});let a=n.get(i);a.bottles+=r,a.spellings.set(e,(a.spellings.get(e)??0)+r)}let r=new Intl.Collator(t,{sensitivity:`base`,numeric:!0});return[...n.values()].map(e=>{let[t]=[...e.spellings].sort((e,t)=>t[1]-e[1]||r.compare(e[0],t[0]))[0];return{name:t,bottles:e.bottles}}).sort((e,t)=>t.bottles-e.bottles||r.compare(e.name,t.name))}function sl(e){return String(e??``).split(`,`)[0].trim()}function cl(e){return Math.floor(e/10)*10}function ll(e,t=`en-GB`){let n=(Array.isArray(e)?e:[]).filter(e=>Number.isInteger(e?.quantity)&&e.quantity>0),r={bottles:0,reserved:0,wines:n.length,value_cents:0,unvalued:0,maturity:[],by_type:[],countries:[],regions:[],has_countries:!1,vintages:[],places:[],reservations:[]},i=new Map(al.map(e=>[e,0])),a=new Map,o=new Map,s=0,c=0,l=[];for(let e of n){let t=e.quantity;r.bottles+=t,r.reserved+=Q(e),Number.isInteger(e.value_cents)?r.value_cents+=t*e.value_cents:r.unvalued+=t;let n=i.has(e.status)?e.status:`unknown`;i.set(n,i.get(n)+t);let u=Zi.includes(e.wine_type)?e.wine_type:`unknown`;if(a.set(u,(a.get(u)??0)+t),Number.isInteger(e.vintage)){let n=cl(e.vintage);o.set(n,(o.get(n)??0)+t)}else e.vintage_kind===`non_vintage`?s+=t:c+=t;l.push([e.location,t]),Q(e)>0&&r.reservations.push({wine_id:e.id,name:e.name,vintage:e.vintage??null,wine_type:e.wine_type,reserved:Q(e),quantity:e.quantity,note:e.reserved_note??null})}r.maturity=al.filter(e=>i.get(e)>0).map(e=>({status:e,bottles:i.get(e)})),r.by_type=[...a].sort((e,t)=>t[1]-e[1]||Zi.indexOf(e[0])-Zi.indexOf(t[0])).map(([e,t])=>({wine_type:e,bottles:t})),r.regions=ol(n.map(e=>[e.region,e.quantity]),t).slice(0,5),r.has_countries=n.some(e=>String(e.region??``).includes(`,`)),r.countries=ol(n.map(e=>[sl(e.region),e.quantity]),t).slice(0,5),r.vintages=[...o].sort((e,t)=>e[0]-t[0]).map(([e,t])=>({kind:`decade`,decade:e,bottles:t})),s>0&&r.vintages.push({kind:`non_vintage`,bottles:s}),c>0&&r.vintages.push({kind:`unknown`,bottles:c});let u=ol(l,t),d=l.filter(([e])=>!String(e??``).trim()).reduce((e,[,t])=>e+t,0);r.places=[...u],d>0&&r.places.push({name:null,bottles:d}),r.places.length<2&&(r.places=[]);let f=new Intl.Collator(t,{sensitivity:`base`,numeric:!0});return r.reservations.sort((e,t)=>t.reserved-e.reserved||f.compare(e.name,t.name)),r}N(`wine-inventory-stats-view`,class extends w{static properties={store:{attribute:!1},t:{attribute:!1},data:{attribute:!1},connected:{type:Boolean},active:{type:Boolean},dark:{type:Boolean,reflect:!0},hass:{attribute:!1},climate:{attribute:!1},_runway:{state:!0},_range:{state:!0},_history:{state:!0},_warningPending:{state:!0}};static styles=[Ta,Ea,z,Ks,cc,il];constructor(){super(),this.active=!1,this.dark=!1,this._range=_r(globalThis.localStorage),this._history=null,this._historyKey=null,this._historyRequest=0,this._historyFailed=!1,this._warningPending=null,this._runway=null,this._runwayFor=null,this._runwayFailed=!1,this._request=0}disconnectedCallback(){this._request+=1,this._historyRequest+=1,super.disconnectedCallback()}updated(e){if(this._updateHistory(e),!this.active||!this.connected||!this.store||!this.data)return;this._runwayFailed&&e.has(`connected`)&&(this._runwayFor=null);let t=`${this.data.revision}|${M(this.store.timeZone)}`;t!==this._runwayFor&&this._loadRunway(t)}async _loadRunway(e){this._runwayFor=e,this._request+=1;let t=this._request;try{let e=await this.store.historyStats({});t===this._request&&(this._runway=e.runway,this._runwayFailed=!1)}catch{t===this._request&&(this._runway=null,this._runwayFailed=!0)}}_updateHistory(e){if(e.has(`active`)&&!this.active&&(this._historyKey=null),!this.active||!this.connected||!this.store||!qn(this.climate))return;this._historyFailed&&e.has(`connected`)&&(this._historyKey=null);let t=`${this._range}|${this.climate.temperature_entity}|${this.climate.humidity_entity}`;t!==this._historyKey&&this._loadHistory(t)}async _loadHistory(e){this._historyKey=e,this._historyRequest+=1;let t=this._historyRequest,n=this._range,r=this.climate,i=Date.now();this._history=null;let a=er(this.hass,r);try{let e=[r.temperature_entity,r.humidity_entity].filter(Boolean),o=await this.store.climateHistory(e,i-zn[n]);if(t!==this._historyRequest)return;let s=a.tiles.temperature,c=e=>Jn(e,s.sensorUnit,s.unit),l=(e,t)=>Cr(yr(o,e,t),n,i);this._history={range:n,nowMs:i,temperature:l(r.temperature_entity,c),humidity:r.humidity_entity?l(r.humidity_entity):null},this._historyFailed=!1}catch{if(t!==this._historyRequest)return;this._history={failed:!0},this._historyFailed=!0}}_setRange(e){e!==this._range&&Bn.includes(e)&&(this._range=e,vr(globalThis.localStorage,e))}async _toggleWarning(e){if(this._warningPending===null){this._warningPending=e;try{await this.store.setClimateWarning(e)}catch(e){this.store.showError(e)}finally{this._warningPending=null}}}_renderClimateTile(e,t,n){let r=this.t,i=r(`climate_status_${e.status}`),a={in_range:`✓`,too_warm:`▲`,too_humid:`▲`,too_cold:`▼`,too_dry:`▼`,no_data:`?`},o=e.status===`in_range`?`ok`:e.status===`no_data`?``:`out`;return b`<div class="tile climate-tile ${nr(e,t.problem)?`alert`:``}">
      <span class="term">${r(`climate_${e.kind}`)}</span>
      <span class="number">
        ${e.value===null?`–`:H(e.kind,e.value,e.unit,r.lang)}
      </span>
      <span class="sub">${gr(r,e,t,this.climate,n)}</span>
      <span class="climate-chip ${o}"
        ><span aria-hidden="true">${a[e.status]}</span> ${i}</span
      >
    </div>`}_renderClimateChart(e,t){let n=this.t,r=this.climate,i=this._history,a=i?.temperature,o=n.lang,s=r.temperature_unit,c,l=C;if(i===null)c=b`<p class="climate-empty" role="status">${n(`climate_loading`)}</p>`;else{let u=i.failed?null:Or(a,{min:r.temperature_min,max:r.temperature_max},{timeZone:t.timeZone,lang:o});if(!u)c=b`<p class="climate-empty" role="status">${n(`climate_no_history`)}</p>`;else{let d=nr(e.tiles.temperature,e.problem),{extremes:f}=a,p=n(`climate_chart_summary`,{period:n(`climate_period_${i.range===`7d`?`7d`:`24h`}`),min:H(`temperature`,f.min,s,o),max:H(`temperature`,f.max,s,o),range:or(r.temperature_min,r.temperature_max,s,o)});c=b`<svg
          class="climate-svg ${d?`alert`:``}"
          viewBox="0 0 ${u.width} ${u.height}"
          role="img"
          aria-label=${p}
        >
          ${x`<rect class="band" x=${u.plot.left} y=${u.band.y}
            width=${u.plot.right-u.plot.left} height=${u.band.height}></rect>`}
          ${u.yLabels.map(e=>x`<line class="band-line" x1=${u.plot.left} x2=${u.plot.right}
              y1=${e.y} y2=${e.y}></line>
              <text x=${u.plot.left-4} y=${e.y+3.5} text-anchor="end">${e.text}</text>`)}
          ${u.area?x`<path class="spread" d=${u.area}></path>`:C}
          ${u.line?x`<path class="series" d=${u.line}></path>`:C}
          ${u.xLabels.map(e=>x`<text x=${e.x} y=${u.height-5} text-anchor=${e.anchor}>${e.text}</text>`)}
        </svg>`;let m=dr(n,a.from,i.nowMs,t.timeZone),h=i.humidity?.extremes;l=b`<div class="climate-extremes">
            <span
              >${n(`climate_min_max`,{min:H(`temperature`,f.min,s,o),max:H(`temperature`,f.max,s,o)})}</span
            >
            <span>${n(`climate_from_${i.range===`7d`?`7d`:`24h`}`,{when:m})}</span>
          </div>
          ${h?b`<div class="climate-extremes">
                <span
                  >${n(`climate_humidity_min_max`,{min:H(`humidity`,h.min,`%`,o),max:H(`humidity`,h.max,`%`,o)})}</span
                >
              </div>`:C}`}}return b`<section class="card panel-card climate-chart" aria-label=${n(`climate_temperature`)}>
      <div class="top">
        <span class="title">${n(`climate_temperature`)}</span>
        <div class="climate-range" role="group" aria-label=${n(`climate_range_label`)}>
          ${Bn.map(e=>b`<button
              type="button"
              aria-pressed=${this._range===e?`true`:`false`}
              @click=${()=>this._setRange(e)}
            >
              ${n(`climate_range_${e}`)}
            </button>`)}
        </div>
      </div>
      ${c} ${l}
    </section>`}_renderClimateSwitch(e){let t=this.t,n=this.climate;if(!n.warning_entity)return C;let r=this._warningPending??e.warningOn??!0,i=n.delay_minutes>0?n.delay_minutes===1?t(`climate_warning_sub_one`):t(`climate_warning_sub`,{minutes:n.delay_minutes}):t(`climate_warning_sub_now`);return b`<button
      type="button"
      class="climate-switch"
      role="switch"
      aria-checked=${r?`true`:`false`}
      ?disabled=${!this.connected||this._warningPending!==null}
      @click=${()=>this._toggleWarning(!r)}
    >
      <span class="label">${t(`climate_warning`)}<span class="sub">${i}</span></span>
      <span class="track" aria-hidden="true"></span>
    </button>`}_renderClimate(){let e=this.climate;if(!qn(e))return C;let t=er(this.hass,e);if(!t)return C;let n=this.t,r={nowMs:Date.now(),timeZone:this.store?.timeZone},i=(this._warningPending??t.warningOn)===!1,a=t.problem,o=a?.on&&a.reason&&!i?hr(n,a,e,r):null;return b`<section class="climate" aria-labelledby="stats-climate">
      <h2 id="stats-climate">${n(`climate_title`)}</h2>
      <div class="climate-tiles">
        ${this._renderClimateTile(t.tiles.temperature,t,r)}
        ${t.tiles.humidity?this._renderClimateTile(t.tiles.humidity,t,r):C}
      </div>
      ${o?b`<p class="climate-note alert" role="status">
            <span aria-hidden="true">⚠</span><span>${o.line} ${o.hint??``}</span>
          </p>`:C}
      ${this._renderClimateChart(t,r)} ${this._renderClimateSwitch(t)}
      ${i?b`<p class="climate-note" role="status">
            <span aria-hidden="true">🔕</span><span>${n(`climate_warning_off`)}</span>
          </p>`:C}
      <p class="climate-hint">${n(`climate_warning_hint`)}</p>
    </section>`}_renderTiles(e){let t=this.t,n={bottles:e.bottles,value_cents:e.value_cents,unvalued:e.unvalued};return b`<section class="tiles stock-tiles" aria-label=${t(`stats_tiles`)}>
      <div class="tile">
        <span class="term">${t(`summary_bottles`)}</span>
        <span class="number">${e.bottles}</span>
        ${e.reserved>0?b`<span class="sub">${t(`summary_reserved`,{count:e.reserved})}</span>`:C}
      </div>
      <div class="tile">
        <span class="term">${t(`stats_wines`)}</span>
        <span class="number">${e.wines}</span>
      </div>
      <div class="tile value">
        <span class="term">${t(`summary_value`)}</span>
        <span class="number">${dc(t,n,lt)}</span>
        ${e.unvalued>0?b`<span class="sub">${t(`value_unvalued`,{count:e.unvalued})}</span>`:C}
      </div>
    </section>`}_renderRunway(){let e=this.t;if(!this._runway)return C;let t=Fi(e,this._runway);return b`<section class="card panel-card wide" aria-labelledby="stats-runway">
      <h2 id="stats-runway">${e(`stats_runway_title`)}</h2>
      <p class="sentence">${Pi(e,this._runway)}</p>
      ${t?b`<span class="hint">${t}</span>`:C}
    </section>`}_vintageLabel(e){let t=this.t;return e===`non_vintage`?t(`stats_vintage_non_vintage`):e===`unknown`?t(`stats_vintage_unknown`):t(`stats_decade`,{decade:e})}_renderReservations(e){let t=this.t;return e.reservations.length===0?C:b`<section class="card panel-card wide" aria-labelledby="stats-reservations">
      <h2 id="stats-reservations">${t(`stats_reservations`)}</h2>
      <ul class="reservations">
        ${e.reservations.map(e=>b`<li>
            ${R(e.wine_type,`small`)}
            <span class="about">
              <span class="name">${sc(e)}</span>
              <span class="hint">
                ${t(`stats_reserved_of`,{count:e.reserved,quantity:e.quantity})}
              </span>
              ${e.note?b`<span class="note">${e.note}</span>`:C}
            </span>
          </li>`)}
      </ul>
    </section>`}render(){let e=this.t;if(!e||!this.data)return C;let t=ll(this.data.wines,A(e.lang));return t.bottles===0?b`${this._renderClimate()}
        <p class="empty-period">${e(`stats_runway_empty`)}</p>
        <div class="cards">${this._renderRunway()}</div>`:b`
      ${this._renderClimate()} ${this._renderTiles(t)}
      <div class="cards">
        ${hc(e,{id:`stats-maturity`,title:e(`stats_by_maturity`),items:t.maturity.map(e=>({key:e.status,bottles:e.bottles})),attribute:`status`,label:t=>e(`status_${t}`)})}
        ${hc(e,{id:`stats-types`,title:e(`stats_stock_by_type`),items:t.by_type.map(e=>({key:e.wine_type,bottles:e.bottles})),attribute:`type`,label:t=>e(`type_${t}`)})}
        ${t.has_countries?$(e,{id:`stats-countries`,title:e(`stats_countries`),items:t.countries}):C}
        ${$(e,{id:`stats-regions`,title:e(`stats_regions`),items:t.regions})}
        ${$(e,{id:`stats-vintages`,title:e(`stats_vintages`),items:t.vintages.map(e=>({name:e.kind===`decade`?e.decade:e.kind,bottles:e.bottles})),label:e=>this._vintageLabel(e)})}
        ${$(e,{id:`stats-places`,title:e(`stats_places`),items:t.places,label:t=>t===null?e(`location_none`):t})}
        ${this._renderReservations(t)} ${this._renderRunway()}
      </div>
    `}}),N(`wine-inventory-tags-dialog`,class extends X{static properties={_renaming:{state:!0},_value:{state:!0},_fieldError:{state:!0},_deleting:{state:!0}};static styles=[...X.styles,o`
      ul {
        display: flex;
        flex-direction: column;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      li {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 52px;
        border-bottom: 1px solid var(--wi-divider);
      }

      .tag-name {
        min-width: 0;
        overflow-wrap: anywhere;
        font-weight: 500;
      }

      .tag-count {
        flex: none;
        color: var(--wi-text-2);
        font-size: 0.875rem;
      }

      .spacer {
        flex: 1;
      }

      .rename-field {
        flex: 1;
        min-width: 0;
      }

      .rename-field input {
        min-height: 38px;
      }

      .row-actions {
        display: flex;
        flex: none;
        align-items: center;
      }

      .icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: none;
        color: var(--wi-text-2);
      }

      .icon-btn:hover:not(:disabled) {
        background: color-mix(in srgb, currentColor 10%, transparent);
        color: var(--wi-text);
      }

      .icon-btn.confirm {
        color: var(--wi-primary);
      }

      .icon-btn.remove:hover:not(:disabled) {
        color: var(--wi-error);
      }
    `];constructor(){super(),this._renaming=null,this._value=``,this._fieldError=``,this._deleting=null}get _tags(){return ci(this.data?.wines??[],A(this.t.lang))}_startRename(e){this._renaming=e,this._value=e,this._fieldError=``,this._error=null,this._notice=``,this.focusLater(`#rename-input`)}_cancelRename(){let e=this._renaming;this._renaming=null,this._fieldError=``,this._error=null,this.focusLater(`[data-rename="${CSS.escape(e??``)}"]`)}_mergeTarget(){let e=q(this._value),t=q(this._renaming??``);return e===``||e===t?null:this._tags.find(t=>q(t.tag)===e)??null}_onError(e){return e.code!==`conflict`&&e.key!==`tag_not_found`?!1:(this._renaming=null,this._deleting=null,this._notice=this.t(`tags_conflict`),!0)}async _rename(e){if(e?.preventDefault(),!this.canWrite||this._renaming===null)return;let{tag:t,error:n}=ri(this._value);if(n||t===``){this._fieldError=n||`error_name_required`,this.focusLater(`#rename-input`);return}let r=this._renaming;t===r?this._cancelRename():await this.send(()=>this.store.renameTag(this.store.data.revision,r,t),e=>this._onError(e))&&(this._renaming=null,this._fieldError=``)}async _delete(){let e=this._deleting;this.canWrite&&e!==null&&await this.send(()=>this.store.deleteTag(this.store.data.revision,e),e=>this._onError(e))&&(this._deleting=null)}_onRenameKey(e){e.key===`Escape`&&(e.preventDefault(),e.stopPropagation(),this._cancelRename())}_renderRow({tag:e,count:t}){let n=this.t;if(this._renaming!==null&&q(this._renaming)===q(e)){let t=this._mergeTarget();return b`<li class="renaming">
        <form class="rename-field field" novalidate @submit=${this._rename}>
          <input
            id="rename-input"
            type="text"
            autocomplete="off"
            aria-label=${n(`tags_rename_field`,{tag:e})}
            aria-invalid=${this._fieldError?`true`:`false`}
            aria-describedby=${this._fieldError?`rename-error`:t?`rename-merge`:C}
            ?disabled=${this._busy}
            .value=${this._value}
            @input=${e=>{this._value=e.target.value,this._fieldError=``}}
            @keydown=${this._onRenameKey}
          />
          ${this._fieldError?b`<span class="field-error" id="rename-error">${n(this._fieldError)}</span>`:t?b`<span class="hint" id="rename-merge"
                  >${n(`tags_merge_hint`,{tag:t.tag})}</span
                >`:C}
        </form>
        <div class="row-actions">
          <button
            type="button"
            class="icon-btn confirm save-rename"
            aria-label=${n(`tags_rename_save`)}
            title=${n(`tags_rename_save`)}
            ?disabled=${!this.canWrite}
            @click=${this._rename}
          >
            ${L(I.check)}
          </button>
          <button
            type="button"
            class="icon-btn cancel-rename"
            aria-label=${n(`tags_rename_cancel`)}
            title=${n(`tags_rename_cancel`)}
            ?disabled=${this._busy}
            @click=${this._cancelRename}
          >
            ${L(I.close)}
          </button>
        </div>
      </li>`}return b`<li data-tag=${e}>
      <span class="tag-name">${e}</span>
      <span class="tag-count">${n.count(`tags_wines`,t)}</span>
      <span class="spacer"></span>
      <div class="row-actions">
        <button
          type="button"
          class="icon-btn rename"
          data-rename=${e}
          aria-label=${n(`tags_rename`,{tag:e})}
          title=${n(`tags_rename`,{tag:e})}
          ?disabled=${!this.canWrite}
          @click=${()=>this._startRename(e)}
        >
          ${L(I.pencil)}
        </button>
        <button
          type="button"
          class="icon-btn remove"
          aria-label=${n(`tags_delete`,{tag:e})}
          title=${n(`tags_delete`,{tag:e})}
          ?disabled=${!this.canWrite}
          @click=${()=>{this._renaming=null,this._error=null,this._notice=``,this._deleting=e,this.focusLater(`[data-autofocus]`)}}
        >
          ${L(I.trash)}
        </button>
      </div>
    </li>`}_renderConfirm(){let e=this.t,t=this._deleting,n=this._tags.find(e=>q(e.tag)===q(t))?.count??0;return b`
      <div class="stack">
        <p>${e.count(`tags_delete_text`,n,{tag:t})}</p>
        ${this.renderStatus()}
        <div class="actions sticky">
          <button
            type="button"
            class="btn"
            data-autofocus
            ?disabled=${this._busy}
            @click=${()=>{this._deleting=null,this._error=null}}
          >
            ${e(`cancel`)}
          </button>
          <button
            type="button"
            class="btn danger filled confirm-delete-tag"
            ?disabled=${!this.canWrite}
            @click=${this._delete}
          >
            ${e(`tags_delete_confirm`)}
          </button>
        </div>
      </div>
    `}render(){let e=this.t;if(this._deleting!==null)return this.renderFrame(e(`tags_delete_title`),this._renderConfirm());let t=this._tags;return this.renderFrame(e(`tags_manage`),b`<div class="stack">
        ${this.renderStatus()}
        ${t.length?b`<ul>
                ${t.map(e=>this._renderRow(e))}
              </ul>
              <p class="hint">${e(`tags_archived_hint`)}</p>`:b`<p class="secondary">${e(`tags_empty`)}</p>`}
        <div class="actions sticky">
          <button type="button" class="btn primary" data-autofocus @click=${this.close}>
            ${e(`filter_done`)}
          </button>
        </div>
      </div>`)}}),N(`wine-inventory-wine-list`,class extends w{static properties={store:{attribute:!1},t:{attribute:!1},state:{attribute:!1}};createRenderRoot(){return this}connectedCallback(){super.connectedCallback(),this.style.display=`contents`}_open(e,t=null,n=null){this.dispatchEvent(new CustomEvent(`wi-open`,{bubbles:!0,composed:!0,detail:{type:e,wineId:t,payload:n}}))}_filter(e){this.dispatchEvent(new CustomEvent(`wi-list-filter`,{bubbles:!0,composed:!0,detail:e}))}async _step(e,t){if(!this.store.writable)return;let n=K(e);try{await this.store.adjust(e.id,t,n)}catch(e){this.store.showError(e,n)}}_renderSummary(){let e=this.t,t=this.store.data.summary,n=t.bottles>0&&t.unvalued_bottles>=t.bottles,r=`–`;n?r=e(`value_unknown`):t.bottles>0&&(r=e(`value_approx`,{amount:lt(t.value_cents,e.lang)}));let i=t.priority_bottles,a=i>0?Io(this.store.data.wines):0;return b`
      <div class="summary">
        <div class="tile bottles">
          <span class="term">${e(`summary_bottles`)}</span>
          <span class="number">${t.bottles}</span>
          ${t.reserved_bottles>0?b`<span class="sub"
                  >${e(`summary_reserved`,{count:t.reserved_bottles})}</span
                >`:C}
          ${t.open_bottles>0?b`<span class="sub open-count"
                  >${e(`summary_open`,{count:t.open_bottles})}</span
                >`:C}
        </div>
        <button
          type="button"
          class="tile priority ${i>0?`attention`:``}"
          aria-pressed=${this.state.scope===`priority`?`true`:`false`}
          @click=${()=>{this._filter({scope:this.state.scope===`priority`?`all`:`priority`})}}
        >
          <span class="term">${e(`summary_priority`)}</span>
          <span class="number">${i}</span>
          ${i>0?b`<span class="sub">${e.count(`summary_priority_wines`,a)}</span>`:C}
        </button>
        <div class="tile value">
          <span class="term">${e(`summary_value`)}</span>
          <span class="number">${r}</span>
          ${t.unvalued_bottles>0?b`<span class="sub"
                  >${e(`value_unvalued`,{count:t.unvalued_bottles})}</span
                >`:C}
        </div>
      </div>
    `}_renderControls(){let e=this.t,t=Mo(this.store.data.wines,{query:this.state.query,wineType:this.state.wineType,location:this.state.location,tags:this.state.tags}),n=Ro({wineType:this.state.wineType,location:this.state.location,tags:this.state.tags,sort:this.state.sort});return b`
      <div class="search-row">
        <div class="search-field">
          ${L(I.search)}
          <input
            type="search"
            class="search"
            aria-label=${e(`search`)}
            placeholder=${e(`search_placeholder`)}
            autocomplete="off"
            enterkeyhint="search"
            .value=${this.state.query}
            @input=${e=>this._filter({query:e.target.value})}
          />
          ${this._renderScan()}
        </div>
        <button
          type="button"
          class="icon-button filter ${n?`changed`:``}"
          aria-label=${e(n?`filter_sheet_changed`:`filter_sheet`)}
          title=${e(`filter_sheet`)}
          aria-haspopup="dialog"
          @click=${()=>this._open(`filter`)}
        >
          ${L(I.filter)}${n?b`<span class="dot"></span>`:C}
        </button>
      </div>
      ${this._renderActiveTags()}
      <div class="chips scopes" role="group" aria-label=${e(`filter_label`)}>
        ${No(this.store.data.wines).map(n=>b`<button
              type="button"
              class="chip"
              data-scope=${n}
              aria-pressed=${this.state.scope===n?`true`:`false`}
              @click=${()=>this._filter({scope:n})}
            >
              <span>${e(`filter_${n}`)}</span><span class="chip-count">${t[n]}</span>
            </button>`)}
      </div>
    `}_renderActiveTags(){let e=this.t;return this.state.tags.length===0?C:b`<div class="active-tags" role="group" aria-label=${e(`filter_tags_group`)}>
      ${this.state.tags.map(t=>b`<button
          type="button"
          class="tag-chip"
          data-tag=${t}
          aria-label=${e(`filter_tag_remove`,{tag:t})}
          title=${e(`filter_tag_remove`,{tag:t})}
          @click=${()=>{this._filter({tags:di(this.state.tags,t)})}}
        >
          <span>${t}</span><span class="x" aria-hidden="true">×</span>
        </button>`)}
    </div>`}_onInfoClick(e,t){if(e.target.closest?.(`.open-label`)){let e=Zt(t);if(e.length===1){this._open(`open`,t.id,{entry:e[0]});return}}this._open(`edit`,t.id)}async _finishOldest(e){let t=$t(e);if(!t||!this.store.writable)return;let n=K(e);await sa(this._pendingOpen(),`finish:${t.id}`,async()=>{try{await this.store.finishOpened(this.store.data.revision,t.id,n)}catch(e){this.store.showError(e,n)}})}_pendingOpen(){return this._pendingOpenKeys??=new Set,this._pendingOpenKeys}_renderOpenLabel(e,t){let n=this.t,r=$t(e);return b`<span class="open-label" title=${hn(n,e.wine_type,r.preservation,r)||C}
      >${kn(fn(n,t),t.state)}</span
    >`}_renderRow(e){let t=this.t,n=this.store,r=K(e),i=Ai(t,e),a=Q(e),o=on(e,n.timeZone),s=this.state.scope===`open`,c=fi(e);return b`
      <li
        class="row ${e.quantity===0?`out-of-stock`:``} ${o?`has-open`:``} ${s?`open-row`:``}"
        data-id=${e.id}
      >
        <button
          type="button"
          class="info"
          title=${c?t(`row_tags`,{tags:c}):C}
          @click=${t=>this._onInfoClick(t,e)}
        >
          ${R(e.wine_type)}
          <span class="text">
            <span class="name">${e.name}</span>
            <span class="meta">${Oi(t,e)}</span>
            <span class="status-line">
              ${An(e.status,ki(t,e,n.data.as_of_year))}
              ${i?b`<span class="window">${i}</span>`:C}
              ${a>0?this._renderReserved(a,e.reserved_note):C}
              ${o?this._renderOpenLabel(e,o):C}
            </span>
            ${c?b`<span class="sr-only">${t(`row_tags`,{tags:c})}</span>`:C}
          </span>
        </button>
        ${s?b`<div class="finish-line">
              <button
                type="button"
                class="btn finish"
                aria-label=${t(`opened_finish_label`,{entry:r})}
                ?disabled=${!n.writable}
                @click=${()=>this._finishOldest(e)}
              >
                ${t(`opened_finish`)}
              </button>
            </div>`:b`<div class="stepper">
          <button
            type="button"
            class="btn step minus"
            aria-label=${t(`quantity_decrease`,{wine:r})}
            ?disabled=${!n.writable||e.quantity-n.pendingRemovals(e.id)<=0}
            @click=${()=>this._step(e,-1)}
          >
            −
          </button>
          <button
            type="button"
            class="btn quantity"
            aria-label=${t(`quantity_open`,{count:e.quantity,wine:r})}
            ?disabled=${!n.writable}
            @click=${()=>this._open(`quantity`,e.id)}
          >
            ${e.quantity}
          </button>
          <button
            type="button"
            class="btn step plus"
            aria-label=${t(`quantity_increase`,{wine:r})}
            ?disabled=${!n.writable||e.quantity>=1e3}
            @click=${()=>this._step(e,1)}
          >
            +
          </button>
        </div>`}
      </li>
    `}_renderReserved(e,t){let n=this.t;return b`<span
      class="reserved-label"
      title=${t||C}
      aria-label=${t?n(`reserved_label_note`,{count:e,note:t}):C}
      >${n(`reserved_label`,{count:e})}</span
    >`}_renderList(){let e=this.t,t=this.store.data.wines,n=aa(t,{query:this.state.query,scope:this.state.scope,wineType:this.state.wineType,location:this.state.location,tags:this.state.tags}),r=this.state.scope===`open`?sn(n):oa(n,this.state.sort,A(e.lang));if(r.length===0){let n=this.state.scope===`all`&&!this.state.query.trim()&&!this.state.wineType&&!this.state.location&&this.state.tags.length===0;return t.length===0?this._renderInvite(`empty`,`empty_invite`):n?this._renderInvite(`empty_stock`):b`<p class="empty secondary">${e(`no_matches`)}</p>`}return b`
      <p class="count secondary" aria-live="polite">${this._countText(r.length)}</p>
      <ul class="card wines">
        ${Gs(r,e=>e.id,e=>this._renderRow(e))}
      </ul>
      ${this.state.scope===`open`?b`<p class="secondary open-hint">${e(`opened_scope_hint`)}</p>`:C}
    `}_countText(e){let t=this.t,n=t.count(this.state.scope===`open`?`result_count_open`:`result_count`,e);return this.state.tags.length===0?n:`${n} · ${t(`result_tags`,{tags:this.state.tags.map(e=>t(`tag_quoted`,{tag:e})).join(`, `)})}`}_renderInvite(e,t){let n=this.t;return b`<div class="invite">
      ${R(`red`)}
      <p class="invite-title">${n(e)}</p>
      ${t?b`<p class="secondary">${n(t)}</p>`:C}
      <button
        type="button"
        class="btn primary invite-add"
        ?disabled=${!this.store.writable}
        @click=${()=>this._open(`add`)}
      >
        ${L(I.plus)}<span>${n(`add`)}</span>
      </button>
    </div>`}_renderScan(){if(!zo(this.store.settings)||!this.store.writable)return C;let e=this.t;return b`<button
        type="button"
        class="icon-button scan"
        aria-label=${e(`scan_button`)}
        title=${e(`scan_button`)}
        @click=${e=>e.currentTarget.nextElementSibling.click()}
      >
        ${L(I.camera)}
      </button>
      <input
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        @change=${e=>{let t=e.target.files?.[0];e.target.value=``,t&&this._open(`scan`,null,{file:t})}}
      />`}_renderSuggest(){return qc(this.store.data)?b`<button type="button" class="btn suggest-open" @click=${()=>this._open(`suggest`)}>
      ${L(I.glass)} ${this.t(`suggest_button`)}
    </button>`:C}render(){return b`${this._renderSummary()} ${this._renderSuggest()}
    ${this.store.data.wines.length>0?this._renderControls():C} ${this._renderList()}`}});var ul={en:{title:`Wine cellar`,open_menu:`Open sidebar`,add:`Add`,more_menu:`More actions`,restore_menu:`Restore from backup …`,settings_menu:`Integration settings`,capture_text:`From text`,capture_photo:`Photo`,summary_bottles:`Bottles`,summary_priority:`Priority`,summary_value:`Value`,summary_priority_wines_one:`in 1 wine`,summary_priority_wines_other:`in {count} wines`,value_approx:`approx. {amount}`,value_unvalued:`({count} without value)`,value_unknown:`unknown`,search:`Search`,search_placeholder:`Name, producer, vintage, tag`,filter_label:`Filter`,filter_all:`All`,filter_priority:`Priority`,filter_ready:`Ready`,filter_taken:`Taken`,type_filter:`Wine type`,type_all:`All wine types`,location_all:`All places`,location_none:`Without place`,sort:`Sort by`,sort_name:`Name`,sort_vintage:`Vintage`,sort_priority:`Priority`,no_vintage:`no vintage`,quantity_decrease:`Remove one bottle: {wine}`,quantity_increase:`Add one bottle: {wine}`,quantity_open:`Stock {count}, add, remove or correct: {wine}`,status_unknown:`Unknown`,status_too_early:`Keep`,status_too_early_next:`Keep – from next year`,status_past_window:`Past drinking window`,status_due_soon:`Drink soon`,status_ready:`Ready`,source_manual:`manual`,source_source_text:`from text`,source_ai_estimate:`AI estimate`,type_unknown:`Unknown`,type_red:`Red`,type_white:`White`,type_rose:`Rosé`,type_sparkling:`Sparkling`,type_dessert:`Dessert`,type_fortified:`Fortified`,type_orange:`Orange`,type_other:`Other`,loading:`Loading inventory …`,load_failed:`The inventory could not be loaded.`,outdated:`What you see may be out of date.`,retry:`Retry`,connection_lost:`No connection. Changes are disabled until the connection is back.`,reloading:`Connected again, reloading the inventory …`,empty:`No wines yet.`,empty_stock:`No wine in stock. All entries are in the catalog.`,no_matches:`No matches.`,result_count_one:`1 entry`,result_count_other:`{count} entries`,bottles_one:`1 bottle`,bottles_other:`{count} bottles`,toast_added_one:`Added 1 bottle: {wine}. Stock {stock}.`,toast_added_other:`Added {count} bottles: {wine}. Stock {stock}.`,toast_removed_one:`Removed 1 bottle: {wine} ({reason}). Stock {stock}.`,toast_removed_other:`Removed {count} bottles: {wine} ({reason}). Stock {stock}.`,toast_set:`Stock set: {wine}. Stock {stock}.`,toast_undone:`Undone: {wine}. Stock {stock}.`,toast_created:`Added new wine: {wine} ({bottles}).`,toast_saved:`Saved: {wine}.`,toast_deleted:`Deleted: {wine}.`,toast_archived:`Removed from the catalog: {wine}. The history is kept.`,toast_exported:`Export created: {filename}`,toast_restored:`Inventory restored.`,toast_imported_one:`Imported 1 wine ({bottles}).`,toast_imported_other:`Imported {count} wines ({bottles}).`,toast_import_undone:`Import undone.`,toast_error:`{wine}: {message}`,undo:`Undo`,dismiss:`Dismiss message`,close:`Close`,cancel:`Cancel`,back:`Back`,save:`Save`,field_name:`Name`,field_producer:`Producer`,field_vintage:`Vintage`,field_quantity:`Quantity`,field_size:`Bottle size`,field_custom_size:`Size in ml`,field_vintage_kind:`Vintage kind`,vintage_kind_known:`with vintage`,vintage_kind_non_vintage:`non-vintage (NV)`,vintage_kind_unknown:`unknown`,size_custom:`other size`,field_type:`Wine type`,field_value:`Value per bottle in €`,field_window:`Drinking window`,field_drink_from:`from (year)`,field_drink_until:`until (year)`,window_origin:`Origin: {source}`,window_origin_changed:`Changed years count as manual.`,field_region:`Region`,field_grape:`Grape or blend`,field_location:`Storage place`,field_note:`Note`,more_fields:`More details`,size_line:`Bottle size: {size}`,change:`Change`,hint_future_vintage:`Note: the vintage is later than next year.`,add_title:`Add wine`,add_submit:`Add wine`,similar_title:`Similar wines in your inventory`,similar_stock:`Stock {count}`,take_over:`Add +{count}`,take_over_label:`Add {count} to {wine}`,duplicate_title:`Wine already exists`,duplicate_create_text:`Name, producer, vintage and bottle size match an existing wine. Adding to it leaves its details unchanged.`,duplicate_save_text:`After this change, name, producer, vintage and bottle size match another wine. Nothing is merged automatically.`,duplicate_unlisted:`The server reports an existing wine with the same details.`,duplicate_create_anyway:`Add as a separate variant`,duplicate_save_anyway:`Save as a separate variant`,duplicate_open_existing:`Add bottles to the existing wine`,duplicate_open_hint:`Switching to the existing wine discards what you entered here.`,edit_title:`Edit wine`,stock_line:`Stock: {bottles}`,conflict_notice:`The inventory changed in the meantime. It has been reloaded and your input is kept. Please check and confirm again.`,entry_conflict_notice:`This entry was changed in the meantime. It has been reloaded and your input was dropped. Please check it and make your change again.`,wine_gone:`This wine no longer exists.`,new_vintage:`Add as new vintage`,delete:`Delete wine`,delete_only_zero:`A wine can only be deleted when its stock is 0.`,delete_title:`Delete wine?`,delete_text:`{wine} will be permanently removed from the catalog. This cannot be undone.`,delete_confirm:`Delete permanently`,window_title:`What about the drinking window?`,window_text:`The wine's identity or type has changed. Current drinking window: {from}–{until}.`,window_keep:`Keep window`,window_change:`Change window`,window_remove:`Remove window`,quantity_title:`Change stock`,multi_title:`Add or remove bottles`,multi_count:`Number of bottles`,multi_add:`Add`,multi_remove:`Remove`,set_title:`Correct stock`,set_label:`New stock`,set_submit:`Set quantity`,export_button:`Download export`,restore_title:`Restore from backup`,restore_text:`Replaces the whole inventory with the contents of an export file.`,restore_file:`Choose export file`,restore_confirm_title:`Replace inventory?`,restore_confirm_text:`File “{file}”: {fileWines} entries, {fileBottles} bottles. Now: {wines} entries, {bottles} bottles. The current inventory is replaced completely; the server keeps a backup of it first.`,restore_confirm:`Replace inventory`,restore_bad_file:`This file is not an export of Wine Inventory.`,restore_too_large:`The file is too large (at most {max} MiB).`,text_title:`Add from text`,text_intro:`Paste an order confirmation, invoice or web page. The AI suggests the wines in it; nothing is saved before you confirm.`,text_privacy:`Before sending, remove your address, customer number and other personal details from the text.`,text_label:`Purchase text`,text_counter:`{count} / {max} characters`,text_over_limit:`The text is too long. Please shorten it.`,text_send_note:`Nothing is sent until you press Analyze. Then the text goes to {entity}.`,photo_title:`Add from photo`,photo_intro:`Take or choose a photo of the label. The back label often names grape and drinking window.`,photo_front:`Front label (required)`,photo_back:`Back label (optional)`,photo_take:`Take photo`,photo_choose:`Choose image`,photo_turn_left:`Turn left`,photo_turn_right:`Turn right`,photo_remove:`Remove`,photo_preparing:`Preparing photo …`,photo_unreadable:`This image could not be read. Please use a JPEG, PNG or WebP photo.`,photo_too_large:`This photo is too large even after scaling down.`,photo_send_note:`Nothing is sent until you press Analyze. Then the photos go to {entity} for this analysis only; they are not stored.`,analyze:`Analyze`,analyzing:`Analyzing with {entity} … This can take up to a minute.`,analyzing_close:`You can cancel or close this dialog; the result is then discarded.`,analyze_nothing_text:`No wine was recognized in the text.`,analyze_nothing_photo:`No wine was recognized on the photos.`,fallback_title:`AI not available`,fallback_question_text:`Try again with the fallback {entity}? The text is then sent to it.`,fallback_question_photo:`Try again with the fallback {entity}? The photos are then sent to it.`,fallback_confirm:`Use fallback`,ai_manual_hint:`You can still add the wine by hand.`,ai_manual_button:`Add by hand`,ai_asking:`Asking {entity} … This can take up to a minute.`,ai_asking_cancel:`You can cancel; the answer is then discarded.`,fallback_question_enrich:`Try again with the fallback {entity}? The wine's details are then sent to it.`,fallback_question_pair:`Try again with the fallback {entity}? The dish and the wines in stock are then sent to it.`,enrich_button:`Complete with AI`,enrich_title:`Complete with AI`,enrich_send_note:`Name, producer, vintage, type, size, region and grape go to {entity}. It answers from its own knowledge; the data can be wrong.`,enrich_source:`Suggested by {entity}. The data can be wrong; take over only what fits.`,enrich_current:`Now`,enrich_suggested:`Suggested`,enrich_empty_value:`empty`,enrich_nothing_new:`The AI suggests nothing beyond what is already filled in.`,enrich_apply:`Apply`,enrich_applied:`Taken over into the form. Nothing is saved before you press Save.`,enrich_window_reason:`AI estimate: {reason}`,enrich_hint:`Rule of thumb for {style}: {from}–{until}`,enrich_hint_differs:`The suggestion differs from it.`,pair_button:`What goes with …?`,pair_title:`What goes with …?`,pair_intro:`Describe the dish. The AI picks up to three wines from your stock.`,pair_label:`Dish`,pair_placeholder:`e.g. roast lamb with rosemary`,pair_over_limit:`At most {max} characters.`,pair_send_note:`Nothing is sent until you press Suggest. Then the dish and your wines in stock (name, producer, vintage, type, region, grape, status) go to {entity}.`,pair_suggest:`Suggest`,pair_result_intro:`Suggested by {entity} for: {dish}`,pair_none:`Nothing in your stock fits.`,pair_open_hint:`Tap a wine to open it. Nothing is booked here.`,pair_again:`Other dish`,scan_button:`Scan a bottle`,scan_title:`Scan a bottle`,scan_intro:`Take a photo of the front label. The wine is looked up in your stock; nothing is booked without a tap.`,scan_send_note:`The photo goes to {entity} and is not stored.`,scan_reading:`Looking for this wine …`,scan_several:`Several wines match. Choose the bottle in your hand:`,scan_other_vintage:`other vintage`,scan_not_in_stock:`Not in your stock.`,scan_recognized:`Recognized: {name}`,scan_add:`Add`,scan_search:`Search`,scan_again:`Scan again`,scan_take_one:`Take one`,scan_open:`Open`,scan_details:`Details`,scan_wine_gone:`This wine is no longer in the list.`,take_title:`This wine`,stocktake_menu:`Stocktake`,stocktake_title:`Stocktake`,stocktake_intro:`Choose a place, count its bottles and confirm each wine with ✓. The stock is corrected at once; nothing goes into the logs.`,stocktake_all:`All places`,stocktake_wines_one:`1 wine`,stocktake_wines_other:`{count} wines`,stocktake_counted:`counted {since}`,stocktake_not_counted:`not fully counted`,stocktake_nothing:`nothing in stock`,stocktake_show_empty:`Show empty ones too`,stocktake_empty_place:`No wine here.`,stocktake_confirm:`Confirm the count of {wine}`,stocktake_changed:`Changed meanwhile: now {quantity}. Count again and confirm.`,stocktake_add:`Add a wine`,stocktake_finish:`Finish`,stocktake_summary:`{counted} of {total} counted`,stocktake_corrected:`{corrected} corrected (−{minus}, +{plus} bottles)`,stocktake_other_place:`Other place`,suggest_button:`What shall we open?`,suggest_title:`What shall we open?`,suggest_loading:`Looking through the stock …`,suggest_narrow:`Narrow the suggestions`,suggest_still_open:`Still open: {wine} · {days}`,suggest_open_hint:`Tap a wine to open its details.`,suggest_none:`Nothing is ready to drink right now.`,suggest_all_shown:`That is all that is ready.`,suggest_others:`Show others`,suggest_start_again:`Start again`,suggest_reason_past_window:`Past its window since {year}`,suggest_reason_due_soon:`Window ends {year}`,suggest_reason_ready:`Ready since {year}`,suggest_reason_no_window:`No drinking window`,suggest_reason_last_drunk:`Last opened {since}`,suggest_reason_never_drunk:`Not opened yet`,suggest_reason_bottles_one:`1 bottle left`,suggest_reason_bottles_other:`{count} bottles left`,suggest_since_today:`today`,suggest_since_yesterday:`yesterday`,suggest_since_days_one:`1 day ago`,suggest_since_days_other:`{count} days ago`,suggest_since_months_one:`1 month ago`,suggest_since_months_other:`{count} months ago`,suggest_since_years_one:`1 year ago`,suggest_since_years_other:`{count} years ago`,import_title:`Check and import`,import_source:`Recognized by {entity}.`,import_intro:`Check the suggestions. Nothing is saved before you import.`,import_skipped_one:`1 item without a usable name was left out.`,import_skipped_other:`{count} items without a usable name were left out.`,import_item:`Wine {item}`,import_remove:`Remove wine {item} from the import`,not_recognized:`not recognized`,import_choice:`Where the bottles go`,import_add:`Add to an existing wine`,import_add_none:`Add to an existing wine (none found)`,import_target:`Existing wine`,import_stock_change:`Stock {from} → {to}`,import_overwrite:`Overwrite master data`,import_overwrite_off:`The existing wine keeps its details; only the bottles are added.`,import_overwrite_on:`Recognized type, value, drinking window, region and grape replace the existing ones. Name, producer, vintage and size stay.`,import_new:`Create as a new wine`,import_empty:`No wines left to import.`,import_submit_one:`Import 1 wine`,import_submit_other:`Import {count} wines`,import_submit_none:`Import`,import_turned:`Wine {items} matches an existing wine and now adds to it. Please check and import again.`,import_turned_here:`This wine already exists, so the bottles now go to it. Please check.`,import_similar_match:`Recognized as this wine, although the label reads a little differently. Please check that it is the same wine.`,import_similar_exists:`Similar wines are in the cellar. If this is one of them, choose “Add to an existing wine”.`,import_target_missing:`The chosen wine no longer exists. Choose another one or create a new wine.`,import_too_many:`A wine cannot have more than {maximum} bottles.`,import_exists:`This wine already exists. Add the bottles to it instead.`,import_twice:`Same wine as wine {item}. Remove one or change it.`,import_too_large:`At most {maximum} wines can be imported at once.`,error_name_required:`Please enter a name.`,error_too_long:`At most 160 characters.`,error_note_too_long:`At most 500 characters.`,error_location_too_long:`At most 60 characters.`,error_control_chars:`Control characters are not allowed.`,error_year:`Please enter a year from 1900 to 2200.`,error_vintage_required:`Please enter the vintage or change the vintage kind.`,error_size:`Please enter a whole number from 50 to 30000 ml.`,error_value:`Amount up to €100000 with at most two decimals and no thousands separator.`,error_window_incomplete:`Please enter both years or leave both empty.`,error_window_order:`The end must not be before the start.`,error_quantity_create:`Please enter a whole number from 1 to 1000.`,error_quantity_multi:`Please enter a whole number from 1 to 1000.`,error_quantity_remove:`There are not that many bottles.`,error_quantity_max:`A wine cannot have more than 1000 bottles.`,error_quantity_set:`Please enter a whole number from 0 to 1000.`,server_invalid_input:`Invalid input. Nothing was changed.`,server_forbidden:`You are not allowed to do this.`,server_not_found:`The wine was not found.`,server_conflict:`The inventory changed in the meantime. Please check and confirm again.`,server_duplicate:`A wine with the same details already exists.`,server_undo_unavailable:`Undo is no longer possible because the inventory has changed since.`,server_storage_error:`Saving failed. The inventory was reloaded and the action counts as not done.`,server_ai_unavailable:`The AI is not available.`,server_connection_lost:`Connection lost. After reconnecting, please check whether the change was saved.`,server_offline:`No connection. Nothing was sent.`,server_not_loaded:`The Wine Inventory integration is not loaded.`,server_unknown:`Unexpected error.`,server_detail:`Server message: {message}`,exc_in_wine:`Wine {position}: {text}`,exc_in_consumption:`Consumption entry {position}: {text}`,exc_in_acquisition:`Acquisition entry {position}: {text}`,exc_in_archived:`Archived wine {position}: {text}`,exc_in_item:`Wine {item}: {text}`,exc_ai_unavailable:`The AI is not available: switched off, not reachable, failed or no answer within 60 seconds.`,exc_ai_answer_unusable:`The AI gave no usable answer.`,exc_ai_not_configured:`No AI is set up for capture. An administrator can choose one in the integration options.`,exc_fallback_not_configured:`No fallback AI is set up.`,exc_photo_not_supported:`The chosen AI cannot read photos.`,exc_image_invalid:`Photo {item} could not be read. Please use a JPEG, PNG or WebP image.`,exc_image_too_large:`Photo {item} is too large (at most {max_mib} MiB).`,exc_not_a_label:`The photos do not show a wine label.`,exc_analyze_input:`Send either a text or one to {max} photos.`,exc_no_suggestions:`The AI found no supplementary data for this wine.`,exc_dish_invalid:`Describe the dish in 1 to 500 characters.`,exc_no_stock:`There are no wines in stock to choose from.`,exc_backup_not_json:`Backup: not valid JSON.`,exc_backup_not_text:`Backup: JSON text required.`,exc_backup_unknown_format:`Backup: unknown format.`,exc_backup_too_old:`Backup: format {version} comes from a version before 0.11.0 and can no longer be restored. Restore it with release 0.12.5 and export again.`,exc_backup_unsupported_version:`Backup: this format version is not supported.`,exc_context_invalid:`Choose the knowledge from own, profile, rules, producer and records.`,exc_control_characters:`{field}: control characters are not allowed.`,exc_delete_needs_empty:`A wine can only be deleted at quantity 0.`,exc_duplicate_wine_id:`Wine {position}: the ID occurs more than once.`,exc_field_required:`{field}: required.`,exc_fields_missing:`Wine: fields are missing.`,exc_flag_required:`{field}: boolean required.`,exc_import_item_invalid:`Item {item} cannot be imported.`,exc_import_items:`Import: 1 to {maximum} items required.`,exc_invalid_delta:`The change must be a whole number from -{maximum} to {maximum}, but not 0.`,exc_invalid_integer:`{field}: whole number from {min} to {max} required.`,exc_invalid_revision:`{field}: whole number from 0 required.`,exc_invalid_target:`Enter a wine name.`,exc_invalid_timestamp:`{field}: UTC timestamp (ISO 8601) required.`,exc_invalid_wine_id:`ID: UUID version 4 required.`,exc_list_required:`Wine list: list required.`,exc_name_ambiguous:`{count} variants match {name}. Use the wine ID or add the vintage.`,exc_name_not_found:`No wine found with the name {name} and this vintage.`,exc_object_required:`{subject}: object required.`,exc_quantity_above_maximum:`A wine can have at most {maximum} bottles.`,exc_quantity_below_zero:`Not enough bottles. The stock is {quantity}.`,exc_count_changed:`The stock changed in the meantime. It is now {quantity}.`,exc_restore_unconfirmed:`The restore must be confirmed.`,exc_stored_state_incomplete:`Stored state: information is missing.`,exc_text_required:`{field}: text required.`,exc_text_too_long:`{field}: at most {max} characters.`,exc_too_many_wines:`At most {maximum} wine variants are possible.`,exc_unknown_fields:`{subject}: unknown or disallowed fields.`,exc_unknown_value:`{field}: unknown value.`,exc_vintage_mismatch:`Vintage: give it exactly when the vintage kind is “known”.`,exc_window_incomplete:`Drinking window: give start and end together or not at all.`,exc_window_order:`Drinking window: the start is after the end.`,exc_window_source_mismatch:`Drinking window source: “unknown” exactly when no drinking window is given.`,fieldname_name:`Name`,fieldname_producer:`Producer`,fieldname_vintage:`Vintage`,fieldname_vintage_kind:`Vintage kind`,fieldname_wine_type:`Wine type`,fieldname_bottle_size_ml:`Bottle size`,fieldname_quantity:`Quantity`,fieldname_value_cents:`Value`,fieldname_drink_from:`Drinking window start`,fieldname_drink_until:`Drinking window end`,fieldname_maturity_source:`Drinking window source`,fieldname_region:`Region`,fieldname_grape:`Grape`,fieldname_note:`Note`,fieldname_location:`Storage place`,fieldname_added_at:`Added at`,fieldname_updated_at:`Updated at`,fieldname_counted_at:`Counted at`,fieldname_expected:`Expected quantity`,fieldname_revision:`Revision`,fieldname_wine_id:`Wine ID`,fieldname_confirm_duplicate:`Confirm duplicate`,fieldname_confirmed:`Confirmation`,fieldname_text:`Text`,fieldname_images:`Photos`,fieldname_ai_entity:`AI entity`,fieldname_items:`Wines to import`,fieldname_add:`Bottles to add`,fieldname_fields:`Details`,fieldname_dish:`Dish`,subject_wine:`Wine`,subject_change:`Change`,subject_stored_state:`Stored state`,subject_consumption:`Consumption entry`,subject_acquisition:`Acquisition entry`,subject_origin:`Origin`,ai_menu:`AI actions`,filter_sheet:`Filter and sorting`,filter_sheet_changed:`Filter and sorting (changed)`,filter_reset:`Reset`,filter_done:`Done`,empty_invite:`Add the first bottle to start your inventory.`,section_wine:`Wine`,section_details:`Details`,section_window_value:`Drinking window and value`,reason_drunk:`Drunk`,reason_gifted:`Gifted`,reason_other:`Other`,reason_inline_drunk:`drunk`,reason_inline_gifted:`gifted`,reason_inline_other:`other`,reason_title:`Reason for removal`,reason_legend:`Reason`,reason_when_removing:`Reason, if bottles are removed`,reason_note:`Note (optional)`,reason_note_hint:`For example “for Anna”. Up to 500 characters.`,reason_delete_entry:`Delete entry`,reason_delete_title:`Delete entry?`,reason_delete_text:`The entry is removed from the consumption log. The stock stays as it is.`,reason_entry_line:`{count} removed on {date}`,consumption_title:`Consumed`,consumption_summary_drunk:`{count} drunk`,consumption_summary_gifted:`{count} gifted`,consumption_summary_other:`{count} other`,consumption_entry:`{date}: {count} × {reason}`,consumption_entry_open:`Change the reason of this entry: {entry}`,toast_reason:`Reason`,error_note:`Please use up to 500 characters on one line.`,delete_text_log:`{wine} will be permanently removed from the catalog, together with its consumption log. This cannot be undone.`,delete_text_history_one:`{wine} leaves the catalog. Its history (1 entry) is kept.`,delete_text_history_other:`{wine} leaves the catalog. Its history ({count} entries) is kept.`,delete_archive:`Remove from catalog`,delete_with_history:`Delete with history`,exc_archive_list_required:`Archive: list required.`,exc_archive_too_large:`At most {maximum} archived wines are possible.`,exc_archive_wine_not_empty:`Archived wine {position}: the quantity must be 0.`,exc_archive_wine_unused:`Archived wine {position}: it has no consumption entry.`,exc_at_invalid:`{field}: ISO 8601 time with offset required.`,exc_at_too_old:`{field}: not before {year}.`,exc_at_in_future:`{field}: not in the future.`,fieldname_at:`Booked at`,exc_consumption_not_found:`The consumption entry was not found.`,exc_reason_needs_withdrawal:`A reason or a note is only possible when removing bottles.`,exc_consumption_fields_missing:`Consumption entry: fields are missing.`,exc_consumption_list_required:`Consumption log: list required.`,exc_consumption_wine_unknown:`Consumption entry {position}: the wine does not exist.`,exc_duplicate_consumption_id:`Consumption entry {position}: the ID occurs more than once.`,exc_too_many_consumption:`At most {maximum} consumption entries are possible.`,view_label:`View`,view_stock:`Stock`,view_history:`History`,history_search_placeholder:`Wine, producer or note`,history_reasons:`Reason`,history_wine_remove:`Show all wines instead of {wine}`,history_export_csv:`Export CSV`,history_month:`{month} · {bottles}`,history_count:`{count} ×`,history_archived:`no longer in the catalog`,history_rating:`Rating: {rating} of 5`,history_empty:`Nothing consumed yet.`,history_no_matches:`No entries for this selection.`,history_loading:`Loading history …`,history_load_failed:`The history could not be loaded.`,history_more:`Show older entries`,history_loading_more:`Loading older entries …`,history_entry_open:`Change entry: {entry}`,history_chart_years:`Bottles per year`,history_chart_bar:`{period}: {bottles}`,history_chart_bar_detail:`{period}: {bottles} ({details})`,reason_date:`Date`,error_date:`Choose a day from 1900 until today.`,reason_rating:`Rating (optional)`,reason_rating_stars_one:`1 star`,reason_rating_stars_other:`{count} stars`,reason_rating_clear:`No rating`,reason_go_to_wine:`Go to wine`,consumption_show_history:`Show in history`,exc_restore_payload_required:`Restore: send the export either as text or compressed.`,exc_restore_too_large:`The export is larger than {maximum} MiB after decompressing and cannot be restored.`,exc_restore_bad_encoding:`The compressed export could not be read.`,fieldname_rating:`Rating`,fieldname_year:`Year`,fieldname_reason:`Reason`,fieldname_query:`Search`,fieldname_limit:`Page size`,fieldname_before:`Entry`,fieldname_entry_id:`Entry ID`,fieldname_language:`Language`,fieldname_with_history:`With history`,fieldname_json:`Export`,fieldname_json_gzip:`Compressed export`,stats_loading:`Loading statistics …`,stats_runway:`The stock lasts about {years} years at the pace of the last 12 months.`,stats_runway_none:`Nothing consumed in the last 12 months.`,stats_runway_empty:`There are no bottles in stock.`,climate_title:`Cellar climate`,climate_temperature:`Temperature`,climate_humidity:`Humidity`,climate_target:`Target {range}`,climate_status_in_range:`In range`,climate_status_too_warm:`Too warm`,climate_status_too_cold:`Too cold`,climate_status_too_humid:`Too humid`,climate_status_too_dry:`Too dry`,climate_status_no_data:`No data`,climate_reason_temperature_high:`too warm`,climate_reason_temperature_low:`too cold`,climate_reason_humidity_high:`too humid`,climate_reason_humidity_low:`too dry`,climate_reason_no_data:`no data`,climate_last:`last {value}`,climate_last_at:`last {value} at {time}`,climate_yesterday:`yesterday {time}`,climate_dated:`{date}, {time}`,climate_range_label:`Period of the chart`,climate_range_24h:`24 hours`,climate_range_7d:`7 days`,climate_period_24h:`last 24 hours`,climate_period_7d:`last 7 days`,climate_min_max:`Min. {min} · Max. {max}`,climate_humidity_min_max:`Humidity: Min. {min} · Max. {max}`,climate_from_24h:`since {when}`,climate_from_7d:`hourly, since {when}`,climate_chart_summary:`Temperature, {period}: lowest {min}, highest {max}. Target range {range}.`,climate_loading:`Loading history …`,climate_no_history:`No history available.`,climate_since_line:`Out of range since {time} ({reason}).`,climate_out_of_range:`Out of range ({reason}).`,climate_since_no_data:`No data since {time}.`,climate_no_data_line:`No data from the sensor.`,climate_end_temperature_high:`The warning ends when the temperature is below {limit} again.`,climate_end_temperature_low:`The warning ends when the temperature is above {limit} again.`,climate_end_humidity_high:`The warning ends when the humidity is below {limit} again.`,climate_end_humidity_low:`The warning ends when the humidity is above {limit} again.`,climate_end_no_data:`The warning ends when the sensor reports a value in range again.`,climate_warning:`Climate warning`,climate_warning_sub:`Reports values that stay outside the range for more than {minutes} minutes.`,climate_warning_sub_one:`Reports values that stay outside the range for more than 1 minute.`,climate_warning_sub_now:`Reports values outside the range at once.`,climate_warning_off:`Warning off: the problem entity stays off, so there is no banner and no notification. Values and chart stay visible.`,climate_warning_hint:`Switch it off, for example while airing the cellar. Switching it on again restarts the delay.`,climate_banner:`Cellar climate: {reason} since {time} ({value})`,climate_banner_plain:`Cellar climate: {reason} since {time}`,climate_banner_value:`Cellar climate: {reason} ({value})`,climate_banner_bare:`Cellar climate: {reason}`,stats_runway_basis:`{stock} in stock, {consumed} in the last 12 months`,stats_by_type:`Drunk by wine type`,stats_type_item:`{type}: {bottles}`,stats_top_regions:`Top regions`,stats_top_grapes:`Top grapes`,stats_top_producers:`Top producers`,stats_best_rated:`Best rated`,stats_rating_average:`{average} of 5`,stats_ratings_one:`1 rating`,stats_ratings_other:`{count} ratings`,stats_who:`Who`,history_person:`Person`,history_all_people:`All people`,history_person_unknown:`Unknown`,history_person_removed:`Removed user`,history_by_person:`by {person}`,section_reserved:`Reserved`,reserved_count:`Reserved bottles`,reserved_of_stock:`of {quantity}`,reserved_decrease:`Reserve one bottle fewer`,reserved_increase:`Reserve one bottle more`,reserved_hint:`Reserved bottles are left out of the priority and of “What goes with …?”. Removing bottles works as before.`,reserved_note:`Note (optional)`,reserved_note_hint:`For example “for Christmas”. Up to 160 characters on one line.`,reserved_label:`{count} reserved`,reserved_label_note:`{count} reserved: {note}`,summary_reserved:`{count} reserved`,error_reserved_note:`Please use up to 160 characters on one line.`,error_reserved_above:`Not more than the stock can be reserved.`,exc_reserved_above_quantity:`The stock is {quantity}. No more bottles can be reserved.`,fieldname_reserved:`Reserved`,fieldname_reserved_note:`Reservation note`,fieldname_user_id:`Person`,view_stats:`Statistics`,view_review:`Review`,period_label:`Period`,period_12m:`Last 12 months`,period_year_to_date:`{year} to date`,period_all:`All time`,review_tiles:`Consumed in the period`,review_average:`{amount} per bottle on average`,review_chart_months:`Bottles per month`,review_empty:`Nothing consumed in this period.`,review_load_failed:`The review could not be loaded.`,stats_tiles:`Stock`,stats_wines:`Wines in stock`,stats_runway_title:`How long the stock lasts`,stats_by_maturity:`By maturity`,stats_stock_by_type:`By wine type`,stats_countries:`Countries`,stats_regions:`Regions`,stats_vintages:`Vintages`,stats_decade:`{decade}s`,stats_vintage_non_vintage:`Non-vintage`,stats_vintage_unknown:`Vintage unknown`,stats_places:`Storage places`,stats_reservations:`Reservations`,stats_reserved_of:`{count} of {quantity} reserved`,exc_period_conflict:`Give either a year or a start and an end day, not both.`,exc_period_invalid:`{field}: a day as YYYY-MM-DD is required; the end must not be before the start.`,fieldname_start:`Start`,fieldname_end:`End`,toast_origin:`Origin`,toast_origin_recorded:`Origin recorded: {wine}.`,origin_title:`Origin`,origin_add_title:`Add origin`,origin_legend:`Where do the bottles come from?`,origin_type_bought:`Bought`,origin_type_gift:`Gift`,origin_type_other:`Other`,origin_source_bought:`Shop or winery`,origin_source_gift:`From whom`,origin_source_other:`How`,origin_source_hint:`Optional. Suggestions come from earlier entries.`,origin_price:`Price per bottle (€)`,origin_price_keeps:`The reference value of the wine stays {value}. In the editor you can use the price as reference value.`,origin_price_sets:`The price becomes the reference value of the wine, which has none yet.`,origin_date:`Date`,origin_note:`Note (optional)`,origin_note_hint:`For example “for a birthday” or an order number. Up to 500 characters on one line.`,origin_count:`Number of bottles`,origin_count_hint:`The bottles are already in stock; the stock does not change. At most {quantity}.`,origin_entry_line_one:`1 bottle added on {date}`,origin_entry_line_other:`{count} bottles added on {date}`,origin_entry_line_afterwards_one:`1 bottle recorded afterwards on {date}`,origin_entry_line_afterwards_other:`{count} bottles recorded afterwards on {date}`,origin_afterwards:`recorded afterwards`,origin_delete_title:`Delete entry?`,origin_delete_text:`The entry is removed from the acquisition log. The stock does not change.`,error_source:`Please use up to 100 characters on one line.`,error_origin_count:`Enter a whole number from 1 up to the stock.`,origin_summary_bought:`{count} bought`,origin_summary_gift:`{count} gift`,origin_summary_other:`{count} other`,origin_none:`No origin recorded`,origin_add:`Add origin`,origin_entry_open:`Change the origin of this entry: {entry}`,origin_line_bought:`{count} × bought`,origin_line_gift:`{count} × gift`,origin_line_gift_from:`{count} × from {source}`,origin_line_other:`{count} × other`,origin_last_paid:`Last paid: {price}`,origin_use_value:`Use as reference value`,origin_section_quantity:`Origin when adding bottles`,origin_section_create:`Origin`,origin_all:`Origin for all`,origin_all_date:`Order date`,origin_all_hint_read:`Read from the text. It applies to every wine; each wine's price is its own.`,origin_all_hint_empty:`A photo gives no origin. You can fill in the fields; they apply to every wine.`,origin_all_hint_none:`The text names no shop or date. You can fill in the fields; they apply to every wine.`,dir_label:`Show`,dir_out:`Withdrawals`,dir_in:`Additions`,history_in_empty:`Nothing added yet.`,history_in_types:`Origin`,history_in_search_placeholder:`Wine, producer, source or note`,history_in_entry_open:`Change the origin of this entry: {entry}`,additions_title:`Additions`,additions_tiles:`Added in the period`,additions_spent:`Spent`,additions_unpriced:`({count} without price)`,additions_average:`{amount} per bought bottle on average`,additions_shops:`Top shops`,additions_givers:`Gift from`,additions_empty:`Nothing added in this period.`,exc_acquisition_not_found:`The acquisition entry was not found.`,exc_origin_needs_addition:`An origin is only possible when adding bottles.`,exc_price_needs_purchase:`A price is only possible for bought bottles.`,exc_filter_wrong_direction:`{field}: this filter does not exist for this direction.`,exc_acquisition_above_stock:`Not more than the stock ({quantity}) can be recorded afterwards.`,exc_acquisition_fields_missing:`Acquisition entry: fields are missing.`,exc_acquisition_list_required:`Acquisition log: list required.`,exc_too_many_acquisitions:`At most {maximum} acquisition entries are possible.`,exc_duplicate_acquisition_id:`Acquisition entry {position}: the ID occurs more than once.`,exc_acquisition_wine_unknown:`Acquisition entry {position}: the wine does not exist.`,fieldname_source_type:`Origin type`,fieldname_source:`Source`,fieldname_price_cents:`Price per bottle`,fieldname_count:`Number of bottles`,fieldname_direction:`Direction`,fieldname_origin_note:`Origin note`,fieldname_stock_neutral:`Recorded afterwards`,field_tags:`Tags`,tags_hint:`Up to 8 tags, at most 24 characters each. Commit a tag with Enter or a comma.`,tags_max_hint:`At most 8 tags`,tags_remove:`Remove tag {tag}`,tags_suggestions:`Tags in use`,tags_suggestion:`Add tag {tag} ({wines})`,tags_wines_one:`1 wine`,tags_wines_other:`{count} wines`,error_tag_comma:`A tag cannot contain a comma.`,error_tag_too_long:`A tag has at most 24 characters.`,error_tags_max:`At most 8 tags.`,filter_tags:`Tags`,filter_tags_none:`No tag chosen: all wines.`,filter_tags_result_one:`1 wine with {tags}.`,filter_tags_result_other:`{count} wines with {tags}.`,filter_tags_and:`and`,tag_quoted:`“{tag}”`,filter_tags_group:`Tag filter`,filter_tag_remove:`Remove tag filter “{tag}”`,result_tags:`Tags: {tags}`,row_tags:`Tags: {tags}`,tags_manage:`Manage tags`,tags_empty:`No tags yet. Add them in the editor of a wine.`,tags_rename:`Rename tag {tag}`,tags_rename_field:`New name for tag {tag}`,tags_rename_save:`Save new name`,tags_rename_cancel:`Cancel renaming`,tags_merge_hint:`“{tag}” exists already: the two tags are merged.`,tags_archived_hint:`Archived wines keep their tags and are changed too.`,tags_delete:`Remove tag {tag}`,tags_delete_title:`Remove tag`,tags_delete_text_one:`Remove “{tag}” from 1 wine? The wine stays.`,tags_delete_text_other:`Remove “{tag}” from {count} wines? The wines stay.`,tags_delete_confirm:`Remove tag`,tags_conflict:`The inventory changed in the meantime. The list is up to date; please try again.`,toast_tag_renamed:`Renamed tag “{from}” to “{to}”.`,toast_tag_deleted:`Removed tag “{tag}”.`,filter_open:`Open`,result_count_open_one:`1 wine with an open bottle`,result_count_open_other:`{count} wines with an open bottle`,opened_scope_hint:`With several open bottles of one wine, Finished ends the oldest; the editor lets you choose.`,summary_open:`{count} open`,section_opened:`Open bottles`,opened_summary:`{count} open · {age}`,opened_label_today:`Opened today`,opened_label_one:`Open for 1 day`,opened_label_other:`Open for {count} days`,opened_label_several:`{count} open · oldest {age}`,opened_label_state:`{label} – {state}`,opened_age_today:`today`,opened_age_one:`1 day`,opened_age_other:`{count} days`,opened_state_fresh:`fresh`,opened_state_last_day:`drink today`,opened_state_past:`past its usual time`,opened_preservation_standard:`Resealed`,opened_preservation_gas:`With gas (Coravin)`,opened_type_unknown:`Wine`,opened_type_red:`Red wine`,opened_type_white:`White wine`,opened_type_rose:`Rosé wine`,opened_type_sparkling:`Sparkling wine`,opened_type_dessert:`Dessert wine`,opened_type_fortified:`Fortified wine`,opened_type_orange:`Orange wine`,opened_type_other:`Wine`,opened_span_range:`{min}–{max} days`,opened_span_days_one:`1 day`,opened_span_days_other:`{count} days`,opened_span_upto_weeks:`up to about {weeks} weeks`,opened_span_upto_days:`up to {max} days`,opened_hint_standard:`{type}, resealed and chilled, usually keeps {span}.`,opened_hint_gas:`{type}, with gas (Coravin), usually keeps {span}.`,opened_hint_taste:`Taste before serving.`,serving_temperature:`Serve at {range}`,serving_decant_hour:`decant about 1 hour`,serving_decant_half_hour:`open about 30 minutes before`,serving_decant_sediment:`decant shortly before serving, leaving the sediment in the bottle`,serving_glass_tulip:`tulip or white wine glass`,serving_glass_white:`white wine glass`,serving_glass_white_large:`large white wine glass`,serving_glass_sherry:`small sherry glass`,serving_glass_port:`small port glass`,serving_glass_dessert:`small dessert wine glass`,serving_glass_burgundy:`Burgundy glass`,serving_glass_bordeaux:`Bordeaux glass`,serving_glass_red:`red wine glass`,serving_rule_of_thumb:`Rule of thumb.`,opened_add:`Open a bottle`,opened_finish:`Finished`,opened_finish_label:`Finished: {entry}`,opened_record_open:`Change open bottle: {entry}`,opened_row_label:`Open bottle: {label}`,open_title:`Open a bottle`,open_edit_title:`Open bottle`,open_stock_line:`{type} · Stock: {bottles}`,open_date:`Opened on`,open_preservation:`Storage`,open_note:`Note (optional)`,open_note_hint:`For example “dinner with friends”.`,open_withdraw:`Take one bottle out of the stock`,open_withdraw_on:`Booked as “drunk”. Stock afterwards: {stock}.`,open_withdraw_off:`Only recorded; the stock stays {stock}. Book the bottle later with −.`,open_withdraw_none:`No bottle in stock: recorded without taking it from the stock.`,open_submit:`Open`,error_opened_note:`The note: one line, at most 160 characters.`,toast_opened:`Opened a bottle: {wine}. Stock {stock}.`,toast_marked_open:`Marked as open: {wine}.`,toast_finished:`Finished: {wine}.`,toast_mark_open:`Mark as open`,delete_text_opened_one:`Its open bottle is removed with it.`,delete_text_opened_other:`Its {count} open bottles are removed with it.`,exc_in_opened:`Open bottle {position}: {text}`,exc_tags_list_required:`{field}: a list is required.`,exc_too_many_tags:`{field}: at most {maximum} tags are possible.`,exc_tag_comma:`{field}: a tag cannot contain a comma.`,exc_opened_fields_missing:`Open bottle: fields are missing.`,exc_opened_list_required:`Open bottles: a list is required.`,exc_too_many_opened:`At most {maximum} open bottles are possible.`,exc_duplicate_opened_id:`Open bottle {position}: the ID occurs more than once.`,exc_opened_wine_unknown:`Open bottle {position}: the wine does not exist.`,exc_opened_not_found:`The open bottle was not found.`,exc_tag_not_found:`No wine has this tag.`,exc_no_open_bottle:`This wine has no open bottle.`,exc_climate_not_configured:`The cellar climate is not set up.`,exc_climate_warning_failed:`The cellar climate warning could not be switched.`,fieldname_tags:`Tags`,fieldname_preservation:`Storage`,fieldname_opened_at:`Opened on`,fieldname_withdraw:`Take out of stock`,fieldname_from:`Old name`,fieldname_to:`New name`,fieldname_tag:`Tag`,subject_opened:`Open bottle`},de:{title:`Weinkeller`,open_menu:`Seitenleiste öffnen`,add:`Hinzufügen`,more_menu:`Weitere Aktionen`,restore_menu:`Sicherung wiederherstellen …`,settings_menu:`Integration einstellen`,capture_text:`Aus Text`,capture_photo:`Foto`,summary_bottles:`Flaschen`,summary_priority:`Priorität`,summary_value:`Wert`,summary_priority_wines_one:`in 1 Wein`,summary_priority_wines_other:`in {count} Weinen`,value_approx:`ca. {amount}`,value_unvalued:`({count} ohne Wert)`,value_unknown:`unbekannt`,search:`Suche`,search_placeholder:`Name, Erzeuger, Jahrgang, Tag`,filter_label:`Filter`,filter_all:`Alle`,filter_priority:`Priorität`,filter_ready:`Trinkreif`,filter_taken:`Entnommen`,type_filter:`Weinart`,type_all:`Alle Weinarten`,location_all:`Alle Lagerorte`,location_none:`Ohne Lagerort`,sort:`Sortierung`,sort_name:`Name`,sort_vintage:`Jahrgang`,sort_priority:`Priorität`,no_vintage:`ohne Jahrgang`,quantity_decrease:`Eine Flasche entnehmen: {wine}`,quantity_increase:`Eine Flasche hinzufügen: {wine}`,quantity_open:`Bestand {count}, Mehrmenge oder Ist-Korrektur: {wine}`,status_unknown:`Unbekannt`,status_too_early:`Noch lagern`,status_too_early_next:`Noch lagern – ab nächstem Jahr`,status_past_window:`Trinkfenster überschritten`,status_due_soon:`Bald trinken`,status_ready:`Trinkreif`,source_manual:`manuell`,source_source_text:`aus Text`,source_ai_estimate:`KI-Schätzung`,type_unknown:`Unbekannt`,type_red:`Rot`,type_white:`Weiß`,type_rose:`Rosé`,type_sparkling:`Schaumwein`,type_dessert:`Süßwein`,type_fortified:`Likörwein`,type_orange:`Orange`,type_other:`Sonstige`,loading:`Bestand wird geladen …`,load_failed:`Der Bestand konnte nicht geladen werden.`,outdated:`Die Anzeige ist möglicherweise veraltet.`,retry:`Erneut versuchen`,connection_lost:`Keine Verbindung. Änderungen sind gesperrt, bis die Verbindung wieder steht.`,reloading:`Verbindung steht wieder, der Bestand wird neu geladen …`,empty:`Noch keine Weine erfasst.`,empty_stock:`Kein Wein auf Lager. Alle Einträge stehen im Katalog.`,no_matches:`Keine Treffer.`,result_count_one:`1 Eintrag`,result_count_other:`{count} Einträge`,bottles_one:`1 Flasche`,bottles_other:`{count} Flaschen`,toast_added_one:`1 Flasche hinzugefügt: {wine}. Bestand {stock}.`,toast_added_other:`{count} Flaschen hinzugefügt: {wine}. Bestand {stock}.`,toast_removed_one:`1 Flasche entnommen: {wine} ({reason}). Bestand {stock}.`,toast_removed_other:`{count} Flaschen entnommen: {wine} ({reason}). Bestand {stock}.`,toast_set:`Bestand gesetzt: {wine}. Bestand {stock}.`,toast_undone:`Rückgängig gemacht: {wine}. Bestand {stock}.`,toast_created:`Neu angelegt: {wine} ({bottles}).`,toast_saved:`Gespeichert: {wine}.`,toast_deleted:`Gelöscht: {wine}.`,toast_archived:`Aus dem Katalog entfernt: {wine}. Die Historie bleibt erhalten.`,toast_exported:`Export erstellt: {filename}`,toast_restored:`Bestand wiederhergestellt.`,toast_imported_one:`1 Wein importiert ({bottles}).`,toast_imported_other:`{count} Weine importiert ({bottles}).`,toast_import_undone:`Import rückgängig gemacht.`,toast_error:`{wine}: {message}`,undo:`Rückgängig`,dismiss:`Meldung schließen`,close:`Schließen`,cancel:`Abbrechen`,back:`Zurück`,save:`Speichern`,field_name:`Name`,field_producer:`Erzeuger`,field_vintage:`Jahrgang`,field_quantity:`Menge`,field_size:`Flaschengröße`,field_custom_size:`Größe in ml`,field_vintage_kind:`Jahrgangsangabe`,vintage_kind_known:`mit Jahrgang`,vintage_kind_non_vintage:`jahrgangslos (NV)`,vintage_kind_unknown:`unbekannt`,size_custom:`andere Größe`,field_type:`Weinart`,field_value:`Richtwert je Flasche in €`,field_window:`Trinkfenster`,field_drink_from:`von (Jahr)`,field_drink_until:`bis (Jahr)`,window_origin:`Herkunft: {source}`,window_origin_changed:`Geänderte Angaben gelten als manuell.`,field_region:`Region`,field_grape:`Rebsorte oder Cuvée`,field_location:`Lagerort`,field_note:`Notiz`,more_fields:`Weitere Angaben`,size_line:`Flaschengröße: {size}`,change:`Ändern`,hint_future_vintage:`Hinweis: Der Jahrgang liegt nach dem nächsten Jahr.`,add_title:`Wein hinzufügen`,add_submit:`Anlegen`,similar_title:`Ähnliche Weine im Bestand`,similar_stock:`Bestand {count}`,take_over:`Zugang +{count}`,take_over_label:`Zugang {count} zu {wine}`,duplicate_title:`Wein bereits vorhanden`,duplicate_create_text:`Name, Erzeuger, Jahrgang und Flaschengröße stimmen mit einem vorhandenen Wein überein. Beim Zugang bleiben dessen Angaben unverändert.`,duplicate_save_text:`Nach dieser Änderung stimmen Name, Erzeuger, Jahrgang und Flaschengröße mit einem anderen Wein überein. Es wird nichts automatisch zusammengeführt.`,duplicate_unlisted:`Der Server meldet einen vorhandenen Wein mit denselben Angaben.`,duplicate_create_anyway:`Als getrennte Variante anlegen`,duplicate_save_anyway:`Als getrennte Variante speichern`,duplicate_open_existing:`Zugang zum vorhandenen Wein buchen`,duplicate_open_hint:`Beim Wechsel zum vorhandenen Wein werden die Eingaben hier verworfen.`,edit_title:`Wein bearbeiten`,stock_line:`Bestand: {bottles}`,conflict_notice:`Der Bestand wurde inzwischen geändert. Die Anzeige ist neu geladen, die Eingaben sind erhalten. Bitte prüfen und erneut bestätigen.`,entry_conflict_notice:`Dieser Eintrag wurde inzwischen geändert. Er ist neu geladen, die Eingaben sind verworfen. Bitte prüfen und die Änderung erneut vornehmen.`,wine_gone:`Dieser Wein ist nicht mehr vorhanden.`,new_vintage:`Als neuen Jahrgang anlegen`,delete:`Wein löschen`,delete_only_zero:`Löschen geht nur bei Bestand 0.`,delete_title:`Wein löschen?`,delete_text:`{wine} wird endgültig aus dem Katalog gelöscht. Das lässt sich nicht rückgängig machen.`,delete_confirm:`Endgültig löschen`,window_title:`Was passiert mit dem Trinkfenster?`,window_text:`Angaben zum Wein oder die Weinart haben sich geändert. Bisheriges Trinkfenster: {from}–{until}.`,window_keep:`Fenster behalten`,window_change:`Fenster ändern`,window_remove:`Fenster löschen`,quantity_title:`Bestand ändern`,multi_title:`Zugang oder Entnahme`,multi_count:`Anzahl Flaschen`,multi_add:`Zugang`,multi_remove:`Entnahme`,set_title:`Ist-Korrektur`,set_label:`Neuer Bestand`,set_submit:`Menge setzen`,export_button:`Export herunterladen`,restore_title:`Sicherung wiederherstellen`,restore_text:`Ersetzt den gesamten Bestand durch den Inhalt einer Exportdatei.`,restore_file:`Exportdatei auswählen`,restore_confirm_title:`Bestand ersetzen?`,restore_confirm_text:`Datei „{file}“: {fileWines} Einträge, {fileBottles} Flaschen. Aktuell: {wines} Einträge, {bottles} Flaschen. Der aktuelle Bestand wird vollständig ersetzt und vorher als Sicherung auf dem Server abgelegt.`,restore_confirm:`Bestand ersetzen`,restore_bad_file:`Die Datei ist keine Exportdatei von Wine Inventory.`,restore_too_large:`Die Datei ist zu groß (höchstens {max} MiB).`,text_title:`Aus Text erfassen`,text_intro:`Bestellbestätigung, Rechnung oder Webseite einfügen. Die KI schlägt die enthaltenen Weine vor; gespeichert wird erst nach deiner Bestätigung.`,text_privacy:`Vor dem Senden bitte Adresse, Kundennummer und andere persönliche Angaben aus dem Text löschen.`,text_label:`Kauftext`,text_counter:`{count} / {max} Zeichen`,text_over_limit:`Der Text ist zu lang. Bitte kürzen.`,text_send_note:`Gesendet wird erst mit „Analysieren“. Dann geht der Text an {entity}.`,photo_title:`Per Foto erfassen`,photo_intro:`Etikett fotografieren oder ein Foto auswählen. Auf dem Rückenetikett stehen oft Rebsorte und Trinkempfehlung.`,photo_front:`Vorderetikett (erforderlich)`,photo_back:`Rückenetikett (optional)`,photo_take:`Foto aufnehmen`,photo_choose:`Bild auswählen`,photo_turn_left:`Nach links drehen`,photo_turn_right:`Nach rechts drehen`,photo_remove:`Entfernen`,photo_preparing:`Foto wird vorbereitet …`,photo_unreadable:`Dieses Bild lässt sich nicht lesen. Bitte ein JPEG-, PNG- oder WebP-Foto verwenden.`,photo_too_large:`Dieses Foto ist auch verkleinert zu groß.`,photo_send_note:`Gesendet wird erst mit „Analysieren“. Dann gehen die Fotos nur für diese Analyse an {entity}; sie werden nicht gespeichert.`,analyze:`Analysieren`,analyzing:`Analyse mit {entity} … Das kann bis zu einer Minute dauern.`,analyzing_close:`Du kannst abbrechen oder den Dialog schließen; das Ergebnis wird dann verworfen.`,analyze_nothing_text:`Im Text wurde kein Wein erkannt.`,analyze_nothing_photo:`Auf den Fotos wurde kein Wein erkannt.`,fallback_title:`KI nicht erreichbar`,fallback_question_text:`Mit der Ersatz-KI {entity} erneut versuchen? Der Text wird dann dorthin gesendet.`,fallback_question_photo:`Mit der Ersatz-KI {entity} erneut versuchen? Die Fotos werden dann dorthin gesendet.`,fallback_confirm:`Ersatz-KI verwenden`,ai_manual_hint:`Du kannst den Wein weiterhin von Hand erfassen.`,ai_manual_button:`Von Hand erfassen`,ai_asking:`Frage bei {entity} an … Das kann bis zu einer Minute dauern.`,ai_asking_cancel:`Du kannst abbrechen; die Antwort wird dann verworfen.`,fallback_question_enrich:`Mit der Ersatz-KI {entity} erneut versuchen? Die Angaben zum Wein werden dann dorthin gesendet.`,fallback_question_pair:`Mit der Ersatz-KI {entity} erneut versuchen? Das Gericht und die Weine im Bestand werden dann dorthin gesendet.`,enrich_button:`Mit KI ergänzen`,enrich_title:`Mit KI ergänzen`,enrich_send_note:`Name, Erzeuger, Jahrgang, Weinart, Größe, Region und Rebsorte gehen an {entity}. Sie antwortet aus eigenem Wissen; die Angaben können falsch sein.`,enrich_source:`Vorschlag von {entity}. Die Angaben können falsch sein; übernimm nur, was passt.`,enrich_current:`Bisher`,enrich_suggested:`Vorschlag`,enrich_empty_value:`leer`,enrich_nothing_new:`Die KI schlägt nichts vor, was nicht schon ausgefüllt ist.`,enrich_apply:`Übernehmen`,enrich_applied:`In das Formular übernommen. Gespeichert wird erst mit „Speichern“.`,enrich_window_reason:`KI-Schätzung: {reason}`,enrich_hint:`Faustregel für {style}: {from}–{until}`,enrich_hint_differs:`Der Vorschlag weicht davon ab.`,pair_button:`Was passt zu …?`,pair_title:`Was passt zu …?`,pair_intro:`Beschreibe das Gericht. Die KI wählt bis zu drei Weine aus deinem Bestand.`,pair_label:`Gericht`,pair_placeholder:`z. B. Lammbraten mit Rosmarin`,pair_over_limit:`Höchstens {max} Zeichen.`,pair_send_note:`Gesendet wird erst mit „Vorschlagen“. Dann gehen das Gericht und deine Weine im Bestand (Name, Erzeuger, Jahrgang, Weinart, Region, Rebsorte, Status) an {entity}.`,pair_suggest:`Vorschlagen`,pair_result_intro:`Vorschlag von {entity} für: {dish}`,pair_none:`Nichts in deinem Bestand passt.`,pair_open_hint:`Tippe auf einen Wein, um ihn zu öffnen. Hier wird nichts gebucht.`,pair_again:`Anderes Gericht`,scan_button:`Flasche scannen`,scan_title:`Flasche scannen`,scan_intro:`Fotografiere das Vorderetikett. Der Wein wird in deinem Bestand gesucht; gebucht wird nichts ohne deinen Tipp.`,scan_send_note:`Das Foto geht an {entity} und wird nicht gespeichert.`,scan_reading:`Dieser Wein wird gesucht …`,scan_several:`Mehrere Weine passen. Wähle die Flasche in deiner Hand:`,scan_other_vintage:`anderer Jahrgang`,scan_not_in_stock:`Nicht in deinem Bestand.`,scan_recognized:`Erkannt: {name}`,scan_add:`Hinzufügen`,scan_search:`Suchen`,scan_again:`Neu scannen`,scan_take_one:`Eine entnehmen`,scan_open:`Öffnen`,scan_details:`Details`,scan_wine_gone:`Dieser Wein ist nicht mehr in der Liste.`,take_title:`Dieser Wein`,stocktake_menu:`Inventur`,stocktake_title:`Inventur`,stocktake_intro:`Wähle einen Ort, zähle seine Flaschen und bestätige jeden Wein mit ✓. Der Bestand wird sofort berichtigt; in die Protokolle kommt nichts.`,stocktake_all:`Alle Orte`,stocktake_wines_one:`1 Wein`,stocktake_wines_other:`{count} Weine`,stocktake_counted:`gezählt {since}`,stocktake_not_counted:`nicht vollständig gezählt`,stocktake_nothing:`nichts im Bestand`,stocktake_show_empty:`Auch leere zeigen`,stocktake_empty_place:`Hier liegt kein Wein.`,stocktake_confirm:`Zählung von {wine} bestätigen`,stocktake_changed:`Inzwischen geändert: jetzt {quantity}. Neu zählen und bestätigen.`,stocktake_add:`Wein hinzufügen`,stocktake_finish:`Abschließen`,stocktake_summary:`{counted} von {total} gezählt`,stocktake_corrected:`{corrected} korrigiert (−{minus}, +{plus} Flaschen)`,stocktake_other_place:`Anderer Ort`,suggest_button:`Was machen wir auf?`,suggest_title:`Was machen wir auf?`,suggest_loading:`Der Bestand wird durchgesehen …`,suggest_narrow:`Vorschläge eingrenzen`,suggest_still_open:`Noch offen: {wine} · {days}`,suggest_open_hint:`Tippe auf einen Wein, um seine Details zu öffnen.`,suggest_none:`Gerade ist nichts trinkreif.`,suggest_all_shown:`Mehr ist gerade nicht trinkreif.`,suggest_others:`Weitere zeigen`,suggest_start_again:`Von vorn`,suggest_reason_past_window:`Trinkfenster seit {year} vorbei`,suggest_reason_due_soon:`Trinkfenster endet {year}`,suggest_reason_ready:`Trinkreif seit {year}`,suggest_reason_no_window:`Kein Trinkfenster`,suggest_reason_last_drunk:`Zuletzt geöffnet {since}`,suggest_reason_never_drunk:`Noch nie geöffnet`,suggest_reason_bottles_one:`Noch 1 Flasche`,suggest_reason_bottles_other:`Noch {count} Flaschen`,suggest_since_today:`heute`,suggest_since_yesterday:`gestern`,suggest_since_days_one:`vor 1 Tag`,suggest_since_days_other:`vor {count} Tagen`,suggest_since_months_one:`vor 1 Monat`,suggest_since_months_other:`vor {count} Monaten`,suggest_since_years_one:`vor 1 Jahr`,suggest_since_years_other:`vor {count} Jahren`,import_title:`Prüfen und importieren`,import_source:`Erkannt von {entity}.`,import_intro:`Bitte die Vorschläge prüfen. Gespeichert wird erst beim Import.`,import_skipped_one:`1 Position ohne verwendbaren Namen wurde ausgelassen.`,import_skipped_other:`{count} Positionen ohne verwendbaren Namen wurden ausgelassen.`,import_item:`Wein {item}`,import_remove:`Wein {item} aus dem Import entfernen`,not_recognized:`nicht erkannt`,import_choice:`Wohin die Flaschen gehen`,import_add:`Zugang zu vorhandenem Wein`,import_add_none:`Zugang zu vorhandenem Wein (keiner gefunden)`,import_target:`Vorhandener Wein`,import_stock_change:`Bestand {from} → {to}`,import_overwrite:`Stammdaten überschreiben`,import_overwrite_off:`Der vorhandene Wein behält seine Angaben; nur die Flaschen kommen dazu.`,import_overwrite_on:`Erkannte Weinart, Richtwert, Trinkfenster, Region und Rebsorte ersetzen die bisherigen. Name, Erzeuger, Jahrgang und Größe bleiben.`,import_new:`Als neuen Wein anlegen`,import_empty:`Keine Weine mehr zum Importieren.`,import_submit_one:`1 Wein importieren`,import_submit_other:`{count} Weine importieren`,import_submit_none:`Importieren`,import_turned:`Wein {items} stimmt mit einem vorhandenen Wein überein und ist jetzt ein Zugang dazu. Bitte prüfen und erneut importieren.`,import_turned_here:`Dieser Wein ist bereits vorhanden; die Flaschen gehen jetzt als Zugang dorthin. Bitte prüfen.`,import_similar_match:`Als dieser Wein erkannt, obwohl das Etikett etwas anders gelesen wurde. Bitte prüfen, ob es derselbe Wein ist.`,import_similar_exists:`Im Keller gibt es ähnliche Weine. Ist es einer davon, „Zugang zu vorhandenem Wein“ wählen.`,import_target_missing:`Der gewählte Wein ist nicht mehr vorhanden. Bitte einen anderen wählen oder neu anlegen.`,import_too_many:`Mehr als {maximum} Flaschen je Wein sind nicht möglich.`,import_exists:`Dieser Wein ist bereits vorhanden. Bitte die Flaschen als Zugang buchen.`,import_twice:`Derselbe Wein wie Wein {item}. Bitte einen entfernen oder ändern.`,import_too_large:`Höchstens {maximum} Weine je Import sind möglich.`,error_name_required:`Bitte einen Namen eingeben.`,error_too_long:`Höchstens 160 Zeichen.`,error_note_too_long:`Höchstens 500 Zeichen.`,error_location_too_long:`Höchstens 60 Zeichen.`,error_control_chars:`Steuerzeichen sind nicht erlaubt.`,error_year:`Bitte ein Jahr von 1900 bis 2200 eingeben.`,error_vintage_required:`Bitte den Jahrgang eingeben oder die Jahrgangsangabe ändern.`,error_size:`Bitte eine ganze Zahl von 50 bis 30000 ml eingeben.`,error_value:`Betrag bis 100000 € mit höchstens zwei Nachkommastellen, ohne Tausenderpunkt.`,error_window_incomplete:`Bitte beide Jahre eingeben oder beide leer lassen.`,error_window_order:`Das Ende darf nicht vor dem Beginn liegen.`,error_quantity_create:`Bitte eine ganze Zahl von 1 bis 1000 eingeben.`,error_quantity_multi:`Bitte eine ganze Zahl von 1 bis 1000 eingeben.`,error_quantity_remove:`So viele Flaschen sind nicht vorhanden.`,error_quantity_max:`Mehr als 1000 Flaschen je Wein sind nicht möglich.`,error_quantity_set:`Bitte eine ganze Zahl von 0 bis 1000 eingeben.`,server_invalid_input:`Ungültige Eingabe. Es wurde nichts geändert.`,server_forbidden:`Keine Berechtigung für diese Aktion.`,server_not_found:`Der Wein wurde nicht gefunden.`,server_conflict:`Der Bestand wurde inzwischen geändert. Bitte prüfen und erneut bestätigen.`,server_duplicate:`Ein Wein mit denselben Angaben ist bereits vorhanden.`,server_undo_unavailable:`Rückgängig ist nicht mehr möglich, weil sich der Bestand seitdem geändert hat.`,server_storage_error:`Speichern fehlgeschlagen. Der Bestand wurde neu geladen, die Aktion gilt als nicht ausgeführt.`,server_ai_unavailable:`Die KI ist nicht erreichbar.`,server_connection_lost:`Verbindung verloren. Ob die Änderung gespeichert wurde, bitte nach dem Neuverbinden prüfen.`,server_offline:`Keine Verbindung. Es wurde nichts gesendet.`,server_not_loaded:`Die Integration Wine Inventory ist nicht geladen.`,server_unknown:`Unerwarteter Fehler.`,server_detail:`Meldung des Servers: {message}`,exc_in_wine:`Wein {position}: {text}`,exc_in_consumption:`Entnahmeeintrag {position}: {text}`,exc_in_acquisition:`Zugangseintrag {position}: {text}`,exc_in_archived:`Archivierter Wein {position}: {text}`,exc_in_item:`Wein {item}: {text}`,exc_ai_unavailable:`Die KI ist nicht erreichbar: ausgeschaltet, nicht verbunden, mit Fehler oder ohne Antwort binnen 60 Sekunden.`,exc_ai_answer_unusable:`Die KI hat keine verwendbare Antwort geliefert.`,exc_ai_not_configured:`Für die Erfassung ist keine KI eingerichtet. Ein Administrator kann sie in den Optionen der Integration wählen.`,exc_fallback_not_configured:`Es ist keine Ersatz-KI eingerichtet.`,exc_photo_not_supported:`Die gewählte KI kann keine Fotos lesen.`,exc_image_invalid:`Foto {item} ließ sich nicht lesen. Bitte ein JPEG-, PNG- oder WebP-Bild verwenden.`,exc_image_too_large:`Foto {item} ist zu groß (höchstens {max_mib} MiB).`,exc_not_a_label:`Die Fotos zeigen kein Weinetikett.`,exc_analyze_input:`Entweder einen Text oder ein bis {max} Fotos senden.`,exc_no_suggestions:`Die KI hat keine ergänzenden Angaben zu diesem Wein gefunden.`,exc_dish_invalid:`Beschreibe das Gericht mit 1 bis 500 Zeichen.`,exc_no_stock:`Es sind keine Weine im Bestand, aus denen gewählt werden kann.`,exc_backup_not_json:`Sicherung: kein gültiges JSON.`,exc_backup_not_text:`Sicherung: JSON-Text erforderlich.`,exc_backup_unknown_format:`Sicherung: unbekanntes Format.`,exc_backup_too_old:`Sicherung: Das Format {version} stammt aus einer Version vor 0.11.0 und kann nicht mehr wiederhergestellt werden. Stelle es mit dem Release 0.12.5 wieder her und exportiere erneut.`,exc_backup_unsupported_version:`Sicherung: Diese Formatversion wird nicht unterstützt.`,exc_context_invalid:`Wähle das Wissen aus own, profile, rules, producer und records.`,exc_control_characters:`{field}: Steuerzeichen sind nicht erlaubt.`,exc_delete_needs_empty:`Löschen ist nur bei Menge 0 möglich.`,exc_duplicate_wine_id:`Wein {position}: Die ID kommt mehrfach vor.`,exc_field_required:`{field}: Pflichtfeld.`,exc_fields_missing:`Wein: Es fehlen Felder.`,exc_flag_required:`{field}: Wahrheitswert erforderlich.`,exc_import_item_invalid:`Position {item} kann nicht importiert werden.`,exc_import_items:`Import: 1 bis {maximum} Positionen erforderlich.`,exc_invalid_delta:`Die Änderung muss eine ganze Zahl von -{maximum} bis {maximum} sein, aber nicht 0.`,exc_invalid_integer:`{field}: ganze Zahl von {min} bis {max} erforderlich.`,exc_invalid_revision:`{field}: ganze Zahl ab 0 erforderlich.`,exc_invalid_target:`Bitte einen Weinnamen angeben.`,exc_invalid_timestamp:`{field}: Zeitstempel in UTC (ISO 8601) erforderlich.`,exc_invalid_wine_id:`ID: UUID Version 4 erforderlich.`,exc_list_required:`Weinliste: Liste erforderlich.`,exc_name_ambiguous:`{count} Varianten passen zu {name}. Bitte die Wein-ID verwenden oder den Jahrgang ergänzen.`,exc_name_not_found:`Kein Wein mit dem Namen {name} und diesem Jahrgang gefunden.`,exc_object_required:`{subject}: Objekt erforderlich.`,exc_quantity_above_maximum:`Höchstens {maximum} Flaschen je Wein sind möglich.`,exc_quantity_below_zero:`Nicht genug Flaschen. Der Bestand ist {quantity}.`,exc_count_changed:`Der Bestand hat sich inzwischen geändert. Er ist jetzt {quantity}.`,exc_restore_unconfirmed:`Die Wiederherstellung muss bestätigt werden.`,exc_stored_state_incomplete:`Speicherstand: Es fehlen Angaben.`,exc_text_required:`{field}: Text erforderlich.`,exc_text_too_long:`{field}: höchstens {max} Zeichen.`,exc_too_many_wines:`Höchstens {maximum} Weinvarianten sind möglich.`,exc_unknown_fields:`{subject}: unbekannte oder nicht erlaubte Felder.`,exc_unknown_value:`{field}: unbekannter Wert.`,exc_vintage_mismatch:`Jahrgang: genau dann angeben, wenn die Jahrgangsangabe „bekannt“ ist.`,exc_window_incomplete:`Trinkfenster: Beginn und Ende nur gemeinsam angeben.`,exc_window_order:`Trinkfenster: Der Beginn liegt nach dem Ende.`,exc_window_source_mismatch:`Herkunft des Trinkfensters: „unbekannt“ genau dann, wenn kein Trinkfenster angegeben ist.`,fieldname_name:`Name`,fieldname_producer:`Erzeuger`,fieldname_vintage:`Jahrgang`,fieldname_vintage_kind:`Jahrgangsangabe`,fieldname_wine_type:`Weinart`,fieldname_bottle_size_ml:`Flaschengröße`,fieldname_quantity:`Menge`,fieldname_value_cents:`Richtwert`,fieldname_drink_from:`Trinkfenster-Beginn`,fieldname_drink_until:`Trinkfenster-Ende`,fieldname_maturity_source:`Herkunft des Trinkfensters`,fieldname_region:`Region`,fieldname_grape:`Rebsorte`,fieldname_note:`Notiz`,fieldname_location:`Lagerort`,fieldname_added_at:`Anlagezeitpunkt`,fieldname_updated_at:`Änderungszeitpunkt`,fieldname_counted_at:`Zählzeitpunkt`,fieldname_expected:`Erwartete Menge`,fieldname_revision:`Revision`,fieldname_wine_id:`Wein-ID`,fieldname_confirm_duplicate:`Duplikat bestätigen`,fieldname_confirmed:`Bestätigung`,fieldname_text:`Text`,fieldname_images:`Fotos`,fieldname_ai_entity:`KI-Entität`,fieldname_items:`Zu importierende Weine`,fieldname_add:`Zugang`,fieldname_fields:`Angaben`,fieldname_dish:`Gericht`,subject_wine:`Wein`,subject_change:`Änderung`,subject_stored_state:`Speicherstand`,subject_consumption:`Entnahmeeintrag`,subject_acquisition:`Zugangseintrag`,subject_origin:`Herkunft`,ai_menu:`KI-Aktionen`,filter_sheet:`Filter und Sortierung`,filter_sheet_changed:`Filter und Sortierung (geändert)`,filter_reset:`Zurücksetzen`,filter_done:`Fertig`,empty_invite:`Füge die erste Flasche hinzu, um mit dem Bestand zu beginnen.`,section_wine:`Wein`,section_details:`Details`,section_window_value:`Trinkfenster und Wert`,reason_drunk:`Getrunken`,reason_gifted:`Verschenkt`,reason_other:`Anderweitig`,reason_inline_drunk:`getrunken`,reason_inline_gifted:`verschenkt`,reason_inline_other:`anderweitig`,reason_title:`Grund der Entnahme`,reason_legend:`Grund`,reason_when_removing:`Grund, wenn Flaschen entnommen werden`,reason_note:`Notiz (optional)`,reason_note_hint:`Zum Beispiel „für Anna“. Bis zu 500 Zeichen.`,reason_delete_entry:`Eintrag löschen`,reason_delete_title:`Eintrag löschen?`,reason_delete_text:`Der Eintrag wird aus dem Verbrauchsprotokoll entfernt. Der Bestand bleibt unverändert.`,reason_entry_line:`{count} entnommen am {date}`,consumption_title:`Verbraucht`,consumption_summary_drunk:`{count} getrunken`,consumption_summary_gifted:`{count} verschenkt`,consumption_summary_other:`{count} anderweitig`,consumption_entry:`{date}: {count} × {reason}`,consumption_entry_open:`Grund dieses Eintrags ändern: {entry}`,toast_reason:`Grund`,error_note:`Bitte höchstens 500 Zeichen in einer Zeile.`,delete_text_log:`{wine} wird zusammen mit dem Verbrauchsprotokoll endgültig aus dem Katalog gelöscht. Das lässt sich nicht rückgängig machen.`,delete_text_history_one:`{wine} verlässt den Katalog. Die Historie (1 Eintrag) bleibt erhalten.`,delete_text_history_other:`{wine} verlässt den Katalog. Die Historie ({count} Einträge) bleibt erhalten.`,delete_archive:`Aus dem Katalog entfernen`,delete_with_history:`Mit Historie löschen`,exc_archive_list_required:`Archiv: Liste erforderlich.`,exc_archive_too_large:`Höchstens {maximum} archivierte Weine sind möglich.`,exc_archive_wine_not_empty:`Archivierter Wein {position}: Die Menge muss 0 sein.`,exc_archive_wine_unused:`Archivierter Wein {position}: Er hat keinen Verbrauchseintrag.`,exc_at_invalid:`{field}: Zeitangabe nach ISO 8601 mit Zeitzonenversatz erforderlich.`,exc_at_too_old:`{field}: nicht vor {year}.`,exc_at_in_future:`{field}: nicht in der Zukunft.`,fieldname_at:`Gebucht am`,exc_consumption_not_found:`Der Verbrauchseintrag wurde nicht gefunden.`,exc_reason_needs_withdrawal:`Grund und Notiz sind nur beim Entnehmen von Flaschen möglich.`,exc_consumption_fields_missing:`Verbrauchseintrag: Felder fehlen.`,exc_consumption_list_required:`Verbrauchsprotokoll: Liste erforderlich.`,exc_consumption_wine_unknown:`Verbrauchseintrag {position}: Der Wein existiert nicht.`,exc_duplicate_consumption_id:`Verbrauchseintrag {position}: Die ID kommt mehrfach vor.`,exc_too_many_consumption:`Höchstens {maximum} Verbrauchseinträge sind möglich.`,view_label:`Ansicht`,view_stock:`Bestand`,view_history:`Historie`,history_search_placeholder:`Wein, Erzeuger oder Notiz`,history_reasons:`Grund`,history_wine_remove:`Alle Weine statt {wine} zeigen`,history_export_csv:`CSV exportieren`,history_month:`{month} · {bottles}`,history_count:`{count} ×`,history_archived:`nicht mehr im Katalog`,history_rating:`Bewertung: {rating} von 5`,history_empty:`Noch nichts verbraucht.`,history_no_matches:`Keine Einträge für diese Auswahl.`,history_loading:`Historie wird geladen …`,history_load_failed:`Die Historie konnte nicht geladen werden.`,history_more:`Ältere Einträge anzeigen`,history_loading_more:`Ältere Einträge werden geladen …`,history_entry_open:`Eintrag ändern: {entry}`,history_chart_years:`Flaschen pro Jahr`,history_chart_bar:`{period}: {bottles}`,history_chart_bar_detail:`{period}: {bottles} ({details})`,reason_date:`Datum`,error_date:`Bitte einen Tag zwischen 1900 und heute wählen.`,reason_rating:`Bewertung (optional)`,reason_rating_stars_one:`1 Stern`,reason_rating_stars_other:`{count} Sterne`,reason_rating_clear:`Keine Bewertung`,reason_go_to_wine:`Zum Wein`,consumption_show_history:`In der Historie zeigen`,exc_restore_payload_required:`Wiederherstellung: Den Export entweder als Text oder komprimiert senden.`,exc_restore_too_large:`Der Export ist entpackt größer als {maximum} MiB und kann nicht wiederhergestellt werden.`,exc_restore_bad_encoding:`Der komprimierte Export konnte nicht gelesen werden.`,fieldname_rating:`Bewertung`,fieldname_year:`Jahr`,fieldname_reason:`Grund`,fieldname_query:`Suche`,fieldname_limit:`Seitengröße`,fieldname_before:`Eintrag`,fieldname_entry_id:`Eintrags-ID`,fieldname_language:`Sprache`,fieldname_with_history:`Mit Historie`,fieldname_json:`Export`,fieldname_json_gzip:`Komprimierter Export`,stats_loading:`Statistik wird geladen …`,stats_runway:`Der Vorrat reicht beim Tempo der letzten 12 Monate etwa {years} Jahre.`,stats_runway_none:`In den letzten 12 Monaten wurde nichts verbraucht.`,stats_runway_empty:`Es sind keine Flaschen im Bestand.`,climate_title:`Kellerklima`,climate_temperature:`Temperatur`,climate_humidity:`Luftfeuchte`,climate_target:`Ziel {range}`,climate_status_in_range:`Im Bereich`,climate_status_too_warm:`Zu warm`,climate_status_too_cold:`Zu kalt`,climate_status_too_humid:`Zu feucht`,climate_status_too_dry:`Zu trocken`,climate_status_no_data:`Keine Daten`,climate_reason_temperature_high:`zu warm`,climate_reason_temperature_low:`zu kalt`,climate_reason_humidity_high:`zu feucht`,climate_reason_humidity_low:`zu trocken`,climate_reason_no_data:`keine Daten`,climate_last:`zuletzt {value}`,climate_last_at:`zuletzt {value} um {time}`,climate_yesterday:`gestern {time}`,climate_dated:`{date}, {time}`,climate_range_label:`Zeitraum des Diagramms`,climate_range_24h:`24 Stunden`,climate_range_7d:`7 Tage`,climate_period_24h:`letzte 24 Stunden`,climate_period_7d:`letzte 7 Tage`,climate_min_max:`Min. {min} · Max. {max}`,climate_humidity_min_max:`Luftfeuchte: Min. {min} · Max. {max}`,climate_from_24h:`seit {when}`,climate_from_7d:`stündlich, seit {when}`,climate_chart_summary:`Temperatur, {period}: niedrigster Wert {min}, höchster Wert {max}. Zielbereich {range}.`,climate_loading:`Verlauf wird geladen …`,climate_no_history:`Kein Verlauf verfügbar.`,climate_since_line:`Außerhalb des Bereichs seit {time} ({reason}).`,climate_out_of_range:`Außerhalb des Bereichs ({reason}).`,climate_since_no_data:`Keine Daten seit {time}.`,climate_no_data_line:`Keine Daten vom Sensor.`,climate_end_temperature_high:`Die Warnung endet, wenn die Temperatur wieder unter {limit} liegt.`,climate_end_temperature_low:`Die Warnung endet, wenn die Temperatur wieder über {limit} liegt.`,climate_end_humidity_high:`Die Warnung endet, wenn die Luftfeuchte wieder unter {limit} liegt.`,climate_end_humidity_low:`Die Warnung endet, wenn die Luftfeuchte wieder über {limit} liegt.`,climate_end_no_data:`Die Warnung endet, wenn der Sensor wieder einen Wert im Bereich meldet.`,climate_warning:`Klimawarnung`,climate_warning_sub:`Meldet Werte, die länger als {minutes} Minuten außerhalb liegen.`,climate_warning_sub_one:`Meldet Werte, die länger als 1 Minute außerhalb liegen.`,climate_warning_sub_now:`Meldet Werte außerhalb des Bereichs sofort.`,climate_warning_off:`Warnung aus: Die Problem-Entität bleibt aus, es gibt kein Banner und keine Benachrichtigung. Werte und Diagramm bleiben sichtbar.`,climate_warning_hint:`Den Schalter etwa beim Lüften des Kellers ausschalten. Beim Wiedereinschalten beginnt die Verzögerung neu.`,climate_banner:`Kellerklima: {reason} seit {time} ({value})`,climate_banner_plain:`Kellerklima: {reason} seit {time}`,climate_banner_value:`Kellerklima: {reason} ({value})`,climate_banner_bare:`Kellerklima: {reason}`,stats_runway_basis:`{stock} im Bestand, {consumed} in den letzten 12 Monaten`,stats_by_type:`Getrunken nach Weinart`,stats_type_item:`{type}: {bottles}`,stats_top_regions:`Top-Regionen`,stats_top_grapes:`Top-Rebsorten`,stats_top_producers:`Top-Erzeuger`,stats_best_rated:`Am besten bewertet`,stats_rating_average:`{average} von 5`,stats_ratings_one:`1 Bewertung`,stats_ratings_other:`{count} Bewertungen`,stats_who:`Wer`,history_person:`Person`,history_all_people:`Alle Personen`,history_person_unknown:`Unbekannt`,history_person_removed:`Entfernter Benutzer`,history_by_person:`von {person}`,section_reserved:`Reserviert`,reserved_count:`Reservierte Flaschen`,reserved_of_stock:`von {quantity}`,reserved_decrease:`Eine Flasche weniger reservieren`,reserved_increase:`Eine Flasche mehr reservieren`,reserved_hint:`Reservierte Flaschen zählen nicht zur Priorität und nicht zu „Was passt zu …?“. Entnehmen geht wie bisher.`,reserved_note:`Notiz (optional)`,reserved_note_hint:`Zum Beispiel „für Weihnachten“. Bis zu 160 Zeichen in einer Zeile.`,reserved_label:`{count} reserviert`,reserved_label_note:`{count} reserviert: {note}`,summary_reserved:`{count} reserviert`,error_reserved_note:`Bitte höchstens 160 Zeichen in einer Zeile.`,error_reserved_above:`Es kann nicht mehr als der Bestand reserviert werden.`,exc_reserved_above_quantity:`Der Bestand ist {quantity}. Es können nicht mehr Flaschen reserviert werden.`,fieldname_reserved:`Reserviert`,fieldname_reserved_note:`Reservierungsnotiz`,fieldname_user_id:`Person`,view_stats:`Statistik`,view_review:`Rückblick`,period_label:`Zeitraum`,period_12m:`Letzte 12 Monate`,period_year_to_date:`{year} bis heute`,period_all:`Gesamter Zeitraum`,review_tiles:`Verbraucht im Zeitraum`,review_average:`Im Schnitt {amount} pro Flasche`,review_chart_months:`Flaschen pro Monat`,review_empty:`In diesem Zeitraum wurde nichts verbraucht.`,review_load_failed:`Der Rückblick konnte nicht geladen werden.`,stats_tiles:`Bestand`,stats_wines:`Weine im Bestand`,stats_runway_title:`Wie lange der Vorrat reicht`,stats_by_maturity:`Nach Trinkreife`,stats_stock_by_type:`Nach Weinart`,stats_countries:`Länder`,stats_regions:`Regionen`,stats_vintages:`Jahrgänge`,stats_decade:`{decade}er`,stats_vintage_non_vintage:`Ohne Jahrgang`,stats_vintage_unknown:`Jahrgang unbekannt`,stats_places:`Lagerorte`,stats_reservations:`Reservierungen`,stats_reserved_of:`{count} von {quantity} reserviert`,exc_period_conflict:`Entweder ein Jahr oder Start- und Endtag angeben, nicht beides.`,exc_period_invalid:`{field}: Tag im Format JJJJ-MM-TT erforderlich; das Ende darf nicht vor dem Beginn liegen.`,fieldname_start:`Beginn`,fieldname_end:`Ende`,toast_origin:`Herkunft`,toast_origin_recorded:`Herkunft nachgetragen: {wine}.`,origin_title:`Herkunft`,origin_add_title:`Herkunft nachtragen`,origin_legend:`Woher kommen die Flaschen?`,origin_type_bought:`Gekauft`,origin_type_gift:`Geschenkt`,origin_type_other:`Anderweitig`,origin_source_bought:`Händler oder Weingut`,origin_source_gift:`Von wem`,origin_source_other:`Wie`,origin_source_hint:`Freiwillig. Vorschläge kommen aus früheren Einträgen.`,origin_price:`Preis je Flasche (€)`,origin_price_keeps:`Der Richtwert des Weins bleibt {value}. Im Editor lässt sich der Preis als Richtwert übernehmen.`,origin_price_sets:`Der Preis wird als Richtwert des Weins übernommen, der noch keinen hat.`,origin_date:`Datum`,origin_note:`Notiz (optional)`,origin_note_hint:`Zum Beispiel „Zum Geburtstag“ oder eine Bestellnummer. Bis zu 500 Zeichen in einer Zeile.`,origin_count:`Anzahl Flaschen`,origin_count_hint:`Die Flaschen liegen schon im Bestand; der Bestand ändert sich nicht. Höchstens {quantity}.`,origin_entry_line_one:`1 Flasche hinzugefügt am {date}`,origin_entry_line_other:`{count} Flaschen hinzugefügt am {date}`,origin_entry_line_afterwards_one:`1 Flasche nachgetragen am {date}`,origin_entry_line_afterwards_other:`{count} Flaschen nachgetragen am {date}`,origin_afterwards:`nachgetragen`,origin_delete_title:`Eintrag löschen?`,origin_delete_text:`Der Eintrag wird aus dem Zugangsprotokoll entfernt. Der Bestand ändert sich nicht.`,error_source:`Bitte höchstens 100 Zeichen in einer Zeile.`,error_origin_count:`Bitte eine ganze Zahl von 1 bis zum Bestand eingeben.`,origin_summary_bought:`{count} gekauft`,origin_summary_gift:`{count} geschenkt`,origin_summary_other:`{count} anderweitig`,origin_none:`Keine Herkunft erfasst`,origin_add:`Herkunft nachtragen`,origin_entry_open:`Herkunft dieses Eintrags ändern: {entry}`,origin_line_bought:`{count} × gekauft`,origin_line_gift:`{count} × geschenkt`,origin_line_gift_from:`{count} × von {source}`,origin_line_other:`{count} × anderweitig`,origin_last_paid:`Zuletzt bezahlt: {price}`,origin_use_value:`Als Richtwert übernehmen`,origin_section_quantity:`Herkunft, wenn Flaschen hinzukommen`,origin_section_create:`Herkunft`,origin_all:`Herkunft für alle`,origin_all_date:`Bestelldatum`,origin_all_hint_read:`Aus dem Text gelesen. Gilt für jeden Wein; den Preis hat jeder Wein selbst.`,origin_all_hint_empty:`Ein Foto liefert keine Herkunft. Die Felder lassen sich ausfüllen und gelten für jeden Wein.`,origin_all_hint_none:`Der Text nennt weder Händler noch Datum. Die Felder lassen sich ausfüllen und gelten für jeden Wein.`,dir_label:`Anzeige`,dir_out:`Entnahmen`,dir_in:`Zugänge`,history_in_empty:`Noch nichts hinzugefügt.`,history_in_types:`Herkunft`,history_in_search_placeholder:`Wein, Erzeuger, Quelle oder Notiz`,history_in_entry_open:`Herkunft dieses Eintrags ändern: {entry}`,additions_title:`Zugänge`,additions_tiles:`Hinzugekommen im Zeitraum`,additions_spent:`Ausgegeben`,additions_unpriced:`({count} ohne Preis)`,additions_average:`Im Schnitt {amount} je gekaufter Flasche`,additions_shops:`Top-Händler`,additions_givers:`Geschenkt von`,additions_empty:`In diesem Zeitraum ist nichts hinzugekommen.`,exc_acquisition_not_found:`Der Zugangseintrag wurde nicht gefunden.`,exc_origin_needs_addition:`Eine Herkunft ist nur beim Hinzufügen von Flaschen möglich.`,exc_price_needs_purchase:`Ein Preis ist nur bei gekauften Flaschen möglich.`,exc_filter_wrong_direction:`{field}: Diesen Filter gibt es für diese Richtung nicht.`,exc_acquisition_above_stock:`Es können höchstens so viele Flaschen nachgetragen werden, wie im Bestand sind ({quantity}).`,exc_acquisition_fields_missing:`Zugangseintrag: Felder fehlen.`,exc_acquisition_list_required:`Zugangsprotokoll: Liste erforderlich.`,exc_too_many_acquisitions:`Höchstens {maximum} Zugangseinträge sind möglich.`,exc_duplicate_acquisition_id:`Zugangseintrag {position}: Die ID kommt mehrfach vor.`,exc_acquisition_wine_unknown:`Zugangseintrag {position}: Der Wein existiert nicht.`,fieldname_source_type:`Art der Herkunft`,fieldname_source:`Quelle`,fieldname_price_cents:`Preis je Flasche`,fieldname_count:`Anzahl Flaschen`,fieldname_direction:`Richtung`,fieldname_origin_note:`Notiz zur Herkunft`,fieldname_stock_neutral:`Nachgetragen`,field_tags:`Tags`,tags_hint:`Bis zu 8 Tags mit höchstens 24 Zeichen. Mit Enter oder Komma übernehmen.`,tags_max_hint:`Höchstens 8 Tags`,tags_remove:`Tag {tag} entfernen`,tags_suggestions:`Benutzte Tags`,tags_suggestion:`Tag {tag} hinzufügen ({wines})`,tags_wines_one:`1 Wein`,tags_wines_other:`{count} Weine`,error_tag_comma:`Ein Tag darf kein Komma enthalten.`,error_tag_too_long:`Ein Tag hat höchstens 24 Zeichen.`,error_tags_max:`Höchstens 8 Tags.`,filter_tags:`Tags`,filter_tags_none:`Kein Tag gewählt: alle Weine.`,filter_tags_result_one:`1 Wein mit {tags}.`,filter_tags_result_other:`{count} Weine mit {tags}.`,filter_tags_and:`und`,tag_quoted:`„{tag}“`,filter_tags_group:`Tag-Filter`,filter_tag_remove:`Tag-Filter „{tag}“ entfernen`,result_tags:`Tags: {tags}`,row_tags:`Tags: {tags}`,tags_manage:`Tags verwalten`,tags_empty:`Noch keine Tags. Sie lassen sich im Editor eines Weins vergeben.`,tags_rename:`Tag {tag} umbenennen`,tags_rename_field:`Neuer Name für den Tag {tag}`,tags_rename_save:`Neuen Namen speichern`,tags_rename_cancel:`Umbenennen abbrechen`,tags_merge_hint:`„{tag}“ gibt es schon: Die beiden Tags werden zusammengelegt.`,tags_archived_hint:`Archivierte Weine behalten ihre Tags und werden mit geändert.`,tags_delete:`Tag {tag} entfernen`,tags_delete_title:`Tag entfernen`,tags_delete_text_one:`„{tag}“ von 1 Wein entfernen? Der Wein bleibt.`,tags_delete_text_other:`„{tag}“ von {count} Weinen entfernen? Die Weine bleiben.`,tags_delete_confirm:`Tag entfernen`,tags_conflict:`Der Bestand wurde inzwischen geändert. Die Liste ist aktuell, bitte noch einmal versuchen.`,toast_tag_renamed:`Tag „{from}“ in „{to}“ umbenannt.`,toast_tag_deleted:`Tag „{tag}“ entfernt.`,filter_open:`Geöffnet`,result_count_open_one:`1 Wein mit offener Flasche`,result_count_open_other:`{count} Weine mit offener Flasche`,opened_scope_hint:`Bei mehreren offenen Flaschen eines Weins beendet Ausgetrunken die älteste; im Editor wählt man selbst.`,summary_open:`{count} offen`,section_opened:`Geöffnete Flaschen`,opened_summary:`{count} geöffnet · {age}`,opened_label_today:`Heute geöffnet`,opened_label_one:`Offen seit 1 Tag`,opened_label_other:`Offen seit {count} Tagen`,opened_label_several:`{count} offen · älteste {age}`,opened_label_state:`{label} – {state}`,opened_age_today:`heute`,opened_age_one:`1 Tag`,opened_age_other:`{count} Tage`,opened_state_fresh:`frisch`,opened_state_last_day:`heute austrinken`,opened_state_past:`über die übliche Zeit`,opened_preservation_standard:`Verschlossen`,opened_preservation_gas:`Mit Gas (Coravin)`,opened_type_unknown:`Wein`,opened_type_red:`Rotwein`,opened_type_white:`Weißwein`,opened_type_rose:`Roséwein`,opened_type_sparkling:`Schaumwein`,opened_type_dessert:`Dessertwein`,opened_type_fortified:`Likörwein`,opened_type_orange:`Orangewein`,opened_type_other:`Wein`,opened_span_range:`{min}–{max} Tage`,opened_span_days_one:`1 Tag`,opened_span_days_other:`{count} Tage`,opened_span_upto_weeks:`bis etwa {weeks} Wochen`,opened_span_upto_days:`bis {max} Tage`,opened_hint_standard:`{type}, verschlossen und gekühlt, hält sich meist {span}.`,opened_hint_gas:`{type}, mit Gas (Coravin), hält sich meist {span}.`,opened_hint_taste:`Vor dem Einschenken probieren.`,serving_temperature:`Servieren bei {range}`,serving_decant_hour:`etwa 1 Stunde vorher dekantieren`,serving_decant_half_hour:`etwa 30 Minuten vorher öffnen`,serving_decant_sediment:`kurz vor dem Servieren dekantieren, Depot in der Flasche lassen`,serving_glass_tulip:`Tulpen- oder Weißweinglas`,serving_glass_white:`Weißweinglas`,serving_glass_white_large:`großes Weißweinglas`,serving_glass_sherry:`kleines Sherryglas`,serving_glass_port:`kleines Portweinglas`,serving_glass_dessert:`kleines Dessertweinglas`,serving_glass_burgundy:`Burgunderglas`,serving_glass_bordeaux:`Bordeauxglas`,serving_glass_red:`Rotweinglas`,serving_rule_of_thumb:`Faustregel.`,opened_add:`Flasche öffnen`,opened_finish:`Ausgetrunken`,opened_finish_label:`Ausgetrunken: {entry}`,opened_record_open:`Geöffnete Flasche ändern: {entry}`,opened_row_label:`Geöffnete Flasche: {label}`,open_title:`Flasche öffnen`,open_edit_title:`Geöffnete Flasche`,open_stock_line:`{type} · Bestand: {bottles}`,open_date:`Geöffnet am`,open_preservation:`Lagerung`,open_note:`Notiz (optional)`,open_note_hint:`Zum Beispiel „Abendessen mit Freunden“.`,open_withdraw:`Eine Flasche aus dem Bestand nehmen`,open_withdraw_on:`Wird als „getrunken“ gebucht. Bestand danach: {stock}.`,open_withdraw_off:`Nur merken, der Bestand bleibt {stock}. Mit − bucht man sie später ab.`,open_withdraw_none:`Keine Flasche im Bestand: nur gemerkt, ohne sie aus dem Bestand zu nehmen.`,open_submit:`Öffnen`,error_opened_note:`Die Notiz: eine Zeile mit höchstens 160 Zeichen.`,toast_opened:`Flasche geöffnet: {wine}. Bestand {stock}.`,toast_marked_open:`Als geöffnet gemerkt: {wine}.`,toast_finished:`Ausgetrunken: {wine}.`,toast_mark_open:`Als geöffnet merken`,delete_text_opened_one:`Die geöffnete Flasche wird mit gelöscht.`,delete_text_opened_other:`Die {count} geöffneten Flaschen werden mit gelöscht.`,exc_in_opened:`Geöffnete Flasche {position}: {text}`,exc_tags_list_required:`{field}: Liste erforderlich.`,exc_too_many_tags:`{field}: höchstens {maximum} Tags sind möglich.`,exc_tag_comma:`{field}: Ein Tag darf kein Komma enthalten.`,exc_opened_fields_missing:`Geöffnete Flasche: Es fehlen Felder.`,exc_opened_list_required:`Geöffnete Flaschen: Eine Liste ist erforderlich.`,exc_too_many_opened:`Höchstens {maximum} geöffnete Flaschen sind möglich.`,exc_duplicate_opened_id:`Geöffnete Flasche {position}: Die ID kommt mehrfach vor.`,exc_opened_wine_unknown:`Geöffnete Flasche {position}: Der Wein existiert nicht.`,exc_opened_not_found:`Die geöffnete Flasche wurde nicht gefunden.`,exc_tag_not_found:`Kein Wein hat diesen Tag.`,exc_no_open_bottle:`Dieser Wein hat keine geöffnete Flasche.`,exc_climate_not_configured:`Das Kellerklima ist nicht eingerichtet.`,exc_climate_warning_failed:`Die Klimawarnung konnte nicht umgeschaltet werden.`,fieldname_tags:`Tags`,fieldname_preservation:`Lagerung`,fieldname_opened_at:`Geöffnet am`,fieldname_withdraw:`Aus dem Bestand nehmen`,fieldname_from:`Alter Name`,fieldname_to:`Neuer Name`,fieldname_tag:`Tag`,subject_opened:`Geöffnete Flasche`}};function dl(e){return String(e??``).toLowerCase().split(`-`)[0]===`de`?`de`:`en`}function fl(e){let t=ul[e]??ul.en,n=(e,n={})=>(t[e]??ul.en[e]??e).replace(/\{(\w+)\}/g,(e,t)=>Object.hasOwn(n,t)?String(n[t]):e);return n.lang=ul[e]?e:`en`,n.has=e=>Object.hasOwn(t,e)||Object.hasOwn(ul.en,e),n.count=(e,t,r={})=>n(`${e}_${t===1?`one`:`other`}`,{...r,count:t}),n}function pl(e,t,n){return JSON.stringify([e?.language,e?.themes?.darkMode,e?.user?.is_admin,e?.dockedSidebar,t,tr(e,n)])}N(`wine-inventory-panel`,class extends w{static properties={narrow:{type:Boolean},route:{attribute:!1},panel:{attribute:!1},_query:{state:!0},_scope:{state:!0},_wineType:{state:!0},_location:{state:!0},_tags:{state:!0},_sort:{state:!0},_dialog:{state:!0},_view:{state:!0},_periods:{state:!0},_direction:{state:!0},_historyWine:{state:!0}};static styles=[Ta,Ea,z,Ks,il];constructor(){if(super(),this.narrow=!1,this._query=``,this._scope=`all`,this._wineType=``,this._location=``,this._places=[],this._tags=[],this._tagList=[],this._sort=jo,this._dialog=null,this._view=`stock`,this._periods={...Js},this._direction=`out`,this._historyWine=null,this._seen=new Set,this._dialogCount=0,this._opener=null,this._hass=void 0,this._viewKey=``,this._t=fl(`en`),this._store=new $r(()=>this.requestUpdate()),Object.hasOwn(this,`hass`)){let e=this.hass;delete this.hass,this.hass=e}}get hass(){return this._hass}set hass(e){this._hass=e,this._store.setHass(e),this._updateView()}_updateView(){let e=pl(this._hass,this.narrow,this._store.climate);if(e===this._viewKey)return;this._viewKey=e;let t=dl(this._hass?.language);t!==this._t.lang&&(this._t=fl(t)),this.style.colorScheme=this._hass?.themes?.darkMode?`dark`:`light`,this.requestUpdate()}connectedCallback(){super.connectedCallback(),this._readAddress(),this._store.attach(),this._resizeObserver??=new ResizeObserver(()=>this._trackPanelLeft()),this._resizeObserver.observe(this)}_readAddress(){let{view:e,period:t,direction:n}=nc(location.search,_t(this._store.timeZone));this._view=e,this._direction=n,e in Js&&(this._periods={...this._periods,[e]:t??Js[e]})}_writeAddress(){let e=new URL(location.href);e.search=rc(e.search,this._view,this._periods[this._view]??null,this._direction),history.replaceState(history.state,``,e)}_trackPanelLeft(){let e=Math.max(0,Math.round(this.getBoundingClientRect().left));this.style.setProperty(`--wi-panel-left`,`${e}px`);let t=this.renderRoot.querySelector(`.appbar`);t&&this.style.setProperty(`--wi-appbar-height`,`${t.offsetHeight}px`)}disconnectedCallback(){this._resizeObserver?.disconnect(),this._store.detach(),this._dialog=null,super.disconnectedCallback()}willUpdate(e){if(e.has(`narrow`)&&this._updateView(),e.has(`route`)&&e.get(`route`)!==void 0&&this._readAddress(),this._seen.add(this._view),this.lang=this._t.lang,this._places=ra(this._store.data?.wines??[],A(this._t.lang)),this._store.data&&(this._location=Fo(this._places,this._location)),this._tagList=ci(this._store.data?.wines??[],A(this._t.lang)),this._store.data){let e=ui(this._tagList,this._tags);JSON.stringify(e)!==JSON.stringify(this._tags)&&(this._tags=e),this._scope=Po(this._store.data.wines,this._scope)}}firstUpdated(){this._trackPanelLeft(),this.renderRoot.querySelector(`wine-inventory-app-bar`)?.updateComplete.then(()=>{this._trackPanelLeft()})}_openDialog(e,t=null,n=null){this._dialog||(this._opener=this.renderRoot.activeElement),this._dialogCount+=1,this._dialog={type:e,wineId:t,payload:n,key:this._dialogCount}}async _closeDialog(){let e=this._dialog?.payload?.returnTo;if(e){this._dialogCount+=1,this._dialog={...e,key:this._dialogCount};return}this._dialog=null,await this.updateComplete;let t=this._opener;this._opener=null,t?.isConnected&&(typeof t.restoreFocus==`function`?t.restoreFocus():t.focus())}_setView(e){qs.includes(e)&&e!==this._view&&(this._view=e,this._writeAddress())}_setDirection(e){(e===`in`||e===`out`)&&e!==this._direction&&(this._direction=e,this._view===`history`&&this._writeAddress())}_setPeriod(e,t){e in Js&&(this._periods={...this._periods,[e]:t},e===this._view&&this._writeAddress())}_showHistory(e,t){this._dialog=null,this._opener=null,this._historyWine={id:e,label:t},this._periods={...this._periods,history:`all`},this._direction=`out`,this._view===`history`?this._writeAddress():this._setView(`history`),window.scrollTo?.({top:0})}_renderBanners(){let e=this._t,t=this._store,n=[];return t.connected?t.data&&t.loadError?n.push(b`<div class="notice error banner">
          <span>${e(`outdated`)} ${G(e,t.loadError)}</span>
          <button type="button" class="btn" @click=${()=>t.retry()}>${e(`retry`)}</button>
        </div>`):t.data&&t.stale&&n.push(b`<p class="notice">${e(`reloading`)}</p>`):n.push(b`<p class="notice">${e(`connection_lost`)}</p>`),b`<div role="status">${n}</div>`}_renderNoData(){let e=this._t,t=this._store;return t.loadError?b`<div class="stack empty">
        <p role="alert">${e(`load_failed`)} ${G(e,t.loadError)}</p>
        <div>
          <button
            type="button"
            class="btn retry"
            ?disabled=${!t.connected}
            @click=${()=>t.retry()}
          >
            ${e(`retry`)}
          </button>
        </div>
      </div>`:b`<p class="empty secondary">${e(`loading`)}</p>`}_renderDialog(){if(!this._dialog||!this._store.data)return C;let{type:e,wineId:t,payload:n,key:r}=this._dialog,i=this._store,a=this._t,{data:o,writable:s,connected:c}=i,l={add:()=>b`<wine-inventory-add-dialog
          .templateWineId=${t}
          .location=${n?.location??null}
          .hass=${this._hass}
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
        ></wine-inventory-add-dialog>`,edit:()=>b`<wine-inventory-editor-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .wineId=${t}
          .settings=${i.settings}
          .hass=${this._hass}
          .today=${i.today}
        ></wine-inventory-editor-dialog>`,open:()=>b`<wine-inventory-open-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .wineId=${t}
          .entry=${n?.entry}
          .today=${i.today}
          .hass=${this._hass}
        ></wine-inventory-open-dialog>`,tags:()=>b`<wine-inventory-tags-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
        ></wine-inventory-tags-dialog>`,quantity:()=>b`<wine-inventory-quantity-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .wineId=${t}
        ></wine-inventory-quantity-dialog>`,reason:()=>b`<wine-inventory-reason-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .wineId=${t}
          .entry=${n?.entry}
          .revision=${n?.revision}
          .deletable=${!!n?.deletable}
          .linkable=${!0}
        ></wine-inventory-reason-dialog>`,origin:()=>b`<wine-inventory-origin-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .wineId=${t}
          .entry=${n?.entry}
          .revision=${n?.revision}
          .deletable=${!!n?.deletable}
          .linkable=${!0}
        ></wine-inventory-origin-dialog>`,pair:()=>b`<wine-inventory-pair-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .settings=${i.settings}
          .hass=${this._hass}
        ></wine-inventory-pair-dialog>`,suggest:()=>b`<wine-inventory-suggest-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .hass=${this._hass}
        ></wine-inventory-suggest-dialog>`,scan:()=>b`<wine-inventory-scan-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .settings=${i.settings}
          .hass=${this._hass}
          .file=${n?.file??null}
        ></wine-inventory-scan-dialog>`,stocktake:()=>b`<wine-inventory-stocktake-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .session=${n?.session??null}
        ></wine-inventory-stocktake-dialog>`,take:()=>b`<wine-inventory-take-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .wineId=${t}
          .hass=${this._hass}
        ></wine-inventory-take-dialog>`,text:()=>this._renderCapture(`text`),photo:()=>this._renderCapture(`photo`),import:()=>b`<wine-inventory-import-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .result=${n}
        ></wine-inventory-import-dialog>`,filter:()=>b`<wine-inventory-filter-sheet
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .wineType=${this._wineType}
          .location=${this._location}
          .locations=${this._places}
          .tags=${this._tags}
          .tagList=${this._tagList}
          .sort=${this._sort}
          @wi-filter=${e=>{this._wineType=e.detail.wineType,this._location=e.detail.location,this._tags=e.detail.tags,this._sort=e.detail.sort}}
        ></wine-inventory-filter-sheet>`,restore:()=>b`<wine-inventory-data-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
        ></wine-inventory-data-dialog>`}[e]();return b`<div
      class="dialog-host"
      @wi-close=${this._closeDialog}
      @wi-list-filter=${this._onListFilter}
      @wi-open=${e=>this._openDialog(e.detail.type,e.detail.wineId,e.detail.payload)}
      @wi-show-history=${e=>this._showHistory(e.detail.wineId,e.detail.label)}
    >
      ${$e(r,l)}
    </div>`}_renderCapture(e){let t=this._store;return b`<wine-inventory-capture-dialog
      .store=${t}
      .t=${this._t}
      .data=${t.data}
      .writable=${t.writable}
      .connected=${t.connected}
      .kind=${e}
      .settings=${t.settings}
      .hass=${this._hass}
    ></wine-inventory-capture-dialog>`}_renderSwitch(){let e=this._t;return b`<div class="view-switch" role="group" aria-label=${e(`view_label`)}>
      ${qs.map(t=>b`<button
            type="button"
            class="segment ${t}"
            aria-pressed=${this._view===t?`true`:`false`}
            @click=${()=>this._setView(t)}
          >
            ${e(`view_${t}`)}
          </button>`)}
    </div>`}_renderHistory(){if(!this._seen.has(`history`))return C;let e=this._store;return b`<wine-inventory-history-view
      ?hidden=${this._view!==`history`}
      .store=${e}
      .t=${this._t}
      .data=${e.data}
      .writable=${e.writable}
      .connected=${e.connected}
      .active=${this._view===`history`}
      .dark=${!!this._hass?.themes?.darkMode}
      .wine=${this._historyWine}
      .period=${this._periods.history}
      .direction=${this._direction}
      @wi-direction=${e=>this._setDirection(e.detail.direction)}
      @wi-period=${e=>this._setPeriod(e.detail.view,e.detail.period)}
      @wi-open=${e=>this._openDialog(e.detail.type,e.detail.wineId,e.detail.payload)}
      @wi-history-wine=${()=>{this._historyWine=null}}
    ></wine-inventory-history-view>`}_renderInsights(){let e=this._store,t=!!this._hass?.themes?.darkMode;return b`${this._seen.has(`stats`)?b`<wine-inventory-stats-view
          ?hidden=${this._view!==`stats`}
          .store=${e}
          .t=${this._t}
          .data=${e.data}
          .connected=${e.connected}
          .active=${this._view===`stats`}
          .dark=${t}
          .hass=${this._hass}
          .climate=${e.climate}
        ></wine-inventory-stats-view>`:C}
    ${this._seen.has(`review`)?b`<wine-inventory-review-view
          ?hidden=${this._view!==`review`}
          .store=${e}
          .t=${this._t}
          .data=${e.data}
          .connected=${e.connected}
          .active=${this._view===`review`}
          .dark=${t}
          .period=${this._periods.review}
          @wi-period=${e=>this._setPeriod(e.detail.view,e.detail.period)}
        ></wine-inventory-review-view>`:C}`}_renderClimateBanner(){let e=this._store.climate,t=pr(er(this._hass,e),e);return t?b`<button type="button" class="climate-banner" @click=${()=>this._setView(`stats`)}>
      <span aria-hidden="true">🌡</span><span class="text">${mr(this._t,t,{nowMs:Date.now(),timeZone:this._store.timeZone})}</span
      ><span aria-hidden="true">›</span>
    </button>`:C}_renderStock(){if(this._view!==`stock`)return C;let e=this._store;return b`${this._renderClimateBanner()}
    <wine-inventory-wine-list
      .store=${e}
      .t=${this._t}
      .state=${{query:this._query,scope:this._scope,wineType:this._wineType,location:this._location,tags:this._tags,sort:this._sort}}
      @wi-open=${this._onComponentOpen}
      @wi-list-filter=${this._onListFilter}
    ></wine-inventory-wine-list>`}_onComponentOpen(e){this._openDialog(e.detail.type,e.detail.wineId,e.detail.payload)}_onListFilter(e){let{scope:t,query:n,tags:r}=e.detail;t!==void 0&&(this._scope=t),n!==void 0&&(this._query=n),r!==void 0&&(this._tags=r)}_renderAppBar(){return b`<wine-inventory-app-bar
      .store=${this._store}
      .t=${this._t}
      .state=${{showMenu:this.narrow||this._hass?.dockedSidebar===`always_hidden`,isAdmin:!!this._hass?.user?.is_admin,hasTags:this._tagList.length>0}}
      @wi-open=${this._onComponentOpen}
    ></wine-inventory-app-bar>`}_renderMessage(){return b`<wine-inventory-message-bar
      .store=${this._store}
      .t=${this._t}
      .state=${{}}
      @wi-open=${this._onComponentOpen}
    ></wine-inventory-message-bar>`}render(){return b`
      ${this._renderAppBar()}
      <main>
        ${this._renderBanners()}
        ${this._store.data?b`${this._renderSwitch()} ${this._renderStock()} ${this._renderHistory()}
              ${this._renderInsights()}`:this._renderNoData()}
      </main>
      ${this._renderMessage()} ${this._renderDialog()}
    `}});