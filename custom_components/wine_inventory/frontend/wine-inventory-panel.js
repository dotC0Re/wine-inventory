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
var e=globalThis,t=e.ShadowRoot&&(e.ShadyCSS===void 0||e.ShadyCSS.nativeShadow)&&`adoptedStyleSheets`in Document.prototype&&`replace`in CSSStyleSheet.prototype,n=Symbol(),r=new WeakMap,i=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==n)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,n=this.t;if(t&&e===void 0){let t=n!==void 0&&n.length===1;t&&(e=r.get(n)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),t&&r.set(n,e))}return e}toString(){return this.cssText}},a=e=>new i(typeof e==`string`?e:e+``,void 0,n),o=(e,...t)=>new i(e.length===1?e[0]:t.reduce((t,n,r)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if(typeof e==`number`)return e;throw Error(`Value passed to 'css' function must be a 'css' function result: `+e+`. Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.`)})(n)+e[r+1],e[0]),e,n),s=(n,r)=>{if(t)n.adoptedStyleSheets=r.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let t of r){let r=document.createElement(`style`),i=e.litNonce;i!==void 0&&r.setAttribute(`nonce`,i),r.textContent=t.cssText,n.appendChild(r)}},c=t?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t=``;for(let n of e.cssRules)t+=n.cssText;return a(t)})(e):e,{is:l,defineProperty:u,getOwnPropertyDescriptor:d,getOwnPropertyNames:f,getOwnPropertySymbols:p,getPrototypeOf:m}=Object,h=globalThis,g=h.trustedTypes,_=g?g.emptyScript:``,ee=h.reactiveElementPolyfillSupport,v=(e,t)=>e,y={toAttribute(e,t){switch(t){case Boolean:e=e?_:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let n=e;switch(t){case Boolean:n=e!==null;break;case Number:n=e===null?null:Number(e);break;case Object:case Array:try{n=JSON.parse(e)}catch{n=null}}return n}},te=(e,t)=>!l(e,t),ne={attribute:!0,type:String,converter:y,reflect:!1,useDefault:!1,hasChanged:te};Symbol.metadata??=Symbol(`metadata`),h.litPropertyMetadata??=new WeakMap;var b=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=ne){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,t);r!==void 0&&u(this.prototype,e,r)}}static getPropertyDescriptor(e,t,n){let{get:r,set:i}=d(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:r,set(t){let a=r?.call(this);i?.call(this,t),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??ne}static _$Ei(){if(this.hasOwnProperty(v(`elementProperties`)))return;let e=m(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(v(`finalized`)))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(v(`properties`))){let e=this.properties,t=[...f(e),...p(e)];for(let n of t)this.createProperty(n,e[n])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[e,n]of t)this.elementProperties.set(e,n)}this._$Eh=new Map;for(let[e,t]of this.elementProperties){let n=this._$Eu(e,t);n!==void 0&&this._$Eh.set(n,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let e of n)t.unshift(c(e))}else e!==void 0&&t.push(c(e));return t}static _$Eu(e,t){let n=t.attribute;return!1===n?void 0:typeof n==`string`?n:typeof e==`string`?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return s(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&!0===n.reflect){let i=(n.converter?.toAttribute===void 0?y:n.converter).toAttribute(t,n.type);this._$Em=e,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(e,t){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let e=n.getPropertyOptions(r),i=typeof e.converter==`function`?{fromAttribute:e.converter}:e.converter?.fromAttribute===void 0?y:e.converter;this._$Em=r;let a=i.fromAttribute(t,e.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,t,n,r=!1,i){if(e!==void 0){let a=this.constructor;if(!1===r&&(i=this[e]),n??=a.getPropertyOptions(e),!((n.hasChanged??te)(i,t)||n.useDefault&&n.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(a._$Eu(e,n))))return;this.C(e,t,n)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:r,wrapped:i},a){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,a??t??this[e]),!0!==i||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),!0===r&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[t,n]of e){let{wrapped:e}=n,r=this[t];!0!==e||this._$AL.has(t)||r===void 0||this.C(t,void 0,n,r)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};b.elementStyles=[],b.shadowRootOptions={mode:`open`},b[v(`elementProperties`)]=new Map,b[v(`finalized`)]=new Map,ee?.({ReactiveElement:b}),(h.reactiveElementVersions??=[]).push(`2.1.2`);var re=globalThis,ie=e=>e,x=re.trustedTypes,ae=x?x.createPolicy(`lit-html`,{createHTML:e=>e}):void 0,S=`$lit$`,C=`lit$${Math.random().toFixed(9).slice(2)}$`,oe=`?`+C,se=`<${oe}>`,w=document,T=()=>w.createComment(``),E=e=>e===null||typeof e!=`object`&&typeof e!=`function`,ce=Array.isArray,le=e=>ce(e)||typeof e?.[Symbol.iterator]==`function`,D=`[ 	
\f\r]`,O=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,ue=/-->/g,de=/>/g,k=RegExp(`>|${D}(?:([^\\s"'>=/]+)(${D}*=${D}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,`g`),fe=/'/g,pe=/"/g,me=/^(?:script|style|textarea|title)$/i,he=e=>(t,...n)=>({_$litType$:e,strings:t,values:n}),A=he(1),ge=he(2),j=Symbol.for(`lit-noChange`),M=Symbol.for(`lit-nothing`),_e=new WeakMap,N=w.createTreeWalker(w,129);function ve(e,t){if(!ce(e)||!e.hasOwnProperty(`raw`))throw Error(`invalid template strings array`);return ae===void 0?t:ae.createHTML(t)}var ye=(e,t)=>{let n=e.length-1,r=[],i,a=t===2?`<svg>`:t===3?`<math>`:``,o=O;for(let t=0;t<n;t++){let n=e[t],s,c,l=-1,u=0;for(;u<n.length&&(o.lastIndex=u,c=o.exec(n),c!==null);)u=o.lastIndex,o===O?c[1]===`!--`?o=ue:c[1]===void 0?c[2]===void 0?c[3]!==void 0&&(o=k):(me.test(c[2])&&(i=RegExp(`</`+c[2],`g`)),o=k):o=de:o===k?c[0]===`>`?(o=i??O,l=-1):c[1]===void 0?l=-2:(l=o.lastIndex-c[2].length,s=c[1],o=c[3]===void 0?k:c[3]===`"`?pe:fe):o===pe||o===fe?o=k:o===ue||o===de?o=O:(o=k,i=void 0);let d=o===k&&e[t+1].startsWith(`/>`)?` `:``;a+=o===O?n+se:l>=0?(r.push(s),n.slice(0,l)+S+n.slice(l)+C+d):n+C+(l===-2?t:d)}return[ve(e,a+(e[n]||`<?>`)+(t===2?`</svg>`:t===3?`</math>`:``)),r]},P=class e{constructor({strings:t,_$litType$:n},r){let i;this.parts=[];let a=0,o=0,s=t.length-1,c=this.parts,[l,u]=ye(t,n);if(this.el=e.createElement(l,r),N.currentNode=this.el.content,n===2||n===3){let e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;(i=N.nextNode())!==null&&c.length<s;){if(i.nodeType===1){if(i.hasAttributes())for(let e of i.getAttributeNames())if(e.endsWith(S)){let t=u[o++],n=i.getAttribute(e).split(C),r=/([.?@])?(.*)/.exec(t);c.push({type:1,index:a,name:r[2],strings:n,ctor:r[1]===`.`?xe:r[1]===`?`?Se:r[1]===`@`?Ce:L}),i.removeAttribute(e)}else e.startsWith(C)&&(c.push({type:6,index:a}),i.removeAttribute(e));if(me.test(i.tagName)){let e=i.textContent.split(C),t=e.length-1;if(t>0){i.textContent=x?x.emptyScript:``;for(let n=0;n<t;n++)i.append(e[n],T()),N.nextNode(),c.push({type:2,index:++a});i.append(e[t],T())}}}else if(i.nodeType===8){if(i.data===oe)c.push({type:2,index:a});else{let e=-1;for(;(e=i.data.indexOf(C,e+1))!==-1;)c.push({type:7,index:a}),e+=C.length-1}}a++}}static createElement(e,t){let n=w.createElement(`template`);return n.innerHTML=e,n}};function F(e,t,n=e,r){if(t===j)return t;let i=r===void 0?n._$Cl:n._$Co?.[r],a=E(t)?void 0:t._$litDirective$;return i?.constructor!==a&&(i?._$AO?.(!1),a===void 0?i=void 0:(i=new a(e),i._$AT(e,n,r)),r===void 0?n._$Cl=i:(n._$Co??=[])[r]=i),i!==void 0&&(t=F(e,i._$AS(e,t.values),i,r)),t}var be=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,r=(e?.creationScope??w).importNode(t,!0);N.currentNode=r;let i=N.nextNode(),a=0,o=0,s=n[0];for(;s!==void 0;){if(a===s.index){let t;s.type===2?t=new I(i,i.nextSibling,this,e):s.type===1?t=new s.ctor(i,s.name,s.strings,this,e):s.type===6&&(t=new we(i,this,e)),this._$AV.push(t),s=n[++o]}a!==s?.index&&(i=N.nextNode(),a++)}return N.currentNode=w,r}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings===void 0?n._$AI(e[t]):(n._$AI(e,n,t),t+=n.strings.length-2)),t++}},I=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,r){this.type=2,this._$AH=M,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=F(this,e,t),E(e)?e===M||e==null||e===``?(this._$AH!==M&&this._$AR(),this._$AH=M):e!==this._$AH&&e!==j&&this._(e):e._$litType$===void 0?e.nodeType===void 0?le(e)?this.k(e):this._(e):this.T(e):this.$(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==M&&E(this._$AH)?this._$AA.nextSibling.data=e:this.T(w.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,r=typeof n==`number`?this._$AC(e):(n.el===void 0&&(n.el=P.createElement(ve(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(t);else{let e=new be(r,this),n=e.u(this.options);e.p(t),this.T(n),this._$AH=e}}_$AC(e){let t=_e.get(e.strings);return t===void 0&&_e.set(e.strings,t=new P(e)),t}k(t){ce(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,r,i=0;for(let a of t)i===n.length?n.push(r=new e(this.O(T()),this.O(T()),this,this.options)):r=n[i],r._$AI(a),i++;i<n.length&&(this._$AR(r&&r._$AB.nextSibling,i),n.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let t=ie(e).nextSibling;ie(e).remove(),e=t}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},L=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,r,i){this.type=1,this._$AH=M,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=i,n.length>2||n[0]!==``||n[1]!==``?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=M}_$AI(e,t=this,n,r){let i=this.strings,a=!1;if(i===void 0)e=F(this,e,t,0),a=!E(e)||e!==this._$AH&&e!==j,a&&(this._$AH=e);else{let r=e,o,s;for(e=i[0],o=0;o<i.length-1;o++)s=F(this,r[n+o],t,o),s===j&&(s=this._$AH[o]),a||=!E(s)||s!==this._$AH[o],s===M?e=M:e!==M&&(e+=(s??``)+i[o+1]),this._$AH[o]=s}a&&!r&&this.j(e)}j(e){e===M?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??``)}},xe=class extends L{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===M?void 0:e}},Se=class extends L{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==M)}},Ce=class extends L{constructor(e,t,n,r,i){super(e,t,n,r,i),this.type=5}_$AI(e,t=this){if((e=F(this,e,t,0)??M)===j)return;let n=this._$AH,r=e===M&&n!==M||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,i=e!==M&&(n===M||r);r&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH==`function`?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},we=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){F(this,e)}},Te={M:S,P:C,A:oe,C:1,L:ye,R:be,D:le,V:F,I,H:L,N:Se,U:Ce,B:xe,F:we};(0,re.litHtmlPolyfillSupport)?.(P,I),(re.litHtmlVersions??=[]).push(`3.3.3`);var Ee=(e,t,n)=>{let r=n?.renderBefore??t,i=r._$litPart$;if(i===void 0){let e=n?.renderBefore??null;r._$litPart$=i=new I(t.insertBefore(T(),e),e,void 0,n??{})}return i._$AI(e),i},De=globalThis,R=class extends b{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Ee(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return j}};R._$litElement$=!0,R.finalized=!0,De.litElementHydrateSupport?.({LitElement:R}),(0,De.litElementPolyfillSupport)?.({LitElement:R}),(De.litElementVersions??=[]).push(`4.2.2`);var z={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},Oe=e=>(...t)=>({_$litDirective$:e,values:t}),ke=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}},{I:Ae}=Te,je=e=>e,Me=e=>e.strings===void 0,Ne=()=>document.createComment(``),B=(e,t,n)=>{let r=e._$AA.parentNode,i=t===void 0?e._$AB:t._$AA;if(n===void 0)n=new Ae(r.insertBefore(Ne(),i),r.insertBefore(Ne(),i),e,e.options);else{let t=n._$AB.nextSibling,a=n._$AM,o=a!==e;if(o){let t;n._$AQ?.(e),n._$AM=e,n._$AP!==void 0&&(t=e._$AU)!==a._$AU&&n._$AP(t)}if(t!==i||o){let e=n._$AA;for(;e!==t;){let t=je(e).nextSibling;je(r).insertBefore(e,i),e=t}}}return n},V=(e,t,n=e)=>(e._$AI(t,n),e),Pe={},H=(e,t=Pe)=>e._$AH=t,Fe=e=>e._$AH,Ie=e=>{e._$AR(),e._$AA.remove()},Le=Oe(class extends ke{constructor(){super(...arguments),this.key=M}render(e,t){return this.key=e,t}update(e,[t,n]){return t!==this.key&&(H(e),this.key=t),n}}),Re=(e,t,n)=>{let r=new Map;for(let i=t;i<=n;i++)r.set(e[i],i);return r},ze=Oe(class extends ke{constructor(e){if(super(e),e.type!==z.CHILD)throw Error(`repeat() can only be used in text expressions`)}dt(e,t,n){let r;n===void 0?n=t:t!==void 0&&(r=t);let i=[],a=[],o=0;for(let t of e)i[o]=r?r(t,o):o,a[o]=n(t,o),o++;return{values:a,keys:i}}render(e,t,n){return this.dt(e,t,n).values}update(e,[t,n,r]){let i=Fe(e),{values:a,keys:o}=this.dt(t,n,r);if(!Array.isArray(i))return this.ut=o,a;let s=this.ut??=[],c=[],l,u,d=0,f=i.length-1,p=0,m=a.length-1;for(;d<=f&&p<=m;)if(i[d]===null)d++;else if(i[f]===null)f--;else if(s[d]===o[p])c[p]=V(i[d],a[p]),d++,p++;else if(s[f]===o[m])c[m]=V(i[f],a[m]),f--,m--;else if(s[d]===o[m])c[m]=V(i[d],a[m]),B(e,c[m+1],i[d]),d++,m--;else if(s[f]===o[p])c[p]=V(i[f],a[p]),B(e,i[d],i[f]),f--,p++;else if(l===void 0&&(l=Re(o,p,m),u=Re(s,d,f)),l.has(s[d])){if(l.has(s[f])){let t=u.get(o[p]),n=t===void 0?null:i[t];if(n===null){let t=B(e,i[d]);V(t,a[p]),c[p]=t}else c[p]=V(n,a[p]),B(e,i[d],n),i[t]=null;p++}else Ie(i[f]),f--}else Ie(i[d]),d++;for(;p<=m;){let t=B(e,c[m+1]);V(t,a[p]),c[p++]=t}for(;d<=f;){let e=i[d++];e!==null&&Ie(e)}return this.ut=o,H(e,c),j}});function U(e,t){customElements.get(e)||customElements.define(e,t)}function W(e,t,n){let r=String(e??``).trim();if(!/^\d{1,6}$/.test(r))return null;let i=Number(r);return i>=t&&i<=n?i:null}function Be(e){let t=String(e??``).replace(/€/g,``).trim();if(t===``)return{cents:null};let n=/^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(t);if(!n)return{error:!0};let r=Number(n[1])*100+Number((n[2]??``).padEnd(2,`0`));return r<=1e7?{cents:r}:{error:!0}}function Ve(e,t){if(e==null)return``;let n=Math.floor(e/100),r=e%100;return r===0?String(n):`${n}${t===`de`?`,`:`.`}${String(r).padStart(2,`0`)}`}function He(e){return e===`de`?`de-DE`:`en-GB`}function Ue(e,t){return new Intl.NumberFormat(He(t),{style:`currency`,currency:`EUR`,maximumFractionDigits:0}).format(e/100)}function We(e,t){return`${new Intl.NumberFormat(He(t),{maximumFractionDigits:3}).format(e/1e3)} l`}var Ge=[`unknown`,`red`,`white`,`rose`,`sparkling`,`dessert`,`fortified`,`orange`,`other`],Ke=[187,200,375,500,620,750,1e3,1500,3e3,6e3],qe=`custom`,Je=new Set([`due_soon`,`past_window`]),Ye={past_window:0,due_soon:1,ready:2,too_early:3,unknown:4};function Xe(e){return String(e??``).normalize(`NFC`).toLowerCase().toUpperCase().toLowerCase().replace(/ς/g,`σ`).normalize(`NFC`).replace(/\s+/g,` `).trim()}function G(e){return Xe(String(e??``).normalize(`NFD`).replace(/\p{M}/gu,``))}function K(e){return JSON.stringify([Xe(e.name),Xe(e.producer),e.vintage??null,e.bottle_size_ml])}function Ze(e,t,n=null){let r=K(t);return e.filter(e=>e.id!==n&&K(e)===r)}function Qe(e,t){let n=G(t).split(` `).filter(Boolean);if(n.length===0)return!0;let r=G(`${e.name} ${e.producer??``} ${e.vintage??``}`);return n.every(e=>r.includes(e))}function $e(e,{name:t,producer:n,vintage:r},i=5){let a=G(t);if(a.length<2)return[];let o=a.split(` `),s=G(n),c=e=>{let t=G(`${e.name} ${e.producer??``}`),n=G(e.name);if(!(o.every(e=>t.includes(e))||n.length>=4&&a.includes(n)))return 0;let i=1;return n===a&&(i+=4),s&&G(e.producer).includes(s)&&(i+=2),r!=null&&e.vintage===r&&(i+=1),i};return e.map(e=>({wine:e,points:c(e)})).filter(e=>e.points>0).sort((e,t)=>t.points-e.points||e.wine.name.localeCompare(t.wine.name)).slice(0,i).map(e=>e.wine)}function et(e,{query:t=``,scope:n=`all`,wineType:r=``}){let i=t.trim()!==``;return e.filter(e=>{if(r&&e.wine_type!==r)return!1;if(n===`priority`){if(e.quantity===0||!Je.has(e.status))return!1}else if(n===`ready`){if(e.quantity===0||e.status!==`ready`)return!1}else if(n===`all`&&e.quantity===0&&!i)return!1;return Qe(e,t)})}function tt(e,t,n=`de-DE`){let r=new Intl.Collator(n,{sensitivity:`base`,numeric:!0}),i=(e,t)=>e===t?0:e===null?1:t===null?-1:e-t,a=(e,t)=>r.compare(e.name,t.name)||i(e.vintage,t.vintage)||r.compare(e.producer??``,t.producer??``)||e.bottle_size_ml-t.bottle_size_ml,o={name:a,vintage:(e,t)=>i(e.vintage,t.vintage)||a(e,t),priority:(e,t)=>Ye[e.status]-Ye[t.status]||i(e.drink_until,t.drink_until)||a(e,t)}[t];return[...e].sort(o)}var nt=[[`name`],[`producer`],[`vintage`,`vintageKind`],[`size`,`customSize`],[`wineType`],[`value`],[`drinkFrom`,`drinkUntil`],[`region`],[`grape`],[`note`]],rt=[[`name`],[`producer`],[`vintage`,`vintage_kind`],[`bottle_size_ml`],[`wine_type`],[`value_cents`],[`drink_from`,`drink_until`,`maturity_source`],[`region`],[`grape`],[`note`]];function it(){return{name:``,producer:``,vintage:``,vintageKind:`unknown`,quantity:`1`,size:`750`,customSize:``,wineType:`unknown`,value:``,drinkFrom:``,drinkUntil:``,region:``,grape:``,note:``}}function at(e,t){let n=Ke.includes(e.bottle_size_ml);return{name:e.name,producer:e.producer??``,vintage:e.vintage===null?``:String(e.vintage),vintageKind:e.vintage_kind,size:n?String(e.bottle_size_ml):qe,customSize:n?``:String(e.bottle_size_ml),wineType:e.wine_type,value:Ve(e.value_cents,t),drinkFrom:e.drink_from===null?``:String(e.drink_from),drinkUntil:e.drink_until===null?``:String(e.drink_until),region:e.region??``,grape:e.grape??``,note:e.note??``}}function ot(e,t){return{...it(),...at(e,t),vintage:``,vintageKind:`unknown`,quantity:`1`,value:``,drinkFrom:``,drinkUntil:``,note:``}}function st(e,t,n){let r={...e,[t]:n};return t===`vintage`?n.trim()===``?e.vintageKind===`known`&&(r.vintageKind=`unknown`):r.vintageKind=`known`:t===`vintageKind`&&n!==`known`&&(r.vintage=``),r}var ct=/[\u0000-\u001f\u007f-\u009f]/;function lt(e,{withQuantity:t=!1,baseWine:n=null}={}){let r={},i=(t,n,{required:i=!1}={})=>{let a=e[t].trim();return i&&a===``?r[t]=`error_name_required`:[...a].length>n?r[t]=`error_too_long`:ct.test(a)&&(r[t]=`error_control_chars`),a===``?null:a},a=t=>{if(e[t].trim()===``)return null;let n=W(e[t],1900,2200);return n===null&&(r[t]=`error_year`),n},o=i(`name`,160,{required:!0})??``,s=i(`producer`,160),c=i(`region`,160),l=i(`grape`,160),u=e.note.replace(/\r\n?/g,`
`).trim();[...u].length>500?r.note=`error_note_too_long`:ct.test(u.replace(/[\n\t]/g,` `))&&(r.note=`error_control_chars`);let d=u===``?null:u,f=a(`vintage`),p=e.vintageKind;p===`known`&&e.vintage.trim()===``&&(r.vintage=`error_vintage_required`);let m=e.size===`custom`?W(e.customSize,50,3e4):W(e.size,50,3e4);m===null&&(r.customSize=`error_size`);let h=Be(e.value);h.error&&(r.value=`error_value`);let g=a(`drinkFrom`),_=a(`drinkUntil`),ee=e.drinkFrom.trim()!==``;ee===(e.drinkUntil.trim()!==``)?g!==null&&_!==null&&g>_&&(r.drinkUntil=`error_window_order`):r[ee?`drinkUntil`:`drinkFrom`]=`error_window_incomplete`;let v=`unknown`;g!==null&&(v=n&&n.drink_from===g&&n.drink_until===_?n.maturity_source:`manual`);let y;return t&&(y=W(e.quantity,1,1e3),y===null&&(r.quantity=`error_quantity_create`)),{fields:{name:o,producer:s,vintage:p===`known`?f:null,vintage_kind:p,wine_type:e.wineType,bottle_size_ml:m,value_cents:h.cents??null,drink_from:g,drink_until:_,maturity_source:v,region:c,grape:l,note:d},quantity:y,errors:r}}function ut(e,t){let n={};for(let r of rt)if(r.some(n=>t[n]!==e[n]))for(let e of r)n[e]=t[e];return n}function dt(e,t,n){let r={...t};for(let i of nt)if(i.every(n=>t[n]===e[n]))for(let e of i)r[e]=n[e];return r}function ft(e,t){return e.drink_from===null||t.drink_from!==e.drink_from||t.drink_until!==e.drink_until?!1:K(t)!==K(e)||t.wine_type!==e.wine_type}var pt=[`invalid_input`,`forbidden`,`not_found`,`conflict`,`duplicate`,`undo_unavailable`,`storage_error`,`ai_unavailable`],mt={invalid_format:`invalid_input`,unauthorized:`forbidden`,unknown_command:`not_loaded`},ht=3,q=class extends Error{constructor(e,t=``,{key:n=``,placeholders:r={}}={}){super(t||e),this.name=`InventoryError`,this.code=e,this.detail=t,this.key=n,this.placeholders=r}};function gt(e){return typeof e==`object`&&e&&!Array.isArray(e)?e:{}}function J(e){if(e instanceof q)return e;let t=e?.error??e,n=typeof t==`number`?t:t?.code;if(n===ht)return new q(`connection_lost`);let r=Object.hasOwn(mt,n)?mt[n]:n,i=typeof t?.message==`string`?t.message:``,a={key:typeof t?.translation_key==`string`?t.translation_key:``,placeholders:gt(t?.translation_placeholders)};return pt.includes(r)||r===`not_loaded`?new q(r,i,a):new q(`unknown`,i)}function _t(e){let t=J(e);return t.code===`not_found`?new q(`not_loaded`,t.detail,t):t}var vt={field:`fieldname_`,subject:`subject_`},yt=new Set([`duplicate_wine_id`]);function bt(e,t){let n=`exc_${t.key}`;if(!t.key||!e.has(n))return``;let r={...t.placeholders};for(let[t,n]of Object.entries(vt)){let i=r[t];typeof i==`string`&&e.has(n+i)&&(r[t]=e(n+i))}let i=e(n,r),a=t.placeholders.position;return a!==void 0&&!yt.has(t.key)?e(`exc_in_wine`,{position:a,text:i}):i}function Y(e,t){let n=bt(e,t);if(n)return n;let r=e(`server_${t.code}`);return(t.code===`invalid_input`||t.code===`unknown`)&&t.detail?`${r} ${e(`server_detail`,{message:t.detail})}`:r}var xt=`wine_inventory/`,St=[2e3,5e3,1e4,3e4],Ct=1e4,wt=class{constructor(e){this._onChange=e,this.data=null,this.connected=!1,this.stale=!0,this.loadError=null,this.message=null,this._hass=null,this._connection=null,this._active=!1,this._session=0,this._disconnects=0,this._unsubscribe=null,this._subscribing=null,this._loading=null,this._loadAgain=!1,this._retryTimer=null,this._retries=0,this._messageTimer=null,this._messageId=0,this._messageHeld=!1,this._pending=new Map,this._onReady=()=>{this._syncConnected(!0)},this._onDisconnected=()=>{this._syncConnected(!1)},this._onVisibility=()=>{document.visibilityState===`visible`&&this.connected&&this.refresh()}}get writable(){return this.connected&&!this.stale&&this.data!==null}setHass(e){if(this._hass=e,e?.connection!==this._connection){let t=this._active;t&&this.detach(),this._connection=e?.connection??null,t&&this.attach()}else this._active&&this._syncConnected()}attach(){this._active=!0,this._connection&&(this._connection.addEventListener(`ready`,this._onReady),this._connection.addEventListener(`disconnected`,this._onDisconnected),document.addEventListener(`visibilitychange`,this._onVisibility),this.connected=!1,this.stale=!0,this._syncConnected())}detach(){this._active=!1,this._connection?.removeEventListener(`ready`,this._onReady),this._connection?.removeEventListener(`disconnected`,this._onDisconnected),document.removeEventListener(`visibilitychange`,this._onVisibility),this._endSession({unsubscribe:this.connected}),this.connected=!1,this.stale=!0,this.clearMessage()}_syncConnected(e){let t=e??(this._connection.connected!==!1&&this._hass?.connected!==!1);t!==this.connected&&(this.connected=t,this.stale=!0,t?(this._retries=0,this._start()):(this._disconnects+=1,this._endSession({unsubscribe:!1})),this._onChange())}_endSession({unsubscribe:e}){this._session+=1,e&&this._unsubscribe&&this._release(this._unsubscribe),this._unsubscribe=null,this._subscribing=null,this._loading=null,this._loadAgain=!1,clearTimeout(this._retryTimer),this._retryTimer=null}_release(e){Promise.resolve().then(e).catch(()=>{})}async _start(){let e=this._session;await this._subscribe(),e===this._session&&await this.refresh()}_subscribe(){if(this._unsubscribe)return Promise.resolve();if(this._subscribing)return this._subscribing;let e=this._session,t=this._disconnects,n=async()=>{try{let n=await this._connection.subscribeMessage(t=>{e===this._session&&this._onEvent(t)},{type:`${xt}subscribe`},{resubscribe:!1});e===this._session?this._unsubscribe=n:t===this._disconnects&&this._release(n)}catch(t){if(e!==this._session)return;this.loadError=_t(t),this._scheduleRetry(),this._onChange()}finally{e===this._session&&(this._subscribing=null)}};return this._subscribing=n(),this._subscribing}_onEvent(e){e?.revision!==this.data?.revision&&this.refresh()}_scheduleRetry(){if(this._retryTimer||!this.connected)return;let e=St[Math.min(this._retries,St.length-1)];this._retries+=1,this._retryTimer=setTimeout(()=>{this._retryTimer=null,this._start()},e)}retry(){clearTimeout(this._retryTimer),this._retryTimer=null,this._retries=0,this._start()}refresh(){if(!this.connected)return Promise.resolve();if(this._loading)return this._loadAgain=!0,this._loading;let e=this._session,t=async()=>{do{this._loadAgain=!1;try{let t=await this._send(`list`);if(e!==this._session)return;this.data=t,this.loadError=null,this.stale=!1,this._unsubscribe&&(this._retries=0)}catch(t){if(e!==this._session)return;this.loadError=_t(t),this._scheduleRetry()}this._onChange()}while(this._loadAgain);this._loading=null};return this._loading=t(),this._loading}async _send(e,t={}){if(!this.connected)throw new q(`offline`);try{return await this._connection.sendMessagePromise({type:xt+e,...t})}catch(e){throw J(e)}}async _change(e,t){try{let n=await this._send(e,t);return await this.refresh(),n}catch(e){throw e.code!==`offline`&&e.code!==`connection_lost`&&await this.refresh(),e}}pendingRemovals(e){return this._pending.get(e)??0}async adjust(e,t,n){let r=t<0?-t:0;r&&(this._pending.set(e,this.pendingRemovals(e)+r),this._onChange());try{let r=await this._change(`adjust`,{wine_id:e,delta:t});return this._showBooking({key:t>0?`toast_added`:`toast_removed`,count:Math.abs(t)},r,n),r}finally{if(r){let t=this.pendingRemovals(e)-r;t>0?this._pending.set(e,t):this._pending.delete(e),this._onChange()}}}async setQuantity(e,t,n,r){let i=await this._change(`set_quantity`,{revision:e,wine_id:t,quantity:n});return this._showBooking({key:`toast_set`},i,r),i}async create(e,{confirmDuplicate:t=!1}={}){let n=await this._change(`create`,{wine:e,...t?{confirm_duplicate:!0}:{}});return this.showMessage({key:`toast_created`,params:{wine:X(e)},bottles:e.quantity}),n}async save(e,t,n,r,{confirmDuplicate:i=!1}={}){let a=await this._change(`save`,{revision:e,wine_id:t,fields:n,...i?{confirm_duplicate:!0}:{}});return this.showMessage({key:`toast_saved`,params:{wine:r}}),a}async delete(e,t,n){let r=await this._change(`delete`,{revision:e,wine_id:t});return this.showMessage({key:`toast_deleted`,params:{wine:n}}),r}async undo(e){this.clearMessage();try{let t=await this._change(`undo`,{revision:e.undoRevision});this.showMessage({key:`toast_undone`,params:{wine:e.params.wine,stock:t.quantity}})}catch(t){this.showError(t,e.params.wine)}}async export(){return this._send(`export`)}async restore(e,t){let n=await this._change(`restore`,{revision:e,json:t,confirmed:!0});return this.showMessage({key:`toast_restored`}),n}_showBooking({key:e,count:t},n,r){this.message?.undoRevision>n.revision||this.showMessage({key:e,count:t,params:{wine:r,stock:n.quantity},undoRevision:n.revision})}showError(e,t){this.showMessage({error:J(e),params:{wine:t}})}showMessage(e){this._messageId+=1,this.message={id:this._messageId,...e},this._messageHeld=!1,this._armMessageTimer(),this._onChange()}clearMessage(){clearTimeout(this._messageTimer),this.message!==null&&(this.message=null,this._onChange())}holdMessage(e){this._messageHeld=e,this._armMessageTimer()}_armMessageTimer(){clearTimeout(this._messageTimer),this.message&&!this._messageHeld&&(this._messageTimer=setTimeout(()=>this.clearMessage(),Ct))}};function X(e){return e.vintage?`${e.name} ${e.vintage}`:e.name}function Z(e,t){return[t.vintage??e(`no_vintage`),t.producer,t.bottle_size_ml===750?null:We(t.bottle_size_ml,e.lang)].filter(e=>e!=null&&e!==``).join(` · `)}function Tt(e,t,n){let r=t.status===`too_early`&&t.drink_from===n+1?e(`status_too_early_next`):e(`status_${t.status}`);if(t.drink_from===null)return r;let i=[r,`${t.drink_from}–${t.drink_until}`];return t.maturity_source!==`unknown`&&i.push(e(`source_${t.maturity_source}`)),i.join(` · `)}var Et=Oe(class extends ke{constructor(e){if(super(e),e.type!==z.PROPERTY&&e.type!==z.ATTRIBUTE&&e.type!==z.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!Me(e))throw Error("`live` bindings can only contain a single expression")}render(e){return e}update(e,[t]){if(t===j||t===M)return t;let n=e.element,r=e.name;if(e.type===z.PROPERTY){if(t===n[r])return j}else if(e.type===z.BOOLEAN_ATTRIBUTE){if(!!t===n.hasAttribute(r))return j}else if(e.type===z.ATTRIBUTE&&n.getAttribute(r)===t+``)return j;return H(e),t}}),Dt=o`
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
`,Ot=o`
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

  /* Stays reachable while a long form is scrolled. */
  .actions.sticky {
    position: sticky;
    /* The offset counts from inside the dialog body's padding. */
    bottom: -16px;
    margin: 0 -16px -16px;
    padding: 12px 16px;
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

  .matches .about {
    flex: 1 1 12rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .matches .about span {
    display: block;
    font-size: 0.875rem;
  }
`,Q=class extends R{static properties={store:{attribute:!1},t:{attribute:!1},data:{attribute:!1},writable:{type:Boolean},connected:{type:Boolean},_busy:{state:!0},_error:{state:!0},_notice:{state:!0}};static styles=[Dt,Ot];constructor(){super(),this._busy=!1,this._error=null,this._notice=``}get canWrite(){return this.writable&&!this._busy}async send(e,t){if(this._busy)return!1;this._busy=!0,this._error=null,this._notice=``;try{return await e(),!0}catch(e){let n=J(e);return t?.(n)||(this._error=n),!1}finally{this._busy=!1}}close(){this.dispatchEvent(new CustomEvent(`wi-close`,{bubbles:!0,composed:!0}))}async focusLater(e){await this.updateComplete,this.renderRoot.querySelector(e)?.focus()}renderStatus(){return A`
      ${this.connected?M:A`<p class="notice" role="status">${this.t(`connection_lost`)}</p>`}
      <div role="alert">
        ${this._notice?A`<p class="notice">${this._notice}</p>`:M}
        ${this._error?A`<p class="notice error">${Y(this.t,this._error)}</p>`:M}
      </div>
    `}renderFrame(e,t){return A`
      <wine-inventory-dialog
        .heading=${e}
        .closeLabel=${this.t(`close`)}
        .locked=${this._busy}
      >
        ${t}
      </wine-inventory-dialog>
    `}},kt=[`customSize`,`wineType`,`value`,`drinkFrom`,`drinkUntil`,`region`,`grape`,`note`],At=class extends Q{static properties={_form:{state:!0},_errors:{state:!0},_detailsOpen:{state:!0}};constructor(){super(),this._form=null,this._errors={},this._detailsOpen=!1}_set(e,t){if(this._form=st(this._form,e,t),this._errors[e]){let{[e]:t,...n}=this._errors;this._errors=n}}showFieldErrors(e){this._errors=e;let t=Object.keys(e);return t.length!==0&&(t.some(t=>kt.includes(t)||t===`vintage`&&e[t]===`error_vintage_required`)&&(this._detailsOpen=!0),this.focusLater(`[aria-invalid='true']`),!0)}_errorFor(e){return this._errors[e]?A`<span class="field-error" id="${e}-error"
          >${this.t(this._errors[e])}</span
        >`:M}renderInput(e,t,{inputmode:n=`text`,autofocus:r=!1,hint:i=``}={}){let a=!!this._errors[e];return A`
      <div class="field">
        <label for=${e}>${t}</label>
        <input
          id=${e}
          name=${e}
          type="text"
          inputmode=${n}
          autocomplete="off"
          ?data-autofocus=${r}
          aria-invalid=${a?`true`:`false`}
          aria-describedby=${a?`${e}-error`:M}
          .value=${Et(this._form[e])}
          @input=${t=>this._set(e,t.target.value)}
        />
        ${i?A`<span class="hint">${i}</span>`:M} ${this._errorFor(e)}
      </div>
    `}renderSelect(e,t,n){return A`
      <div class="field">
        <label for=${e}>${t}</label>
        <select id=${e} @change=${t=>this._set(e,t.target.value)}>
          ${n.map(([t,n])=>A`<option value=${t} .selected=${Et(this._form[e]===t)}>
                ${n}
              </option>`)}
        </select>
        ${this._errorFor(e)}
      </div>
    `}renderVintage(e,{autofocus:t=!1}={}){let n=Number(this._form.vintage),r=/^\d{4}$/.test(this._form.vintage.trim())&&n>e+1;return this.renderInput(`vintage`,this.t(`field_vintage`),{inputmode:`numeric`,autofocus:t,hint:r?this.t(`hint_future_vintage`):``})}renderDetails(e=``){let t=this.t;return A`
      <details
        ?open=${this._detailsOpen}
        @toggle=${e=>this._detailsOpen=e.target.open}
      >
        <summary>${t(`more_fields`)}</summary>
        <div class="stack">
          <div class="columns">
            ${this.renderSelect(`size`,t(`field_size`),[...Ke.map(e=>[String(e),We(e,t.lang)]),[qe,t(`size_custom`)]])}
            ${this._form.size===`custom`?this.renderInput(`customSize`,t(`field_custom_size`),{inputmode:`numeric`}):M}
          </div>
          <div class="columns">
            ${this.renderSelect(`vintageKind`,t(`field_vintage_kind`),[[`known`,t(`vintage_kind_known`)],[`non_vintage`,t(`vintage_kind_non_vintage`)],[`unknown`,t(`vintage_kind_unknown`)]])}
            ${this.renderSelect(`wineType`,t(`field_type`),Ge.map(e=>[e,t(`type_${e}`)]))}
          </div>
          ${this.renderInput(`value`,t(`field_value`),{inputmode:`decimal`})}
          <fieldset>
            <legend>${t(`field_window`)}</legend>
            <div class="columns">
              ${this.renderInput(`drinkFrom`,t(`field_drink_from`),{inputmode:`numeric`})}
              ${this.renderInput(`drinkUntil`,t(`field_drink_until`),{inputmode:`numeric`})}
            </div>
            ${e?A`<span class="hint">${e}</span>`:M}
          </fieldset>
          ${this.renderInput(`region`,t(`field_region`))}
          ${this.renderInput(`grape`,t(`field_grape`))}
          <div class="field">
            <label for="note">${t(`field_note`)}</label>
            <textarea
              id="note"
              rows="3"
              aria-invalid=${this._errors.note?`true`:`false`}
              .value=${Et(this._form.note)}
              @input=${e=>this._set(`note`,e.target.value)}
            ></textarea>
            ${this._errorFor(`note`)}
          </div>
        </div>
      </details>
    `}};U(`wine-inventory-add-dialog`,class extends At{static properties={templateWineId:{attribute:!1},_duplicate:{state:!0}};constructor(){super(),this._form=it(),this._duplicate=null,this._prefilled=!1}willUpdate(){if(this._prefilled)return;let e=this.data?.wines.find(e=>e.id===this.templateWineId);e&&(this._prefilled=!0,this._form=ot(e,this.t.lang))}get _size(){return W(this._form.size===`custom`?this._form.customSize:this._form.size,50,3e4)}async _submit(e){if(e.preventDefault(),!this.canWrite)return;let{fields:t,quantity:n,errors:r}=lt(this._form,{withQuantity:!0});this.showFieldErrors(r)||await this._create({...t,quantity:n},!1)}async _create(e,t){await this.send(()=>this.store.create(e,{confirmDuplicate:t}),n=>n.code!==`duplicate`||t?!1:(this._duplicate=e,this.focusLater(`[data-autofocus]`),!0))&&this.close()}async _takeOver(e){if(!this.canWrite)return;let t=W(this._form.quantity,1,1e3);t===null?this.showFieldErrors({quantity:`error_quantity_create`}):await this.send(()=>this.store.adjust(e.id,t,X(e)))&&this.close()}_renderMatches(e){let t=this.t,n=W(this._form.quantity,1,1e3);return A`
      <ul class="matches">
        ${e.map(e=>A`
            <li>
              <div class="about">
                ${e.name}
                <span class="secondary">
                  ${Z(t,e)} · ${t(`similar_stock`,{count:e.quantity})}
                </span>
              </div>
              <button
                type="button"
                class="btn take-over"
                aria-label=${t(`take_over_label`,{count:n??``,wine:X(e)})}
                ?disabled=${!this.canWrite||n===null}
                @click=${()=>this._takeOver(e)}
              >
                ${t(`take_over`,{count:n??`?`})}
              </button>
            </li>
          `)}
      </ul>
    `}_renderDuplicate(){let e=this.t,t=Ze(this.data?.wines??[],this._duplicate);return A`
      <div class="stack">
        <p>${e(`duplicate_create_text`)}</p>
        ${this.renderStatus()}
        ${t.length?this._renderMatches(t):A`<p>${e(`duplicate_unlisted`)}</p>`}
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
    `}_renderForm(){let e=this.t,t=$e(this.data?.wines??[],{name:this._form.name,producer:this._form.producer,vintage:W(this._form.vintage,1900,2200)}),n=this._size,r=this._prefilled;return A`
      <form novalidate @submit=${this._submit}>
        ${this.renderInput(`name`,e(`field_name`),{autofocus:!r})}
        ${t.length?A`<section class="stack similar" aria-live="polite">
              <h3 class="secondary">${e(`similar_title`)}</h3>
              ${this._renderMatches(t)}
            </section>`:M}
        ${this.renderInput(`producer`,e(`field_producer`))}
        <div class="columns">
          ${this.renderVintage(this.data?.as_of_year,{autofocus:r})}
          ${this.renderInput(`quantity`,e(`field_quantity`),{inputmode:`numeric`})}
        </div>
        <div class="size-line">
          <span>${e(`size_line`,{size:n?We(n,e.lang):`–`})}</span>
          <button
            type="button"
            class="btn"
            @click=${()=>{this._detailsOpen=!0,this.focusLater(`#size`)}}
          >
            ${e(`change`)}
          </button>
        </div>
        ${this.renderDetails()} ${this.renderStatus()}
        <div class="actions sticky">
          <button type="button" class="btn" ?disabled=${this._busy} @click=${this.close}>
            ${e(`cancel`)}
          </button>
          <button type="submit" class="btn primary" ?disabled=${!this.canWrite}>
            ${e(`add_submit`)}
          </button>
        </div>
      </form>
    `}render(){return this.renderFrame(this.t(this._duplicate?`duplicate_title`:`add_title`),this._duplicate?this._renderDuplicate():this._renderForm())}});function jt(e){let t;try{t=JSON.parse(e)}catch{return null}if(t?.format_version!==1||!Array.isArray(t.wines))return null;let n=t.wines.reduce((e,t)=>e+(Number.isInteger(t?.quantity)?t.quantity:0),0);return{wines:t.wines.length,bottles:n}}function Mt(e,t){let n=URL.createObjectURL(new Blob([t],{type:`application/json`})),r=document.createElement(`a`);r.href=n,r.download=e,r.style.display=`none`,document.body.append(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(n),6e4)}U(`wine-inventory-data-dialog`,class extends Q{static properties={isAdmin:{attribute:!1},_file:{state:!0},_fileError:{state:!0}};static styles=[...Q.styles,o`
      section + section {
        padding-top: 14px;
        border-top: 1px solid var(--wi-divider);
      }

      input[type="file"] {
        padding: 9px 12px;
      }
    `];constructor(){super(),this._file=null,this._fileError=``}async _export(){await this.send(async()=>{let{json:e,filename:t}=await this.store.export();Mt(t,e),this.store.showMessage({key:`toast_exported`,params:{filename:t}})})&&this.close()}async _choose(e){let t=e.target,n=t.files?.[0];if(t.value=``,!n)return;if(this._fileError=``,this._error=null,n.size>3145728){this._fileError=`restore_too_large`;return}let r=await n.text(),i=jt(r);i?(this._file={name:n.name,text:r,revision:this.data.revision,...i},this.focusLater(`[data-autofocus]`)):this._fileError=`restore_bad_file`}async _restore(){this.canWrite&&await this.send(()=>this.store.restore(this._file.revision,this._file.text),e=>e.code===`conflict`&&(this._file={...this._file,revision:this.store.data.revision},this._notice=this.t(`conflict_notice`),!0))&&this.close()}_renderConfirmation(){let e=this.t;return A`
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
    `}_renderMenu(){let e=this.t;return A`
      <div class="stack">
        <section class="stack">
          <h3>${e(`export_title`)}</h3>
          <p>${e(`export_text`)}</p>
          <button
            type="button"
            class="btn primary export"
            ?disabled=${!this.connected||this._busy}
            @click=${this._export}
          >
            ${e(`export_button`)}
          </button>
        </section>
        <section class="stack">
          <h3>${e(`restore_title`)}</h3>
          ${this.isAdmin?A`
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
                  ${this._fileError?A`<span class="field-error" role="alert">${e(this._fileError)}</span>`:M}
                </div>
              `:A`<p class="secondary">${e(`restore_admin_only`)}</p>`}
        </section>
        ${this.renderStatus()}
      </div>
    `}render(){return this.renderFrame(this.t(this._file?`restore_confirm_title`:`data_title`),this._file?this._renderConfirmation():this._renderMenu())}}),U(`wine-inventory-dialog`,class extends R{static properties={heading:{type:String},closeLabel:{type:String},locked:{type:Boolean}};static styles=[Dt,o`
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
        padding: 8px 8px 8px 16px;
        border-bottom: 1px solid var(--wi-divider);
      }

      h2 {
        flex: 1;
        min-width: 0;
        margin: 0;
        font-size: 1.15rem;
        font-weight: 500;
        overflow-wrap: anywhere;
      }

      .close {
        flex: none;
        width: 44px;
        height: 44px;
        border: 0;
        border-radius: 50%;
        background: none;
        font-size: 1.6rem;
        line-height: 1;
      }

      .body {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 16px;
      }

      @media (max-width: 600px) {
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
    `];firstUpdated(){this._dialog.showModal(),(this.querySelector(`[data-autofocus]`)??this._dialog).focus()}disconnectedCallback(){this._dialog?.close(),super.disconnectedCallback()}get _dialog(){return this.renderRoot.querySelector(`dialog`)}_requestClose(){!this.locked&&this.isConnected&&this.dispatchEvent(new CustomEvent(`wi-close`,{bubbles:!0,composed:!0}))}_onCancel(e){e.preventDefault(),this._requestClose()}_onNativeClose(){this.isConnected&&!this._dialog.open&&(this.locked?this._dialog.showModal():this._requestClose())}render(){return A`
      <dialog
        tabindex="-1"
        aria-labelledby="heading"
        @cancel=${this._onCancel}
        @close=${this._onNativeClose}
      >
        <header>
          <h2 id="heading">${this.heading}</h2>
          <button
            type="button"
            class="close"
            aria-label=${this.closeLabel}
            ?disabled=${this.locked}
            @click=${this._requestClose}
          >
            ×
          </button>
        </header>
        <div class="body"><slot></slot></div>
      </dialog>
    `}}),U(`wine-inventory-editor-dialog`,class extends At{static properties={wineId:{attribute:!1},_step:{state:!0},_gone:{state:!0}};constructor(){super(),this._step=`form`,this._gone=!1,this._base=null,this._baseForm=null,this._windowAnswered=!1,this._duplicateFields=null}willUpdate(){if(!this._base&&this.data){let e=this.data.wines.find(e=>e.id===this.wineId);if(!e){this._gone=!0;return}this._base={revision:this.data.revision,wine:e},this._baseForm=at(e,this.t.lang),this._form=this._baseForm}}get _currentWine(){return this.data?.wines.find(e=>e.id===this.wineId)}get _label(){return X(this._base.wine)}_goTo(e,t=`[data-autofocus]`){this._step=e,this._error=null,this.focusLater(t)}_rebase(){let e=this.store.data?.wines.find(e=>e.id===this.wineId);if(this._goTo(`form`,`[type='submit']`),!e){this._gone=!0;return}let t=at(e,this.t.lang);this._form=dt(this._baseForm,this._form,t),this._baseForm=t,this._base={revision:this.store.data.revision,wine:e},this._windowAnswered=!1,this._notice=this.t(`conflict_notice`)}_handleChangeError(e){return e.code===`conflict`||e.code===`not_found`?(this._rebase(),!0):!1}_parse(){let{fields:e,errors:t}=lt(this._form,{baseWine:this._base.wine});return Object.keys(t).length&&this._goTo(`form`,`[aria-invalid='true']`),this.showFieldErrors(t)?null:e}async _submit(e){if(e.preventDefault(),!this.canWrite)return;let t=this._parse();t&&(!this._windowAnswered&&ft(this._base.wine,t)?(this._notice=``,this._goTo(`window`)):await this._save(t,!1))}async _save(e,t){let n=ut(this._base.wine,e);(Object.keys(n).length===0||await this.send(()=>this.store.save(this._base.revision,this.wineId,n,this._label,{confirmDuplicate:t}),n=>n.code===`duplicate`&&!t?(this._duplicateFields=e,this._goTo(`duplicate`),!0):this._handleChangeError(n)))&&this.close()}async _answerWindow(e){if(this._windowAnswered=!0,e===`change`){this._detailsOpen=!0,this._goTo(`form`,`#drinkFrom`);return}e===`remove`&&(this._form={...this._form,drinkFrom:``,drinkUntil:``});let t=this._parse();t&&(this._goTo(`form`,`[type='submit']`),await this._save(t,!1))}async _delete(){this.canWrite&&await this.send(()=>this.store.delete(this._base.revision,this.wineId,this._label),e=>this._handleChangeError(e))&&this.close()}_renderWindowQuestion(){let e=this.t,{drink_from:t,drink_until:n}=this._base.wine;return A`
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
    `}_renderDuplicate(){let e=this.t,t=Ze(this.data.wines,this._duplicateFields,this.wineId);return A`
      <div class="stack">
        <p>${e(`duplicate_save_text`)}</p>
        ${this.renderStatus()}
        ${t.length?A`<ul class="matches">
                ${t.map(t=>A`<li>
                    <div class="about">
                      ${t.name}
                      <span class="secondary">
                        ${Z(e,t)} ·
                        ${e(`similar_stock`,{count:t.quantity})}
                      </span>
                    </div>
                    <button type="button" class="btn open" @click=${()=>this._open(t)}>
                      ${e(`duplicate_open_existing`)}
                    </button>
                  </li>`)}
              </ul>
              <p class="hint">${e(`duplicate_open_hint`)}</p>`:A`<p>${e(`duplicate_unlisted`)}</p>`}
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
    `}_open(e){this.dispatchEvent(new CustomEvent(`wi-open`,{detail:{type:`quantity`,wineId:e.id},bubbles:!0,composed:!0}))}_newVintage(){this.dispatchEvent(new CustomEvent(`wi-open`,{detail:{type:`add`,wineId:this.wineId},bubbles:!0,composed:!0}))}_renderDeleteQuestion(){let e=this.t;return A`
      <div class="stack">
        <p>${e(`delete_text`,{wine:this._label})}</p>
        <p class="secondary">${Z(e,this._base.wine)}</p>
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
          <button
            type="button"
            class="btn danger filled confirm-delete"
            ?disabled=${!this.canWrite}
            @click=${this._delete}
          >
            ${e(`delete_confirm`)}
          </button>
        </div>
      </div>
    `}_renderForm(){let e=this.t,t=this._currentWine?.quantity??this._base.wine.quantity,n=this._base.wine.maturity_source,r=n===`unknown`?``:`${e(`window_origin`,{source:e(`source_${n}`)})}. ${e(`window_origin_changed`)}`;return A`
      <form novalidate @submit=${this._submit}>
        <p class="secondary">${e(`stock_line`,{bottles:e.count(`bottles`,t)})}</p>
        ${this.renderInput(`name`,e(`field_name`))}
        ${this.renderInput(`producer`,e(`field_producer`))}
        ${this.renderVintage(this.data.as_of_year)} ${this.renderDetails(r)}
        <button
          type="button"
          class="btn new-vintage"
          ?disabled=${!this.canWrite}
          @click=${this._newVintage}
        >
          ${e(`new_vintage`)}
        </button>
        <div class="stack">
          <button
            type="button"
            class="btn danger delete"
            aria-describedby=${t>0?`delete-hint`:M}
            ?disabled=${!this.canWrite||t>0}
            @click=${()=>{this._notice=``,this._goTo(`delete`)}}
          >
            ${e(`delete`)}
          </button>
          ${t>0?A`<span class="hint" id="delete-hint">${e(`delete_only_zero`)}</span>`:M}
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
    `}render(){let e=this.t;if(this._gone||!this._base)return this.renderFrame(e(`edit_title`),A`<div class="stack">
          <p class="notice error" role="alert">${e(`wine_gone`)}</p>
          <div class="actions">
            <button type="button" class="btn" @click=${this.close}>${e(`close`)}</button>
          </div>
        </div>`);let[t,n]={form:()=>[e(`edit_title`),this._renderForm()],window:()=>[e(`window_title`),this._renderWindowQuestion()],duplicate:()=>[e(`duplicate_title`),this._renderDuplicate()],delete:()=>[e(`delete_title`),this._renderDeleteQuestion()]}[this._step]();return this.renderFrame(t,n)}}),U(`wine-inventory-quantity-dialog`,class extends Q{static properties={wineId:{attribute:!1},_count:{state:!0},_target:{state:!0},_countError:{state:!0},_targetError:{state:!0}};constructor(){super(),this._count=`1`,this._target=``,this._countError=``,this._targetError=``,this._revision=null}willUpdate(){this._revision===null&&this.data&&(this._revision=this.data.revision)}get _wine(){return this.data?.wines.find(e=>e.id===this.wineId)}async _book(e){let t=this._wine;if(!this.canWrite||!t)return;let n=W(this._count,1,1e3),r=``;n===null?r=`error_quantity_multi`:e<0&&n>t.quantity?r=`error_quantity_remove`:e>0&&t.quantity+n>1e3&&(r=`error_quantity_max`),this._countError=r,r?this.focusLater(`#count`):await this.send(()=>this.store.adjust(t.id,e*n,X(t)))&&this.close()}async _setQuantity(e){e.preventDefault();let t=this._wine;if(!this.canWrite||!t)return;let n=W(this._target,0,1e3);this._targetError=n===null?`error_quantity_set`:``,n===null?this.focusLater(`#target`):await this.send(()=>this.store.setQuantity(this._revision,t.id,n,X(t)),e=>e.code===`conflict`&&(this._revision=this.store.data.revision,this._notice=this.t(`conflict_notice`),!0))&&this.close()}_renderCount(e,t,n,r,i,a=``){return A`
      <div class="field">
        <label for=${e}>${t}</label>
        <input
          id=${e}
          type="text"
          inputmode="numeric"
          autocomplete="off"
          placeholder=${a}
          aria-invalid=${r?`true`:`false`}
          aria-describedby=${r?`${e}-error`:M}
          .value=${n}
          @input=${e=>i(e.target.value)}
        />
        ${r?A`<span class="field-error" id="${e}-error">${this.t(r)}</span>`:M}
      </div>
    `}render(){let e=this.t,t=this._wine;return t?this.renderFrame(e(`quantity_title`),A`
        <div class="stack">
          <div>
            <p>${t.name}</p>
            <p class="secondary">${Z(e,t)}</p>
            <p>${e(`stock_line`,{bottles:e.count(`bottles`,t.quantity)})}</p>
          </div>
          ${this.renderStatus()}
          <form
            class="multi"
            novalidate
            @submit=${e=>{e.preventDefault(),this._book(1)}}
          >
            <h3>${e(`multi_title`)}</h3>
            ${this._renderCount(`count`,e(`multi_count`),this._count,this._countError,e=>{this._count=e,this._countError=``})}
            <div class="columns">
              <!-- First in order, so that Enter adds; shown on the right. -->
              <button
                type="submit"
                class="btn primary add-bottles"
                style="order: 2"
                ?disabled=${!this.canWrite}
              >
                ${e(`multi_add`)}
              </button>
              <button
                type="button"
                class="btn remove-bottles"
                style="order: 1"
                ?disabled=${!this.canWrite||t.quantity===0}
                @click=${()=>this._book(-1)}
              >
                ${e(`multi_remove`)}
              </button>
            </div>
          </form>
          <form class="set" novalidate @submit=${this._setQuantity}>
            <h3>${e(`set_title`)}</h3>
            ${this._renderCount(`target`,e(`set_label`),this._target,this._targetError,e=>{this._target=e,this._targetError=``},String(t.quantity))}
            <button type="submit" class="btn" ?disabled=${!this.canWrite}>
              ${e(`set_submit`)}
            </button>
          </form>
        </div>
      `):this.renderFrame(e(`quantity_title`),A`<p class="notice error" role="alert">${e(`wine_gone`)}</p>`)}});var $={en:{title:`Wine cellar`,open_menu:`Open sidebar`,add:`Add`,data_menu:`Data and backup`,summary_bottles:`Bottles`,summary_priority:`Priority`,summary_value:`Value`,value_approx:`approx. {amount}`,value_unvalued:`({count} without value)`,value_unknown:`unknown`,search:`Search`,search_placeholder:`Name, producer or vintage`,filter_label:`Filter`,filter_all:`All`,filter_priority:`Priority`,filter_ready:`Ready`,filter_catalog:`Catalog with zero stock`,type_filter:`Wine type`,type_all:`All wine types`,sort:`Sort by`,sort_name:`Name`,sort_vintage:`Vintage`,sort_priority:`Priority`,no_vintage:`no vintage`,quantity_decrease:`Remove one bottle: {wine}`,quantity_increase:`Add one bottle: {wine}`,quantity_open:`Stock {count}, add, remove or correct: {wine}`,status_unknown:`Unknown`,status_too_early:`Keep`,status_too_early_next:`Keep – from next year`,status_past_window:`Past drinking window`,status_due_soon:`Drink soon`,status_ready:`Ready`,source_manual:`manual`,source_source_text:`from text`,source_ai_estimate:`AI estimate`,type_unknown:`Unknown`,type_red:`Red`,type_white:`White`,type_rose:`Rosé`,type_sparkling:`Sparkling`,type_dessert:`Dessert`,type_fortified:`Fortified`,type_orange:`Orange`,type_other:`Other`,loading:`Loading inventory …`,load_failed:`The inventory could not be loaded.`,outdated:`What you see may be out of date.`,retry:`Retry`,connection_lost:`No connection. Changes are disabled until the connection is back.`,reloading:`Connected again, reloading the inventory …`,empty:`No wines yet.`,empty_stock:`No wine in stock. All entries are in the catalog.`,no_matches:`No matches.`,result_count_one:`1 entry`,result_count_other:`{count} entries`,bottles_one:`1 bottle`,bottles_other:`{count} bottles`,toast_added_one:`Added 1 bottle: {wine}. Stock {stock}.`,toast_added_other:`Added {count} bottles: {wine}. Stock {stock}.`,toast_removed_one:`Removed 1 bottle: {wine}. Stock {stock}.`,toast_removed_other:`Removed {count} bottles: {wine}. Stock {stock}.`,toast_set:`Stock set: {wine}. Stock {stock}.`,toast_undone:`Undone: {wine}. Stock {stock}.`,toast_created:`Added new wine: {wine} ({bottles}).`,toast_saved:`Saved: {wine}.`,toast_deleted:`Deleted: {wine}.`,toast_exported:`Export created: {filename}`,toast_restored:`Inventory restored.`,toast_error:`{wine}: {message}`,undo:`Undo`,dismiss:`Dismiss message`,close:`Close`,cancel:`Cancel`,back:`Back`,save:`Save`,field_name:`Name`,field_producer:`Producer`,field_vintage:`Vintage`,field_quantity:`Quantity`,field_size:`Bottle size`,field_custom_size:`Size in ml`,field_vintage_kind:`Vintage kind`,vintage_kind_known:`with vintage`,vintage_kind_non_vintage:`non-vintage (NV)`,vintage_kind_unknown:`unknown`,size_custom:`other size`,field_type:`Wine type`,field_value:`Value per bottle in €`,field_window:`Drinking window`,field_drink_from:`from (year)`,field_drink_until:`until (year)`,window_origin:`Origin: {source}`,window_origin_changed:`Changed years count as manual.`,field_region:`Region`,field_grape:`Grape or blend`,field_note:`Note`,more_fields:`More details`,size_line:`Bottle size: {size}`,change:`Change`,hint_future_vintage:`Note: the vintage is later than next year.`,add_title:`Add wine`,add_submit:`Add wine`,similar_title:`Similar wines in your inventory`,similar_stock:`Stock {count}`,take_over:`Add +{count}`,take_over_label:`Add {count} to {wine}`,duplicate_title:`Wine already exists`,duplicate_create_text:`Name, producer, vintage and bottle size match an existing wine. Adding to it leaves its details unchanged.`,duplicate_save_text:`After this change, name, producer, vintage and bottle size match another wine. Nothing is merged automatically.`,duplicate_unlisted:`The server reports an existing wine with the same details.`,duplicate_create_anyway:`Add as a separate variant`,duplicate_save_anyway:`Save as a separate variant`,duplicate_open_existing:`Add bottles to the existing wine`,duplicate_open_hint:`Switching to the existing wine discards what you entered here.`,edit_title:`Edit wine`,stock_line:`Stock: {bottles}`,conflict_notice:`The inventory changed in the meantime. It has been reloaded and your input is kept. Please check and confirm again.`,wine_gone:`This wine no longer exists.`,new_vintage:`Add as new vintage`,delete:`Delete wine`,delete_only_zero:`A wine can only be deleted when its stock is 0.`,delete_title:`Delete wine?`,delete_text:`{wine} will be permanently removed from the catalog. This cannot be undone.`,delete_confirm:`Delete permanently`,window_title:`What about the drinking window?`,window_text:`The wine's identity or type has changed. Current drinking window: {from}–{until}.`,window_keep:`Keep window`,window_change:`Change window`,window_remove:`Remove window`,quantity_title:`Change stock`,multi_title:`Add or remove bottles`,multi_count:`Number of bottles`,multi_add:`Add`,multi_remove:`Remove`,set_title:`Correct stock`,set_label:`New stock`,set_submit:`Set quantity`,data_title:`Data and backup`,export_title:`Export`,export_text:`Downloads the whole inventory as a JSON file.`,export_button:`Download export`,restore_title:`Restore`,restore_text:`Replaces the whole inventory with the contents of an export file.`,restore_admin_only:`Only administrators can restore.`,restore_file:`Choose export file`,restore_confirm_title:`Replace inventory?`,restore_confirm_text:`File “{file}”: {fileWines} entries, {fileBottles} bottles. Now: {wines} entries, {bottles} bottles. The current inventory is replaced completely; the server keeps a backup of it first.`,restore_confirm:`Replace inventory`,restore_bad_file:`This file is not an export in format 1.`,restore_too_large:`The file is too large.`,error_name_required:`Please enter a name.`,error_too_long:`At most 160 characters.`,error_note_too_long:`At most 500 characters.`,error_control_chars:`Control characters are not allowed.`,error_year:`Please enter a year from 1900 to 2200.`,error_vintage_required:`Please enter the vintage or change the vintage kind.`,error_size:`Please enter a whole number from 50 to 30000 ml.`,error_value:`Amount up to €100000 with at most two decimals and no thousands separator.`,error_window_incomplete:`Please enter both years or leave both empty.`,error_window_order:`The end must not be before the start.`,error_quantity_create:`Please enter a whole number from 1 to 1000.`,error_quantity_multi:`Please enter a whole number from 1 to 1000.`,error_quantity_remove:`There are not that many bottles.`,error_quantity_max:`A wine cannot have more than 1000 bottles.`,error_quantity_set:`Please enter a whole number from 0 to 1000.`,server_invalid_input:`Invalid input. Nothing was changed.`,server_forbidden:`You are not allowed to do this.`,server_not_found:`The wine was not found.`,server_conflict:`The inventory changed in the meantime. Please check and confirm again.`,server_duplicate:`A wine with the same details already exists.`,server_undo_unavailable:`Undo is no longer possible because the inventory has changed since.`,server_storage_error:`Saving failed. The inventory was reloaded and the action counts as not done.`,server_ai_unavailable:`The AI is not available.`,server_connection_lost:`Connection lost. After reconnecting, please check whether the change was saved.`,server_offline:`No connection. Nothing was sent.`,server_not_loaded:`The Wine Inventory integration is not loaded.`,server_unknown:`Unexpected error.`,server_detail:`Server message: {message}`,exc_in_wine:`Wine {position}: {text}`,exc_backup_not_json:`Backup: not valid JSON.`,exc_backup_not_text:`Backup: JSON text required.`,exc_backup_unknown_format:`Backup: unknown format.`,exc_backup_unsupported_version:`Backup: this format version is not supported.`,exc_control_characters:`{field}: control characters are not allowed.`,exc_delete_needs_empty:`A wine can only be deleted at quantity 0.`,exc_duplicate_wine_id:`Wine {position}: the ID occurs more than once.`,exc_field_required:`{field}: required.`,exc_fields_missing:`Wine: fields are missing.`,exc_flag_required:`{field}: boolean required.`,exc_invalid_delta:`The change must be a whole number from -{maximum} to {maximum}, but not 0.`,exc_invalid_integer:`{field}: whole number from {min} to {max} required.`,exc_invalid_revision:`{field}: whole number from 0 required.`,exc_invalid_target:`Enter a wine name.`,exc_invalid_timestamp:`{field}: UTC timestamp (ISO 8601) required.`,exc_invalid_wine_id:`ID: UUID version 4 required.`,exc_list_required:`Wine list: list required.`,exc_name_ambiguous:`{count} variants match {name}. Use the wine ID or add the vintage.`,exc_name_not_found:`No wine found with the name {name} and this vintage.`,exc_object_required:`{subject}: object required.`,exc_quantity_above_maximum:`A wine can have at most {maximum} bottles.`,exc_quantity_below_zero:`Not enough bottles. The stock is {quantity}.`,exc_restore_unconfirmed:`The restore must be confirmed.`,exc_stored_state_incomplete:`Stored state: information is missing.`,exc_text_required:`{field}: text required.`,exc_text_too_long:`{field}: at most {max} characters.`,exc_too_many_wines:`At most {maximum} wine variants are possible.`,exc_unknown_fields:`{subject}: unknown or disallowed fields.`,exc_unknown_value:`{field}: unknown value.`,exc_vintage_mismatch:`Vintage: give it exactly when the vintage kind is “known”.`,exc_window_incomplete:`Drinking window: give start and end together or not at all.`,exc_window_order:`Drinking window: the start is after the end.`,exc_window_source_mismatch:`Drinking window source: “unknown” exactly when no drinking window is given.`,fieldname_name:`Name`,fieldname_producer:`Producer`,fieldname_vintage:`Vintage`,fieldname_vintage_kind:`Vintage kind`,fieldname_wine_type:`Wine type`,fieldname_bottle_size_ml:`Bottle size`,fieldname_quantity:`Quantity`,fieldname_value_cents:`Value`,fieldname_drink_from:`Drinking window start`,fieldname_drink_until:`Drinking window end`,fieldname_maturity_source:`Drinking window source`,fieldname_region:`Region`,fieldname_grape:`Grape`,fieldname_note:`Note`,fieldname_added_at:`Added at`,fieldname_updated_at:`Updated at`,fieldname_revision:`Revision`,fieldname_wine_id:`Wine ID`,fieldname_confirm_duplicate:`Confirm duplicate`,fieldname_confirmed:`Confirmation`,subject_wine:`Wine`,subject_change:`Change`,subject_stored_state:`Stored state`},de:{title:`Weinkeller`,open_menu:`Seitenleiste öffnen`,add:`Hinzufügen`,data_menu:`Daten und Sicherung`,summary_bottles:`Flaschen`,summary_priority:`Priorität`,summary_value:`Wert`,value_approx:`ca. {amount}`,value_unvalued:`({count} ohne Wert)`,value_unknown:`unbekannt`,search:`Suche`,search_placeholder:`Name, Erzeuger oder Jahrgang`,filter_label:`Filter`,filter_all:`Alle`,filter_priority:`Priorität`,filter_ready:`Trinkreif`,filter_catalog:`Katalog mit Nullbeständen`,type_filter:`Weinart`,type_all:`Alle Weinarten`,sort:`Sortierung`,sort_name:`Name`,sort_vintage:`Jahrgang`,sort_priority:`Priorität`,no_vintage:`ohne Jahrgang`,quantity_decrease:`Eine Flasche entnehmen: {wine}`,quantity_increase:`Eine Flasche hinzufügen: {wine}`,quantity_open:`Bestand {count}, Mehrmenge oder Ist-Korrektur: {wine}`,status_unknown:`Unbekannt`,status_too_early:`Noch lagern`,status_too_early_next:`Noch lagern – ab nächstem Jahr`,status_past_window:`Trinkfenster überschritten`,status_due_soon:`Bald trinken`,status_ready:`Trinkreif`,source_manual:`manuell`,source_source_text:`aus Text`,source_ai_estimate:`KI-Schätzung`,type_unknown:`Unbekannt`,type_red:`Rot`,type_white:`Weiß`,type_rose:`Rosé`,type_sparkling:`Schaumwein`,type_dessert:`Süßwein`,type_fortified:`Likörwein`,type_orange:`Orange`,type_other:`Sonstige`,loading:`Bestand wird geladen …`,load_failed:`Der Bestand konnte nicht geladen werden.`,outdated:`Die Anzeige ist möglicherweise veraltet.`,retry:`Erneut versuchen`,connection_lost:`Keine Verbindung. Änderungen sind gesperrt, bis die Verbindung wieder steht.`,reloading:`Verbindung steht wieder, der Bestand wird neu geladen …`,empty:`Noch keine Weine erfasst.`,empty_stock:`Kein Wein auf Lager. Alle Einträge stehen im Katalog.`,no_matches:`Keine Treffer.`,result_count_one:`1 Eintrag`,result_count_other:`{count} Einträge`,bottles_one:`1 Flasche`,bottles_other:`{count} Flaschen`,toast_added_one:`1 Flasche hinzugefügt: {wine}. Bestand {stock}.`,toast_added_other:`{count} Flaschen hinzugefügt: {wine}. Bestand {stock}.`,toast_removed_one:`1 Flasche entnommen: {wine}. Bestand {stock}.`,toast_removed_other:`{count} Flaschen entnommen: {wine}. Bestand {stock}.`,toast_set:`Bestand gesetzt: {wine}. Bestand {stock}.`,toast_undone:`Rückgängig gemacht: {wine}. Bestand {stock}.`,toast_created:`Neu angelegt: {wine} ({bottles}).`,toast_saved:`Gespeichert: {wine}.`,toast_deleted:`Gelöscht: {wine}.`,toast_exported:`Export erstellt: {filename}`,toast_restored:`Bestand wiederhergestellt.`,toast_error:`{wine}: {message}`,undo:`Rückgängig`,dismiss:`Meldung schließen`,close:`Schließen`,cancel:`Abbrechen`,back:`Zurück`,save:`Speichern`,field_name:`Name`,field_producer:`Erzeuger`,field_vintage:`Jahrgang`,field_quantity:`Menge`,field_size:`Flaschengröße`,field_custom_size:`Größe in ml`,field_vintage_kind:`Jahrgangsangabe`,vintage_kind_known:`mit Jahrgang`,vintage_kind_non_vintage:`jahrgangslos (NV)`,vintage_kind_unknown:`unbekannt`,size_custom:`andere Größe`,field_type:`Weinart`,field_value:`Richtwert je Flasche in €`,field_window:`Trinkfenster`,field_drink_from:`von (Jahr)`,field_drink_until:`bis (Jahr)`,window_origin:`Herkunft: {source}`,window_origin_changed:`Geänderte Angaben gelten als manuell.`,field_region:`Region`,field_grape:`Rebsorte oder Cuvée`,field_note:`Notiz`,more_fields:`Weitere Angaben`,size_line:`Flaschengröße: {size}`,change:`Ändern`,hint_future_vintage:`Hinweis: Der Jahrgang liegt nach dem nächsten Jahr.`,add_title:`Wein hinzufügen`,add_submit:`Anlegen`,similar_title:`Ähnliche Weine im Bestand`,similar_stock:`Bestand {count}`,take_over:`Zugang +{count}`,take_over_label:`Zugang {count} zu {wine}`,duplicate_title:`Wein bereits vorhanden`,duplicate_create_text:`Name, Erzeuger, Jahrgang und Flaschengröße stimmen mit einem vorhandenen Wein überein. Beim Zugang bleiben dessen Angaben unverändert.`,duplicate_save_text:`Nach dieser Änderung stimmen Name, Erzeuger, Jahrgang und Flaschengröße mit einem anderen Wein überein. Es wird nichts automatisch zusammengeführt.`,duplicate_unlisted:`Der Server meldet einen vorhandenen Wein mit denselben Angaben.`,duplicate_create_anyway:`Als getrennte Variante anlegen`,duplicate_save_anyway:`Als getrennte Variante speichern`,duplicate_open_existing:`Zugang zum vorhandenen Wein buchen`,duplicate_open_hint:`Beim Wechsel zum vorhandenen Wein werden die Eingaben hier verworfen.`,edit_title:`Wein bearbeiten`,stock_line:`Bestand: {bottles}`,conflict_notice:`Der Bestand wurde inzwischen geändert. Die Anzeige ist neu geladen, die Eingaben sind erhalten. Bitte prüfen und erneut bestätigen.`,wine_gone:`Dieser Wein ist nicht mehr vorhanden.`,new_vintage:`Als neuen Jahrgang anlegen`,delete:`Wein löschen`,delete_only_zero:`Löschen geht nur bei Bestand 0.`,delete_title:`Wein löschen?`,delete_text:`{wine} wird endgültig aus dem Katalog gelöscht. Das lässt sich nicht rückgängig machen.`,delete_confirm:`Endgültig löschen`,window_title:`Was passiert mit dem Trinkfenster?`,window_text:`Angaben zum Wein oder die Weinart haben sich geändert. Bisheriges Trinkfenster: {from}–{until}.`,window_keep:`Fenster behalten`,window_change:`Fenster ändern`,window_remove:`Fenster löschen`,quantity_title:`Bestand ändern`,multi_title:`Zugang oder Entnahme`,multi_count:`Anzahl Flaschen`,multi_add:`Zugang`,multi_remove:`Entnahme`,set_title:`Ist-Korrektur`,set_label:`Neuer Bestand`,set_submit:`Menge setzen`,data_title:`Daten und Sicherung`,export_title:`Export`,export_text:`Lädt den gesamten Bestand als JSON-Datei herunter.`,export_button:`Export herunterladen`,restore_title:`Wiederherstellen`,restore_text:`Ersetzt den gesamten Bestand durch den Inhalt einer Exportdatei.`,restore_admin_only:`Wiederherstellen ist Administratoren vorbehalten.`,restore_file:`Exportdatei auswählen`,restore_confirm_title:`Bestand ersetzen?`,restore_confirm_text:`Datei „{file}“: {fileWines} Einträge, {fileBottles} Flaschen. Aktuell: {wines} Einträge, {bottles} Flaschen. Der aktuelle Bestand wird vollständig ersetzt und vorher als Sicherung auf dem Server abgelegt.`,restore_confirm:`Bestand ersetzen`,restore_bad_file:`Die Datei ist keine Exportdatei im Format 1.`,restore_too_large:`Die Datei ist zu groß.`,error_name_required:`Bitte einen Namen eingeben.`,error_too_long:`Höchstens 160 Zeichen.`,error_note_too_long:`Höchstens 500 Zeichen.`,error_control_chars:`Steuerzeichen sind nicht erlaubt.`,error_year:`Bitte ein Jahr von 1900 bis 2200 eingeben.`,error_vintage_required:`Bitte den Jahrgang eingeben oder die Jahrgangsangabe ändern.`,error_size:`Bitte eine ganze Zahl von 50 bis 30000 ml eingeben.`,error_value:`Betrag bis 100000 € mit höchstens zwei Nachkommastellen, ohne Tausenderpunkt.`,error_window_incomplete:`Bitte beide Jahre eingeben oder beide leer lassen.`,error_window_order:`Das Ende darf nicht vor dem Beginn liegen.`,error_quantity_create:`Bitte eine ganze Zahl von 1 bis 1000 eingeben.`,error_quantity_multi:`Bitte eine ganze Zahl von 1 bis 1000 eingeben.`,error_quantity_remove:`So viele Flaschen sind nicht vorhanden.`,error_quantity_max:`Mehr als 1000 Flaschen je Wein sind nicht möglich.`,error_quantity_set:`Bitte eine ganze Zahl von 0 bis 1000 eingeben.`,server_invalid_input:`Ungültige Eingabe. Es wurde nichts geändert.`,server_forbidden:`Keine Berechtigung für diese Aktion.`,server_not_found:`Der Wein wurde nicht gefunden.`,server_conflict:`Der Bestand wurde inzwischen geändert. Bitte prüfen und erneut bestätigen.`,server_duplicate:`Ein Wein mit denselben Angaben ist bereits vorhanden.`,server_undo_unavailable:`Rückgängig ist nicht mehr möglich, weil sich der Bestand seitdem geändert hat.`,server_storage_error:`Speichern fehlgeschlagen. Der Bestand wurde neu geladen, die Aktion gilt als nicht ausgeführt.`,server_ai_unavailable:`Die KI ist nicht erreichbar.`,server_connection_lost:`Verbindung verloren. Ob die Änderung gespeichert wurde, bitte nach dem Neuverbinden prüfen.`,server_offline:`Keine Verbindung. Es wurde nichts gesendet.`,server_not_loaded:`Die Integration Wine Inventory ist nicht geladen.`,server_unknown:`Unerwarteter Fehler.`,server_detail:`Meldung des Servers: {message}`,exc_in_wine:`Wein {position}: {text}`,exc_backup_not_json:`Sicherung: kein gültiges JSON.`,exc_backup_not_text:`Sicherung: JSON-Text erforderlich.`,exc_backup_unknown_format:`Sicherung: unbekanntes Format.`,exc_backup_unsupported_version:`Sicherung: Diese Formatversion wird nicht unterstützt.`,exc_control_characters:`{field}: Steuerzeichen sind nicht erlaubt.`,exc_delete_needs_empty:`Löschen ist nur bei Menge 0 möglich.`,exc_duplicate_wine_id:`Wein {position}: Die ID kommt mehrfach vor.`,exc_field_required:`{field}: Pflichtfeld.`,exc_fields_missing:`Wein: Es fehlen Felder.`,exc_flag_required:`{field}: Wahrheitswert erforderlich.`,exc_invalid_delta:`Die Änderung muss eine ganze Zahl von -{maximum} bis {maximum} sein, aber nicht 0.`,exc_invalid_integer:`{field}: ganze Zahl von {min} bis {max} erforderlich.`,exc_invalid_revision:`{field}: ganze Zahl ab 0 erforderlich.`,exc_invalid_target:`Bitte einen Weinnamen angeben.`,exc_invalid_timestamp:`{field}: Zeitstempel in UTC (ISO 8601) erforderlich.`,exc_invalid_wine_id:`ID: UUID Version 4 erforderlich.`,exc_list_required:`Weinliste: Liste erforderlich.`,exc_name_ambiguous:`{count} Varianten passen zu {name}. Bitte die Wein-ID verwenden oder den Jahrgang ergänzen.`,exc_name_not_found:`Kein Wein mit dem Namen {name} und diesem Jahrgang gefunden.`,exc_object_required:`{subject}: Objekt erforderlich.`,exc_quantity_above_maximum:`Höchstens {maximum} Flaschen je Wein sind möglich.`,exc_quantity_below_zero:`Nicht genug Flaschen. Der Bestand ist {quantity}.`,exc_restore_unconfirmed:`Die Wiederherstellung muss bestätigt werden.`,exc_stored_state_incomplete:`Speicherstand: Es fehlen Angaben.`,exc_text_required:`{field}: Text erforderlich.`,exc_text_too_long:`{field}: höchstens {max} Zeichen.`,exc_too_many_wines:`Höchstens {maximum} Weinvarianten sind möglich.`,exc_unknown_fields:`{subject}: unbekannte oder nicht erlaubte Felder.`,exc_unknown_value:`{field}: unbekannter Wert.`,exc_vintage_mismatch:`Jahrgang: genau dann angeben, wenn die Jahrgangsangabe „bekannt“ ist.`,exc_window_incomplete:`Trinkfenster: Beginn und Ende nur gemeinsam angeben.`,exc_window_order:`Trinkfenster: Der Beginn liegt nach dem Ende.`,exc_window_source_mismatch:`Herkunft des Trinkfensters: „unbekannt“ genau dann, wenn kein Trinkfenster angegeben ist.`,fieldname_name:`Name`,fieldname_producer:`Erzeuger`,fieldname_vintage:`Jahrgang`,fieldname_vintage_kind:`Jahrgangsangabe`,fieldname_wine_type:`Weinart`,fieldname_bottle_size_ml:`Flaschengröße`,fieldname_quantity:`Menge`,fieldname_value_cents:`Richtwert`,fieldname_drink_from:`Trinkfenster-Beginn`,fieldname_drink_until:`Trinkfenster-Ende`,fieldname_maturity_source:`Herkunft des Trinkfensters`,fieldname_region:`Region`,fieldname_grape:`Rebsorte`,fieldname_note:`Notiz`,fieldname_added_at:`Anlagezeitpunkt`,fieldname_updated_at:`Änderungszeitpunkt`,fieldname_revision:`Revision`,fieldname_wine_id:`Wein-ID`,fieldname_confirm_duplicate:`Duplikat bestätigen`,fieldname_confirmed:`Bestätigung`,subject_wine:`Wein`,subject_change:`Änderung`,subject_stored_state:`Speicherstand`}};function Nt(e){return String(e??``).toLowerCase().split(`-`)[0]===`de`?`de`:`en`}function Pt(e){let t=$[e]??$.en,n=(e,n={})=>(t[e]??$.en[e]??e).replace(/\{(\w+)\}/g,(e,t)=>Object.hasOwn(n,t)?String(n[t]):e);return n.lang=$[e]?e:`en`,n.has=e=>Object.hasOwn(t,e)||Object.hasOwn($.en,e),n.count=(e,t,r={})=>n(`${e}_${t===1?`one`:`other`}`,{...r,count:t}),n}var Ft=o`
  :host {
    display: block;
    min-height: 100vh;
    background: var(--wi-bg);
  }

  .appbar {
    position: sticky;
    top: 0;
    z-index: 2;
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

  h1 {
    flex: 1;
    min-width: 0;
    margin: 0 8px;
    overflow: hidden;
    font-size: 1.25rem;
    font-weight: 400;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .icon-button {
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

  .icon-button svg {
    width: 24px;
    height: 24px;
    fill: currentColor;
  }

  .appbar .add {
    flex: none;
    border-color: currentColor;
    background: transparent;
    color: inherit;
  }

  .appbar :focus-visible {
    outline-color: currentColor;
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

  .summary {
    display: grid;
    grid-template-columns: auto auto minmax(0, 1fr);
    margin: 0;
    padding: 4px;
  }

  .summary > * {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 2px;
    min-height: 56px;
    margin: 0;
    padding: 4px 12px;
    border: 0;
    border-radius: 8px;
    background: none;
    text-align: left;
  }

  .summary .term {
    font-size: 0.8rem;
    color: var(--wi-text-2);
  }

  .summary .number {
    font-size: 1.25rem;
    font-weight: 500;
  }

  .summary .unvalued {
    font-size: 0.8rem;
    color: var(--wi-text-2);
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .chip[aria-pressed="true"] {
    border-color: var(--wi-primary);
    box-shadow: inset 0 0 0 1px var(--wi-primary);
    background: var(--wi-card);
    font-weight: 700;
  }

  .selects {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .selects label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 0.8rem;
    color: var(--wi-text-2);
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
    contain-intrinsic-size: auto 80px;
  }

  .row + .row {
    border-top: 1px solid var(--wi-divider);
  }

  .info {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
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

  .name {
    font-weight: 500;
  }

  .meta,
  .status {
    font-size: 0.875rem;
    color: var(--wi-text-2);
  }

  .status::before {
    content: "";
    display: inline-block;
    width: 9px;
    height: 9px;
    margin-right: 6px;
    border: 2px solid var(--wi-text-2);
    border-radius: 50%;
  }

  .status.ready::before {
    border-color: var(--wi-success);
    background: var(--wi-success);
  }

  .status.due_soon::before {
    border-color: var(--wi-warning);
    background: var(--wi-warning);
  }

  .status.past_window::before {
    border-color: var(--wi-error);
    background: var(--wi-error);
  }

  .row.out-of-stock .info {
    opacity: 0.7;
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
`,It=[`all`,`priority`,`ready`,`catalog`],Lt=[`name`,`vintage`,`priority`],Rt=`M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z`,zt=`M12 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4z`,Bt=e=>A`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    ${ge`<path d=${e}></path>`}
  </svg>`;function Vt(e,t){return JSON.stringify([e?.language,e?.themes?.darkMode,e?.user?.is_admin,e?.dockedSidebar,t])}U(`wine-inventory-panel`,class extends R{static properties={narrow:{type:Boolean},route:{attribute:!1},panel:{attribute:!1},_query:{state:!0},_scope:{state:!0},_wineType:{state:!0},_sort:{state:!0},_dialog:{state:!0}};static styles=[Dt,Ot,Ft];constructor(){if(super(),this.narrow=!1,this._query=``,this._scope=`all`,this._wineType=``,this._sort=`name`,this._dialog=null,this._dialogCount=0,this._opener=null,this._hass=void 0,this._viewKey=``,this._t=Pt(`en`),this._store=new wt(()=>this.requestUpdate()),Object.hasOwn(this,`hass`)){let e=this.hass;delete this.hass,this.hass=e}}get hass(){return this._hass}set hass(e){this._hass=e,this._store.setHass(e),this._updateView()}_updateView(){let e=Vt(this._hass,this.narrow);if(e===this._viewKey)return;this._viewKey=e;let t=Nt(this._hass?.language);t!==this._t.lang&&(this._t=Pt(t)),this.style.colorScheme=this._hass?.themes?.darkMode?`dark`:`light`,this.requestUpdate()}connectedCallback(){super.connectedCallback(),this._store.attach(),this._resizeObserver??=new ResizeObserver(()=>this._trackPanelLeft()),this._resizeObserver.observe(this)}_trackPanelLeft(){let e=Math.max(0,Math.round(this.getBoundingClientRect().left));this.style.setProperty(`--wi-panel-left`,`${e}px`)}disconnectedCallback(){this._resizeObserver?.disconnect(),this._store.detach(),this._dialog=null,super.disconnectedCallback()}willUpdate(e){e.has(`narrow`)&&this._updateView(),this.lang=this._t.lang}_openDialog(e,t=null){this._dialog||(this._opener=this.renderRoot.activeElement),this._dialogCount+=1,this._dialog={type:e,wineId:t,key:this._dialogCount}}async _closeDialog(){this._dialog=null,await this.updateComplete,this._opener?.isConnected&&this._opener.focus(),this._opener=null}_toggleSidebar(){this.dispatchEvent(new Event(`hass-toggle-menu`,{bubbles:!0,composed:!0}))}async _step(e,t){if(!this._store.writable)return;let n=X(e);try{await this._store.adjust(e.id,t,n)}catch(e){this._store.showError(e,n)}}_renderAppBar(){let e=this._t;return A`
      <header class="appbar">
        <div class="appbar-row">
          ${this.narrow||this._hass?.dockedSidebar===`always_hidden`?A`<button
                type="button"
                class="icon-button menu"
                aria-label=${e(`open_menu`)}
                @click=${this._toggleSidebar}
              >
                ${Bt(Rt)}
              </button>`:M}
          <h1>${e(`title`)}</h1>
          <button
            type="button"
            class="btn add"
            ?disabled=${!this._store.writable}
            @click=${()=>this._openDialog(`add`)}
          >
            <span aria-hidden="true">+</span> ${e(`add`)}
          </button>
          <button
            type="button"
            class="icon-button data"
            aria-label=${e(`data_menu`)}
            title=${e(`data_menu`)}
            ?disabled=${!this._store.data}
            @click=${()=>this._openDialog(`data`)}
          >
            ${Bt(zt)}
          </button>
        </div>
      </header>
    `}_renderBanners(){let e=this._t,t=this._store,n=[];return t.connected?t.data&&t.loadError?n.push(A`<div class="notice error banner">
        <span>${e(`outdated`)} ${Y(e,t.loadError)}</span>
        <button type="button" class="btn" @click=${()=>t.retry()}>${e(`retry`)}</button>
      </div>`):t.data&&t.stale&&n.push(A`<p class="notice">${e(`reloading`)}</p>`):n.push(A`<p class="notice">${e(`connection_lost`)}</p>`),A`<div role="status">${n}</div>`}_renderSummary(){let e=this._t,t=this._store.data.summary,n=t.bottles>0&&t.unvalued_bottles>=t.bottles,r=`–`;return n?r=e(`value_unknown`):t.bottles>0&&(r=e(`value_approx`,{amount:Ue(t.value_cents,e.lang)})),A`
      <div class="card summary">
        <div class="bottles">
          <span class="term">${e(`summary_bottles`)}</span>
          <span class="number">${t.bottles}</span>
        </div>
        <button
          type="button"
          class="priority"
          aria-pressed=${this._scope===`priority`?`true`:`false`}
          @click=${()=>{this._scope=this._scope===`priority`?`all`:`priority`}}
        >
          <span class="term">${e(`summary_priority`)}</span>
          <span class="number">${t.priority_bottles}</span>
        </button>
        <div class="value">
          <span class="term">${e(`summary_value`)}</span>
          <span class="number">${r}</span>
          ${t.unvalued_bottles>0?A`<span class="unvalued"
                >${e(`value_unvalued`,{count:t.unvalued_bottles})}</span
              >`:M}
        </div>
      </div>
    `}_renderControls(){let e=this._t;return A`
      <input
        type="search"
        class="search"
        aria-label=${e(`search`)}
        placeholder=${e(`search_placeholder`)}
        autocomplete="off"
        enterkeyhint="search"
        .value=${this._query}
        @input=${e=>this._query=e.target.value}
      />
      <div class="chips" role="group" aria-label=${e(`filter_label`)}>
        ${It.map(t=>A`<button
            type="button"
            class="btn chip"
            data-scope=${t}
            aria-pressed=${this._scope===t?`true`:`false`}
            @click=${()=>this._scope=t}
          >
            ${e(`filter_${t}`)}
          </button>`)}
      </div>
      <div class="selects">
        <label>
          ${e(`type_filter`)}
          <select class="type" @change=${e=>this._wineType=e.target.value}>
            <option value="" ?selected=${this._wineType===``}>${e(`type_all`)}</option>
            ${Ge.map(t=>A`<option value=${t} ?selected=${this._wineType===t}>
                  ${e(`type_${t}`)}
                </option>`)}
          </select>
        </label>
        <label>
          ${e(`sort`)}
          <select class="sort" @change=${e=>this._sort=e.target.value}>
            ${Lt.map(t=>A`<option value=${t} ?selected=${this._sort===t}>
                  ${e(`sort_${t}`)}
                </option>`)}
          </select>
        </label>
      </div>
    `}_renderRow(e){let t=this._t,n=this._store,r=X(e);return A`
      <li class="row ${e.quantity===0?`out-of-stock`:``}" data-id=${e.id}>
        <button type="button" class="info" @click=${()=>this._openDialog(`edit`,e.id)}>
          <span class="name">${e.name}</span>
          <span class="meta">${Z(t,e)}</span>
          <span class="status ${e.status}"
            >${Tt(t,e,n.data.as_of_year)}</span
          >
        </button>
        <div class="stepper">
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
            @click=${()=>this._openDialog(`quantity`,e.id)}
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
        </div>
      </li>
    `}_renderList(){let e=this._t,t=this._store.data.wines,n=tt(et(t,{query:this._query,scope:this._scope,wineType:this._wineType}),this._sort,He(e.lang));if(n.length===0){let n=this._scope===`all`&&!this._query.trim()&&!this._wineType,r=`no_matches`;return t.length===0?r=`empty`:n&&(r=`empty_stock`),A`<p class="empty secondary">${e(r)}</p>`}return A`
      <p class="count secondary" aria-live="polite">${e.count(`result_count`,n.length)}</p>
      <ul class="card wines">
        ${ze(n,e=>e.id,e=>this._renderRow(e))}
      </ul>
    `}_renderNoData(){let e=this._t,t=this._store;return t.loadError?A`<div class="stack empty">
        <p role="alert">${e(`load_failed`)} ${Y(e,t.loadError)}</p>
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
      </div>`:A`<p class="empty secondary">${e(`loading`)}</p>`}_messageText(e){let t=this._t,n={...e.params};if(e.error){let r=Y(t,e.error);return n.wine?t(`toast_error`,{wine:n.wine,message:r}):r}return e.bottles!==void 0&&(n.bottles=t.count(`bottles`,e.bottles)),e.count===void 0?t(e.key,n):t.count(e.key,e.count,n)}_renderMessage(){let e=this._t,t=this._store,n=t.message;return A`
      <div class="toast-area" role="status">
        ${n?A`<div
              class="toast ${n.error?`error`:``}"
              @pointerenter=${()=>t.holdMessage(!0)}
              @pointerleave=${()=>t.holdMessage(!1)}
              @focusin=${()=>t.holdMessage(!0)}
              @focusout=${()=>t.holdMessage(!1)}
            >
              <span class="text">${this._messageText(n)}</span>
              ${n.undoRevision===void 0?M:A`<button
                    type="button"
                    class="btn undo"
                    ?disabled=${!t.writable}
                    @click=${()=>t.undo(n)}
                  >
                    ${e(`undo`)}
                  </button>`}
              <button
                type="button"
                class="icon-button dismiss"
                aria-label=${e(`dismiss`)}
                @click=${()=>t.clearMessage()}
              >
                ×
              </button>
            </div>`:M}
      </div>
    `}_renderDialog(){if(!this._dialog||!this._store.data)return M;let{type:e,wineId:t,key:n}=this._dialog,r=this._store,i=this._t,{data:a,writable:o,connected:s}=r,c={add:()=>A`<wine-inventory-add-dialog
        .templateWineId=${t}
        .store=${r}
        .t=${i}
        .data=${a}
        .writable=${o}
        .connected=${s}
      ></wine-inventory-add-dialog>`,edit:()=>A`<wine-inventory-editor-dialog
        .store=${r}
        .t=${i}
        .data=${a}
        .writable=${o}
        .connected=${s}
        .wineId=${t}
      ></wine-inventory-editor-dialog>`,quantity:()=>A`<wine-inventory-quantity-dialog
        .store=${r}
        .t=${i}
        .data=${a}
        .writable=${o}
        .connected=${s}
        .wineId=${t}
      ></wine-inventory-quantity-dialog>`,data:()=>A`<wine-inventory-data-dialog
        .store=${r}
        .t=${i}
        .data=${a}
        .writable=${o}
        .connected=${s}
        .isAdmin=${!!this._hass?.user?.is_admin}
      ></wine-inventory-data-dialog>`}[e]();return A`<div
      class="dialog-host"
      @wi-close=${this._closeDialog}
      @wi-open=${e=>this._openDialog(e.detail.type,e.detail.wineId)}
    >
      ${Le(n,c)}
    </div>`}render(){return A`
      ${this._renderAppBar()}
      <main>
        ${this._renderBanners()}
        ${this._store.data?A`${this._renderSummary()} ${this._renderControls()} ${this._renderList()}`:this._renderNoData()}
      </main>
      ${this._renderMessage()} ${this._renderDialog()}
    `}});