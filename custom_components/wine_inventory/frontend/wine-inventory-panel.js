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
var e=globalThis,t=e.ShadowRoot&&(e.ShadyCSS===void 0||e.ShadyCSS.nativeShadow)&&`adoptedStyleSheets`in Document.prototype&&`replace`in CSSStyleSheet.prototype,n=Symbol(),r=new WeakMap,i=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==n)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,n=this.t;if(t&&e===void 0){let t=n!==void 0&&n.length===1;t&&(e=r.get(n)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),t&&r.set(n,e))}return e}toString(){return this.cssText}},a=e=>new i(typeof e==`string`?e:e+``,void 0,n),o=(e,...t)=>new i(e.length===1?e[0]:t.reduce((t,n,r)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if(typeof e==`number`)return e;throw Error(`Value passed to 'css' function must be a 'css' function result: `+e+`. Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.`)})(n)+e[r+1],e[0]),e,n),s=(n,r)=>{if(t)n.adoptedStyleSheets=r.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let t of r){let r=document.createElement(`style`),i=e.litNonce;i!==void 0&&r.setAttribute(`nonce`,i),r.textContent=t.cssText,n.appendChild(r)}},c=t?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t=``;for(let n of e.cssRules)t+=n.cssText;return a(t)})(e):e,{is:l,defineProperty:u,getOwnPropertyDescriptor:d,getOwnPropertyNames:f,getOwnPropertySymbols:p,getPrototypeOf:m}=Object,h=globalThis,ee=h.trustedTypes,g=ee?ee.emptyScript:``,te=h.reactiveElementPolyfillSupport,_=(e,t)=>e,ne={toAttribute(e,t){switch(t){case Boolean:e=e?g:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let n=e;switch(t){case Boolean:n=e!==null;break;case Number:n=e===null?null:Number(e);break;case Object:case Array:try{n=JSON.parse(e)}catch{n=null}}return n}},v=(e,t)=>!l(e,t),re={attribute:!0,type:String,converter:ne,reflect:!1,useDefault:!1,hasChanged:v};Symbol.metadata??=Symbol(`metadata`),h.litPropertyMetadata??=new WeakMap;var y=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=re){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,t);r!==void 0&&u(this.prototype,e,r)}}static getPropertyDescriptor(e,t,n){let{get:r,set:i}=d(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:r,set(t){let a=r?.call(this);i?.call(this,t),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??re}static _$Ei(){if(this.hasOwnProperty(_(`elementProperties`)))return;let e=m(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(_(`finalized`)))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(_(`properties`))){let e=this.properties,t=[...f(e),...p(e)];for(let n of t)this.createProperty(n,e[n])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[e,n]of t)this.elementProperties.set(e,n)}this._$Eh=new Map;for(let[e,t]of this.elementProperties){let n=this._$Eu(e,t);n!==void 0&&this._$Eh.set(n,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let e of n)t.unshift(c(e))}else e!==void 0&&t.push(c(e));return t}static _$Eu(e,t){let n=t.attribute;return!1===n?void 0:typeof n==`string`?n:typeof e==`string`?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return s(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&!0===n.reflect){let i=(n.converter?.toAttribute===void 0?ne:n.converter).toAttribute(t,n.type);this._$Em=e,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(e,t){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let e=n.getPropertyOptions(r),i=typeof e.converter==`function`?{fromAttribute:e.converter}:e.converter?.fromAttribute===void 0?ne:e.converter;this._$Em=r;let a=i.fromAttribute(t,e.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,t,n,r=!1,i){if(e!==void 0){let a=this.constructor;if(!1===r&&(i=this[e]),n??=a.getPropertyOptions(e),!((n.hasChanged??v)(i,t)||n.useDefault&&n.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(a._$Eu(e,n))))return;this.C(e,t,n)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:r,wrapped:i},a){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,a??t??this[e]),!0!==i||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),!0===r&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[t,n]of e){let{wrapped:e}=n,r=this[t];!0!==e||this._$AL.has(t)||r===void 0||this.C(t,void 0,n,r)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};y.elementStyles=[],y.shadowRootOptions={mode:`open`},y[_(`elementProperties`)]=new Map,y[_(`finalized`)]=new Map,te?.({ReactiveElement:y}),(h.reactiveElementVersions??=[]).push(`2.1.2`);var ie=globalThis,ae=e=>e,oe=ie.trustedTypes,se=oe?oe.createPolicy(`lit-html`,{createHTML:e=>e}):void 0,ce=`$lit$`,b=`lit$${Math.random().toFixed(9).slice(2)}$`,le=`?`+b,ue=`<${le}>`,x=document,de=()=>x.createComment(``),fe=e=>e===null||typeof e!=`object`&&typeof e!=`function`,pe=Array.isArray,me=e=>pe(e)||typeof e?.[Symbol.iterator]==`function`,he=`[ 	
\f\r]`,S=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,ge=/-->/g,_e=/>/g,C=RegExp(`>|${he}(?:([^\\s"'>=/]+)(${he}*=${he}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,`g`),ve=/'/g,ye=/"/g,be=/^(?:script|style|textarea|title)$/i,xe=e=>(t,...n)=>({_$litType$:e,strings:t,values:n}),w=xe(1),Se=xe(2),T=Symbol.for(`lit-noChange`),E=Symbol.for(`lit-nothing`),Ce=new WeakMap,D=x.createTreeWalker(x,129);function we(e,t){if(!pe(e)||!e.hasOwnProperty(`raw`))throw Error(`invalid template strings array`);return se===void 0?t:se.createHTML(t)}var Te=(e,t)=>{let n=e.length-1,r=[],i,a=t===2?`<svg>`:t===3?`<math>`:``,o=S;for(let t=0;t<n;t++){let n=e[t],s,c,l=-1,u=0;for(;u<n.length&&(o.lastIndex=u,c=o.exec(n),c!==null);)u=o.lastIndex,o===S?c[1]===`!--`?o=ge:c[1]===void 0?c[2]===void 0?c[3]!==void 0&&(o=C):(be.test(c[2])&&(i=RegExp(`</`+c[2],`g`)),o=C):o=_e:o===C?c[0]===`>`?(o=i??S,l=-1):c[1]===void 0?l=-2:(l=o.lastIndex-c[2].length,s=c[1],o=c[3]===void 0?C:c[3]===`"`?ye:ve):o===ye||o===ve?o=C:o===ge||o===_e?o=S:(o=C,i=void 0);let d=o===C&&e[t+1].startsWith(`/>`)?` `:``;a+=o===S?n+ue:l>=0?(r.push(s),n.slice(0,l)+ce+n.slice(l)+b+d):n+b+(l===-2?t:d)}return[we(e,a+(e[n]||`<?>`)+(t===2?`</svg>`:t===3?`</math>`:``)),r]},Ee=class e{constructor({strings:t,_$litType$:n},r){let i;this.parts=[];let a=0,o=0,s=t.length-1,c=this.parts,[l,u]=Te(t,n);if(this.el=e.createElement(l,r),D.currentNode=this.el.content,n===2||n===3){let e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;(i=D.nextNode())!==null&&c.length<s;){if(i.nodeType===1){if(i.hasAttributes())for(let e of i.getAttributeNames())if(e.endsWith(ce)){let t=u[o++],n=i.getAttribute(e).split(b),r=/([.?@])?(.*)/.exec(t);c.push({type:1,index:a,name:r[2],strings:n,ctor:r[1]===`.`?ke:r[1]===`?`?Ae:r[1]===`@`?je:k}),i.removeAttribute(e)}else e.startsWith(b)&&(c.push({type:6,index:a}),i.removeAttribute(e));if(be.test(i.tagName)){let e=i.textContent.split(b),t=e.length-1;if(t>0){i.textContent=oe?oe.emptyScript:``;for(let n=0;n<t;n++)i.append(e[n],de()),D.nextNode(),c.push({type:2,index:++a});i.append(e[t],de())}}}else if(i.nodeType===8){if(i.data===le)c.push({type:2,index:a});else{let e=-1;for(;(e=i.data.indexOf(b,e+1))!==-1;)c.push({type:7,index:a}),e+=b.length-1}}a++}}static createElement(e,t){let n=x.createElement(`template`);return n.innerHTML=e,n}};function O(e,t,n=e,r){if(t===T)return t;let i=r===void 0?n._$Cl:n._$Co?.[r],a=fe(t)?void 0:t._$litDirective$;return i?.constructor!==a&&(i?._$AO?.(!1),a===void 0?i=void 0:(i=new a(e),i._$AT(e,n,r)),r===void 0?n._$Cl=i:(n._$Co??=[])[r]=i),i!==void 0&&(t=O(e,i._$AS(e,t.values),i,r)),t}var De=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,r=(e?.creationScope??x).importNode(t,!0);D.currentNode=r;let i=D.nextNode(),a=0,o=0,s=n[0];for(;s!==void 0;){if(a===s.index){let t;s.type===2?t=new Oe(i,i.nextSibling,this,e):s.type===1?t=new s.ctor(i,s.name,s.strings,this,e):s.type===6&&(t=new Me(i,this,e)),this._$AV.push(t),s=n[++o]}a!==s?.index&&(i=D.nextNode(),a++)}return D.currentNode=x,r}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings===void 0?n._$AI(e[t]):(n._$AI(e,n,t),t+=n.strings.length-2)),t++}},Oe=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,r){this.type=2,this._$AH=E,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=O(this,e,t),fe(e)?e===E||e==null||e===``?(this._$AH!==E&&this._$AR(),this._$AH=E):e!==this._$AH&&e!==T&&this._(e):e._$litType$===void 0?e.nodeType===void 0?me(e)?this.k(e):this._(e):this.T(e):this.$(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==E&&fe(this._$AH)?this._$AA.nextSibling.data=e:this.T(x.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,r=typeof n==`number`?this._$AC(e):(n.el===void 0&&(n.el=Ee.createElement(we(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(t);else{let e=new De(r,this),n=e.u(this.options);e.p(t),this.T(n),this._$AH=e}}_$AC(e){let t=Ce.get(e.strings);return t===void 0&&Ce.set(e.strings,t=new Ee(e)),t}k(t){pe(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,r,i=0;for(let a of t)i===n.length?n.push(r=new e(this.O(de()),this.O(de()),this,this.options)):r=n[i],r._$AI(a),i++;i<n.length&&(this._$AR(r&&r._$AB.nextSibling,i),n.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let t=ae(e).nextSibling;ae(e).remove(),e=t}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},k=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,r,i){this.type=1,this._$AH=E,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=i,n.length>2||n[0]!==``||n[1]!==``?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=E}_$AI(e,t=this,n,r){let i=this.strings,a=!1;if(i===void 0)e=O(this,e,t,0),a=!fe(e)||e!==this._$AH&&e!==T,a&&(this._$AH=e);else{let r=e,o,s;for(e=i[0],o=0;o<i.length-1;o++)s=O(this,r[n+o],t,o),s===T&&(s=this._$AH[o]),a||=!fe(s)||s!==this._$AH[o],s===E?e=E:e!==E&&(e+=(s??``)+i[o+1]),this._$AH[o]=s}a&&!r&&this.j(e)}j(e){e===E?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??``)}},ke=class extends k{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===E?void 0:e}},Ae=class extends k{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==E)}},je=class extends k{constructor(e,t,n,r,i){super(e,t,n,r,i),this.type=5}_$AI(e,t=this){if((e=O(this,e,t,0)??E)===T)return;let n=this._$AH,r=e===E&&n!==E||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,i=e!==E&&(n===E||r);r&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH==`function`?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Me=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){O(this,e)}},Ne={M:ce,P:b,A:le,C:1,L:Te,R:De,D:me,V:O,I:Oe,H:k,N:Ae,U:je,B:ke,F:Me};(0,ie.litHtmlPolyfillSupport)?.(Ee,Oe),(ie.litHtmlVersions??=[]).push(`3.3.3`);var Pe=(e,t,n)=>{let r=n?.renderBefore??t,i=r._$litPart$;if(i===void 0){let e=n?.renderBefore??null;r._$litPart$=i=new Oe(t.insertBefore(de(),e),e,void 0,n??{})}return i._$AI(e),i},Fe=globalThis,A=class extends y{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Pe(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return T}};A._$litElement$=!0,A.finalized=!0,Fe.litElementHydrateSupport?.({LitElement:A}),(0,Fe.litElementPolyfillSupport)?.({LitElement:A}),(Fe.litElementVersions??=[]).push(`4.2.2`);var j={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},Ie=e=>(...t)=>({_$litDirective$:e,values:t}),Le=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}},{I:Re}=Ne,ze=e=>e,Be=e=>e.strings===void 0,Ve=()=>document.createComment(``),M=(e,t,n)=>{let r=e._$AA.parentNode,i=t===void 0?e._$AB:t._$AA;if(n===void 0)n=new Re(r.insertBefore(Ve(),i),r.insertBefore(Ve(),i),e,e.options);else{let t=n._$AB.nextSibling,a=n._$AM,o=a!==e;if(o){let t;n._$AQ?.(e),n._$AM=e,n._$AP!==void 0&&(t=e._$AU)!==a._$AU&&n._$AP(t)}if(t!==i||o){let e=n._$AA;for(;e!==t;){let t=ze(e).nextSibling;ze(r).insertBefore(e,i),e=t}}}return n},N=(e,t,n=e)=>(e._$AI(t,n),e),He={},Ue=(e,t=He)=>e._$AH=t,We=e=>e._$AH,Ge=e=>{e._$AR(),e._$AA.remove()},Ke=Ie(class extends Le{constructor(){super(...arguments),this.key=E}render(e,t){return this.key=e,t}update(e,[t,n]){return t!==this.key&&(Ue(e),this.key=t),n}}),qe=(e,t,n)=>{let r=new Map;for(let i=t;i<=n;i++)r.set(e[i],i);return r},Je=Ie(class extends Le{constructor(e){if(super(e),e.type!==j.CHILD)throw Error(`repeat() can only be used in text expressions`)}dt(e,t,n){let r;n===void 0?n=t:t!==void 0&&(r=t);let i=[],a=[],o=0;for(let t of e)i[o]=r?r(t,o):o,a[o]=n(t,o),o++;return{values:a,keys:i}}render(e,t,n){return this.dt(e,t,n).values}update(e,[t,n,r]){let i=We(e),{values:a,keys:o}=this.dt(t,n,r);if(!Array.isArray(i))return this.ut=o,a;let s=this.ut??=[],c=[],l,u,d=0,f=i.length-1,p=0,m=a.length-1;for(;d<=f&&p<=m;)if(i[d]===null)d++;else if(i[f]===null)f--;else if(s[d]===o[p])c[p]=N(i[d],a[p]),d++,p++;else if(s[f]===o[m])c[m]=N(i[f],a[m]),f--,m--;else if(s[d]===o[m])c[m]=N(i[d],a[m]),M(e,c[m+1],i[d]),d++,m--;else if(s[f]===o[p])c[p]=N(i[f],a[p]),M(e,i[d],i[f]),f--,p++;else if(l===void 0&&(l=qe(o,p,m),u=qe(s,d,f)),l.has(s[d])){if(l.has(s[f])){let t=u.get(o[p]),n=t===void 0?null:i[t];if(n===null){let t=M(e,i[d]);N(t,a[p]),c[p]=t}else c[p]=N(n,a[p]),M(e,i[d],n),i[t]=null;p++}else Ge(i[f]),f--}else Ge(i[d]),d++;for(;p<=m;){let t=M(e,c[m+1]);N(t,a[p]),c[p++]=t}for(;d<=f;){let e=i[d++];e!==null&&Ge(e)}return this.ut=o,Ue(e,c),T}});function P(e,t){customElements.get(e)||customElements.define(e,t)}function F(e,t,n){let r=String(e??``).trim();if(!/^\d{1,6}$/.test(r))return null;let i=Number(r);return i>=t&&i<=n?i:null}function Ye(e){let t=String(e??``).replace(/€/g,``).trim();if(t===``)return{cents:null};let n=/^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(t);if(!n)return{error:!0};let r=Number(n[1])*100+Number((n[2]??``).padEnd(2,`0`));return r<=1e7?{cents:r}:{error:!0}}function Xe(e,t){if(e==null)return``;let n=Math.floor(e/100),r=e%100;return r===0?String(n):`${n}${t===`de`?`,`:`.`}${String(r).padStart(2,`0`)}`}function I(e){return e===`de`?`de-DE`:`en-GB`}function Ze(e,t){return new Intl.NumberFormat(I(t),{style:`currency`,currency:`EUR`,maximumFractionDigits:0}).format(e/100)}function Qe(e,t){return`${new Intl.NumberFormat(I(t),{maximumFractionDigits:3}).format(e/1e3)} l`}var L={menu:`M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z`,more:`M12 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4z`,plus:`M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z`,minus:`M5 11h14v2H5z`,search:`M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z`,filter:`M3 5h18v2H3zm3 6h12v2H6zm4 6h4v2h-4z`,close:`M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6 10.6 12 5 6.4z`,sparkles:`M10 2l1.8 4.9L16.7 9l-4.9 1.8L10 15.7 8.2 10.8 3.3 9l4.9-1.9zm8 10 .9 2.4 2.4.9-2.4.9L18 18.6l-.9-2.4-2.4-.9 2.4-.9zM6 15l.7 1.8 1.8.7-1.8.7L6 20l-.7-1.8-1.8-.7 1.8-.7z`,text:`M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm1 9v2h10v-2zm0 4v2h10v-2zm0-8v2h6V7z`,camera:`M4 6h3.2l1.8-2h6l1.8 2H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm8 3.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z`,download:`M11 4h2v8.2l3.3-3.3 1.4 1.4L12 16l-5.7-5.7 1.4-1.4 3.3 3.3zM5 18h14v2H5z`,upload:`M11 16h2V7.8l3.3 3.3 1.4-1.4L12 4 6.3 9.7l1.4 1.4L11 7.8zM5 18h14v2H5z`,settings:`M3 6h10v2H3zm14 0h4v2h-4zm-2-2h2v6h-2zM3 16h4v2H3zm8 0h10v2H11zm-2-2h2v6H9z`,glass:`M6 2h12v6a6 6 0 0 1-5 5.92V20h4v2H7v-2h4v-6.08A6 6 0 0 1 6 8zm2 2v3h8V4z`,bottle:`M10 2h4v4.3c0 .8.4 1.5 1 2A4.6 4.6 0 0 1 17 12v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8a4.6 4.6 0 0 1 2-3.7c.6-.5 1-1.2 1-2zM9 13v5h6v-5z`,bottleSparkling:`M10 2h4v4.3c0 .8.4 1.5 1 2A4.6 4.6 0 0 1 17 12v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8a4.6 4.6 0 0 1 2-3.7c.6-.5 1-1.2 1-2zm.5 12a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm3-1.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zm-.5 3.8a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6z`},R=(e,t)=>w`<svg
    class="wi-icon"
    viewBox="0 0 24 24"
    role=${t?`img`:`presentation`}
    aria-label=${t??``}
    aria-hidden=${t?`false`:`true`}
  >
    ${Se`<path fill-rule="evenodd" d=${e}></path>`}
  </svg>`,z=(e,t=`normal`)=>w`<span class="wi-bottle ${t}" data-type=${e??`unknown`} aria-hidden="true"
    >${R(e===`sparkling`?L.bottleSparkling:L.bottle)}</span
  >`,B=o`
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
  .wi-status[data-status="unknown"] {
    background: transparent;
    box-shadow: inset 0 0 0 1px var(--wi-divider, rgba(0, 0, 0, 0.12));
    color: var(--wi-text-2, #727272);
    font-weight: 400;
  }
`,$e=(e,t)=>w`<span class="wi-status" data-status=${e}>${t}</span>`,et=[`unknown`,`red`,`white`,`rose`,`sparkling`,`dessert`,`fortified`,`orange`,`other`],tt=[187,200,375,500,620,750,1e3,1500,3e3,6e3],nt=`custom`,rt=new Set([`due_soon`,`past_window`]),it={past_window:0,due_soon:1,ready:2,too_early:3,unknown:4};function V(e){return String(e??``).normalize(`NFC`).toLowerCase().toUpperCase().toLowerCase().replace(/ς/g,`σ`).normalize(`NFC`).replace(/\s+/g,` `).trim()}function H(e){return V(String(e??``).normalize(`NFD`).replace(/\p{M}/gu,``))}function U(e){return JSON.stringify([V(e.name),V(e.producer),e.vintage??null,e.bottle_size_ml])}function W(e,t,n=null){let r=U(t);return e.filter(e=>e.id!==n&&U(e)===r)}function at(e,t){let n=H(t).split(` `).filter(Boolean);if(n.length===0)return!0;let r=H(`${e.name} ${e.producer??``} ${e.vintage??``} ${e.location??``}`);return n.every(e=>r.includes(e))}function ot(e,{name:t,producer:n,vintage:r},i=5){let a=H(t);if(a.length<2)return[];let o=a.split(` `),s=H(n),c=e=>{let t=H(`${e.name} ${e.producer??``}`),n=H(e.name);if(!(o.every(e=>t.includes(e))||n.length>=4&&a.includes(n)))return 0;let i=1;return n===a&&(i+=4),s&&H(e.producer).includes(s)&&(i+=2),r!=null&&e.vintage===r&&(i+=1),i};return e.map(e=>({wine:e,points:c(e)})).filter(e=>e.points>0).sort((e,t)=>t.points-e.points||e.wine.name.localeCompare(t.wine.name)).slice(0,i).map(e=>e.wine)}var st=`\0none`;function ct(e,t){return t===`\0none`?!e.location:e.location?V(e.location)===V(t):!1}function lt(e,t,n=`de-DE`){let r=new Map;for(let n of e){let e=String(n[t]??``).trim();if(!e)continue;let i=V(e),a=r.get(i)??{count:0,spellings:new Map};a.count+=1,a.spellings.set(e,(a.spellings.get(e)??0)+1),r.set(i,a)}let i=new Intl.Collator(n,{sensitivity:`base`,numeric:!0});return[...r.values()].map(({count:e,spellings:t})=>({count:e,text:[...t].sort((e,t)=>t[1]-e[1]||i.compare(e[0],t[0]))[0][0]})).sort((e,t)=>t.count-e.count||i.compare(e.text,t.text)).map(e=>e.text)}function ut(e,t=`de-DE`){return lt(e,`location`,t)}function dt(e,t){let n=new Set(e.map(V)),r=[...e];for(let e of Array.isArray(t)?t:[]){if(typeof e!=`string`||e.trim()===``)continue;let t=V(e);n.has(t)||(n.add(t),r.push(e.trim()))}return r}function ft(e,{query:t=``,scope:n=`all`,wineType:r=``,location:i=``}){let a=t.trim()!==``;return e.filter(e=>{if(r&&e.wine_type!==r||i&&!ct(e,i))return!1;if(n===`priority`){if(e.quantity===0||!rt.has(e.status))return!1}else if(n===`ready`){if(e.quantity===0||e.status!==`ready`)return!1}else if(n===`all`&&e.quantity===0&&!a)return!1;return at(e,t)})}function pt(e,t,n=`de-DE`){let r=new Intl.Collator(n,{sensitivity:`base`,numeric:!0}),i=(e,t)=>e===t?0:e===null?1:t===null?-1:e-t,a=(e,t)=>r.compare(e.name,t.name)||i(e.vintage,t.vintage)||r.compare(e.producer??``,t.producer??``)||e.bottle_size_ml-t.bottle_size_ml,o={name:a,vintage:(e,t)=>i(e.vintage,t.vintage)||a(e,t),priority:(e,t)=>it[e.status]-it[t.status]||i(e.drink_until,t.drink_until)||a(e,t)}[t];return[...e].sort(o)}var mt=[[`name`],[`producer`],[`vintage`,`vintageKind`],[`size`,`customSize`],[`wineType`],[`value`],[`drinkFrom`,`drinkUntil`],[`region`],[`grape`],[`note`],[`location`]],ht=[[`name`],[`producer`],[`vintage`,`vintage_kind`],[`bottle_size_ml`],[`wine_type`],[`value_cents`],[`drink_from`,`drink_until`,`maturity_source`],[`region`],[`grape`],[`note`],[`location`]];function gt(){return{name:``,producer:``,vintage:``,vintageKind:`unknown`,quantity:`1`,size:`750`,customSize:``,wineType:`unknown`,value:``,drinkFrom:``,drinkUntil:``,region:``,grape:``,note:``,location:``}}function _t(e,t){let n=tt.includes(e.bottle_size_ml);return{name:e.name,producer:e.producer??``,vintage:e.vintage===null?``:String(e.vintage),vintageKind:e.vintage_kind,size:n?String(e.bottle_size_ml):nt,customSize:n?``:String(e.bottle_size_ml),wineType:e.wine_type,value:Xe(e.value_cents,t),drinkFrom:e.drink_from===null?``:String(e.drink_from),drinkUntil:e.drink_until===null?``:String(e.drink_until),region:e.region??``,grape:e.grape??``,note:e.note??``,location:e.location??``}}function vt(e,t){return{...gt(),..._t(e,t),vintage:``,vintageKind:`unknown`,quantity:`1`,value:``,drinkFrom:``,drinkUntil:``,note:``}}function yt(e,t,n){let r={...e,[t]:n};return t===`vintage`?n.trim()===``?e.vintageKind===`known`&&(r.vintageKind=`unknown`):r.vintageKind=`known`:t===`vintageKind`&&n!==`known`&&(r.vintage=``),r}var bt=/[\u0000-\u001f\u007f-\u009f]/;function xt(e,{withQuantity:t=!1,baseWine:n=null}={}){let r={},i=(t,n,{required:i=!1}={})=>{let a=e[t].trim();return i&&a===``?r[t]=`error_name_required`:[...a].length>n?r[t]=`error_too_long`:bt.test(a)&&(r[t]=`error_control_chars`),a===``?null:a},a=t=>{if(e[t].trim()===``)return null;let n=F(e[t],1900,2200);return n===null&&(r[t]=`error_year`),n},o=i(`name`,160,{required:!0})??``,s=i(`producer`,160),c=i(`region`,160),l=i(`grape`,160),u=i(`location`,60);r.location===`error_too_long`&&(r.location=`error_location_too_long`);let d=e.note.replace(/\r\n?/g,`
`).trim();[...d].length>500?r.note=`error_note_too_long`:bt.test(d.replace(/[\n\t]/g,` `))&&(r.note=`error_control_chars`);let f=d===``?null:d,p=a(`vintage`),m=e.vintageKind;m===`known`&&e.vintage.trim()===``&&(r.vintage=`error_vintage_required`);let h=e.size===`custom`?F(e.customSize,50,3e4):F(e.size,50,3e4);h===null&&(r.customSize=`error_size`);let ee=Ye(e.value);ee.error&&(r.value=`error_value`);let g=a(`drinkFrom`),te=a(`drinkUntil`),_=e.drinkFrom.trim()!==``;_===(e.drinkUntil.trim()!==``)?g!==null&&te!==null&&g>te&&(r.drinkUntil=`error_window_order`):r[_?`drinkUntil`:`drinkFrom`]=`error_window_incomplete`;let ne=`unknown`;g!==null&&(ne=n&&n.drink_from===g&&n.drink_until===te?n.maturity_source:`manual`);let v;return t&&(v=F(e.quantity,1,1e3),v===null&&(r.quantity=`error_quantity_create`)),{fields:{name:o,producer:s,vintage:m===`known`?p:null,vintage_kind:m,wine_type:e.wineType,bottle_size_ml:h,value_cents:ee.cents??null,drink_from:g,drink_until:te,maturity_source:ne,region:c,grape:l,note:f,location:u},quantity:v,errors:r}}function St(e,t){let n={};for(let r of ht)if(r.some(n=>t[n]!==(e[n]??null)))for(let e of r)n[e]=t[e];return n}function Ct(e,t,n){let r={...t};for(let i of mt)if(i.every(n=>t[n]===e[n]))for(let e of i)r[e]=n[e];return r}function wt(e,t){return e.drink_from===null||t.drink_from!==e.drink_from||t.drink_until!==e.drink_until?!1:U(t)!==U(e)||t.wine_type!==e.wine_type}var G=[`drunk`,`gifted`,`other`],Tt=`drunk`;function Et(e){return G.includes(e)}function Dt(e){let t=String(e??``).trim();return t===``?{note:null}:t.length>500||/[\u0000-\u001f\u007f-\u009f]/.test(t)?{error:`error_note`}:{note:t}}function Ot(e){return e.map((e,t)=>({entry:e,index:t})).sort((e,t)=>e.entry.at===t.entry.at?t.index-e.index:e.entry.at<t.entry.at?1:-1).map(({entry:e})=>e)}function kt(e){let t=new Map(G.map(e=>[e,0]));for(let n of e)t.has(n.reason)&&t.set(n.reason,t.get(n.reason)+n.count);return[...t].filter(([,e])=>e>0)}function At(e,t){return kt(t).map(([t,n])=>e(`consumption_summary_${t}`,{count:n})).join(` · `)}function jt(e,t){let n=new Date(e);return Number.isNaN(n.getTime())?``:new Intl.DateTimeFormat(t,{day:`2-digit`,month:`2-digit`,year:`numeric`}).format(n)}var Mt=[`invalid_input`,`forbidden`,`not_found`,`conflict`,`duplicate`,`undo_unavailable`,`storage_error`,`ai_unavailable`],Nt={invalid_format:`invalid_input`,unauthorized:`forbidden`,unknown_command:`not_loaded`},Pt=3,K=class extends Error{constructor(e,t=``,{key:n=``,placeholders:r={}}={}){super(t||e),this.name=`InventoryError`,this.code=e,this.detail=t,this.key=n,this.placeholders=r}};function Ft(e){return typeof e==`object`&&e&&!Array.isArray(e)?e:{}}function q(e){if(e instanceof K)return e;let t=e?.error??e,n=typeof t==`number`?t:t?.code;if(n===Pt)return new K(`connection_lost`);let r=Object.hasOwn(Nt,n)?Nt[n]:n,i=typeof t?.message==`string`?t.message:``,a={key:typeof t?.translation_key==`string`?t.translation_key:``,placeholders:Ft(t?.translation_placeholders)};return Mt.includes(r)||r===`not_loaded`?new K(r,i,a):new K(`unknown`,i)}function It(e){let t=q(e);return t.code===`not_found`?new K(`not_loaded`,t.detail,t):t}var Lt={field:`fieldname_`,subject:`subject_`},Rt=new Set([`duplicate_wine_id`,`consumption_wine_unknown`,`duplicate_consumption_id`,`archive_wine_not_empty`,`archive_wine_unused`]);function zt(e,t){let n=`exc_${t.key}`;if(!t.key||!e.has(n))return``;let r={...t.placeholders};for(let[t,n]of Object.entries(Lt)){let i=r[t];typeof i==`string`&&e.has(n+i)&&(r[t]=e(n+i))}let i=e(n,r),a=t.placeholders.position;return a!==void 0&&!Rt.has(t.key)?e(`exc_in_wine`,{position:a,text:i}):i}function J(e,t){let n=t.placeholders?.item,r=Bt(e,t);return n===void 0?r:e(`exc_in_item`,{item:n,text:r})}function Bt(e,t){let n=zt(e,t);if(n)return n;let r=e(`server_${t.code}`);return(t.code===`invalid_input`||t.code===`unknown`)&&t.detail?`${r} ${e(`server_detail`,{message:t.detail})}`:r}var Vt=`wine_inventory/`,Ht=[2e3,5e3,1e4,3e4],Ut=1e4,Wt=class{constructor(e){this._onChange=e,this.data=null,this.connected=!1,this.stale=!0,this.loadError=null,this.message=null,this.settings=null,this.vocabulary=null,this._hass=null,this._connection=null,this._active=!1,this._session=0,this._disconnects=0,this._unsubscribe=null,this._subscribing=null,this._loading=null,this._loadAgain=!1,this._retryTimer=null,this._retries=0,this._messageTimer=null,this._messageId=0,this._messageHeld=!1,this._pending=new Map,this._vocabularyLoading=null,this._onReady=()=>{this._syncConnected(!0)},this._onDisconnected=()=>{this._syncConnected(!1)},this._onVisibility=()=>{document.visibilityState===`visible`&&this.connected&&this.refresh().then(()=>this.loadSettings())}}get timeZone(){let e=this._hass?.config?.time_zone;return typeof e==`string`&&e?e:void 0}get writable(){return this.connected&&!this.stale&&this.data!==null}setHass(e){if(this._hass=e,e?.connection!==this._connection){let t=this._active;t&&this.detach(),this._connection=e?.connection??null,t&&this.attach()}else this._active&&this._syncConnected()}attach(){this._active=!0,this._connection&&(this._connection.addEventListener(`ready`,this._onReady),this._connection.addEventListener(`disconnected`,this._onDisconnected),document.addEventListener(`visibilitychange`,this._onVisibility),this.connected=!1,this.stale=!0,this._syncConnected())}detach(){this._active=!1,this._connection?.removeEventListener(`ready`,this._onReady),this._connection?.removeEventListener(`disconnected`,this._onDisconnected),document.removeEventListener(`visibilitychange`,this._onVisibility),this._endSession({unsubscribe:this.connected}),this.connected=!1,this.stale=!0,this.clearMessage()}_syncConnected(e){let t=e??(this._connection.connected!==!1&&this._hass?.connected!==!1);t!==this.connected&&(this.connected=t,this.stale=!0,t?(this._retries=0,this._start()):(this._disconnects+=1,this._endSession({unsubscribe:!1})),this._onChange())}_endSession({unsubscribe:e}){this._session+=1,e&&this._unsubscribe&&this._release(this._unsubscribe),this._unsubscribe=null,this._subscribing=null,this._loading=null,this._loadAgain=!1,clearTimeout(this._retryTimer),this._retryTimer=null}_release(e){Promise.resolve().then(e).catch(()=>{})}async _start(){let e=this._session;await this._subscribe(),e===this._session&&(await this.refresh(),e===this._session&&await this.loadSettings())}async loadSettings(){let e=this._session,t=null;try{t=await this._send(`settings`)}catch{t=null}e===this._session&&JSON.stringify(t)!==JSON.stringify(this.settings)&&(this.settings=t,this._onChange())}loadVocabulary(e){if(this.vocabulary)return Promise.resolve(this.vocabulary);if(this._vocabularyLoading)return this._vocabularyLoading;let t=this._send(`vocabulary`,{language:e}).then(e=>{let t=e=>Array.isArray(e)?e.filter(e=>typeof e==`string`):[];return this.vocabulary={grapes:t(e?.grapes),regions:t(e?.regions)},this.vocabulary}).catch(()=>null).finally(()=>{this._vocabularyLoading===t&&(this._vocabularyLoading=null)});return this._vocabularyLoading=t,t}_subscribe(){if(this._unsubscribe)return Promise.resolve();if(this._subscribing)return this._subscribing;let e=this._session,t=this._disconnects,n=async()=>{try{let n=await this._connection.subscribeMessage(t=>{e===this._session&&this._onEvent(t)},{type:`${Vt}subscribe`},{resubscribe:!1});e===this._session?this._unsubscribe=n:t===this._disconnects&&this._release(n)}catch(t){if(e!==this._session)return;this.loadError=It(t),this._scheduleRetry(),this._onChange()}finally{e===this._session&&(this._subscribing=null)}};return this._subscribing=n(),this._subscribing}_onEvent(e){e?.revision!==this.data?.revision&&this.refresh()}_scheduleRetry(){if(this._retryTimer||!this.connected)return;let e=Ht[Math.min(this._retries,Ht.length-1)];this._retries+=1,this._retryTimer=setTimeout(()=>{this._retryTimer=null,this._start()},e)}retry(){clearTimeout(this._retryTimer),this._retryTimer=null,this._retries=0,this._start()}refresh(){if(!this.connected)return Promise.resolve();if(this._loading)return this._loadAgain=!0,this._loading;let e=this._session,t=async()=>{do{this._loadAgain=!1;try{let t=await this._send(`list`);if(e!==this._session)return;this.data=t,this.loadError=null,this.stale=!1,this._unsubscribe&&(this._retries=0)}catch(t){if(e!==this._session)return;this.loadError=It(t),this._scheduleRetry()}this._onChange()}while(this._loadAgain);this._loading=null};return this._loading=t(),this._loading}async _send(e,t={}){if(!this.connected)throw new K(`offline`);try{return await this._connection.sendMessagePromise({type:Vt+e,...t})}catch(e){throw q(e)}}async _change(e,t){try{let n=await this._send(e,t);return await this.refresh(),n}catch(e){throw e.code!==`offline`&&e.code!==`connection_lost`&&await this.refresh(),e}}pendingRemovals(e){return this._pending.get(e)??0}async adjust(e,t,n,{reason:r,note:i}={}){let a=t<0?-t:0;a&&(this._pending.set(e,this.pendingRemovals(e)+a),this._onChange());try{let o={wine_id:e,delta:t};a&&r!==void 0&&(o.reason=r),a&&i!==void 0&&(o.note=i);let s=await this._change(`adjust`,o),c={};return a&&s?.consumption_id&&(c.wineId=e,c.consumption={id:s.consumption_id,at:new Date().toISOString(),count:a,reason:r??`drunk`,note:i??null,rating:null}),this._showBooking({key:t>0?`toast_added`:`toast_removed`,count:Math.abs(t)},s,n,c),s}finally{if(a){let t=this.pendingRemovals(e)-a;t>0?this._pending.set(e,t):this._pending.delete(e),this._onChange()}}}async loadConsumption(e){let t=await this._send(`consumption`,{wine_id:e});return{revision:t?.revision,entries:Ot(Array.isArray(t?.entries)?t.entries:[])}}async history(e,{before:t,limit:n}={}){let r={...e};t&&(r.before=t),n!==void 0&&(r.limit=n);let i=await this._send(`history`,r);return{revision:i?.revision,entries:Array.isArray(i?.entries)?i.entries:[],next:typeof i?.next==`string`?i.next:null,totals:i?.totals??null,years:Array.isArray(i?.years)?i.years:[],months:Array.isArray(i?.months)?i.months:null}}async historyCsv(e,t){return this._send(`history_csv`,{...e,language:t===`de`?`de`:`en`})}async updateConsumption(e,t,n,r,{at:i,rating:a}={}){let o={revision:e,entry_id:t,reason:n,note:r};i!==void 0&&(o.at=i),a!==void 0&&(o.rating=a);let s=await this._change(`consumption_update`,o),c=this.message;return c?.consumption?.id===t&&c.undoRevision!==void 0&&(this.message={...c,undoRevision:s.revision,consumption:{...c.consumption,reason:n,note:r,...i===void 0?{}:{at:i},...a===void 0?{}:{rating:a}},params:{...c.params,reason:n}},this._onChange()),s}async deleteConsumption(e,t){let n=await this._change(`consumption_delete`,{revision:e,entry_id:t});return this.message?.consumption?.id===t&&this.clearMessage(),n}async setQuantity(e,t,n,r){let i=await this._change(`set_quantity`,{revision:e,wine_id:t,quantity:n});return this._showBooking({key:`toast_set`},i,r),i}async create(e,{confirmDuplicate:t=!1}={}){let n=await this._change(`create`,{wine:e,...t?{confirm_duplicate:!0}:{}});return this.showMessage({key:`toast_created`,params:{wine:Y(e)},bottles:e.quantity}),n}async save(e,t,n,r,{confirmDuplicate:i=!1}={}){let a=await this._change(`save`,{revision:e,wine_id:t,fields:n,...i?{confirm_duplicate:!0}:{}});return this.showMessage({key:`toast_saved`,params:{wine:r}}),a}async delete(e,t,n,{withHistory:r=!1}={}){let i=await this._change(`delete`,{revision:e,wine_id:t,...r?{with_history:!0}:{}});return this.showMessage({key:i.archived?`toast_archived`:`toast_deleted`,params:{wine:n}}),i}async analyze(e){return this._send(`analyze`,e)}async enrich(e){return this._send(`enrich`,e)}async pair(e){return this._send(`pair`,e)}async importItems(e,t){let n=await this._change(`import`,{items:e});return this._showBooking({key:`toast_imported`,count:e.length},n,void 0,{bottles:t}),n}async undo(e){this.clearMessage();try{let t=await this._change(`undo`,{revision:e.undoRevision});if(t?.imported){this.showMessage({key:`toast_import_undone`});return}this.showMessage({key:`toast_undone`,params:{wine:e.params.wine,stock:t.quantity}})}catch(t){this.showError(t,e.params.wine)}}async export(){return this._send(`export`)}async restore(e,t){let n=typeof t==`string`?{json:t}:t,r=await this._change(`restore`,{revision:e,...n,confirmed:!0});return this.showMessage({key:`toast_restored`}),r}_showBooking({key:e,count:t},n,r,i={}){this.message?.undoRevision>n.revision||this.showMessage({key:e,count:t,params:{wine:r,stock:n.quantity,...e===`toast_removed`?{reason:i.consumption?.reason??`drunk`}:{}},undoRevision:n.revision,...i})}showError(e,t){this.showMessage({error:q(e),params:{wine:t}})}showMessage(e){this._messageId+=1,this.message={id:this._messageId,...e},this._messageHeld=!1,this._armMessageTimer(),this._onChange()}clearMessage(){clearTimeout(this._messageTimer),this.message!==null&&(this.message=null,this._onChange())}holdMessage(e){this._messageHeld=e,this._armMessageTimer()}_armMessageTimer(){clearTimeout(this._messageTimer),this.message&&!this._messageHeld&&(this._messageTimer=setTimeout(()=>this.clearMessage(),Ut))}};function Y(e){return e.vintage?`${e.name} ${e.vintage}`:e.name}function X(e,t){return[t.vintage??e(`no_vintage`),t.producer,t.bottle_size_ml===750?null:Qe(t.bottle_size_ml,e.lang)].filter(e=>e!=null&&e!==``).join(` · `)}function Gt(e,t){return[X(e,t),t.location].filter(Boolean).join(` · `)}function Kt(e,t,n){return t.status===`too_early`&&t.drink_from===n+1?e(`status_too_early_next`):e(`status_${t.status}`)}function qt(e,t){if(t.drink_from===null)return``;let n=[`${t.drink_from}–${t.drink_until}`];return t.maturity_source!==`unknown`&&n.push(e(`source_${t.maturity_source}`)),n.join(` · `)}var Z=Ie(class extends Le{constructor(e){if(super(e),e.type!==j.PROPERTY&&e.type!==j.ATTRIBUTE&&e.type!==j.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!Be(e))throw Error("`live` bindings can only contain a single expression")}render(e){return e}update(e,[t]){if(t===T||t===E)return t;let n=e.element,r=e.name;if(e.type===j.PROPERTY){if(t===n[r])return T}else if(e.type===j.BOOLEAN_ATTRIBUTE){if(!!t===n.hasAttribute(r))return T}else if(e.type===j.ATTRIBUTE&&n.getAttribute(r)===t+``)return T;return Ue(e),t}}),Jt=o`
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
`,Yt=o`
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
`,Q=class extends A{static properties={store:{attribute:!1},t:{attribute:!1},data:{attribute:!1},writable:{type:Boolean},connected:{type:Boolean},_busy:{state:!0},_error:{state:!0},_notice:{state:!0}};static styles=[Jt,B,Yt];constructor(){super(),this._busy=!1,this._error=null,this._notice=``}get canWrite(){return this.writable&&!this._busy}async send(e,t){if(this._busy)return!1;this._busy=!0,this._error=null,this._notice=``;try{return await e(),!0}catch(e){let n=q(e);return t?.(n)||(this._error=n),!1}finally{this._busy=!1}}close(){this.dispatchEvent(new CustomEvent(`wi-close`,{bubbles:!0,composed:!0}))}async focusLater(e){await this.updateComplete,this.renderRoot.querySelector(e)?.focus()}renderStatus(){return w`
      ${this.connected?E:w`<p class="notice" role="status">${this.t(`connection_lost`)}</p>`}
      <div role="alert">
        ${this._notice?w`<p class="notice">${this._notice}</p>`:E}
        ${this._error?w`<p class="notice error">${J(this.t,this._error)}</p>`:E}
      </div>
    `}statusText(e){let t=e.status===`too_early`&&e.drink_from===(this.data?.as_of_year??0)+1;return this.t(t?`status_too_early_next`:`status_${e.status}`)}renderWineLine(e,{meta:t=X(this.t,e),extra:n=E}={}){return w`
      <span class="wine-line">
        ${z(e.wine_type,`small`)}
        <span class="about">
          <span class="name">${e.name}</span>
          <span class="meta">${t}</span>
          ${e.status?$e(e.status,this.statusText(e)):E} ${n}
        </span>
      </span>
    `}renderFrame(e,t){return w`
      <wine-inventory-dialog
        .heading=${e}
        .closeLabel=${this.t(`close`)}
        .locked=${this._busy}
      >
        ${t}
      </wine-inventory-dialog>
    `}},Xt=[`customSize`,`wineType`,`value`,`drinkFrom`,`drinkUntil`,`region`,`grape`,`location`,`note`],Zt=class extends Q{static properties={_form:{state:!0},_errors:{state:!0},_detailsOpen:{state:!0}};constructor(){super(),this._form=null,this._errors={},this._detailsOpen=!1}_set(e,t){if(this._form=yt(this._form,e,t),this._errors[e]){let{[e]:t,...n}=this._errors;this._errors=n}}showFieldErrors(e){this._errors=e;let t=Object.keys(e);return t.length!==0&&(t.some(t=>Xt.includes(t)||t===`vintage`&&e[t]===`error_vintage_required`)&&(this._detailsOpen=!0),this.focusLater(`[aria-invalid='true']`),!0)}_errorFor(e){return this._errors[e]?w`<span class="field-error" id="${e}-error"
          >${this.t(this._errors[e])}</span
        >`:E}renderInput(e,t,{inputmode:n=`text`,autofocus:r=!1,hint:i=``,list:a=``}={}){let o=!!this._errors[e];return w`
      <div class="field">
        <label for=${e}>${t}</label>
        <input
          id=${e}
          name=${e}
          type="text"
          inputmode=${n}
          autocomplete="off"
          list=${a||E}
          ?data-autofocus=${r}
          aria-invalid=${o?`true`:`false`}
          aria-describedby=${o?`${e}-error`:E}
          .value=${Z(this._form[e])}
          @input=${t=>this._set(e,t.target.value)}
        />
        ${i?w`<span class="hint">${i}</span>`:E} ${this._errorFor(e)}
      </div>
    `}renderSelect(e,t,n){return w`
      <div class="field">
        <label for=${e}>${t}</label>
        <select id=${e} @change=${t=>this._set(e,t.target.value)}>
          ${n.map(([t,n])=>w`<option value=${t} .selected=${Z(this._form[e]===t)}>
                ${n}
              </option>`)}
        </select>
        ${this._errorFor(e)}
      </div>
    `}renderVintage(e,{autofocus:t=!1}={}){let n=Number(this._form.vintage),r=/^\d{4}$/.test(this._form.vintage.trim())&&n>e+1;return this.renderInput(`vintage`,this.t(`field_vintage`),{inputmode:`numeric`,autofocus:t,hint:r?this.t(`hint_future_vintage`):``})}renderSection(e,t,n){return w`
      <section class="section ${e}" aria-labelledby="${e}-title">
        <h3 class="section-title" id="${e}-title">${t}</h3>
        ${n}
      </section>
    `}connectedCallback(){super.connectedCallback(),this.store?.loadVocabulary(this.t.lang).then(e=>{e&&this.isConnected&&this.requestUpdate()})}renderSuggested(e,t,n){let r=dt(lt(this.data?.wines??[],e,I(this.t.lang)),this.store?.vocabulary?.[n]),i=`${e}-options`;return w`
      ${this.renderInput(e,t,{list:r.length?i:``})}
      ${r.length?w`<datalist id=${i}>
            ${r.map(e=>w`<option value=${e}></option>`)}
          </datalist>`:E}
    `}renderLocation(){let e=ut(this.data?.wines??[],I(this.t.lang));return w`
      ${this.renderInput(`location`,this.t(`field_location`),{list:e.length?`location-options`:``})}
      ${e.length?w`<datalist id="location-options">
            ${e.map(e=>w`<option value=${e}></option>`)}
          </datalist>`:E}
    `}renderVintageKind(){let e=this.t;return this.renderSelect(`vintageKind`,e(`field_vintage_kind`),[[`known`,e(`vintage_kind_known`)],[`non_vintage`,e(`vintage_kind_non_vintage`)],[`unknown`,e(`vintage_kind_unknown`)]])}renderDetails(e=``,{collapsible:t=!0,vintageKind:n=!0}={}){let r=this.t,i=w`
      ${this.renderSection(`details-section`,r(`section_details`),w`
          <div class="columns">
            ${this.renderSelect(`wineType`,r(`field_type`),et.map(e=>[e,r(`type_${e}`)]))}
            ${this.renderSelect(`size`,r(`field_size`),[...tt.map(e=>[String(e),Qe(e,r.lang)]),[nt,r(`size_custom`)]])}
          </div>
          ${this._form.size===`custom`||n?w`<div class="columns">
                ${this._form.size===`custom`?this.renderInput(`customSize`,r(`field_custom_size`),{inputmode:`numeric`}):E}
                ${n?this.renderVintageKind():E}
              </div>`:E}
          <div class="columns">
            ${this.renderSuggested(`region`,r(`field_region`),`regions`)}
            ${this.renderSuggested(`grape`,r(`field_grape`),`grapes`)}
          </div>
          ${this.renderLocation()}
        `)}
      ${this.renderSection(`window-section`,r(`section_window_value`),w`
          <fieldset>
            <legend class="visually-hidden">${r(`field_window`)}</legend>
            <div class="columns">
              ${this.renderInput(`drinkFrom`,r(`field_drink_from`),{inputmode:`numeric`})}
              ${this.renderInput(`drinkUntil`,r(`field_drink_until`),{inputmode:`numeric`})}
            </div>
            ${e?w`<span class="hint window-hint">${e}</span>`:E}
          </fieldset>
          ${this.renderInput(`value`,r(`field_value`),{inputmode:`decimal`})}
        `)}
      <section class="section note-section">
        <label class="section-title" for="note">${r(`field_note`)}</label>
        <textarea
          id="note"
          rows="3"
          aria-invalid=${this._errors.note?`true`:`false`}
          aria-describedby=${this._errors.note?`note-error`:E}
          .value=${Z(this._form.note)}
          @input=${e=>this._set(`note`,e.target.value)}
        ></textarea>
        ${this._errorFor(`note`)}
      </section>
    `;return t?w`
      <details
        ?open=${this._detailsOpen}
        @toggle=${e=>this._detailsOpen=e.target.open}
      >
        <summary>${r(`more_fields`)}</summary>
        <div class="stack">${i}</div>
      </details>
    `:i}};P(`wine-inventory-add-dialog`,class extends Zt{static properties={templateWineId:{attribute:!1},_duplicate:{state:!0}};constructor(){super(),this._form=gt(),this._duplicate=null,this._prefilled=!1}willUpdate(){if(this._prefilled)return;let e=this.data?.wines.find(e=>e.id===this.templateWineId);e&&(this._prefilled=!0,this._form=vt(e,this.t.lang))}get _size(){return F(this._form.size===`custom`?this._form.customSize:this._form.size,50,3e4)}async _submit(e){if(e.preventDefault(),!this.canWrite)return;let{fields:t,quantity:n,errors:r}=xt(this._form,{withQuantity:!0});this.showFieldErrors(r)||await this._create({...t,quantity:n},!1)}async _create(e,t){await this.send(()=>this.store.create(e,{confirmDuplicate:t}),n=>n.code!==`duplicate`||t?!1:(this._duplicate=e,this.focusLater(`[data-autofocus]`),!0))&&this.close()}async _takeOver(e){if(!this.canWrite)return;let t=F(this._form.quantity,1,1e3);t===null?this.showFieldErrors({quantity:`error_quantity_create`}):await this.send(()=>this.store.adjust(e.id,t,Y(e)))&&this.close()}_renderMatches(e){let t=this.t,n=F(this._form.quantity,1,1e3);return w`
      <ul class="matches">
        ${e.map(e=>w`
            <li>
              ${this.renderWineLine(e,{meta:`${Gt(t,e)} · ${t(`similar_stock`,{count:e.quantity})}`})}
              <button
                type="button"
                class="btn take-over"
                aria-label=${t(`take_over_label`,{count:n??``,wine:Y(e)})}
                ?disabled=${!this.canWrite||n===null}
                @click=${()=>this._takeOver(e)}
              >
                ${t(`take_over`,{count:n??`?`})}
              </button>
            </li>
          `)}
      </ul>
    `}_renderDuplicate(){let e=this.t,t=W(this.data?.wines??[],this._duplicate);return w`
      <div class="stack">
        <p>${e(`duplicate_create_text`)}</p>
        ${this.renderStatus()}
        ${t.length?this._renderMatches(t):w`<p>${e(`duplicate_unlisted`)}</p>`}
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
    `}_renderForm(){let e=this.t,t=ot(this.data?.wines??[],{name:this._form.name,producer:this._form.producer,vintage:F(this._form.vintage,1900,2200)}),n=this._size,r=this._prefilled;return w`
      <form novalidate @submit=${this._submit}>
        ${this.renderSection(`identity-section`,e(`section_wine`),w`
            ${this.renderInput(`name`,e(`field_name`),{autofocus:!r})}
            ${t.length?w`<section class="stack similar" aria-live="polite">
                  <h4 class="similar-title">${e(`similar_title`)}</h4>
                  ${this._renderMatches(t)}
                </section>`:E}
            ${this.renderInput(`producer`,e(`field_producer`))}
            <div class="columns">
              ${this.renderVintage(this.data?.as_of_year,{autofocus:r})}
              ${this.renderInput(`quantity`,e(`field_quantity`),{inputmode:`numeric`})}
            </div>
            <div class="size-line">
              <span>${e(`size_line`,{size:n?Qe(n,e.lang):`–`})}</span>
              <button
                type="button"
                class="btn text"
                @click=${()=>{this._detailsOpen=!0,this.focusLater(`#size`)}}
              >
                ${e(`change`)}
              </button>
            </div>
          `)}
        ${this.renderDetails()} ${this.renderStatus()}
        <div class="actions sticky">
          <button type="button" class="btn" ?disabled=${this._busy} @click=${this.close}>
            ${e(`cancel`)}
          </button>
          <button type="submit" class="btn primary" ?disabled=${!this.canWrite}>
            ${R(L.plus)} ${e(`add_submit`)}
          </button>
        </div>
      </form>
    `}render(){return this.renderFrame(this.t(this._duplicate?`duplicate_title`:`add_title`),this._duplicate?this._renderDuplicate():this._renderForm())}});var Qt=65536,$t=1600,en=[.85,.75,.65,.5];function tn(e){let t=!!e?.ai_entity;return{text:t,photo:t&&e?.photo?.primary===!0}}function nn(e){let t=0;for(let n of String(e??``))t+=1;return t}function rn(e){return String(e??``).trim()!==``&&nn(e)<=65536}function an(e){return(Math.trunc(e)%4+4)%4}function on(e,t,n=0,r=$t){let i=Math.min(1,r/Math.max(e,t)),a=Math.max(1,Math.round(e*i)),o=Math.max(1,Math.round(t*i));return an(n)%2==0?{width:a,height:o}:{width:o,height:a}}function sn(e,t,n){switch(an(n)){case 1:return{x:t,y:0,angle:Math.PI/2};case 2:return{x:e,y:t,angle:Math.PI};case 3:return{x:0,y:e,angle:-Math.PI/2};default:return{x:0,y:0,angle:0}}}function cn(e){let t=String(e??``).replace(/\s/g,``);if(t===``)return 0;let n=t.endsWith(`==`)?2:+!!t.endsWith(`=`);return Math.floor(t.length*3/4)-n}function ln(e,t){return e<=1048576?null:en.find(e=>e<t)??null}function un(e,{kind:t,attempt:n,error:r}){if(r?.code!==`ai_unavailable`||n!==`primary`)return null;let i=e?.ai_fallback_entity;return!i||t===`photo`&&e?.photo?.fallback!==!0?null:i}function dn({text:e,images:t},n){return t?{images:t.map(({mimeType:e,data:t})=>({mime_type:e,data:t})),ai_entity:n}:{text:e,ai_entity:n}}function $(e,t){let n=e?.states?.[t]?.attributes?.friendly_name;return n&&n!==t?`${n} (${t})`:t}var fn=class extends Error{constructor(e){super(e),this.key=e}};async function pn(e){try{return await createImageBitmap(e,{imageOrientation:`from-image`})}catch{throw new fn(`photo_unreadable`)}}function mn(e,t){return new Promise(n=>e.toBlob(n,`image/jpeg`,t))}function hn(e){return new Promise((t,n)=>{let r=new FileReader;r.onload=()=>t(String(r.result).split(`,`,2)[1]??``),r.onerror=()=>n(r.error),r.readAsDataURL(e)})}async function gn(e,t){let n=on(e.width,e.height,0),r=on(e.width,e.height,t),i=document.createElement(`canvas`);i.width=r.width,i.height=r.height;let a=i.getContext(`2d`),{x:o,y:s,angle:c}=sn(n.width,n.height,t);a.translate(o,s),a.rotate(c),a.imageSmoothingQuality=`high`,a.drawImage(e,0,0,n.width,n.height);let l=en[0],u=await mn(i,l);for(;u;){let e=ln(u.size,l);if(e===null)break;l=e,u=await mn(i,l)}if(i.width=0,i.height=0,!u)throw new fn(`photo_unreadable`);let d=await hn(u),f=cn(d);if(f>2097152)throw new fn(`photo_too_large`);return{mimeType:`image/jpeg`,data:d,url:URL.createObjectURL(u),width:r.width,height:r.height,bytes:f}}var _n=[`front`,`back`];P(`wine-inventory-capture-dialog`,class extends Q{static properties={kind:{attribute:!1},settings:{attribute:!1},hass:{attribute:!1},_text:{state:!0},_photos:{state:!0},_step:{state:!0},_attempt:{state:!0},_failure:{state:!0},_manual:{state:!0}};static styles=[...Q.styles,o`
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
    `];constructor(){super(),this.kind=`text`,this._text=``,this._photos={front:null,back:null},this._step=`input`,this._attempt=`primary`,this._failure=null,this._manual=!1,this._request=0}disconnectedCallback(){this._request+=1;for(let e of _n)this._dropPhoto(e);super.disconnectedCallback()}_entity(e){let t=e===`fallback`?this.settings?.ai_fallback_entity:this.settings?.ai_entity;return t?$(this.hass,t):``}_dropPhoto(e){let t=this._photos[e];t&&(t.image&&URL.revokeObjectURL(t.image.url),t.bitmap?.close?.(),this._photos={...this._photos,[e]:null})}_pick(e,t){this.renderRoot.querySelector(`#${e}-${t?`camera`:`file`}`)?.click()}async _chosen(e,t){let n=t.target,r=n.files?.[0];if(n.value=``,r){this._dropPhoto(e),this._error=null,this._photos={...this._photos,[e]:{busy:!0,turns:0}};try{let t=await pn(r);if(!this.isConnected){t.close?.();return}await this._render(e,{bitmap:t,turns:0})}catch(t){this._photos={...this._photos,[e]:{error:t instanceof fn?t.key:`photo_unreadable`}}}}}async _render(e,{bitmap:t,turns:n}){this._photos={...this._photos,[e]:{bitmap:t,turns:n,busy:!0}};try{let r=await gn(t,n);if(!this.isConnected||this._photos[e]?.bitmap!==t){URL.revokeObjectURL(r.url);return}this._photos={...this._photos,[e]:{bitmap:t,turns:n,image:r}}}catch(n){t.close?.(),this._photos={...this._photos,[e]:{error:n instanceof fn?n.key:`photo_unreadable`}}}}async _turn(e,t){let n=this._photos[e];n?.image&&!n.busy&&(URL.revokeObjectURL(n.image.url),await this._render(e,{bitmap:n.bitmap,turns:an(n.turns+t)}))}get _ready(){return this.kind===`text`?rn(this._text):!!this._photos.front?.image&&!this._photos.back?.busy}_input(){return this.kind===`text`?{text:this._text}:{images:_n.map(e=>this._photos[e]?.image).filter(Boolean)}}async _analyze(e){if(!this.writable||!this._ready)return;this._request+=1;let t=this._request;this._step=`analyzing`,this._attempt=e,this._error=null,this._notice=``,this._manual=!1,this._failure=null;let n;try{n=await this.store.analyze(dn(this._input(),e))}catch(n){if(t!==this._request||!this.isConnected)return;let r=q(n);if(un(this.settings,{kind:this.kind,attempt:e,error:r})){this._failure=r,this._step=`fallback`,this.focusLater(`[data-autofocus]`);return}this._step=`input`,this._error=r,this._manual=r.code===`ai_unavailable`,this._manual&&this.focusLater(`.add-manually`);return}if(t!==this._request||!this.isConnected)return;let r=Array.isArray(n?.items)?n.items:[];if(r.length===0)this._step=`input`,this._notice=this.t(this.kind===`text`?`analyze_nothing_text`:`analyze_nothing_photo`);else{for(let e of _n)this._dropPhoto(e);this.dispatchEvent(new CustomEvent(`wi-open`,{bubbles:!0,composed:!0,detail:{type:`import`,payload:{items:r,skipped:Number.isInteger(n.skipped)?n.skipped:0,entity:$(this.hass,n.entity_id??``)}}}))}}_stop(){this._request+=1,this._step=`input`,this.focusLater(`.analyze`)}_openManual(){this.dispatchEvent(new CustomEvent(`wi-open`,{bubbles:!0,composed:!0,detail:{type:`add`}}))}_renderText(){let e=this.t,t=nn(this._text),n=t>Qt,r=t=>t.toLocaleString(e.lang===`de`?`de-DE`:`en-GB`);return w`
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
          ${e(`text_counter`,{count:r(t),max:r(Qt)})}
        </span>
        ${n?w`<span class="field-error">${e(`text_over_limit`)}</span>`:E}
      </div>
      <p class="secondary">${e(`text_send_note`,{entity:this._entity(`primary`)})}</p>
    `}_renderSlot(e){let t=this.t,n=this._photos[e],r=t(e===`front`?`photo_front`:`photo_back`),i;return i=n?.image?w`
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
      `:n?.busy?w`<p class="placeholder secondary">${t(`photo_preparing`)}</p>`:w`
        <div class="buttons">
          <button
            type="button"
            class="btn ${e===`front`?`primary`:``} take"
            ?data-autofocus=${e===`front`}
            @click=${()=>this._pick(e,!0)}
          >
            ${R(L.camera)} ${t(`photo_take`)}
          </button>
          <button type="button" class="btn choose" @click=${()=>this._pick(e,!1)}>
            ${t(`photo_choose`)}
          </button>
        </div>
        ${n?.error?w`<span class="field-error" role="alert">${t(n.error)}</span>`:E}
      `,w`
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
    `}_renderPhoto(){let e=this.t;return w`
      <p>${e(`photo_intro`)}</p>
      ${this._renderSlot(`front`)} ${this._renderSlot(`back`)}
      <p class="secondary">${e(`photo_send_note`,{entity:this._entity(`primary`)})}</p>
    `}_renderInput(){let e=this.t;return w`
      <div class="stack">
        ${this.kind===`text`?this._renderText():this._renderPhoto()} ${this.renderStatus()}
        ${this._manual?w`<div class="stack manual">
              <p>${e(`ai_manual_hint`)}</p>
              <div>
                <button type="button" class="btn add-manually" @click=${this._openManual}>
                  ${R(L.plus)} ${e(`ai_manual_button`)}
                </button>
              </div>
            </div>`:E}
        <div class="actions sticky">
          <button type="button" class="btn" @click=${this.close}>${e(`cancel`)}</button>
          <button
            type="button"
            class="btn primary analyze"
            ?disabled=${!this.writable||!this._ready}
            @click=${()=>this._analyze(`primary`)}
          >
            ${R(L.sparkles)} ${e(`analyze`)}
          </button>
        </div>
      </div>
    `}_renderAnalyzing(){let e=this.t;return w`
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
    `}_renderFallback(){let e=this.t,t=this._entity(`fallback`);return w`
      <div class="stack">
        <p class="notice error" role="alert">${J(e,this._failure)}</p>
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
    `}render(){let e=this.t,t={input:()=>this._renderInput(),analyzing:()=>this._renderAnalyzing(),fallback:()=>this._renderFallback()}[this._step]();return this.renderFrame(e(this._step===`fallback`?`fallback_title`:`${this.kind}_title`),t)}});var vn=3145728,yn=33554432,bn=[1,2,3,4];function xn(e){let t;try{t=JSON.parse(e)}catch{return null}if(!bn.includes(t?.format_version)||!Array.isArray(t.wines))return null;let n=t.wines.reduce((e,t)=>e+(Number.isInteger(t?.quantity)?t.quantity:0),0);return{wines:t.wines.length,bottles:n}}function Sn(){return typeof globalThis.CompressionStream==`function`}function Cn(e=Sn()){return e?yn:vn}function wn(e){let t=``,n=32768;for(let r=0;r<e.length;r+=n)t+=String.fromCharCode.apply(null,e.subarray(r,r+n));return btoa(t)}async function Tn(e){let t=new Blob([e]).stream().pipeThrough(new CompressionStream(`gzip`));return wn(new Uint8Array(await new Response(t).arrayBuffer()))}async function En(e,t=Sn()){if(t){let t=await Tn(e);return t.length>3145728?null:{json_gzip:t}}return new Blob([e]).size>3145728?null:{json:e}}function Dn(e,t,n=`application/json`){let r=URL.createObjectURL(new Blob([t],{type:n})),i=document.createElement(`a`);i.href=r,i.download=e,i.style.display=`none`,document.body.append(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(r),6e4)}P(`wine-inventory-data-dialog`,class extends Q{static properties={_file:{state:!0},_fileError:{state:!0}};static styles=[...Q.styles,o`
      input[type="file"] {
        padding: 9px 12px;
      }
    `];constructor(){super(),this._file=null,this._fileError=``}async _choose(e){let t=e.target,n=t.files?.[0];if(t.value=``,!n)return;this._fileError=``,this._error=null;let r=Cn(),i=()=>{this._fileError=this.t(`restore_too_large`,{max:r/1048576})};if(n.size>r)i();else{this._busy=!0;try{let e=await n.text(),t=xn(e);if(!t){this._fileError=this.t(`restore_bad_file`);return}let r=await En(e);if(!r){i();return}this._file={name:n.name,payload:r,revision:this.data.revision,...t},this.focusLater(`[data-autofocus]`)}catch{this._fileError=this.t(`restore_bad_file`)}finally{this._busy=!1}}}async _restore(){this.canWrite&&await this.send(()=>this.store.restore(this._file.revision,this._file.payload),e=>e.code===`conflict`&&(this._file={...this._file,revision:this.store.data.revision},this._notice=this.t(`conflict_notice`),!0))&&this.close()}_renderConfirmation(){let e=this.t;return w`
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
    `}_renderChoice(){let e=this.t;return w`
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
          ${this._fileError?w`<span class="field-error" role="alert">${this._fileError}</span>`:E}
        </div>
        ${this.renderStatus()}
      </div>
    `}render(){return this.renderFrame(this.t(this._file?`restore_confirm_title`:`restore_title`),this._file?this._renderConfirmation():this._renderChoice())}}),P(`wine-inventory-dialog`,class extends A{static properties={heading:{type:String},closeLabel:{type:String},locked:{type:Boolean},_scrolled:{state:!0}};static styles=[Jt,B,o`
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
    `];firstUpdated(){this._dialog.showModal(),(this.querySelector(`[data-autofocus]`)??this._dialog).focus()}disconnectedCallback(){this._dialog?.close(),super.disconnectedCallback()}_onScroll(e){let t=e.target.scrollTop>0;t!==this._scrolled&&(this._scrolled=t)}get _dialog(){return this.renderRoot.querySelector(`dialog`)}_requestClose(){!this.locked&&this.isConnected&&this.dispatchEvent(new CustomEvent(`wi-close`,{bubbles:!0,composed:!0}))}_onCancel(e){e.preventDefault(),this._requestClose()}_onNativeClose(){this.isConnected&&!this._dialog.open&&(this.locked?this._dialog.showModal():this._requestClose())}render(){return w`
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
            ${R(L.close)}
          </button>
        </header>
        <div class="body" @scroll=${this._onScroll}><slot></slot></div>
      </dialog>
    `}});var On=[`name`,`producer`,`vintage`,`vintage_kind`,`wine_type`,`bottle_size_ml`,`region`,`grape`],kn=new Set([`name`,`producer`,`vintage`,`customSize`,`region`,`grape`]),An=[`producer`,`wineType`,`window`,`region`,`grape`];function jn(e,t){return!!e?.ai_entity&&String(t?.name??``).trim()!==``}function Mn(e,t){return!!e?.ai_entity&&(t??[]).some(e=>e.quantity>0)}function Nn(e,t,n=null){let{fields:r,errors:i}=xt(e),a=Object.fromEntries(Object.entries(i).filter(([e])=>kn.has(e)));return Object.keys(a).length?{payload:null,errors:a}:{payload:{wine:Object.fromEntries(On.map(e=>[e,r[e]])),ai_entity:t,...n?{wine_id:n}:{}},errors:{}}}var Pn=e=>typeof e==`string`?e.trim():``,Fn=e=>Number.isInteger(e);function In(e,t,n){if(t){if(e===`window`){let e=t.drinkFrom.trim(),n=t.drinkUntil.trim();return e===``&&n===``?null:{from:e,until:n}}if(e===`wineType`)return t.wineType===`unknown`?null:t.wineType;let n=Pn(t[e]);return n===``?null:n}if(e===`window`){let{drink_from:e,drink_until:t}=n;return Fn(e)&&Fn(t)&&e<=t?{from:String(e),until:String(t)}:null}if(e===`wineType`){let e=n.wine_type;return typeof e==`string`&&e!==`unknown`?e:null}let r=Pn(n[e]);return r===``?null:r}var Ln=(e,t)=>JSON.stringify(e)===JSON.stringify(t);function Rn(e,t){let n=[];if(!t||typeof t!=`object`)return n;for(let r of An){let i=In(r,null,t);if(i===null)continue;let a=In(r,e,null);r===`producer`&&a!==null||Ln(a,i)||n.push({field:r,current:a,suggested:i,checked:a===null})}return n}function zn(e,t,n){let r={...e},i=null;for(let e of t)n.has(e.field)&&(e.field===`window`?(r.drinkFrom=e.suggested.from,r.drinkUntil=e.suggested.until,i={from:Number(e.suggested.from),until:Number(e.suggested.until)}):r[e.field]=e.suggested);return{form:r,aiWindow:i}}function Bn(e,t){return t?e.drinkFrom.trim()===String(t.from)&&e.drinkUntil.trim()===String(t.until):!1}function Vn(e,t){return!t||e.drink_from!==t.from||e.drink_until!==t.until?e:{...e,maturity_source:`ai_estimate`}}function Hn(e){let t=e?.hint;if(!t||typeof t!=`object`)return null;let n=Pn(t.style).replace(/\s+/g,` `);return n===``||!Fn(t.drink_from)||!Fn(t.drink_until)?null:{style:n,from:t.drink_from,until:t.drink_until,differs:t.fits===!1}}function Un(e){return Pn(e?.reason).replace(/\s+/g,` `)}function Wn(e){let t=nn(String(e??``).trim());return t>=1&&t<=500}function Gn(e,t){return{dish:String(e??``).trim(),ai_entity:t}}function Kn(e,t){let n=new Map((t??[]).map(e=>[e.id,e])),r=new Set,i=[];for(let t of Array.isArray(e)?e:[]){let e=n.get(t?.wine_id);if(e&&!r.has(e.id)&&(r.add(e.id),i.push({wine:e,reason:Un(t)}),i.length===3))break}return i}var qn=`1900-01-01`,Jn=new Map;function Yn(e){let t=e??``;return Jn.has(t)||Jn.set(t,new Intl.DateTimeFormat(`en-US`,{timeZone:e,hourCycle:`h23`,year:`numeric`,month:`2-digit`,day:`2-digit`,hour:`2-digit`,minute:`2-digit`,second:`2-digit`})),Jn.get(t)}function Xn(e,t){let n=e instanceof Date?e:new Date(e),r={};for(let{type:e,value:i}of Yn(t).formatToParts(n))e!==`literal`&&(r[e]=Number(i));return r}var Zn=(e,t=2)=>String(e).padStart(t,`0`);function Qn(e,t){let n=new Date(e);if(Number.isNaN(n.getTime()))return``;let{year:r,month:i,day:a}=Xn(n,t);return`${Zn(r,4)}-${Zn(i)}-${Zn(a)}`}function $n(e,t){return Qn(e,t).slice(0,7)}function er(e,t=new Date){return Xn(t,e).year}function tr(e,t=new Date){return Qn(t,e)}function nr(e){let t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(e??``));if(!t)return!1;let[n,r,i]=t.slice(1).map(Number),a=new Date(Date.UTC(n,r-1,i));return a.getUTCFullYear()===n&&a.getUTCMonth()===r-1&&a.getUTCDate()===i}function rr(e,t,n,r,i){let a=Date.UTC(e,t-1,n,r),o=a;for(let e=0;e<2;e+=1){let e=Xn(o,i),t=Date.UTC(e.year,e.month-1,e.day,e.hour,e.minute);o+=a-t}return o}function ir(e,t,n=new Date){if(!nr(e)||e<`1900-01-01`||e>tr(t,n))return null;let[r,i,a]=e.split(`-`).map(Number),o=rr(r,i,a,12,t);return new Date(Math.min(o,n.getTime())).toISOString()}function ar(e,t,n){let r=new Date(e);return Number.isNaN(r.getTime())?``:new Intl.DateTimeFormat(t,{timeZone:n,day:`2-digit`,month:`2-digit`}).format(r)}function or(e,t){let[n,r]=e.split(`-`).map(Number);return new Intl.DateTimeFormat(t,{timeZone:`UTC`,month:`long`,year:`numeric`}).format(new Date(Date.UTC(n,r-1,15)))}function sr(e,t){return new Intl.DateTimeFormat(t,{timeZone:`UTC`,month:`short`}).format(new Date(Date.UTC(2e3,e-1,15)))}function cr({year:e=null,reason:t=``,wineId:n=``,query:r=``}={}){let i={};Number.isInteger(e)&&(i.year=e),G.includes(t)&&(i.reason=t),n&&(i.wine_id=n);let a=String(r??``).trim();return a&&(i.query=a),i}function lr(e){return Object.keys(e).length>0}function ur(e){return Number.isInteger(e)&&e>=1&&e<=5}function dr(e){return ur(e)?`★`.repeat(e)+`☆`.repeat(5-e):``}function fr(e,t,n){let r=new Map((t??[]).map(e=>[e.month,e.bottles])),i=[],a=null;for(let t of e){let e=$n(t.at,n);a&&a.month===e||(a={month:e,bottles:0,counted:0,entries:[]},i.push(a)),a.entries.push(t),a.counted+=t.count}for(let e of i)e.bottles=r.get(e.month)??e.counted,delete e.counted;return i}var pr=()=>Object.fromEntries(G.map(e=>[e,0]));function mr(e,t){for(let n of G){let r=t?.[n];Number.isInteger(r)&&(e[n]+=r)}}function hr({year:e=null,months:t=[],years:n=[]}={}){if(Number.isInteger(e)){let n=Array.from({length:12},(t,n)=>({key:`${e}-${Zn(n+1)}`,label:n+1,total:0,by_reason:pr()}));for(let r of t??[]){let[t,i]=String(r.month).split(`-`).map(Number);t===e&&i>=1&&i<=12&&mr(n[i-1].by_reason,r.by_reason)}for(let e of n)e.total=G.reduce((t,n)=>t+e.by_reason[n],0);return n}let r=new Map;for(let e of t??[]){let t=Number(String(e.month).slice(0,4));Number.isInteger(t)&&(r.has(t)||r.set(t,pr()),mr(r.get(t),e.by_reason))}let i=[...new Set([...n??[],...r.keys()])].filter(Number.isInteger).sort((e,t)=>e-t);if(i.length===0)return[];let a=i[0],o=i.at(-1);return(o-a>20?i:Array.from({length:o-a+1},(e,t)=>a+t)).map(e=>{let t=r.get(e)??pr();return{key:String(e),label:e,total:G.reduce((e,n)=>e+t[n],0),by_reason:t}})}function gr(e){let t=Math.max(100,e),n=[];for(;t>0;){let e=Math.min(t,500);n.push(e),t-=e}return n}var _r=o`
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
`;function vr(e,t){let n=e.t,{id:r,legend:i,reason:a,note:o,noteError:s,disabled:c=!1}=t;return w`
    <fieldset class="reason-fields">
      <legend>${i}</legend>
      ${G.map(e=>w`<label class="reason-option">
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
        ${s?w`<span class="field-error" id="${r}-note-error">${n(s)}</span>`:w`<span class="hint" id="${r}-note-hint">${n(`reason_note_hint`)}</span>`}
      </div>
    </fieldset>
  `}P(`wine-inventory-reason-dialog`,class extends Q{static properties={wineId:{attribute:!1},entry:{attribute:!1},revision:{attribute:!1},deletable:{type:Boolean},linkable:{type:Boolean},_reason:{state:!0},_note:{state:!0},_noteError:{state:!0},_day:{state:!0},_dayError:{state:!0},_rating:{state:!0},_confirmDelete:{state:!0}};static styles=[...Q.styles,_r,o`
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
    `];constructor(){super(),this._reason=Tt,this._note=``,this._noteError=``,this._day=``,this._dayError=``,this._rating=null,this._confirmDelete=!1,this._revision=null,this._ready=!1}willUpdate(){!this._ready&&this.entry&&(this._ready=!0,this._reason=Et(this.entry.reason)?this.entry.reason:Tt,this._note=this.entry.note??``,this._day=this.entry.at?Qn(this.entry.at,this._zone):``,this._rating=ur(this.entry.rating)?this.entry.rating:null,this._revision=this.revision??this.data?.revision??null)}get _zone(){return this.store?.timeZone}get _wine(){return this.data?.wines.find(e=>e.id===this.wineId)}_onError(e){return e.code===`conflict`&&(this._revision=this.store.data.revision,this._notice=this.t(`conflict_notice`),!0)}async _save(e){if(e.preventDefault(),!this.canWrite||!this.entry)return;let{note:t,error:n}=Dt(this._note);this._noteError=n??``;let r=this.entry.at?Qn(this.entry.at,this._zone):``,i=this._day!==r,a;if(i?(a=ir(this._day,this._zone),this._dayError=a?``:`error_date`):this._dayError=``,this._dayError){this.focusLater(`#reason-date`);return}if(n){this.focusLater(`#reason-note`);return}let o=ur(this.entry.rating)?this.entry.rating:null,s=this._rating!==o;if(this._reason===this.entry.reason&&t===(this.entry.note??null)&&!i&&!s){this.close();return}let c={};i&&(c.at=a),s&&(c.rating=this._rating),await this.send(()=>this.store.updateConsumption(this._revision,this.entry.id,this._reason,t,c),e=>this._onError(e))&&this.close()}async _delete(){this.canWrite&&this.entry&&await this.send(()=>this.store.deleteConsumption(this._revision,this.entry.id),e=>this._onError(e))&&this.close()}_goToWine(){this.dispatchEvent(new CustomEvent(`wi-open`,{detail:{type:`edit`,wineId:this.wineId},bubbles:!0,composed:!0}))}_renderConfirm(){let e=this.t;return w`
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
    `}_renderWine(){let e=this._wine;if(e)return this.renderWineLine(e);let t=this.entry.wine;return t?this.renderWineLine({...t,status:null},{meta:X(this.t,t),extra:t.archived?w`<span class="archived">${this.t(`history_archived`)}</span>`:E}):E}_renderDate(){let e=this.t;return this.entry.at?w`<div class="field">
      <label for="reason-date">${e(`reason_date`)}</label>
      <input
        id="reason-date"
        type="date"
        min=${qn}
        max=${tr(this._zone)}
        required
        aria-invalid=${this._dayError?`true`:`false`}
        aria-describedby=${this._dayError?`reason-date-error`:E}
        ?disabled=${this._busy}
        .value=${this._day}
        @input=${e=>{this._day=e.target.value,this._dayError=``}}
      />
      ${this._dayError?w`<span class="field-error" id="reason-date-error">${e(this._dayError)}</span>`:E}
    </div>`:E}_renderRating(){let e=this.t,t=Array.from({length:5},(e,t)=>t+1);return w`<fieldset class="rating">
      <legend>${e(`reason_rating`)}</legend>
      <div class="stars">
        ${t.map(t=>w`<label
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
        ${this._rating===null?E:w`<button
              type="button"
              class="btn text clear"
              ?disabled=${this._busy}
              @click=${()=>{this._rating=null,this.focusLater(`input[name='reason-rating']`)}}
            >
              ${e(`reason_rating_clear`)}
            </button>`}
      </div>
    </fieldset>`}render(){let e=this.t;if(!this.entry)return this.renderFrame(e(`reason_title`),w`<p class="notice error" role="alert">${e(`exc_consumption_not_found`)}</p>`);if(this._confirmDelete)return this.renderFrame(e(`reason_delete_title`),this._renderConfirm());let t=this.entry.at?e(`reason_entry_line`,{count:this.entry.count,date:jt(this.entry.at,I(e.lang))}):e.count(`bottles`,this.entry.count),n=this.linkable&&!!this._wine;return this.renderFrame(e(`reason_title`),w`
        <form class="stack" novalidate @submit=${this._save}>
          ${this._renderWine()}
          <p class="secondary">${t}</p>
          ${this.renderStatus()}
          ${vr(this,{id:`reason`,legend:e(`reason_legend`),reason:this._reason,note:this._note,noteError:this._noteError,disabled:this._busy,onReason:e=>{this._reason=e},onNote:e=>{this._note=e,this._noteError=``}})}
          ${this._renderDate()} ${this._renderRating()}
          ${n?w`<div>
                <button type="button" class="btn text go-to-wine" @click=${this._goToWine}>
                  ${e(`reason_go_to_wine`)}
                </button>
              </div>`:E}
          <div class="actions sticky">
            ${this.deletable?w`<button
                  type="button"
                  class="btn text danger start delete-entry"
                  ?disabled=${!this.canWrite}
                  @click=${()=>{this._error=null,this._notice=``,this._confirmDelete=!0,this.focusLater(`[data-autofocus]`)}}
                >
                  ${e(`reason_delete_entry`)}
                </button>`:E}
            <button type="button" class="btn" ?disabled=${this._busy} @click=${this.close}>
              ${e(`cancel`)}
            </button>
            <button type="submit" class="btn primary" data-autofocus ?disabled=${!this.canWrite}>
              ${e(`save`)}
            </button>
          </div>
        </form>
      `)}}),P(`wine-inventory-editor-dialog`,class extends Zt{static properties={wineId:{attribute:!1},settings:{attribute:!1},hass:{attribute:!1},_step:{state:!0},_gone:{state:!0},_enrich:{state:!0},_enrichAttempt:{state:!0},_enrichFailure:{state:!0},_log:{state:!0},_entry:{state:!0}};static styles=[...Zt.styles,o`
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

      .consumed .entry .note {
        color: var(--wi-text-2);
        overflow-wrap: anywhere;
      }

      .rule-of-thumb.differs {
        color: color-mix(in srgb, var(--wi-warning) 70%, var(--wi-text));
      }
    `];constructor(){super(),this._step=`form`,this._gone=!1,this._base=null,this._baseForm=null,this._windowAnswered=!1,this._duplicateFields=null,this._enrich=null,this._enrichAttempt=`primary`,this._enrichFailure=null,this._log=null,this._entry=null,this._logFor=null,this._logRequest=0,this._aiWindow=null,this._aiReason=``,this._request=0}disconnectedCallback(){this._request+=1,this._logRequest+=1,super.disconnectedCallback()}willUpdate(){if(!this._base&&this.data){let e=this.data.wines.find(e=>e.id===this.wineId);if(!e){this._gone=!0;return}this._base={revision:this.data.revision,wine:e},this._baseForm=_t(e,this.t.lang),this._form=this._baseForm}}updated(e){if(!this.store||!this.data||this._gone)return;let t=this.data.revision;(this._logFor===null||e.has(`data`)&&t!==this._logFor||e.has(`connected`)&&this.connected&&this._log===null)&&this._loadLog(t)}async _loadLog(e){this._logFor=e,this._logRequest+=1;let t=this._logRequest;try{let e=await this.store.loadConsumption(this.wineId);t===this._logRequest&&this.isConnected&&(this._log=e)}catch{t===this._logRequest&&(this._logFor=-1)}}get _currentWine(){return this.data?.wines.find(e=>e.id===this.wineId)}get _label(){return Y(this._base.wine)}_goTo(e,t=`[data-autofocus]`){this._step=e,this._error=null,this.focusLater(t)}_rebase(){let e=this.store.data?.wines.find(e=>e.id===this.wineId);if(this._goTo(`form`,`[type='submit']`),!e){this._gone=!0;return}let t=_t(e,this.t.lang);this._form=Ct(this._baseForm,this._form,t),this._baseForm=t,this._base={revision:this.store.data.revision,wine:e},this._windowAnswered=!1,this._notice=this.t(`conflict_notice`)}_handleChangeError(e){return e.code===`conflict`||e.code===`not_found`?(this._rebase(),!0):!1}_parse(){let{fields:e,errors:t}=xt(this._form,{baseWine:this._base.wine});return Object.keys(t).length&&this._goTo(`form`,`[aria-invalid='true']`),this.showFieldErrors(t)?null:Vn(e,this._aiWindow)}_entity(e){let t=this.settings,n=e===`fallback`?t?.ai_fallback_entity:t?.ai_entity;return n?$(this.hass,n):``}async _askEnrich(e){if(!this.canWrite)return;let{payload:t,errors:n}=Nn(this._form,e,this.wineId);if(!t){this.showFieldErrors(n);return}this._request+=1;let r=this._request;this._enrichAttempt=e,this._enrichFailure=null,this._notice=``,this._goTo(`enriching`,`.stop`);let i;try{i=await this.store.enrich({...t,language:this.t.lang})}catch(t){if(r!==this._request||!this.isConnected)return;let n=q(t);if(un(this.settings,{kind:`text`,attempt:e,error:n})){this._enrichFailure=n,this._goTo(`enrich_fallback`);return}this._goTo(`form`,`.enrich`),this._error=n;return}if(r!==this._request||!this.isConnected)return;let a=Rn(this._form,i?.suggestions);this._enrich={rows:a,chosen:new Set(a.filter(e=>e.checked).map(e=>e.field)),entity:$(this.hass,i?.entity_id??this._entity(e)),reason:Un(i),hint:Hn(i)},this._goTo(`enrich`,a.length?`.suggestion input`:`[data-autofocus]`)}_stopEnrich(){this._request+=1,this._goTo(`form`,`.enrich`)}_toggleSuggestion(e,t){let n=new Set(this._enrich.chosen);t?n.add(e):n.delete(e),this._enrich={...this._enrich,chosen:n}}_applyEnrich(){let{rows:e,chosen:t,reason:n}=this._enrich,{form:r,aiWindow:i}=zn(this._form,e,t);this._form=r,i&&(this._aiWindow=i,this._aiReason=n),this._enrich=null,this._goTo(`form`,`.enrich`),this._notice=this.t(`enrich_applied`)}async _submit(e){if(e.preventDefault(),!this.canWrite)return;let t=this._parse();t&&(!this._windowAnswered&&wt(this._base.wine,t)?(this._notice=``,this._goTo(`window`)):await this._save(t,!1))}async _save(e,t){let n=St(this._base.wine,e);(Object.keys(n).length===0||await this.send(()=>this.store.save(this._base.revision,this.wineId,n,this._label,{confirmDuplicate:t}),n=>n.code===`duplicate`&&!t?(this._duplicateFields=e,this._goTo(`duplicate`),!0):this._handleChangeError(n)))&&this.close()}async _answerWindow(e){if(this._windowAnswered=!0,e===`change`){this._goTo(`form`,`#drinkFrom`);return}e===`remove`&&(this._form={...this._form,drinkFrom:``,drinkUntil:``});let t=this._parse();t&&(this._goTo(`form`,`[type='submit']`),await this._save(t,!1))}async _delete(e=!1){this.canWrite&&await this.send(()=>this.store.delete(this._base.revision,this.wineId,this._label,{withHistory:e}),e=>this._handleChangeError(e))&&this.close()}_renderWindowQuestion(){let e=this.t,{drink_from:t,drink_until:n}=this._base.wine;return w`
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
    `}_renderDuplicate(){let e=this.t,t=W(this.data.wines,this._duplicateFields,this.wineId);return w`
      <div class="stack">
        <p>${e(`duplicate_save_text`)}</p>
        ${this.renderStatus()}
        ${t.length?w`<ul class="matches">
                ${t.map(t=>w`<li>
                    ${this.renderWineLine(t,{meta:`${Gt(e,t)} · ${e(`similar_stock`,{count:t.quantity})}`})}
                    <button type="button" class="btn open" @click=${()=>this._open(t)}>
                      ${e(`duplicate_open_existing`)}
                    </button>
                  </li>`)}
              </ul>
              <p class="hint">${e(`duplicate_open_hint`)}</p>`:w`<p>${e(`duplicate_unlisted`)}</p>`}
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
    `}_renderConsumed(){let e=this.t,t=this._log?.entries??[];if(t.length===0)return E;let n=I(e.lang);return w`
      <details class="consumed">
        <summary>
          ${e(`consumption_title`)}
          <span class="summary-text">${At(e,t)}</span>
        </summary>
        <ul>
          ${t.map(t=>{let r=e(`consumption_entry`,{date:jt(t.at,n),count:t.count,reason:e(`reason_${t.reason}`)});return w`<li>
              <button
                type="button"
                class="entry"
                aria-label=${e(`consumption_entry_open`,{entry:t.note?`${r}, ${t.note}`:r})}
                ?disabled=${!this.canWrite}
                @click=${()=>{this._entry=t}}
              >
                <span>${r}</span>
                ${t.note?w`<span class="note">${t.note}</span>`:E}
              </button>
            </li>`})}
        </ul>
        <div class="history-link">
          <button type="button" class="btn text show-history" @click=${this._showInHistory}>
            ${R(L.search)} ${e(`consumption_show_history`)}
          </button>
        </div>
      </details>
    `}_followLogChange(){let e=this.store.data,t=e?.wines.find(e=>e.id===this.wineId);t&&JSON.stringify(t)===JSON.stringify(this._base.wine)&&(this._base={revision:e.revision,wine:this._base.wine})}_renderEntryDialog(){return this._entry?w`<wine-inventory-reason-dialog
      .store=${this.store}
      .t=${this.t}
      .data=${this.data}
      .writable=${this.writable}
      .connected=${this.connected}
      .wineId=${this.wineId}
      .entry=${this._entry}
      .revision=${this._log?.revision}
      .deletable=${!0}
      @wi-close=${e=>{e.stopPropagation(),this._entry=null,this._followLogChange()}}
    ></wine-inventory-reason-dialog>`:E}_showInHistory(){this.dispatchEvent(new CustomEvent(`wi-show-history`,{detail:{wineId:this.wineId,label:this._label},bubbles:!0,composed:!0}))}_open(e){this.dispatchEvent(new CustomEvent(`wi-open`,{detail:{type:`quantity`,wineId:e.id},bubbles:!0,composed:!0}))}_newVintage(){this.dispatchEvent(new CustomEvent(`wi-open`,{detail:{type:`add`,wineId:this.wineId},bubbles:!0,composed:!0}))}_renderDeleteQuestion(){let e=this.t,t=this._log?.entries.length??0;return w`
      <div class="stack">
        <p>
          ${t?e.count(`delete_text_history`,t,{wine:this._label}):e(`delete_text`,{wine:this._label})}
        </p>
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
          ${t?w`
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
              `:w`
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
    `}_renderForm(){let e=this.t,t=this._currentWine,n=t?.quantity??this._base.wine.quantity,r=this._base.wine.maturity_source,i=r===`unknown`?``:`${e(`window_origin`,{source:e(`source_${r}`)})}. ${e(`window_origin_changed`)}`;Bn(this._form,this._aiWindow)&&(i=`${this._aiReason?e(`enrich_window_reason`,{reason:this._aiReason}):`${e(`window_origin`,{source:e(`source_ai_estimate`)})}.`} ${e(`window_origin_changed`)}`);let a=t??this._base.wine;return w`
      <form novalidate @submit=${this._submit}>
        <div class="wine-head">
          ${z(a.wine_type)}
          <div class="about">
            <p class="name">${a.name}</p>
            <p class="meta">${X(e,a)}</p>
            <p class="meta stock">${e(`stock_line`,{bottles:e.count(`bottles`,n)})}</p>
            ${$e(a.status,this.statusText(a))}
          </div>
        </div>
        ${this.renderSection(`identity-section`,e(`section_wine`),w`
            ${this.renderInput(`name`,e(`field_name`))}
            ${this.renderInput(`producer`,e(`field_producer`))}
            <div class="columns">
              ${this.renderVintage(this.data.as_of_year)} ${this.renderVintageKind()}
            </div>
            ${jn(this.settings,this._form)?w`<div>
                  <button
                    type="button"
                    class="btn tinted enrich"
                    ?disabled=${!this.canWrite}
                    @click=${()=>this._askEnrich(`primary`)}
                  >
                    ${R(L.sparkles)} ${e(`enrich_button`)}
                  </button>
                </div>`:E}
          `)}
        ${this.renderDetails(i,{collapsible:!1,vintageKind:!1})}
        ${this._renderConsumed()}
        <div class="quiet">
          <button
            type="button"
            class="btn text new-vintage"
            ?disabled=${!this.canWrite}
            @click=${this._newVintage}
          >
            ${R(L.plus)} ${e(`new_vintage`)}
          </button>
          <button
            type="button"
            class="btn text danger delete"
            aria-describedby=${n>0?`delete-hint`:E}
            ?disabled=${!this.canWrite||n>0}
            @click=${()=>{this._notice=``,this._goTo(`delete`)}}
          >
            ${e(`delete`)}
          </button>
          ${n>0?w`<span class="hint" id="delete-hint">${e(`delete_only_zero`)}</span>`:E}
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
    `}_renderEnriching(){let e=this.t,t=this._entity(this._enrichAttempt);return w`
      <div class="stack">
        <div class="progress" role="status">
          <span class="spinner" aria-hidden="true"></span>
          <p>${e(`ai_asking`,{entity:t})}</p>
        </div>
        <p class="secondary">${e(`enrich_send_note`,{entity:t})}</p>
        <p class="secondary">${e(`ai_asking_cancel`)}</p>
        <div class="actions sticky">
          <button type="button" class="btn stop" @click=${this._stopEnrich}>${e(`cancel`)}</button>
        </div>
      </div>
    `}_renderEnrichFallback(){let e=this.t;return w`
      <div class="stack">
        <p class="notice error" role="alert">${J(e,this._enrichFailure)}</p>
        <p>${e(`fallback_question_enrich`,{entity:this._entity(`fallback`)})}</p>
        <div class="actions sticky">
          <button
            type="button"
            class="btn start"
            data-autofocus
            @click=${()=>{let e=this._enrichFailure;this._goTo(`form`,`.enrich`),this._error=e}}
          >
            ${e(`back`)}
          </button>
          <button
            type="button"
            class="btn primary use-fallback"
            ?disabled=${!this.canWrite}
            @click=${()=>this._askEnrich(`fallback`)}
          >
            ${e(`fallback_confirm`)}
          </button>
        </div>
      </div>
    `}_suggestionText(e,t){let n=this.t;return t===null?n(`enrich_empty_value`):e===`wineType`?n(`type_${t}`):e===`window`?`${t.from}–${t.until}`:t}_renderHint(e){let t=this.t;return w`<p class="rule-of-thumb ${e.differs?`differs`:``}">
      ${t(`enrich_hint`,{style:e.style,from:e.from,until:e.until})}
      ${e.differs?t(`enrich_hint_differs`):E}
    </p>`}_renderEnrich(){let e=this.t,{rows:t,chosen:n,entity:r,reason:i,hint:a}=this._enrich,o={producer:e(`field_producer`),wineType:e(`field_type`),window:e(`field_window`),region:e(`field_region`),grape:e(`field_grape`)};return w`
      <div class="stack">
        <p class="secondary">${e(`enrich_source`,{entity:r})}</p>
        ${t.length?w`<ul class="suggestions">
              ${t.map(t=>w`<li>
                  <label class="suggestion ${t.field}">
                    <input
                      type="checkbox"
                      .checked=${n.has(t.field)}
                      @change=${e=>this._toggleSuggestion(t.field,e.target.checked)}
                    />
                    <span class="about">
                      <span class="label">${o[t.field]}</span>
                      <span>
                        ${e(`enrich_suggested`)}: ${this._suggestionText(t.field,t.suggested)}
                      </span>
                      <span class="secondary">
                        ${e(`enrich_current`)}: ${this._suggestionText(t.field,t.current)}
                      </span>
                      ${t.field===`window`&&i?w`<span class="secondary reason">${i}</span>`:E}
                    </span>
                  </label>
                  ${t.field===`window`&&a?this._renderHint(a):E}
                </li>`)}
            </ul>`:w`<p>${e(`enrich_nothing_new`)}</p>`}
        ${a&&!t.some(e=>e.field===`window`)?this._renderHint(a):E}
        <div class="actions sticky">
          <button
            type="button"
            class="btn"
            ?data-autofocus=${t.length===0}
            @click=${()=>{this._enrich=null,this._goTo(`form`,`.enrich`)}}
          >
            ${e(t.length?`cancel`:`back`)}
          </button>
          ${t.length?w`<button
                type="button"
                class="btn primary apply"
                ?disabled=${n.size===0}
                @click=${this._applyEnrich}
              >
                ${e(`enrich_apply`)}
              </button>`:E}
        </div>
      </div>
    `}render(){let e=this.t;if(this._gone||!this._base)return this.renderFrame(e(`edit_title`),w`<div class="stack">
          <p class="notice error" role="alert">${e(`wine_gone`)}</p>
          <div class="actions">
            <button type="button" class="btn" @click=${this.close}>${e(`close`)}</button>
          </div>
        </div>`);let[t,n]={form:()=>[e(`edit_title`),this._renderForm()],window:()=>[e(`window_title`),this._renderWindowQuestion()],duplicate:()=>[e(`duplicate_title`),this._renderDuplicate()],delete:()=>[e(`delete_title`),this._renderDeleteQuestion()],enriching:()=>[e(`enrich_title`),this._renderEnriching()],enrich_fallback:()=>[e(`fallback_title`),this._renderEnrichFallback()],enrich:()=>[e(`enrich_title`),this._renderEnrich()]}[this._step]();return w`${this.renderFrame(t,n)}${this._renderEntryDialog()}`}});var yr=[`all`,`priority`,`ready`,`catalog`],br=[`name`,`vintage`,`priority`],xr=`name`;function Sr(e,{query:t=``,wineType:n=``,location:r=``}={}){return Object.fromEntries(yr.map(i=>[i,ft(e,{query:t,scope:i,wineType:n,location:r}).length]))}function Cr(e,t){if(!t||e.length===0)return``;if(t===`\0none`)return t;let n=V(t);return e.find(e=>V(e)===n)??``}function wr(e){return ft(e,{scope:`priority`}).length}function Tr({hasData:e=!1,isAdmin:t=!1}={}){let n=[];return e&&n.push(`export`),e&&t&&n.push(`restore`),t&&n.push(`settings`),n}function Er({wineType:e=``,sort:t=xr,location:n=``}={}){return e!==``||t!==`name`||n!==``}var Dr={type:`wineType`,location:`location`,sort:`sort`};P(`wine-inventory-filter-sheet`,class extends Q{static properties={wineType:{type:String},location:{type:String},locations:{attribute:!1},sort:{type:String}};static styles=[Jt,Yt,B,o`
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

      .option .all {
        width: 32px;
        height: 32px;
        flex: none;
      }
    `];constructor(){super(),this.wineType=``,this.location=``,this.locations=[],this.sort=xr}_emit(e){let t={wineType:this.wineType,location:this.location,sort:this.sort,...e};this.wineType=t.wineType,this.location=t.location,this.sort=t.sort,this.dispatchEvent(new CustomEvent(`wi-filter`,{detail:t,bubbles:!0,composed:!0}))}_option(e,t,n,r,i){return w`<label class="option">
      <input
        type="radio"
        name=${e}
        .value=${t}
        .checked=${n}
        ?data-autofocus=${n&&e===`type`}
        @change=${()=>this._emit({[Dr[e]]:t})}
      />
      ${i}<span>${r}</span>
    </label>`}_renderLocations(){let e=this.t;return w`<fieldset>
      <legend>${e(`field_location`)}</legend>
      <div class="options">
        ${this._option(`location`,``,this.location===``,e(`location_all`))}
        ${this.locations.map(e=>this._option(`location`,e,this.location===e,e))}
        ${this._option(`location`,st,this.location===st,e(`location_none`))}
      </div>
    </fieldset>`}render(){let e=this.t;return this.renderFrame(e(`filter_sheet`),w`<div class="stack">
        <fieldset>
          <legend>${e(`type_filter`)}</legend>
          <div class="options">
            ${this._option(`type`,``,this.wineType===``,e(`type_all`),w`<span class="all" aria-hidden="true"></span>`)}
            ${et.map(t=>this._option(`type`,t,this.wineType===t,e(`type_${t}`),z(t,`small`)))}
          </div>
        </fieldset>
        ${this.locations.length?this._renderLocations():E}
        <fieldset>
          <legend>${e(`sort`)}</legend>
          <div class="options">
            ${br.map(t=>this._option(`sort`,t,this.sort===t,e(`sort_${t}`)))}
          </div>
        </fieldset>
        <div class="actions">
          <button
            type="button"
            class="btn start reset"
            ?disabled=${!Er({wineType:this.wineType,location:this.location,sort:this.sort})}
            @click=${()=>this._emit({wineType:``,location:``,sort:xr})}
          >
            ${e(`filter_reset`)}
          </button>
          <button type="button" class="btn primary done" @click=${()=>this.close()}>
            ${e(`filter_done`)}
          </button>
        </div>
      </div>`)}});var Or=o`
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
  .view-switch {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0;
    padding: 0;
    border: 1px solid var(--wi-divider);
    border-radius: 22px;
    background: var(--wi-card);
  }

  .view-switch .segment {
    min-height: 44px;
    padding: 0 12px;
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
      width: 20rem;
    }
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
`;function kr(e){return e?e.vintage?`${e.name} ${e.vintage}`:e.name:``}P(`wine-inventory-history-view`,class extends A{static properties={store:{attribute:!1},t:{attribute:!1},data:{attribute:!1},writable:{type:Boolean},connected:{type:Boolean},active:{type:Boolean},dark:{type:Boolean,reflect:!0},wine:{attribute:!1},_year:{state:!0},_reason:{state:!0},_query:{state:!0},_result:{state:!0},_loading:{state:!0},_loadingMore:{state:!0},_error:{state:!0},_exporting:{state:!0}};static styles=[Jt,Yt,B,Or,o`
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
      }

      :host([hidden]) {
        display: none;
      }

      :host([dark]) {
        --wi-reason-drunk: #d9485f;
        --wi-reason-gifted: #338ced;
        --wi-reason-other: #d28e05;
      }

      .year-row {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .year-row select {
        width: auto;
        min-width: 9rem;
        border-radius: 22px;
        padding-inline: 16px;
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
    `];constructor(){super(),this.active=!1,this.dark=!1,this.wine=null,this._year=void 0,this._reason=``,this._query=``,this._sentQuery=``,this._result=null,this._loading=!1,this._loadingMore=!1,this._error=null,this._exporting=!1,this._loadedFor=null,this._request=0,this._searchTimer=null,this._observer=null,this._observed=null,this._lastOpened=null,this._wineFor=void 0}disconnectedCallback(){clearTimeout(this._searchTimer),this._observer?.disconnect(),this._observer=null,this._observed=null,this._request+=1,super.disconnectedCallback()}get _zone(){return this.store?.timeZone}willUpdate(){let e=this.wine?.id??null;e!==this._wineFor&&(this._wineFor=e,e&&(this._year=null,this._reason=``,this._query=``,this._sentQuery=``,clearTimeout(this._searchTimer)),this._request+=1,this._loading=!1,this._loadedFor=null)}updated(){this._wantsLoad()&&this._reload({keep:this._result!==null&&this._loadedFor!==null}),this._observeMore()}_wantsLoad(){return!this.active||!this.connected||!this.store||!this.data||this._loading||this._error&&this._loadedFor===this.data.revision?!1:this._loadedFor!==this.data.revision}_filters(){return cr({year:this._year,reason:this._reason,wineId:this.wine?.id??``,query:this._sentQuery})}async _reload({keep:e=!1}={}){if(!this.store||!this.data)return;this._request+=1;let t=this._request;this._loadedFor=this.data.revision,this._loading=!0,this._error=null;let n=!1;this._year===void 0&&(this._year=er(this._zone),n=!0);try{let r=e?gr(this._result?.entries.length??0):[100],i=null;for(let e of r){let n=await this.store.history(this._filters(),{before:i?.next??void 0,limit:e});if(t!==this._request)return;if(i=i?{...n,entries:[...i.entries,...n.entries]}:n,!n.next)break}if(n&&!i.years.includes(this._year)){this._year=null,this._loading=!1,await this._reload();return}this._result=i}catch(e){if(t!==this._request)return;n&&(this._year=void 0),this._error=q(e)}finally{t===this._request&&(this._loading=!1)}}async _loadMore(){let e=this._result;if(!e?.next||this._loading||this._loadingMore||!this.connected)return;let t=this._request;this._loadingMore=!0;try{let n=await this.store.history(this._filters(),{before:e.next,limit:100});if(t!==this._request||this._result!==e)return;this._result={...n,entries:[...e.entries,...n.entries]}}catch(e){t===this._request&&(this._error=q(e));return}finally{this._loadingMore=!1}await this.updateComplete;let n=this.renderRoot.querySelector(`.more`);n&&n.getBoundingClientRect().top<window.innerHeight+400&&this._loadMore()}_observeMore(){let e=this.renderRoot.querySelector(`.more`);e!==this._observed&&(this._observer?.disconnect(),this._observed=e,e&&typeof IntersectionObserver==`function`&&(this._observer=new IntersectionObserver(e=>{e.some(e=>e.isIntersecting)&&this._loadMore()},{rootMargin:`0px 0px 400px 0px`}),this._observer.observe(e)))}_setYear(e){this._year=e===``?null:Number(e),this._reload()}_setReason(e){e!==this._reason&&(this._reason=e,this._reload())}_onSearch(e){this._query=e,clearTimeout(this._searchTimer),this._searchTimer=setTimeout(()=>{this._query.trim()!==this._sentQuery.trim()&&(this._sentQuery=this._query,this._reload())},300)}_clearWine(){this.dispatchEvent(new CustomEvent(`wi-history-wine`,{detail:null,bubbles:!0,composed:!0}))}_open(e){this._lastOpened=e.id,this.dispatchEvent(new CustomEvent(`wi-open`,{detail:{type:`reason`,wineId:e.wine_id,payload:{entry:e,revision:this._result?.revision,deletable:!0}},bubbles:!0,composed:!0}))}restoreFocus(){((this._lastOpened?this.renderRoot.querySelector(`.entry[data-id="${CSS.escape(this._lastOpened)}"]`):null)??this.renderRoot.querySelector(`select, input, button`))?.focus()}async _exportCsv(){if(!this._exporting){this._exporting=!0;try{let{filename:e,csv:t}=await this.store.historyCsv(this._filters(),this.t.lang);Dn(e,t,`text/csv;charset=utf-8`),this.store.showMessage({key:`toast_exported`,params:{filename:e}})}catch(e){this.store.showError(e)}finally{this._exporting=!1}}}_renderYear(e){let t=this.t,n=Number.isInteger(this._year)?String(this._year):``,r=[...e];return Number.isInteger(this._year)&&!r.includes(this._year)&&r.unshift(this._year),w`<div class="year-row">
      <label class="sr-only" for="history-year">${t(`history_year`)}</label>
      <select
        id="history-year"
        .value=${n}
        @change=${e=>this._setYear(e.target.value)}
      >
        <option value="" ?selected=${n===``}>${t(`history_all_years`)}</option>
        ${r.map(e=>w`<option value=${String(e)} ?selected=${n===String(e)}>
              ${e}
            </option>`)}
      </select>
    </div>`}_renderTiles(e){let t=this.t,n=e?.by_reason??{},r=e?.bottles??0,i=e?.unvalued??0,a=`–`;return r>0&&i>=r?a=t(`value_unknown`):r>0&&(a=t(`value_approx`,{amount:Ze(e.value_cents??0,t.lang)})),w`<section class="tiles" aria-label=${t(`history_tiles`)}>
      ${G.map(e=>w`<div class="tile" data-reason=${e}>
          <span class="term"><span class="swatch"></span>${t(`reason_${e}`)}</span>
          <span class="number">${n[e]?.bottles??0}</span>
        </div>`)}
      <div class="tile value">
        <span class="term">${t(`summary_value`)}</span>
        <span class="number">${a}</span>
        ${i>0?w`<span class="sub">${t(`value_unvalued`,{count:i})}</span>`:E}
      </div>
    </section>`}_barText(e,t){let n=this.t,r=G.filter(t=>e.by_reason[t]>0).map(t=>n(`consumption_summary_${t}`,{count:e.by_reason[t]})).join(`, `),i=n.count(`bottles`,e.total);return r?n(`history_chart_bar_detail`,{period:t,bottles:i,details:r}):n(`history_chart_bar`,{period:t,bottles:i})}_renderChart(e){if(!Array.isArray(e.months))return E;let t=this.t,n=I(t.lang),r=Number.isInteger(this._year)?this._year:null,i=hr({year:r,months:e.months,years:e.years});if(i.length===0)return E;let a=Math.max(1,...i.map(e=>e.total));return w`<section class="card chart" aria-labelledby="chart-title">
      <h2 id="chart-title">${r===null?t(`history_chart_years`):t(`history_chart_months`,{year:r})}</h2>
      <ul class="legend" aria-hidden="true">
        ${G.map(e=>w`<li data-reason=${e}><span class="swatch"></span>${t(`reason_${e}`)}</li>`)}
      </ul>
      <ul class="bars">
        ${i.map(e=>{let t=r===null?String(e.label):or(e.key,n),i=r===null?String(e.label):sr(e.label,n).replace(/\.$/,``),o=this._barText(e,t),s=100,c=G.map(t=>{let n=e.by_reason[t]/a*100;return n<=0?E:(s-=n,Se`<rect class=${t} x="1" width="8" y=${s} height=${n}></rect>`)});return w`<li class="bar" role="img" aria-label=${o} title=${o}>
            <span class="bar-value" aria-hidden="true">${e.total>0?e.total:` `}</span>
            <svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true">
              ${c}
            </svg>
            <span class="bar-label" aria-hidden="true">${i}</span>
          </li>`})}
      </ul>
    </section>`}_renderSearch(){let e=this.t;return w`<div class="search-row">
      <div class="search-field">
        ${R(L.search)}
        <input
          type="search"
          class="search"
          aria-label=${e(`search`)}
          placeholder=${e(`history_search_placeholder`)}
          autocomplete="off"
          enterkeyhint="search"
          .value=${this._query}
          @input=${e=>this._onSearch(e.target.value)}
        />
      </div>
    </div>`}_renderChips(e){let t=this.t,n=e?.by_reason??{},r=e=>n[e]?.bottles??0,i=G.reduce((e,t)=>e+r(t),0),a=(e,t,n)=>w`<button
        type="button"
        class="chip"
        data-reason=${e||E}
        aria-pressed=${this._reason===e?`true`:`false`}
        @click=${()=>this._setReason(e)}
      >
        ${e?w`<span class="swatch"></span>`:E}<span>${t}</span
        ><span class="chip-count">${n}</span>
      </button>`;return w`<div class="chips" role="group" aria-label=${t(`history_reasons`)}>
      ${this.wine?w`<button
            type="button"
            class="chip wine-chip"
            aria-pressed="true"
            aria-label=${t(`history_wine_remove`,{wine:this.wine.label})}
            title=${t(`history_wine_remove`,{wine:this.wine.label})}
            @click=${this._clearWine}
          >
            <span class="label">${this.wine.label}</span>${R(L.close)}
          </button>`:E}
      ${a(``,t(`filter_all`),i)}
      ${G.map(e=>a(e,t(`reason_${e}`),r(e)))}
    </div>`}_renderTools(){let e=this.t;return w`<div class="tools">
      <button
        type="button"
        class="btn text export-csv"
        ?disabled=${!this.connected||this._exporting}
        @click=${this._exportCsv}
      >
        ${R(L.download)}<span>${e(`history_export_csv`)}</span>
      </button>
    </div>`}_renderEntry(e){let t=this.t,n=I(t.lang),r=e.wine??{},i=kr(r)||`–`,a=t(`history_count`,{count:e.count}),o=t(`reason_${e.reason}`),s=ur(e.rating)?e.rating:null,c=ar(e.at,n,this._zone),l=[c,i,`${a} ${o}`,s?t(`history_rating`,{rating:s}):``,e.note??``,r.archived?t(`history_archived`):``].filter(Boolean).join(`, `);return w`<li>
      <button
        type="button"
        class="entry"
        data-id=${e.id}
        aria-label=${t(`history_entry_open`,{entry:l})}
        ?disabled=${!this.writable}
        @click=${()=>this._open(e)}
      >
        <span class="day">${c}</span>
        ${z(r.wine_type,`small`)}
        <span class="text">
          <span class="name">${i}</span>
          <span class="line">
            <span>${a} ${o}</span>
            ${s?w`<span class="stars">${dr(s)}</span>`:E}
            ${r.archived?w`<span class="archived">${t(`history_archived`)}</span>`:E}
          </span>
          ${e.note?w`<span class="note">${e.note}</span>`:E}
        </span>
      </button>
    </li>`}_renderTimeline(e){let t=this.t,n=I(t.lang);return e.entries.length===0?w`<p class="empty secondary">${t(`history_no_matches`)}</p>`:w`
      ${Je(fr(e.entries,e.months,this._zone),e=>e.month,e=>w`<section class="month">
          <h3 class="month-head">
            ${t(`history_month`,{month:or(e.month,n),bottles:t.count(`bottles`,e.bottles)})}
          </h3>
          <ul class="card entries">
            ${Je(e.entries,e=>e.id,e=>this._renderEntry(e))}
          </ul>
        </section>`)}
      ${e.next?w`<button
            type="button"
            class="btn more"
            ?disabled=${this._loadingMore||!this.connected}
            @click=${this._loadMore}
          >
            ${t(this._loadingMore?`history_loading_more`:`history_more`)}
          </button>`:E}
    `}_renderError(){let e=this.t;return this._error?w`<div class="notice error banner" role="alert">
      <span>${e(`history_load_failed`)} ${J(e,this._error)}</span>
      <button
        type="button"
        class="btn"
        ?disabled=${!this.connected}
        @click=${()=>this._reload({keep:this._result!==null})}
      >
        ${e(`retry`)}
      </button>
    </div>`:E}render(){let e=this.t;if(!e)return E;let t=this._result;if(!t)return this._error?this._renderError():w`<p class="empty secondary">${e(`history_loading`)}</p>`;let n=this._filters();return t.years.length===0&&!this.wine?w`${this._renderError()}
        <div class="invite history-empty">
          ${z(`red`)}
          <p class="invite-title">${e(`history_empty`)}</p>
        </div>`:w`
      ${this._renderError()} ${this._renderYear(t.years)} ${this._renderTiles(t.totals)}
      ${this._renderChart(t)} ${this._renderSearch()} ${this._renderChips(t.totals)}
      ${lr(n)||t.entries.length>0?this._renderTools():E}
      <div aria-busy=${this._loading?`true`:`false`}>${this._renderTimeline(t)}</div>
    `}});var Ar=1e3;function jr(e){return{name:``,producer:null,vintage:null,vintage_kind:`unknown`,wine_type:`unknown`,bottle_size_ml:750,value_cents:null,drink_from:null,drink_until:null,maturity_source:`unknown`,region:null,grape:null,note:null,location:null,...e}}var Mr={name:`name`,producer:`producer`,vintage:`vintage`,non_vintage:`vintageKind`,vintage_kind:`vintageKind`,wine_type:`wineType`,bottle_size_ml:`size`,quantity:`quantity`,price_per_bottle:`value`,value_cents:`value`,region:`region`,grape:`grape`,drink_from:`drinkFrom`,drink_until:`drinkUntil`};function Nr(e){let t=new Set;for(let n of Array.isArray(e)?e:[]){let e=Mr[n];e&&t.add(e)}return t}function Pr(e,t,n,r){let i=jr(e.wine),a=Number.isInteger(e.quantity)?e.quantity:1,o=n.find(t=>t.id===e.match_wine_id)??null;return{key:t,base:i,form:{...gt(),..._t(i,r),quantity:String(a)},dropped:Nr(e.dropped),mode:o?`add`:`new`,targetId:o?.id??null,overwrite:!1}}function Fr(e){return xt(e.form,{withQuantity:!0,baseWine:e.base})}function Ir(e,t,n=8){let{fields:r}=Fr(e),i=[],a=e=>{e&&!i.includes(e)&&i.push(e)};if(a(t.find(t=>t.id===e.targetId)),r.bottle_size_ml!==null)for(let e of W(t,r))a(e);let o=ot(t,{name:e.form.name,producer:e.form.producer,vintage:r.vintage},n);for(let e of o)a(e);return i.slice(0,n)}function Lr(e,t){let n={};t.wine_type!==`unknown`&&t.wine_type!==e.wine_type&&(n.wine_type=t.wine_type),t.value_cents!==null&&t.value_cents!==e.value_cents&&(n.value_cents=t.value_cents),t.drink_from!==null&&(t.drink_from!==e.drink_from||t.drink_until!==e.drink_until)&&(n.drink_from=t.drink_from,n.drink_until=t.drink_until,n.maturity_source=t.maturity_source);for(let r of[`region`,`grape`])t[r]!==null&&t[r]!==e[r]&&(n[r]=t[r]);return n}function Rr(e,t){let n=[];return{entries:e.map(e=>{if(e.mode!==`new`)return e;let{fields:r,errors:i}=Fr(e);if(i.name||i.vintage||i.customSize)return e;let[a]=W(t,r);return a?(n.push(e.key),{...e,mode:`add`,targetId:a.id,overwrite:!1}):e}),changed:n}}function zr(e,t){let n=[],r=[],i=new Map,a=new Map,o=new Map,s=(e,t,n=null)=>{(Object.keys(t).length||n)&&i.set(e,{fields:t,entry:n})};return e.forEach((e,i)=>{let{fields:c,quantity:l,errors:u}=Fr(e);if(e.mode===`add`){let i=t.find(t=>t.id===e.targetId),a=u.quantity?{quantity:u.quantity}:{};if(!i){s(e.key,a,{key:`import_target_missing`});return}let d=(o.get(i.id)??i.quantity)+(l??0);if(o.set(i.id,d),e.overwrite&&Object.keys(u).length){s(e.key,u);return}if(u.quantity){s(e.key,a);return}if(d>Ar){s(e.key,{},{key:`import_too_many`,params:{maximum:Ar}});return}let f=e.overwrite?Lr(i,c):{};n.push({wine_id:i.id,add:l,...Object.keys(f).length?{fields:f}:{}}),r.push(e.key);return}if(Object.keys(u).length){s(e.key,u);return}if(W(t,c).length){s(e.key,{},{key:`import_exists`});return}let d=U(c);a.has(d)?s(e.key,{},{key:`import_twice`,params:{item:a.get(d)}}):(a.set(d,i+1),n.push({wine:{...c,quantity:l}}),r.push(e.key))}),n.length>100&&i.size===0&&i.set(null,{fields:{},entry:{key:`import_too_large`,params:{maximum:100}}}),{items:n,keys:r,problems:i}}function Br(e){return e.reduce((e,t)=>e+(t.add??t.wine?.quantity??0),0)}var Vr=[`region`,`grape`];P(`wine-inventory-import-dialog`,class extends Q{static properties={result:{attribute:!1},_entries:{state:!0},_problems:{state:!0}};static styles=[...Q.styles,o`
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
    `];constructor(){super(),this.result=null,this._entries=null,this._problems=new Map}willUpdate(){this._entries===null&&this.result&&this.data&&(this._entries=this.result.items.map((e,t)=>Pr(e,t,this.data.wines,this.t.lang)))}_update(e,t){this._entries=this._entries.map(n=>n.key===e?{...n,...t(n)}:n)}_clearProblem(e,t=null){let n=this._problems.get(e);if(!n)return;let r=new Map(this._problems);if(t){let{[t]:i,...a}=n.fields;r.set(e,{...n,fields:a})}else r.delete(e);r.delete(null),this._problems=r}_set(e,t,n){this._update(e,e=>{let r=new Set(e.dropped);return r.delete(t),t===`vintage`&&r.delete(`vintageKind`),{form:yt(e.form,t,n),dropped:r}}),this._clearProblem(e,t)}_setMode(e,t,n){this._update(e,e=>({mode:t,turned:!1,targetId:t===`add`?e.targetId??n[0]?.id??null:e.targetId})),this._clearProblem(e)}_remove(e){this._entries=this._entries.filter(t=>t.key!==e),this._clearProblem(e),this.focusLater(`.import`)}_position(e){return this._entries.findIndex(t=>t.key===e)+1}_resolve(e){let{entries:t,changed:n}=Rr(this._entries,e);return n.length!==0&&(this._entries=t.map(e=>n.includes(e.key)?{...e,turned:!0}:e),this._notice=this.t(`import_turned`,{items:n.map(e=>this._position(e)).join(`, `)}),this.focusLater(`li[data-key="${n[0]}"] input[value="add"]`),!0)}async _import(){if(!this.canWrite||!this._entries?.length||(this._error=null,this._notice=``,this._resolve(this.data.wines)))return;let{items:e,keys:t,problems:n}=zr(this._entries,this.data.wines);this._problems=n,n.size?this.focusLater(`.item.invalid [aria-invalid='true'], .item.invalid input[type='radio']`):await this.send(()=>this.store.importItems(e,Br(e)),e=>{if(e.code===`duplicate`&&this._resolve(this.store.data.wines))return!0;let n=e.placeholders?.item;return Number.isInteger(n)&&t[n-1]!==void 0&&(e.placeholders={...e.placeholders,item:this._position(t[n-1])}),!1})?this.close():this._error&&this._reveal(`[role='alert'] .error`)}async _reveal(e){await this.updateComplete,this.renderRoot.querySelector(e)?.scrollIntoView({block:`nearest`})}_label(e,t,n){return w`<label for=${`e${e.key}-${t}`}
      >${n}${e.dropped.has(t)?w`<span class="badge">${this.t(`not_recognized`)}</span>`:E}</label
    >`}_fieldError(e,t){let n=this._problems.get(e.key)?.fields?.[t];return n?w`<span class="field-error" id="e${e.key}-${t}-error">${this.t(n)}</span>`:E}_input(e,t,n,{inputmode:r=`text`}={}){let i=`e${e.key}-${t}`,a=!!this._problems.get(e.key)?.fields?.[t];return w`
      <div class="field ${e.dropped.has(t)?`unrecognized`:``}">
        ${this._label(e,t,n)}
        <input
          id=${i}
          type="text"
          inputmode=${r}
          autocomplete="off"
          aria-invalid=${a?`true`:`false`}
          aria-describedby=${a?`${i}-error`:E}
          .value=${Z(e.form[t])}
          @input=${n=>this._set(e.key,t,n.target.value)}
        />
        ${this._fieldError(e,t)}
      </div>
    `}_select(e,t,n,r){return w`
      <div class="field ${e.dropped.has(t)?`unrecognized`:``}">
        ${this._label(e,t,n)}
        <select
          id="e${e.key}-${t}"
          @change=${n=>this._set(e.key,t,n.target.value)}
        >
          ${r.map(([n,r])=>w`<option value=${n} .selected=${Z(e.form[t]===n)}>
                ${r}
              </option>`)}
        </select>
        ${this._fieldError(e,t)}
      </div>
    `}_renderFields(e){let t=this.t,n=this._problems.get(e.key)?.fields??{},r=Vr.some(t=>e.dropped.has(t)||n[t]);return w`
      ${this._input(e,`name`,t(`field_name`))}
      ${this._input(e,`producer`,t(`field_producer`))}
      <div class="columns">
        ${this._input(e,`vintage`,t(`field_vintage`),{inputmode:`numeric`})}
        ${this._select(e,`vintageKind`,t(`field_vintage_kind`),[[`known`,t(`vintage_kind_known`)],[`non_vintage`,t(`vintage_kind_non_vintage`)],[`unknown`,t(`vintage_kind_unknown`)]])}
      </div>
      <div class="columns">
        ${this._input(e,`quantity`,t(`field_quantity`),{inputmode:`numeric`})}
        ${this._select(e,`wineType`,t(`field_type`),et.map(e=>[e,t(`type_${e}`)]))}
      </div>
      <div class="columns">
        ${this._select(e,`size`,t(`field_size`),[...tt.map(e=>[String(e),Qe(e,t.lang)]),[nt,t(`size_custom`)]])}
        ${e.form.size===`custom`?this._input(e,`customSize`,t(`field_custom_size`),{inputmode:`numeric`}):this._input(e,`value`,t(`field_value`),{inputmode:`decimal`})}
      </div>
      ${e.form.size===`custom`?this._input(e,`value`,t(`field_value`),{inputmode:`decimal`}):E}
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
    `}_candidateText(e){return`${e.name} · ${X(this.t,e)} · ${this.t(`similar_stock`,{count:e.quantity})}`}_renderChoice(e,t){let n=this.t,r=`mode-${e.key}`,i=t.find(t=>t.id===e.targetId),a=e.mode===`add`,o=F(e.form.quantity,1,1e3),s=this._problems.get(e.key)?.entry;return w`
      <fieldset class="choice">
        <legend>${n(`import_choice`)}</legend>
        ${e.turned?w`<p class="notice turned">${n(`import_turned_here`)}</p>`:E}
        <label class="radio">
          <input
            type="radio"
            name=${r}
            value="add"
            .checked=${Z(a)}
            ?disabled=${t.length===0}
            @change=${()=>this._setMode(e.key,`add`,t)}
          />
          ${n(t.length?`import_add`:`import_add_none`)}
        </label>
        ${a?w`
              <div class="field">
                <label for="e${e.key}-target">${n(`import_target`)}</label>
                <select
                  id="e${e.key}-target"
                  @change=${t=>{this._update(e.key,()=>({targetId:t.target.value,turned:!1})),this._clearProblem(e.key)}}
                >
                  ${t.map(t=>w`<option value=${t.id} .selected=${Z(t.id===e.targetId)}>
                        ${this._candidateText(t)}
                      </option>`)}
                </select>
              </div>
              ${i?w`<div class="target">
                    ${this.renderWineLine(i,{extra:w`<span class="stock">
                        ${n(`import_stock_change`,{from:i.quantity,to:o===null?`?`:i.quantity+o})}
                      </span>`})}
                  </div>`:E}
              <label class="toggle">
                <input
                  type="checkbox"
                  role="switch"
                  .checked=${Z(e.overwrite)}
                  @change=${t=>{this._update(e.key,()=>({overwrite:t.target.checked})),this._clearProblem(e.key)}}
                />
                ${n(`import_overwrite`)}
              </label>
              <span class="hint">
                ${n(e.overwrite?`import_overwrite_on`:`import_overwrite_off`)}
              </span>
            `:E}
        <label class="radio">
          <input
            type="radio"
            name=${r}
            value="new"
            .checked=${Z(!a)}
            @change=${()=>this._setMode(e.key,`new`,t)}
          />
          ${n(`import_new`)}
        </label>
        ${s?w`<p class="notice error" role="alert">${n(s.key,s.params)}</p>`:E}
      </fieldset>
    `}_renderEntry(e,t){let n=this.t,r=Ir(e,this.data.wines),i=this._problems.has(e.key),a=t+1;return w`
      <li class="item ${i?`invalid`:``}" data-key=${e.key}>
        <div class="item-head">
          ${z(e.form.wineType,`small`)}
          <div class="about">
            <h3>${n(`import_item`,{item:a})}</h3>
            ${e.form.name.trim()?w`<span class="meta">${e.form.name}</span>`:E}
          </div>
          <button
            type="button"
            class="btn text icon-only remove"
            aria-label=${n(`import_remove`,{item:a})}
            title=${n(`import_remove`,{item:a})}
            ?disabled=${this._busy}
            @click=${()=>this._remove(e.key)}
          >
            ${R(L.close)}
          </button>
        </div>
        ${this._renderFields(e)} ${this._renderChoice(e,r)}
      </li>
    `}render(){let e=this.t,t=this._entries??[],n=this._problems.get(null)?.entry,r=t.length;return this.renderFrame(e(`import_title`),w`
        <div class="stack">
          <p class="secondary">
            ${this.result?.entity?e(`import_source`,{entity:this.result.entity}):E}
            ${e(`import_intro`)}
          </p>
          ${this.result?.skipped>0?w`<p class="notice skipped">
                ${e.count(`import_skipped`,this.result.skipped)}
              </p>`:E}
          ${r?w`<ol class="items">
                ${Je(t,e=>e.key,(e,t)=>this._renderEntry(e,t))}
              </ol>`:w`<p class="empty">${e(`import_empty`)}</p>`}
          ${n?w`<p class="notice error">${e(n.key,n.params)}</p>`:E}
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
      `)}}),P(`wine-inventory-pair-dialog`,class extends Q{static properties={settings:{attribute:!1},hass:{attribute:!1},_dish:{state:!0},_step:{state:!0},_attempt:{state:!0},_failure:{state:!0},_answer:{state:!0}};static styles=[...Q.styles,o`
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
    `];constructor(){super(),this._dish=``,this._step=`input`,this._attempt=`primary`,this._failure=null,this._answer=null,this._request=0}disconnectedCallback(){this._request+=1,super.disconnectedCallback()}_entity(e){let t=this.settings,n=e===`fallback`?t?.ai_fallback_entity:t?.ai_entity;return n?$(this.hass,n):``}_goTo(e,t=`[data-autofocus]`){this._step=e,this.focusLater(t)}async _suggest(e){if(!this.writable||!Wn(this._dish))return;this._request+=1;let t=this._request,n=Gn(this._dish,e);this._attempt=e,this._error=null,this._notice=``,this._failure=null,this._goTo(`asking`,`.stop`);let r;try{r=await this.store.pair({...n,language:this.t.lang})}catch(n){if(t!==this._request||!this.isConnected)return;let r=q(n);if(un(this.settings,{kind:`text`,attempt:e,error:r})){this._failure=r,this._goTo(`fallback`);return}this._goTo(`input`),this._error=r;return}t===this._request&&this.isConnected&&(this._answer={entity:$(this.hass,r?.entity_id??``),dish:n.dish,suggestions:Array.isArray(r?.suggestions)?r.suggestions:[]},this._goTo(`result`,`.pairing, [data-autofocus]`))}_stop(){this._request+=1,this._goTo(`input`)}_openWine(e){this.dispatchEvent(new CustomEvent(`wi-open`,{bubbles:!0,composed:!0,detail:{type:`edit`,wineId:e}}))}_renderInput(){let e=this.t,t=nn(this._dish.trim())>500;return w`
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
            aria-describedby=${t?`dish-error`:E}
            .value=${this._dish}
            @input=${e=>this._dish=e.target.value}
          />
          ${t?w`<span class="field-error" id="dish-error">
                ${e(`pair_over_limit`,{max:500})}
              </span>`:E}
        </div>
        <p class="secondary">${e(`pair_send_note`,{entity:this._entity(`primary`)})}</p>
        ${this.renderStatus()}
        <div class="actions sticky">
          <button type="button" class="btn" @click=${this.close}>${e(`cancel`)}</button>
          <button
            type="submit"
            class="btn primary suggest"
            ?disabled=${!this.writable||!Wn(this._dish)}
          >
            ${R(L.sparkles)} ${e(`pair_suggest`)}
          </button>
        </div>
      </form>
    `}_renderAsking(){let e=this.t;return w`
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
    `}_renderFallback(){let e=this.t;return w`
      <div class="stack">
        <p class="notice error" role="alert">${J(e,this._failure)}</p>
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
    `}_windowText(e){let t=this.t;if(e.drink_from===null)return E;let n=[`${e.drink_from}–${e.drink_until}`];return e.maturity_source!==`unknown`&&n.push(t(`source_${e.maturity_source}`)),w`<span class="meta window">${n.join(` · `)}</span>`}_renderResult(){let e=this.t,{entity:t,dish:n,suggestions:r}=this._answer,i=Kn(r,this.data?.wines);return w`
      <div class="stack">
        <p class="secondary dish">${e(`pair_result_intro`,{entity:t,dish:n})}</p>
        ${i.length?w`<ul class="pairings">
                ${i.map(({wine:t,reason:n})=>w`<li>
                    <button
                      type="button"
                      class="pairing"
                      data-id=${t.id}
                      @click=${()=>this._openWine(t.id)}
                    >
                      ${this.renderWineLine(t,{meta:`${X(e,t)} · ${e.count(`bottles`,t.quantity)}`,extra:this._windowText(t)})}
                      ${n?w`<span class="reason">${n}</span>`:E}
                    </button>
                  </li>`)}
              </ul>
              <p class="hint">${e(`pair_open_hint`)}</p>`:w`<p class="none">${e(`pair_none`)}</p>`}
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
    `}render(){let e=this.t,t={input:()=>this._renderInput(),asking:()=>this._renderAsking(),fallback:()=>this._renderFallback(),result:()=>this._renderResult()}[this._step]();return this.renderFrame(e(this._step===`fallback`?`fallback_title`:`pair_title`),t)}}),P(`wine-inventory-quantity-dialog`,class extends Q{static properties={wineId:{attribute:!1},_count:{state:!0},_target:{state:!0},_countError:{state:!0},_targetError:{state:!0},_reason:{state:!0},_note:{state:!0},_noteError:{state:!0}};static styles=[...Q.styles,_r,o`
      form.multi,
      form.set {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
    `];constructor(){super(),this._count=`1`,this._target=``,this._countError=``,this._targetError=``,this._reason=Tt,this._note=``,this._noteError=``,this._revision=null}willUpdate(){this._revision===null&&this.data&&(this._revision=this.data.revision)}get _wine(){return this.data?.wines.find(e=>e.id===this.wineId)}async _book(e){let t=this._wine;if(!this.canWrite||!t)return;let n=F(this._count,1,1e3),r=``;if(n===null?r=`error_quantity_multi`:e<0&&n>t.quantity?r=`error_quantity_remove`:e>0&&t.quantity+n>1e3&&(r=`error_quantity_max`),this._countError=r,r){this.focusLater(`#count`);return}let i;if(e<0){let{note:e,error:t}=Dt(this._note);if(this._noteError=t??``,t){this.focusLater(`#count-reason-note`);return}i={reason:this._reason,note:e}}await this.send(()=>this.store.adjust(t.id,e*n,Y(t),i))&&this.close()}async _setQuantity(e){e.preventDefault();let t=this._wine;if(!this.canWrite||!t)return;let n=F(this._target,0,1e3);this._targetError=n===null?`error_quantity_set`:``,n===null?this.focusLater(`#target`):await this.send(()=>this.store.setQuantity(this._revision,t.id,n,Y(t)),e=>e.code===`conflict`&&(this._revision=this.store.data.revision,this._notice=this.t(`conflict_notice`),!0))&&this.close()}_renderCount(e,t,n,r,i,a=``){return w`
      <div class="field">
        <label for=${e}>${t}</label>
        <input
          id=${e}
          type="text"
          inputmode="numeric"
          autocomplete="off"
          placeholder=${a}
          aria-invalid=${r?`true`:`false`}
          aria-describedby=${r?`${e}-error`:E}
          .value=${n}
          @input=${e=>i(e.target.value)}
        />
        ${r?w`<span class="field-error" id="${e}-error">${this.t(r)}</span>`:E}
      </div>
    `}render(){let e=this.t,t=this._wine;return t?this.renderFrame(e(`quantity_title`),w`
        <div class="stack">
          ${this.renderWineLine(t,{extra:w`<span class="stock"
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
            ${vr(this,{id:`count-reason`,legend:e(`reason_when_removing`),reason:this._reason,note:this._note,noteError:this._noteError,disabled:this._busy,onReason:e=>{this._reason=e},onNote:e=>{this._note=e,this._noteError=``}})}
            <div class="columns">
              <!-- First in order, so that Enter adds; shown on the right. -->
              <button
                type="submit"
                class="btn primary add-bottles"
                style="order: 2"
                ?disabled=${!this.canWrite}
              >
                ${R(L.plus)} ${e(`multi_add`)}
              </button>
              <button
                type="button"
                class="btn remove-bottles"
                style="order: 1"
                ?disabled=${!this.canWrite||t.quantity===0}
                @click=${()=>this._book(-1)}
              >
                ${R(L.minus)} ${e(`multi_remove`)}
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
      `):this.renderFrame(e(`quantity_title`),w`<p class="notice error" role="alert">${e(`wine_gone`)}</p>`)}});var Hr={en:{title:`Wine cellar`,open_menu:`Open sidebar`,add:`Add`,more_menu:`More actions`,restore_menu:`Restore from backup …`,settings_menu:`Integration settings`,capture_text:`From text`,capture_photo:`Photo`,summary_bottles:`Bottles`,summary_priority:`Priority`,summary_value:`Value`,summary_priority_wines_one:`in 1 wine`,summary_priority_wines_other:`in {count} wines`,value_approx:`approx. {amount}`,value_unvalued:`({count} without value)`,value_unknown:`unknown`,search:`Search`,search_placeholder:`Name, producer or vintage`,filter_label:`Filter`,filter_all:`All`,filter_priority:`Priority`,filter_ready:`Ready`,filter_catalog:`Catalog with zero stock`,type_filter:`Wine type`,type_all:`All wine types`,location_all:`All places`,location_none:`Without place`,sort:`Sort by`,sort_name:`Name`,sort_vintage:`Vintage`,sort_priority:`Priority`,no_vintage:`no vintage`,quantity_decrease:`Remove one bottle: {wine}`,quantity_increase:`Add one bottle: {wine}`,quantity_open:`Stock {count}, add, remove or correct: {wine}`,status_unknown:`Unknown`,status_too_early:`Keep`,status_too_early_next:`Keep – from next year`,status_past_window:`Past drinking window`,status_due_soon:`Drink soon`,status_ready:`Ready`,source_manual:`manual`,source_source_text:`from text`,source_ai_estimate:`AI estimate`,type_unknown:`Unknown`,type_red:`Red`,type_white:`White`,type_rose:`Rosé`,type_sparkling:`Sparkling`,type_dessert:`Dessert`,type_fortified:`Fortified`,type_orange:`Orange`,type_other:`Other`,loading:`Loading inventory …`,load_failed:`The inventory could not be loaded.`,outdated:`What you see may be out of date.`,retry:`Retry`,connection_lost:`No connection. Changes are disabled until the connection is back.`,reloading:`Connected again, reloading the inventory …`,empty:`No wines yet.`,empty_stock:`No wine in stock. All entries are in the catalog.`,no_matches:`No matches.`,result_count_one:`1 entry`,result_count_other:`{count} entries`,bottles_one:`1 bottle`,bottles_other:`{count} bottles`,toast_added_one:`Added 1 bottle: {wine}. Stock {stock}.`,toast_added_other:`Added {count} bottles: {wine}. Stock {stock}.`,toast_removed_one:`Removed 1 bottle: {wine} ({reason}). Stock {stock}.`,toast_removed_other:`Removed {count} bottles: {wine} ({reason}). Stock {stock}.`,toast_set:`Stock set: {wine}. Stock {stock}.`,toast_undone:`Undone: {wine}. Stock {stock}.`,toast_created:`Added new wine: {wine} ({bottles}).`,toast_saved:`Saved: {wine}.`,toast_deleted:`Deleted: {wine}.`,toast_archived:`Removed from the catalog: {wine}. The history is kept.`,toast_exported:`Export created: {filename}`,toast_restored:`Inventory restored.`,toast_imported_one:`Imported 1 wine ({bottles}).`,toast_imported_other:`Imported {count} wines ({bottles}).`,toast_import_undone:`Import undone.`,toast_error:`{wine}: {message}`,undo:`Undo`,dismiss:`Dismiss message`,close:`Close`,cancel:`Cancel`,back:`Back`,save:`Save`,field_name:`Name`,field_producer:`Producer`,field_vintage:`Vintage`,field_quantity:`Quantity`,field_size:`Bottle size`,field_custom_size:`Size in ml`,field_vintage_kind:`Vintage kind`,vintage_kind_known:`with vintage`,vintage_kind_non_vintage:`non-vintage (NV)`,vintage_kind_unknown:`unknown`,size_custom:`other size`,field_type:`Wine type`,field_value:`Value per bottle in €`,field_window:`Drinking window`,field_drink_from:`from (year)`,field_drink_until:`until (year)`,window_origin:`Origin: {source}`,window_origin_changed:`Changed years count as manual.`,field_region:`Region`,field_grape:`Grape or blend`,field_location:`Storage place`,field_note:`Note`,more_fields:`More details`,size_line:`Bottle size: {size}`,change:`Change`,hint_future_vintage:`Note: the vintage is later than next year.`,add_title:`Add wine`,add_submit:`Add wine`,similar_title:`Similar wines in your inventory`,similar_stock:`Stock {count}`,take_over:`Add +{count}`,take_over_label:`Add {count} to {wine}`,duplicate_title:`Wine already exists`,duplicate_create_text:`Name, producer, vintage and bottle size match an existing wine. Adding to it leaves its details unchanged.`,duplicate_save_text:`After this change, name, producer, vintage and bottle size match another wine. Nothing is merged automatically.`,duplicate_unlisted:`The server reports an existing wine with the same details.`,duplicate_create_anyway:`Add as a separate variant`,duplicate_save_anyway:`Save as a separate variant`,duplicate_open_existing:`Add bottles to the existing wine`,duplicate_open_hint:`Switching to the existing wine discards what you entered here.`,edit_title:`Edit wine`,stock_line:`Stock: {bottles}`,conflict_notice:`The inventory changed in the meantime. It has been reloaded and your input is kept. Please check and confirm again.`,wine_gone:`This wine no longer exists.`,new_vintage:`Add as new vintage`,delete:`Delete wine`,delete_only_zero:`A wine can only be deleted when its stock is 0.`,delete_title:`Delete wine?`,delete_text:`{wine} will be permanently removed from the catalog. This cannot be undone.`,delete_confirm:`Delete permanently`,window_title:`What about the drinking window?`,window_text:`The wine's identity or type has changed. Current drinking window: {from}–{until}.`,window_keep:`Keep window`,window_change:`Change window`,window_remove:`Remove window`,quantity_title:`Change stock`,multi_title:`Add or remove bottles`,multi_count:`Number of bottles`,multi_add:`Add`,multi_remove:`Remove`,set_title:`Correct stock`,set_label:`New stock`,set_submit:`Set quantity`,export_button:`Download export`,restore_title:`Restore from backup`,restore_text:`Replaces the whole inventory with the contents of an export file.`,restore_file:`Choose export file`,restore_confirm_title:`Replace inventory?`,restore_confirm_text:`File “{file}”: {fileWines} entries, {fileBottles} bottles. Now: {wines} entries, {bottles} bottles. The current inventory is replaced completely; the server keeps a backup of it first.`,restore_confirm:`Replace inventory`,restore_bad_file:`This file is not an export of Wine Inventory.`,restore_too_large:`The file is too large (at most {max} MiB).`,text_title:`Add from text`,text_intro:`Paste an order confirmation, invoice or web page. The AI suggests the wines in it; nothing is saved before you confirm.`,text_privacy:`Before sending, remove your address, customer number and other personal details from the text.`,text_label:`Purchase text`,text_counter:`{count} / {max} characters`,text_over_limit:`The text is too long. Please shorten it.`,text_send_note:`Nothing is sent until you press Analyze. Then the text goes to {entity}.`,photo_title:`Add from photo`,photo_intro:`Take or choose a photo of the label. The back label often names grape and drinking window.`,photo_front:`Front label (required)`,photo_back:`Back label (optional)`,photo_take:`Take photo`,photo_choose:`Choose image`,photo_turn_left:`Turn left`,photo_turn_right:`Turn right`,photo_remove:`Remove`,photo_preparing:`Preparing photo …`,photo_unreadable:`This image could not be read. Please use a JPEG, PNG or WebP photo.`,photo_too_large:`This photo is too large even after scaling down.`,photo_send_note:`Nothing is sent until you press Analyze. Then the photos go to {entity} for this analysis only; they are not stored.`,analyze:`Analyze`,analyzing:`Analyzing with {entity} … This can take up to a minute.`,analyzing_close:`You can cancel or close this dialog; the result is then discarded.`,analyze_nothing_text:`No wine was recognized in the text.`,analyze_nothing_photo:`No wine was recognized on the photos.`,fallback_title:`AI not available`,fallback_question_text:`Try again with the fallback {entity}? The text is then sent to it.`,fallback_question_photo:`Try again with the fallback {entity}? The photos are then sent to it.`,fallback_confirm:`Use fallback`,ai_manual_hint:`You can still add the wine by hand.`,ai_manual_button:`Add by hand`,ai_asking:`Asking {entity} … This can take up to a minute.`,ai_asking_cancel:`You can cancel; the answer is then discarded.`,fallback_question_enrich:`Try again with the fallback {entity}? The wine's details are then sent to it.`,fallback_question_pair:`Try again with the fallback {entity}? The dish and the wines in stock are then sent to it.`,enrich_button:`Complete with AI`,enrich_title:`Complete with AI`,enrich_send_note:`Name, producer, vintage, type, size, region and grape go to {entity}. It answers from its own knowledge; the data can be wrong.`,enrich_source:`Suggested by {entity}. The data can be wrong; take over only what fits.`,enrich_current:`Now`,enrich_suggested:`Suggested`,enrich_empty_value:`empty`,enrich_nothing_new:`The AI suggests nothing beyond what is already filled in.`,enrich_apply:`Apply`,enrich_applied:`Taken over into the form. Nothing is saved before you press Save.`,enrich_window_reason:`AI estimate: {reason}`,enrich_hint:`Rule of thumb for {style}: {from}–{until}`,enrich_hint_differs:`The suggestion differs from it.`,pair_button:`What goes with …?`,pair_title:`What goes with …?`,pair_intro:`Describe the dish. The AI picks up to three wines from your stock.`,pair_label:`Dish`,pair_placeholder:`e.g. roast lamb with rosemary`,pair_over_limit:`At most {max} characters.`,pair_send_note:`Nothing is sent until you press Suggest. Then the dish and your wines in stock (name, producer, vintage, type, region, grape, status) go to {entity}.`,pair_suggest:`Suggest`,pair_result_intro:`Suggested by {entity} for: {dish}`,pair_none:`Nothing in your stock fits.`,pair_open_hint:`Tap a wine to open it. Nothing is booked here.`,pair_again:`Other dish`,import_title:`Check and import`,import_source:`Recognized by {entity}.`,import_intro:`Check the suggestions. Nothing is saved before you import.`,import_skipped_one:`1 item without a usable name was left out.`,import_skipped_other:`{count} items without a usable name were left out.`,import_item:`Wine {item}`,import_remove:`Remove wine {item} from the import`,not_recognized:`not recognized`,import_choice:`Where the bottles go`,import_add:`Add to an existing wine`,import_add_none:`Add to an existing wine (none found)`,import_target:`Existing wine`,import_stock_change:`Stock {from} → {to}`,import_overwrite:`Overwrite master data`,import_overwrite_off:`The existing wine keeps its details; only the bottles are added.`,import_overwrite_on:`Recognized type, value, drinking window, region and grape replace the existing ones. Name, producer, vintage and size stay.`,import_new:`Create as a new wine`,import_empty:`No wines left to import.`,import_submit_one:`Import 1 wine`,import_submit_other:`Import {count} wines`,import_submit_none:`Import`,import_turned:`Wine {items} matches an existing wine and now adds to it. Please check and import again.`,import_turned_here:`This wine already exists, so the bottles now go to it. Please check.`,import_target_missing:`The chosen wine no longer exists. Choose another one or create a new wine.`,import_too_many:`A wine cannot have more than {maximum} bottles.`,import_exists:`This wine already exists. Add the bottles to it instead.`,import_twice:`Same wine as wine {item}. Remove one or change it.`,import_too_large:`At most {maximum} wines can be imported at once.`,error_name_required:`Please enter a name.`,error_too_long:`At most 160 characters.`,error_note_too_long:`At most 500 characters.`,error_location_too_long:`At most 60 characters.`,error_control_chars:`Control characters are not allowed.`,error_year:`Please enter a year from 1900 to 2200.`,error_vintage_required:`Please enter the vintage or change the vintage kind.`,error_size:`Please enter a whole number from 50 to 30000 ml.`,error_value:`Amount up to €100000 with at most two decimals and no thousands separator.`,error_window_incomplete:`Please enter both years or leave both empty.`,error_window_order:`The end must not be before the start.`,error_quantity_create:`Please enter a whole number from 1 to 1000.`,error_quantity_multi:`Please enter a whole number from 1 to 1000.`,error_quantity_remove:`There are not that many bottles.`,error_quantity_max:`A wine cannot have more than 1000 bottles.`,error_quantity_set:`Please enter a whole number from 0 to 1000.`,server_invalid_input:`Invalid input. Nothing was changed.`,server_forbidden:`You are not allowed to do this.`,server_not_found:`The wine was not found.`,server_conflict:`The inventory changed in the meantime. Please check and confirm again.`,server_duplicate:`A wine with the same details already exists.`,server_undo_unavailable:`Undo is no longer possible because the inventory has changed since.`,server_storage_error:`Saving failed. The inventory was reloaded and the action counts as not done.`,server_ai_unavailable:`The AI is not available.`,server_connection_lost:`Connection lost. After reconnecting, please check whether the change was saved.`,server_offline:`No connection. Nothing was sent.`,server_not_loaded:`The Wine Inventory integration is not loaded.`,server_unknown:`Unexpected error.`,server_detail:`Server message: {message}`,exc_in_wine:`Wine {position}: {text}`,exc_in_item:`Wine {item}: {text}`,exc_ai_unavailable:`The AI is not available: switched off, not reachable, failed or no answer within 60 seconds.`,exc_ai_answer_unusable:`The AI gave no usable answer.`,exc_ai_not_configured:`No AI is set up for capture. An administrator can choose one in the integration options.`,exc_fallback_not_configured:`No fallback AI is set up.`,exc_photo_not_supported:`The chosen AI cannot read photos.`,exc_image_invalid:`Photo {item} could not be read. Please use a JPEG, PNG or WebP image.`,exc_image_too_large:`Photo {item} is too large (at most {max_mib} MiB).`,exc_not_a_label:`The photos do not show a wine label.`,exc_analyze_input:`Send either a text or one to {max} photos.`,exc_no_suggestions:`The AI found no supplementary data for this wine.`,exc_dish_invalid:`Describe the dish in 1 to 500 characters.`,exc_no_stock:`There are no wines in stock to choose from.`,exc_backup_not_json:`Backup: not valid JSON.`,exc_backup_not_text:`Backup: JSON text required.`,exc_backup_unknown_format:`Backup: unknown format.`,exc_backup_unsupported_version:`Backup: this format version is not supported.`,exc_context_invalid:`Choose the knowledge from own, profile, rules, producer and records.`,exc_control_characters:`{field}: control characters are not allowed.`,exc_delete_needs_empty:`A wine can only be deleted at quantity 0.`,exc_duplicate_wine_id:`Wine {position}: the ID occurs more than once.`,exc_field_required:`{field}: required.`,exc_fields_missing:`Wine: fields are missing.`,exc_flag_required:`{field}: boolean required.`,exc_import_item_invalid:`Item {item} cannot be imported.`,exc_import_items:`Import: 1 to {maximum} items required.`,exc_invalid_delta:`The change must be a whole number from -{maximum} to {maximum}, but not 0.`,exc_invalid_integer:`{field}: whole number from {min} to {max} required.`,exc_invalid_revision:`{field}: whole number from 0 required.`,exc_invalid_target:`Enter a wine name.`,exc_invalid_timestamp:`{field}: UTC timestamp (ISO 8601) required.`,exc_invalid_wine_id:`ID: UUID version 4 required.`,exc_list_required:`Wine list: list required.`,exc_name_ambiguous:`{count} variants match {name}. Use the wine ID or add the vintage.`,exc_name_not_found:`No wine found with the name {name} and this vintage.`,exc_object_required:`{subject}: object required.`,exc_quantity_above_maximum:`A wine can have at most {maximum} bottles.`,exc_quantity_below_zero:`Not enough bottles. The stock is {quantity}.`,exc_restore_unconfirmed:`The restore must be confirmed.`,exc_stored_state_incomplete:`Stored state: information is missing.`,exc_text_required:`{field}: text required.`,exc_text_too_long:`{field}: at most {max} characters.`,exc_too_many_wines:`At most {maximum} wine variants are possible.`,exc_unknown_fields:`{subject}: unknown or disallowed fields.`,exc_unknown_value:`{field}: unknown value.`,exc_vintage_mismatch:`Vintage: give it exactly when the vintage kind is “known”.`,exc_window_incomplete:`Drinking window: give start and end together or not at all.`,exc_window_order:`Drinking window: the start is after the end.`,exc_window_source_mismatch:`Drinking window source: “unknown” exactly when no drinking window is given.`,fieldname_name:`Name`,fieldname_producer:`Producer`,fieldname_vintage:`Vintage`,fieldname_vintage_kind:`Vintage kind`,fieldname_wine_type:`Wine type`,fieldname_bottle_size_ml:`Bottle size`,fieldname_quantity:`Quantity`,fieldname_value_cents:`Value`,fieldname_drink_from:`Drinking window start`,fieldname_drink_until:`Drinking window end`,fieldname_maturity_source:`Drinking window source`,fieldname_region:`Region`,fieldname_grape:`Grape`,fieldname_note:`Note`,fieldname_location:`Storage place`,fieldname_added_at:`Added at`,fieldname_updated_at:`Updated at`,fieldname_revision:`Revision`,fieldname_wine_id:`Wine ID`,fieldname_confirm_duplicate:`Confirm duplicate`,fieldname_confirmed:`Confirmation`,fieldname_text:`Text`,fieldname_images:`Photos`,fieldname_ai_entity:`AI entity`,fieldname_items:`Wines to import`,fieldname_add:`Bottles to add`,fieldname_fields:`Details`,fieldname_dish:`Dish`,subject_wine:`Wine`,subject_change:`Change`,subject_stored_state:`Stored state`,ai_menu:`AI actions`,filter_sheet:`Filter and sorting`,filter_sheet_changed:`Filter and sorting (changed)`,filter_reset:`Reset`,filter_done:`Done`,empty_invite:`Add the first bottle to start your inventory.`,section_wine:`Wine`,section_details:`Details`,section_window_value:`Drinking window and value`,reason_drunk:`Drunk`,reason_gifted:`Gifted`,reason_other:`Other`,reason_inline_drunk:`drunk`,reason_inline_gifted:`gifted`,reason_inline_other:`other`,reason_title:`Reason for removal`,reason_legend:`Reason`,reason_when_removing:`Reason, if bottles are removed`,reason_note:`Note (optional)`,reason_note_hint:`For example “for Anna”. Up to 500 characters.`,reason_delete_entry:`Delete entry`,reason_delete_title:`Delete entry?`,reason_delete_text:`The entry is removed from the consumption log. The stock stays as it is.`,reason_entry_line:`{count} removed on {date}`,consumption_title:`Consumed`,consumption_summary_drunk:`{count} drunk`,consumption_summary_gifted:`{count} gifted`,consumption_summary_other:`{count} other`,consumption_entry:`{date}: {count} × {reason}`,consumption_entry_open:`Change the reason of this entry: {entry}`,toast_reason:`Reason`,error_note:`Please use up to 500 characters on one line.`,delete_text_log:`{wine} will be permanently removed from the catalog, together with its consumption log. This cannot be undone.`,delete_text_history_one:`{wine} leaves the catalog. Its history (1 entry) is kept.`,delete_text_history_other:`{wine} leaves the catalog. Its history ({count} entries) is kept.`,delete_archive:`Remove from catalog`,delete_with_history:`Delete with history`,exc_archive_list_required:`Archive: list required.`,exc_archive_wine_not_empty:`Archived wine {position}: the quantity must be 0.`,exc_archive_wine_unused:`Archived wine {position}: it has no consumption entry.`,exc_at_invalid:`{field}: ISO 8601 time with offset required.`,exc_at_too_old:`{field}: not before {year}.`,exc_at_in_future:`{field}: not in the future.`,fieldname_at:`Booked at`,exc_consumption_not_found:`The consumption entry was not found.`,exc_reason_needs_withdrawal:`A reason or a note is only possible when removing bottles.`,exc_consumption_fields_missing:`Consumption entry: fields are missing.`,exc_consumption_list_required:`Consumption log: list required.`,exc_consumption_wine_unknown:`Consumption entry {position}: the wine does not exist.`,exc_duplicate_consumption_id:`Consumption entry {position}: the ID occurs more than once.`,exc_too_many_consumption:`At most {maximum} consumption entries are possible.`,view_label:`View`,view_stock:`Stock`,view_history:`History`,history_year:`Year`,history_all_years:`All years`,history_tiles:`Consumed in the selection`,history_search_placeholder:`Wine, producer or note`,history_reasons:`Reason`,history_wine_remove:`Show all wines instead of {wine}`,history_export_csv:`Export CSV`,history_month:`{month} · {bottles}`,history_count:`{count} ×`,history_archived:`no longer in the catalog`,history_rating:`Rating: {rating} of 5`,history_empty:`Nothing consumed yet.`,history_no_matches:`No entries for this selection.`,history_loading:`Loading history …`,history_load_failed:`The history could not be loaded.`,history_more:`Show older entries`,history_loading_more:`Loading older entries …`,history_entry_open:`Change entry: {entry}`,history_chart_months:`Bottles per month in {year}`,history_chart_years:`Bottles per year`,history_chart_bar:`{period}: {bottles}`,history_chart_bar_detail:`{period}: {bottles} ({details})`,reason_date:`Date`,error_date:`Choose a day from 1900 until today.`,reason_rating:`Rating (optional)`,reason_rating_stars_one:`1 star`,reason_rating_stars_other:`{count} stars`,reason_rating_clear:`No rating`,reason_go_to_wine:`Go to wine`,consumption_show_history:`Show in history`,exc_restore_payload_required:`Restore: send the export either as text or compressed.`,exc_restore_too_large:`The export is larger than {maximum} MiB after decompressing and cannot be restored.`,exc_restore_bad_encoding:`The compressed export could not be read.`,fieldname_rating:`Rating`,fieldname_year:`Year`,fieldname_reason:`Reason`,fieldname_query:`Search`,fieldname_limit:`Page size`,fieldname_before:`Entry`,fieldname_entry_id:`Entry ID`,fieldname_language:`Language`,fieldname_with_history:`With history`,fieldname_json:`Export`,fieldname_json_gzip:`Compressed export`},de:{title:`Weinkeller`,open_menu:`Seitenleiste öffnen`,add:`Hinzufügen`,more_menu:`Weitere Aktionen`,restore_menu:`Sicherung wiederherstellen …`,settings_menu:`Integration einstellen`,capture_text:`Aus Text`,capture_photo:`Foto`,summary_bottles:`Flaschen`,summary_priority:`Priorität`,summary_value:`Wert`,summary_priority_wines_one:`in 1 Wein`,summary_priority_wines_other:`in {count} Weinen`,value_approx:`ca. {amount}`,value_unvalued:`({count} ohne Wert)`,value_unknown:`unbekannt`,search:`Suche`,search_placeholder:`Name, Erzeuger oder Jahrgang`,filter_label:`Filter`,filter_all:`Alle`,filter_priority:`Priorität`,filter_ready:`Trinkreif`,filter_catalog:`Katalog mit Nullbeständen`,type_filter:`Weinart`,type_all:`Alle Weinarten`,location_all:`Alle Lagerorte`,location_none:`Ohne Lagerort`,sort:`Sortierung`,sort_name:`Name`,sort_vintage:`Jahrgang`,sort_priority:`Priorität`,no_vintage:`ohne Jahrgang`,quantity_decrease:`Eine Flasche entnehmen: {wine}`,quantity_increase:`Eine Flasche hinzufügen: {wine}`,quantity_open:`Bestand {count}, Mehrmenge oder Ist-Korrektur: {wine}`,status_unknown:`Unbekannt`,status_too_early:`Noch lagern`,status_too_early_next:`Noch lagern – ab nächstem Jahr`,status_past_window:`Trinkfenster überschritten`,status_due_soon:`Bald trinken`,status_ready:`Trinkreif`,source_manual:`manuell`,source_source_text:`aus Text`,source_ai_estimate:`KI-Schätzung`,type_unknown:`Unbekannt`,type_red:`Rot`,type_white:`Weiß`,type_rose:`Rosé`,type_sparkling:`Schaumwein`,type_dessert:`Süßwein`,type_fortified:`Likörwein`,type_orange:`Orange`,type_other:`Sonstige`,loading:`Bestand wird geladen …`,load_failed:`Der Bestand konnte nicht geladen werden.`,outdated:`Die Anzeige ist möglicherweise veraltet.`,retry:`Erneut versuchen`,connection_lost:`Keine Verbindung. Änderungen sind gesperrt, bis die Verbindung wieder steht.`,reloading:`Verbindung steht wieder, der Bestand wird neu geladen …`,empty:`Noch keine Weine erfasst.`,empty_stock:`Kein Wein auf Lager. Alle Einträge stehen im Katalog.`,no_matches:`Keine Treffer.`,result_count_one:`1 Eintrag`,result_count_other:`{count} Einträge`,bottles_one:`1 Flasche`,bottles_other:`{count} Flaschen`,toast_added_one:`1 Flasche hinzugefügt: {wine}. Bestand {stock}.`,toast_added_other:`{count} Flaschen hinzugefügt: {wine}. Bestand {stock}.`,toast_removed_one:`1 Flasche entnommen: {wine} ({reason}). Bestand {stock}.`,toast_removed_other:`{count} Flaschen entnommen: {wine} ({reason}). Bestand {stock}.`,toast_set:`Bestand gesetzt: {wine}. Bestand {stock}.`,toast_undone:`Rückgängig gemacht: {wine}. Bestand {stock}.`,toast_created:`Neu angelegt: {wine} ({bottles}).`,toast_saved:`Gespeichert: {wine}.`,toast_deleted:`Gelöscht: {wine}.`,toast_archived:`Aus dem Katalog entfernt: {wine}. Die Historie bleibt erhalten.`,toast_exported:`Export erstellt: {filename}`,toast_restored:`Bestand wiederhergestellt.`,toast_imported_one:`1 Wein importiert ({bottles}).`,toast_imported_other:`{count} Weine importiert ({bottles}).`,toast_import_undone:`Import rückgängig gemacht.`,toast_error:`{wine}: {message}`,undo:`Rückgängig`,dismiss:`Meldung schließen`,close:`Schließen`,cancel:`Abbrechen`,back:`Zurück`,save:`Speichern`,field_name:`Name`,field_producer:`Erzeuger`,field_vintage:`Jahrgang`,field_quantity:`Menge`,field_size:`Flaschengröße`,field_custom_size:`Größe in ml`,field_vintage_kind:`Jahrgangsangabe`,vintage_kind_known:`mit Jahrgang`,vintage_kind_non_vintage:`jahrgangslos (NV)`,vintage_kind_unknown:`unbekannt`,size_custom:`andere Größe`,field_type:`Weinart`,field_value:`Richtwert je Flasche in €`,field_window:`Trinkfenster`,field_drink_from:`von (Jahr)`,field_drink_until:`bis (Jahr)`,window_origin:`Herkunft: {source}`,window_origin_changed:`Geänderte Angaben gelten als manuell.`,field_region:`Region`,field_grape:`Rebsorte oder Cuvée`,field_location:`Lagerort`,field_note:`Notiz`,more_fields:`Weitere Angaben`,size_line:`Flaschengröße: {size}`,change:`Ändern`,hint_future_vintage:`Hinweis: Der Jahrgang liegt nach dem nächsten Jahr.`,add_title:`Wein hinzufügen`,add_submit:`Anlegen`,similar_title:`Ähnliche Weine im Bestand`,similar_stock:`Bestand {count}`,take_over:`Zugang +{count}`,take_over_label:`Zugang {count} zu {wine}`,duplicate_title:`Wein bereits vorhanden`,duplicate_create_text:`Name, Erzeuger, Jahrgang und Flaschengröße stimmen mit einem vorhandenen Wein überein. Beim Zugang bleiben dessen Angaben unverändert.`,duplicate_save_text:`Nach dieser Änderung stimmen Name, Erzeuger, Jahrgang und Flaschengröße mit einem anderen Wein überein. Es wird nichts automatisch zusammengeführt.`,duplicate_unlisted:`Der Server meldet einen vorhandenen Wein mit denselben Angaben.`,duplicate_create_anyway:`Als getrennte Variante anlegen`,duplicate_save_anyway:`Als getrennte Variante speichern`,duplicate_open_existing:`Zugang zum vorhandenen Wein buchen`,duplicate_open_hint:`Beim Wechsel zum vorhandenen Wein werden die Eingaben hier verworfen.`,edit_title:`Wein bearbeiten`,stock_line:`Bestand: {bottles}`,conflict_notice:`Der Bestand wurde inzwischen geändert. Die Anzeige ist neu geladen, die Eingaben sind erhalten. Bitte prüfen und erneut bestätigen.`,wine_gone:`Dieser Wein ist nicht mehr vorhanden.`,new_vintage:`Als neuen Jahrgang anlegen`,delete:`Wein löschen`,delete_only_zero:`Löschen geht nur bei Bestand 0.`,delete_title:`Wein löschen?`,delete_text:`{wine} wird endgültig aus dem Katalog gelöscht. Das lässt sich nicht rückgängig machen.`,delete_confirm:`Endgültig löschen`,window_title:`Was passiert mit dem Trinkfenster?`,window_text:`Angaben zum Wein oder die Weinart haben sich geändert. Bisheriges Trinkfenster: {from}–{until}.`,window_keep:`Fenster behalten`,window_change:`Fenster ändern`,window_remove:`Fenster löschen`,quantity_title:`Bestand ändern`,multi_title:`Zugang oder Entnahme`,multi_count:`Anzahl Flaschen`,multi_add:`Zugang`,multi_remove:`Entnahme`,set_title:`Ist-Korrektur`,set_label:`Neuer Bestand`,set_submit:`Menge setzen`,export_button:`Export herunterladen`,restore_title:`Sicherung wiederherstellen`,restore_text:`Ersetzt den gesamten Bestand durch den Inhalt einer Exportdatei.`,restore_file:`Exportdatei auswählen`,restore_confirm_title:`Bestand ersetzen?`,restore_confirm_text:`Datei „{file}“: {fileWines} Einträge, {fileBottles} Flaschen. Aktuell: {wines} Einträge, {bottles} Flaschen. Der aktuelle Bestand wird vollständig ersetzt und vorher als Sicherung auf dem Server abgelegt.`,restore_confirm:`Bestand ersetzen`,restore_bad_file:`Die Datei ist keine Exportdatei von Wine Inventory.`,restore_too_large:`Die Datei ist zu groß (höchstens {max} MiB).`,text_title:`Aus Text erfassen`,text_intro:`Bestellbestätigung, Rechnung oder Webseite einfügen. Die KI schlägt die enthaltenen Weine vor; gespeichert wird erst nach deiner Bestätigung.`,text_privacy:`Vor dem Senden bitte Adresse, Kundennummer und andere persönliche Angaben aus dem Text löschen.`,text_label:`Kauftext`,text_counter:`{count} / {max} Zeichen`,text_over_limit:`Der Text ist zu lang. Bitte kürzen.`,text_send_note:`Gesendet wird erst mit „Analysieren“. Dann geht der Text an {entity}.`,photo_title:`Per Foto erfassen`,photo_intro:`Etikett fotografieren oder ein Foto auswählen. Auf dem Rückenetikett stehen oft Rebsorte und Trinkempfehlung.`,photo_front:`Vorderetikett (erforderlich)`,photo_back:`Rückenetikett (optional)`,photo_take:`Foto aufnehmen`,photo_choose:`Bild auswählen`,photo_turn_left:`Nach links drehen`,photo_turn_right:`Nach rechts drehen`,photo_remove:`Entfernen`,photo_preparing:`Foto wird vorbereitet …`,photo_unreadable:`Dieses Bild lässt sich nicht lesen. Bitte ein JPEG-, PNG- oder WebP-Foto verwenden.`,photo_too_large:`Dieses Foto ist auch verkleinert zu groß.`,photo_send_note:`Gesendet wird erst mit „Analysieren“. Dann gehen die Fotos nur für diese Analyse an {entity}; sie werden nicht gespeichert.`,analyze:`Analysieren`,analyzing:`Analyse mit {entity} … Das kann bis zu einer Minute dauern.`,analyzing_close:`Du kannst abbrechen oder den Dialog schließen; das Ergebnis wird dann verworfen.`,analyze_nothing_text:`Im Text wurde kein Wein erkannt.`,analyze_nothing_photo:`Auf den Fotos wurde kein Wein erkannt.`,fallback_title:`KI nicht erreichbar`,fallback_question_text:`Mit der Ersatz-KI {entity} erneut versuchen? Der Text wird dann dorthin gesendet.`,fallback_question_photo:`Mit der Ersatz-KI {entity} erneut versuchen? Die Fotos werden dann dorthin gesendet.`,fallback_confirm:`Ersatz-KI verwenden`,ai_manual_hint:`Du kannst den Wein weiterhin von Hand erfassen.`,ai_manual_button:`Von Hand erfassen`,ai_asking:`Frage bei {entity} an … Das kann bis zu einer Minute dauern.`,ai_asking_cancel:`Du kannst abbrechen; die Antwort wird dann verworfen.`,fallback_question_enrich:`Mit der Ersatz-KI {entity} erneut versuchen? Die Angaben zum Wein werden dann dorthin gesendet.`,fallback_question_pair:`Mit der Ersatz-KI {entity} erneut versuchen? Das Gericht und die Weine im Bestand werden dann dorthin gesendet.`,enrich_button:`Mit KI ergänzen`,enrich_title:`Mit KI ergänzen`,enrich_send_note:`Name, Erzeuger, Jahrgang, Weinart, Größe, Region und Rebsorte gehen an {entity}. Sie antwortet aus eigenem Wissen; die Angaben können falsch sein.`,enrich_source:`Vorschlag von {entity}. Die Angaben können falsch sein; übernimm nur, was passt.`,enrich_current:`Bisher`,enrich_suggested:`Vorschlag`,enrich_empty_value:`leer`,enrich_nothing_new:`Die KI schlägt nichts vor, was nicht schon ausgefüllt ist.`,enrich_apply:`Übernehmen`,enrich_applied:`In das Formular übernommen. Gespeichert wird erst mit „Speichern“.`,enrich_window_reason:`KI-Schätzung: {reason}`,enrich_hint:`Faustregel für {style}: {from}–{until}`,enrich_hint_differs:`Der Vorschlag weicht davon ab.`,pair_button:`Was passt zu …?`,pair_title:`Was passt zu …?`,pair_intro:`Beschreibe das Gericht. Die KI wählt bis zu drei Weine aus deinem Bestand.`,pair_label:`Gericht`,pair_placeholder:`z. B. Lammbraten mit Rosmarin`,pair_over_limit:`Höchstens {max} Zeichen.`,pair_send_note:`Gesendet wird erst mit „Vorschlagen“. Dann gehen das Gericht und deine Weine im Bestand (Name, Erzeuger, Jahrgang, Weinart, Region, Rebsorte, Status) an {entity}.`,pair_suggest:`Vorschlagen`,pair_result_intro:`Vorschlag von {entity} für: {dish}`,pair_none:`Nichts in deinem Bestand passt.`,pair_open_hint:`Tippe auf einen Wein, um ihn zu öffnen. Hier wird nichts gebucht.`,pair_again:`Anderes Gericht`,import_title:`Prüfen und importieren`,import_source:`Erkannt von {entity}.`,import_intro:`Bitte die Vorschläge prüfen. Gespeichert wird erst beim Import.`,import_skipped_one:`1 Position ohne verwendbaren Namen wurde ausgelassen.`,import_skipped_other:`{count} Positionen ohne verwendbaren Namen wurden ausgelassen.`,import_item:`Wein {item}`,import_remove:`Wein {item} aus dem Import entfernen`,not_recognized:`nicht erkannt`,import_choice:`Wohin die Flaschen gehen`,import_add:`Zugang zu vorhandenem Wein`,import_add_none:`Zugang zu vorhandenem Wein (keiner gefunden)`,import_target:`Vorhandener Wein`,import_stock_change:`Bestand {from} → {to}`,import_overwrite:`Stammdaten überschreiben`,import_overwrite_off:`Der vorhandene Wein behält seine Angaben; nur die Flaschen kommen dazu.`,import_overwrite_on:`Erkannte Weinart, Richtwert, Trinkfenster, Region und Rebsorte ersetzen die bisherigen. Name, Erzeuger, Jahrgang und Größe bleiben.`,import_new:`Als neuen Wein anlegen`,import_empty:`Keine Weine mehr zum Importieren.`,import_submit_one:`1 Wein importieren`,import_submit_other:`{count} Weine importieren`,import_submit_none:`Importieren`,import_turned:`Wein {items} stimmt mit einem vorhandenen Wein überein und ist jetzt ein Zugang dazu. Bitte prüfen und erneut importieren.`,import_turned_here:`Dieser Wein ist bereits vorhanden; die Flaschen gehen jetzt als Zugang dorthin. Bitte prüfen.`,import_target_missing:`Der gewählte Wein ist nicht mehr vorhanden. Bitte einen anderen wählen oder neu anlegen.`,import_too_many:`Mehr als {maximum} Flaschen je Wein sind nicht möglich.`,import_exists:`Dieser Wein ist bereits vorhanden. Bitte die Flaschen als Zugang buchen.`,import_twice:`Derselbe Wein wie Wein {item}. Bitte einen entfernen oder ändern.`,import_too_large:`Höchstens {maximum} Weine je Import sind möglich.`,error_name_required:`Bitte einen Namen eingeben.`,error_too_long:`Höchstens 160 Zeichen.`,error_note_too_long:`Höchstens 500 Zeichen.`,error_location_too_long:`Höchstens 60 Zeichen.`,error_control_chars:`Steuerzeichen sind nicht erlaubt.`,error_year:`Bitte ein Jahr von 1900 bis 2200 eingeben.`,error_vintage_required:`Bitte den Jahrgang eingeben oder die Jahrgangsangabe ändern.`,error_size:`Bitte eine ganze Zahl von 50 bis 30000 ml eingeben.`,error_value:`Betrag bis 100000 € mit höchstens zwei Nachkommastellen, ohne Tausenderpunkt.`,error_window_incomplete:`Bitte beide Jahre eingeben oder beide leer lassen.`,error_window_order:`Das Ende darf nicht vor dem Beginn liegen.`,error_quantity_create:`Bitte eine ganze Zahl von 1 bis 1000 eingeben.`,error_quantity_multi:`Bitte eine ganze Zahl von 1 bis 1000 eingeben.`,error_quantity_remove:`So viele Flaschen sind nicht vorhanden.`,error_quantity_max:`Mehr als 1000 Flaschen je Wein sind nicht möglich.`,error_quantity_set:`Bitte eine ganze Zahl von 0 bis 1000 eingeben.`,server_invalid_input:`Ungültige Eingabe. Es wurde nichts geändert.`,server_forbidden:`Keine Berechtigung für diese Aktion.`,server_not_found:`Der Wein wurde nicht gefunden.`,server_conflict:`Der Bestand wurde inzwischen geändert. Bitte prüfen und erneut bestätigen.`,server_duplicate:`Ein Wein mit denselben Angaben ist bereits vorhanden.`,server_undo_unavailable:`Rückgängig ist nicht mehr möglich, weil sich der Bestand seitdem geändert hat.`,server_storage_error:`Speichern fehlgeschlagen. Der Bestand wurde neu geladen, die Aktion gilt als nicht ausgeführt.`,server_ai_unavailable:`Die KI ist nicht erreichbar.`,server_connection_lost:`Verbindung verloren. Ob die Änderung gespeichert wurde, bitte nach dem Neuverbinden prüfen.`,server_offline:`Keine Verbindung. Es wurde nichts gesendet.`,server_not_loaded:`Die Integration Wine Inventory ist nicht geladen.`,server_unknown:`Unerwarteter Fehler.`,server_detail:`Meldung des Servers: {message}`,exc_in_wine:`Wein {position}: {text}`,exc_in_item:`Wein {item}: {text}`,exc_ai_unavailable:`Die KI ist nicht erreichbar: ausgeschaltet, nicht verbunden, mit Fehler oder ohne Antwort binnen 60 Sekunden.`,exc_ai_answer_unusable:`Die KI hat keine verwendbare Antwort geliefert.`,exc_ai_not_configured:`Für die Erfassung ist keine KI eingerichtet. Ein Administrator kann sie in den Optionen der Integration wählen.`,exc_fallback_not_configured:`Es ist keine Ersatz-KI eingerichtet.`,exc_photo_not_supported:`Die gewählte KI kann keine Fotos lesen.`,exc_image_invalid:`Foto {item} ließ sich nicht lesen. Bitte ein JPEG-, PNG- oder WebP-Bild verwenden.`,exc_image_too_large:`Foto {item} ist zu groß (höchstens {max_mib} MiB).`,exc_not_a_label:`Die Fotos zeigen kein Weinetikett.`,exc_analyze_input:`Entweder einen Text oder ein bis {max} Fotos senden.`,exc_no_suggestions:`Die KI hat keine ergänzenden Angaben zu diesem Wein gefunden.`,exc_dish_invalid:`Beschreibe das Gericht mit 1 bis 500 Zeichen.`,exc_no_stock:`Es sind keine Weine im Bestand, aus denen gewählt werden kann.`,exc_backup_not_json:`Sicherung: kein gültiges JSON.`,exc_backup_not_text:`Sicherung: JSON-Text erforderlich.`,exc_backup_unknown_format:`Sicherung: unbekanntes Format.`,exc_backup_unsupported_version:`Sicherung: Diese Formatversion wird nicht unterstützt.`,exc_context_invalid:`Wähle das Wissen aus own, profile, rules, producer und records.`,exc_control_characters:`{field}: Steuerzeichen sind nicht erlaubt.`,exc_delete_needs_empty:`Löschen ist nur bei Menge 0 möglich.`,exc_duplicate_wine_id:`Wein {position}: Die ID kommt mehrfach vor.`,exc_field_required:`{field}: Pflichtfeld.`,exc_fields_missing:`Wein: Es fehlen Felder.`,exc_flag_required:`{field}: Wahrheitswert erforderlich.`,exc_import_item_invalid:`Position {item} kann nicht importiert werden.`,exc_import_items:`Import: 1 bis {maximum} Positionen erforderlich.`,exc_invalid_delta:`Die Änderung muss eine ganze Zahl von -{maximum} bis {maximum} sein, aber nicht 0.`,exc_invalid_integer:`{field}: ganze Zahl von {min} bis {max} erforderlich.`,exc_invalid_revision:`{field}: ganze Zahl ab 0 erforderlich.`,exc_invalid_target:`Bitte einen Weinnamen angeben.`,exc_invalid_timestamp:`{field}: Zeitstempel in UTC (ISO 8601) erforderlich.`,exc_invalid_wine_id:`ID: UUID Version 4 erforderlich.`,exc_list_required:`Weinliste: Liste erforderlich.`,exc_name_ambiguous:`{count} Varianten passen zu {name}. Bitte die Wein-ID verwenden oder den Jahrgang ergänzen.`,exc_name_not_found:`Kein Wein mit dem Namen {name} und diesem Jahrgang gefunden.`,exc_object_required:`{subject}: Objekt erforderlich.`,exc_quantity_above_maximum:`Höchstens {maximum} Flaschen je Wein sind möglich.`,exc_quantity_below_zero:`Nicht genug Flaschen. Der Bestand ist {quantity}.`,exc_restore_unconfirmed:`Die Wiederherstellung muss bestätigt werden.`,exc_stored_state_incomplete:`Speicherstand: Es fehlen Angaben.`,exc_text_required:`{field}: Text erforderlich.`,exc_text_too_long:`{field}: höchstens {max} Zeichen.`,exc_too_many_wines:`Höchstens {maximum} Weinvarianten sind möglich.`,exc_unknown_fields:`{subject}: unbekannte oder nicht erlaubte Felder.`,exc_unknown_value:`{field}: unbekannter Wert.`,exc_vintage_mismatch:`Jahrgang: genau dann angeben, wenn die Jahrgangsangabe „bekannt“ ist.`,exc_window_incomplete:`Trinkfenster: Beginn und Ende nur gemeinsam angeben.`,exc_window_order:`Trinkfenster: Der Beginn liegt nach dem Ende.`,exc_window_source_mismatch:`Herkunft des Trinkfensters: „unbekannt“ genau dann, wenn kein Trinkfenster angegeben ist.`,fieldname_name:`Name`,fieldname_producer:`Erzeuger`,fieldname_vintage:`Jahrgang`,fieldname_vintage_kind:`Jahrgangsangabe`,fieldname_wine_type:`Weinart`,fieldname_bottle_size_ml:`Flaschengröße`,fieldname_quantity:`Menge`,fieldname_value_cents:`Richtwert`,fieldname_drink_from:`Trinkfenster-Beginn`,fieldname_drink_until:`Trinkfenster-Ende`,fieldname_maturity_source:`Herkunft des Trinkfensters`,fieldname_region:`Region`,fieldname_grape:`Rebsorte`,fieldname_note:`Notiz`,fieldname_location:`Lagerort`,fieldname_added_at:`Anlagezeitpunkt`,fieldname_updated_at:`Änderungszeitpunkt`,fieldname_revision:`Revision`,fieldname_wine_id:`Wein-ID`,fieldname_confirm_duplicate:`Duplikat bestätigen`,fieldname_confirmed:`Bestätigung`,fieldname_text:`Text`,fieldname_images:`Fotos`,fieldname_ai_entity:`KI-Entität`,fieldname_items:`Zu importierende Weine`,fieldname_add:`Zugang`,fieldname_fields:`Angaben`,fieldname_dish:`Gericht`,subject_wine:`Wein`,subject_change:`Änderung`,subject_stored_state:`Speicherstand`,ai_menu:`KI-Aktionen`,filter_sheet:`Filter und Sortierung`,filter_sheet_changed:`Filter und Sortierung (geändert)`,filter_reset:`Zurücksetzen`,filter_done:`Fertig`,empty_invite:`Füge die erste Flasche hinzu, um mit dem Bestand zu beginnen.`,section_wine:`Wein`,section_details:`Details`,section_window_value:`Trinkfenster und Wert`,reason_drunk:`Getrunken`,reason_gifted:`Verschenkt`,reason_other:`Anderweitig`,reason_inline_drunk:`getrunken`,reason_inline_gifted:`verschenkt`,reason_inline_other:`anderweitig`,reason_title:`Grund der Entnahme`,reason_legend:`Grund`,reason_when_removing:`Grund, wenn Flaschen entnommen werden`,reason_note:`Notiz (optional)`,reason_note_hint:`Zum Beispiel „für Anna“. Bis zu 500 Zeichen.`,reason_delete_entry:`Eintrag löschen`,reason_delete_title:`Eintrag löschen?`,reason_delete_text:`Der Eintrag wird aus dem Verbrauchsprotokoll entfernt. Der Bestand bleibt unverändert.`,reason_entry_line:`{count} entnommen am {date}`,consumption_title:`Verbraucht`,consumption_summary_drunk:`{count} getrunken`,consumption_summary_gifted:`{count} verschenkt`,consumption_summary_other:`{count} anderweitig`,consumption_entry:`{date}: {count} × {reason}`,consumption_entry_open:`Grund dieses Eintrags ändern: {entry}`,toast_reason:`Grund`,error_note:`Bitte höchstens 500 Zeichen in einer Zeile.`,delete_text_log:`{wine} wird zusammen mit dem Verbrauchsprotokoll endgültig aus dem Katalog gelöscht. Das lässt sich nicht rückgängig machen.`,delete_text_history_one:`{wine} verlässt den Katalog. Die Historie (1 Eintrag) bleibt erhalten.`,delete_text_history_other:`{wine} verlässt den Katalog. Die Historie ({count} Einträge) bleibt erhalten.`,delete_archive:`Aus dem Katalog entfernen`,delete_with_history:`Mit Historie löschen`,exc_archive_list_required:`Archiv: Liste erforderlich.`,exc_archive_wine_not_empty:`Archivierter Wein {position}: Die Menge muss 0 sein.`,exc_archive_wine_unused:`Archivierter Wein {position}: Er hat keinen Verbrauchseintrag.`,exc_at_invalid:`{field}: Zeitangabe nach ISO 8601 mit Zeitzonenversatz erforderlich.`,exc_at_too_old:`{field}: nicht vor {year}.`,exc_at_in_future:`{field}: nicht in der Zukunft.`,fieldname_at:`Gebucht am`,exc_consumption_not_found:`Der Verbrauchseintrag wurde nicht gefunden.`,exc_reason_needs_withdrawal:`Grund und Notiz sind nur beim Entnehmen von Flaschen möglich.`,exc_consumption_fields_missing:`Verbrauchseintrag: Felder fehlen.`,exc_consumption_list_required:`Verbrauchsprotokoll: Liste erforderlich.`,exc_consumption_wine_unknown:`Verbrauchseintrag {position}: Der Wein existiert nicht.`,exc_duplicate_consumption_id:`Verbrauchseintrag {position}: Die ID kommt mehrfach vor.`,exc_too_many_consumption:`Höchstens {maximum} Verbrauchseinträge sind möglich.`,view_label:`Ansicht`,view_stock:`Bestand`,view_history:`Historie`,history_year:`Jahr`,history_all_years:`Alle Jahre`,history_tiles:`Verbraucht in der Auswahl`,history_search_placeholder:`Wein, Erzeuger oder Notiz`,history_reasons:`Grund`,history_wine_remove:`Alle Weine statt {wine} zeigen`,history_export_csv:`CSV exportieren`,history_month:`{month} · {bottles}`,history_count:`{count} ×`,history_archived:`nicht mehr im Katalog`,history_rating:`Bewertung: {rating} von 5`,history_empty:`Noch nichts verbraucht.`,history_no_matches:`Keine Einträge für diese Auswahl.`,history_loading:`Historie wird geladen …`,history_load_failed:`Die Historie konnte nicht geladen werden.`,history_more:`Ältere Einträge anzeigen`,history_loading_more:`Ältere Einträge werden geladen …`,history_entry_open:`Eintrag ändern: {entry}`,history_chart_months:`Flaschen pro Monat {year}`,history_chart_years:`Flaschen pro Jahr`,history_chart_bar:`{period}: {bottles}`,history_chart_bar_detail:`{period}: {bottles} ({details})`,reason_date:`Datum`,error_date:`Bitte einen Tag zwischen 1900 und heute wählen.`,reason_rating:`Bewertung (optional)`,reason_rating_stars_one:`1 Stern`,reason_rating_stars_other:`{count} Sterne`,reason_rating_clear:`Keine Bewertung`,reason_go_to_wine:`Zum Wein`,consumption_show_history:`In der Historie zeigen`,exc_restore_payload_required:`Wiederherstellung: Den Export entweder als Text oder komprimiert senden.`,exc_restore_too_large:`Der Export ist entpackt größer als {maximum} MiB und kann nicht wiederhergestellt werden.`,exc_restore_bad_encoding:`Der komprimierte Export konnte nicht gelesen werden.`,fieldname_rating:`Bewertung`,fieldname_year:`Jahr`,fieldname_reason:`Grund`,fieldname_query:`Suche`,fieldname_limit:`Seitengröße`,fieldname_before:`Eintrag`,fieldname_entry_id:`Eintrags-ID`,fieldname_language:`Sprache`,fieldname_with_history:`Mit Historie`,fieldname_json:`Export`,fieldname_json_gzip:`Komprimierter Export`}};function Ur(e){return String(e??``).toLowerCase().split(`-`)[0]===`de`?`de`:`en`}function Wr(e){let t=Hr[e]??Hr.en,n=(e,n={})=>(t[e]??Hr.en[e]??e).replace(/\{(\w+)\}/g,(e,t)=>Object.hasOwn(n,t)?String(n[t]):e);return n.lang=Hr[e]?e:`en`,n.has=e=>Object.hasOwn(t,e)||Object.hasOwn(Hr.en,e),n.count=(e,t,r={})=>n(`${e}_${t===1?`one`:`other`}`,{...r,count:t}),n}var Gr=`/config/integrations/integration/wine_inventory`,Kr=[`stock`,`history`];function qr(){return new URLSearchParams(location.search).get(`view`)===`history`?`history`:`stock`}function Jr(e,t){return JSON.stringify([e?.language,e?.themes?.darkMode,e?.user?.is_admin,e?.dockedSidebar,t])}P(`wine-inventory-panel`,class extends A{static properties={narrow:{type:Boolean},route:{attribute:!1},panel:{attribute:!1},_query:{state:!0},_scope:{state:!0},_wineType:{state:!0},_location:{state:!0},_sort:{state:!0},_dialog:{state:!0},_menu:{state:!0},_view:{state:!0},_historyWine:{state:!0}};static styles=[Jt,Yt,B,Or];constructor(){if(super(),this.narrow=!1,this._query=``,this._scope=`all`,this._wineType=``,this._location=``,this._places=[],this._sort=xr,this._dialog=null,this._menu=null,this._view=`stock`,this._historyWine=null,this._historySeen=!1,this._onOutsidePointer=e=>{let t=this.renderRoot.querySelector(`.menu-host.${this._menu}`);e.composedPath().includes(t)||(this._menu=null)},this._dialogCount=0,this._opener=null,this._hass=void 0,this._viewKey=``,this._t=Wr(`en`),this._store=new Wt(()=>this.requestUpdate()),Object.hasOwn(this,`hass`)){let e=this.hass;delete this.hass,this.hass=e}}get hass(){return this._hass}set hass(e){this._hass=e,this._store.setHass(e),this._updateView()}_updateView(){let e=Jr(this._hass,this.narrow);if(e===this._viewKey)return;this._viewKey=e;let t=Ur(this._hass?.language);t!==this._t.lang&&(this._t=Wr(t)),this.style.colorScheme=this._hass?.themes?.darkMode?`dark`:`light`,this.requestUpdate()}connectedCallback(){super.connectedCallback(),this._view=qr(),this._store.attach(),this._resizeObserver??=new ResizeObserver(()=>this._trackPanelLeft()),this._resizeObserver.observe(this)}_trackPanelLeft(){let e=Math.max(0,Math.round(this.getBoundingClientRect().left));this.style.setProperty(`--wi-panel-left`,`${e}px`);let t=this.renderRoot.querySelector(`.appbar`);t&&this.style.setProperty(`--wi-appbar-height`,`${t.offsetHeight}px`)}disconnectedCallback(){this._resizeObserver?.disconnect(),this._store.detach(),this._dialog=null,this._menu=null,window.removeEventListener(`pointerdown`,this._onOutsidePointer,!0),super.disconnectedCallback()}willUpdate(e){e.has(`narrow`)&&this._updateView(),e.has(`route`)&&e.get(`route`)!==void 0&&(this._view=qr()),this._view===`history`&&(this._historySeen=!0),this.lang=this._t.lang,this._places=ut(this._store.data?.wines??[],I(this._t.lang)),this._store.data&&(this._location=Cr(this._places,this._location)),this._menu!==`ai`||this._store.writable&&this._aiEntries().length!==0||(this._menu=null),this._menu===`more`&&this._moreEntries().length===0&&(this._menu=null)}firstUpdated(){this._trackPanelLeft()}updated(e){if(e.has(`_menu`)){let e=this._menu?`addEventListener`:`removeEventListener`;window[e](`pointerdown`,this._onOutsidePointer,!0)}}_openDialog(e,t=null,n=null){this._dialog||(this._opener=this.renderRoot.activeElement),this._dialogCount+=1,this._dialog={type:e,wineId:t,payload:n,key:this._dialogCount}}async _closeDialog(){this._dialog=null,await this.updateComplete;let e=this._opener;this._opener=null,e?.isConnected&&(typeof e.restoreFocus==`function`?e.restoreFocus():e.focus())}_setView(e){if(!Kr.includes(e)||e===this._view)return;this._view=e;let t=new URL(location.href);e===`history`?t.searchParams.set(`view`,`history`):t.searchParams.delete(`view`),history.replaceState(history.state,``,t)}_showHistory(e,t){this._dialog=null,this._opener=null,this._historyWine={id:e,label:t},this._setView(`history`),window.scrollTo?.({top:0})}_toggleSidebar(){this.dispatchEvent(new Event(`hass-toggle-menu`,{bubbles:!0,composed:!0}))}async _step(e,t){if(!this._store.writable)return;let n=Y(e);try{await this._store.adjust(e.id,t,n)}catch(e){this._store.showError(e,n)}}_renderAppBar(){let e=this._t;return w`
      <header class="appbar">
        <div class="appbar-row">
          ${this.narrow||this._hass?.dockedSidebar===`always_hidden`?w`<button
                  type="button"
                  class="icon-button menu"
                  aria-label=${e(`open_menu`)}
                  @click=${this._toggleSidebar}
                >
                  ${R(L.menu)}
                </button>`:E}
          <h1>${e(`title`)}</h1>
          <button
            type="button"
            class="icon-button add"
            aria-label=${e(`add`)}
            title=${e(`add`)}
            ?disabled=${!this._store.writable}
            @click=${()=>this._openDialog(`add`)}
          >
            ${R(L.plus)}
          </button>
          ${this._renderAiMenu()} ${this._renderMoreMenu()}
        </div>
      </header>
    `}_aiEntries(){let e=this._t,t=this._store,n=tn(t.settings),r=[];return n.text&&r.push({type:`text`,path:L.text,label:e(`capture_text`)}),n.photo&&r.push({type:`photo`,path:L.camera,label:e(`capture_photo`)}),t.data&&Mn(t.settings,t.data.wines)&&r.push({type:`pair`,path:L.glass,label:e(`pair_button`)}),r}_renderAiMenu(){let e=this._t;return this._renderMenu(`ai`,{label:e(`ai_menu`),path:L.sparkles,entries:this._aiEntries(),disabled:!this._store.writable,choose:e=>this._openDialog(e)})}_moreEntries(){let e=this._t,t={export:{path:L.download,label:e(`export_button`)},restore:{path:L.upload,label:e(`restore_menu`)},settings:{path:L.settings,label:e(`settings_menu`)}};return Tr({hasData:!!this._store.data,isAdmin:!!this._hass?.user?.is_admin}).map(e=>({type:e,...t[e]}))}_renderMoreMenu(){return this._renderMenu(`more`,{label:this._t(`more_menu`),path:L.more,entries:this._moreEntries(),disabled:!1,choose:e=>this._chooseMore(e)})}_chooseMore(e){e===`export`?this._export():e===`restore`?this._openDialog(`restore`):e===`settings`&&this._navigate(Gr)}async _export(){try{let{json:e,filename:t}=await this._store.export();Dn(t,e),this._store.showMessage({key:`toast_exported`,params:{filename:t}})}catch(e){this._store.showError(e)}}_navigate(e){history.pushState(null,``,e),window.dispatchEvent(new CustomEvent(`location-changed`,{detail:{replace:!1}}))}_renderMenu(e,{label:t,path:n,entries:r,disabled:i,choose:a}){if(r.length===0)return E;let o=this._menu===e;return w`<div class="menu-host ${e}" @keydown=${t=>this._onMenuKey(t,e)}>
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
        ${R(n)}
      </button>
      ${o?w`<div class="menu-popup" id="${e}-menu" role="menu" aria-label=${t}>
              ${r.map(t=>w`<button
                    type="button"
                    class="menu-item ${t.type}"
                    role="menuitem"
                    tabindex="-1"
                    @click=${()=>{this._closeMenu(e,!0),a(t.type)}}
                  >
                    ${R(t.path)}<span>${t.label}</span>
                  </button>`)}
            </div>`:E}
    </div>`}async _toggleMenu(e,t=`first`){if(this._menu=this._menu===e?null:e,this._menu!==e)return;await this.updateComplete;let n=this._menuItems(e);(t===`last`?n.at(-1):n[0])?.focus()}_menuItems(e){return[...this.renderRoot.querySelectorAll(`.menu-host.${e} .menu-item`)]}_closeMenu(e,t){this._menu===e&&(this._menu=null),t&&this.renderRoot.querySelector(`.menu-host.${e} .menu-button`)?.focus()}_onMenuKey(e,t){let n=this._menu===t;if(e.target.classList.contains(`menu-button`)){e.key===`ArrowDown`||e.key===`ArrowUp`?(e.preventDefault(),n||this._toggleMenu(t,e.key===`ArrowUp`?`last`:`first`)):e.key===`Escape`&&n&&(e.preventDefault(),this._closeMenu(t,!0));return}let r=this._menuItems(t),i=r.indexOf(e.target);if(i<0)return;let a={ArrowDown:(i+1)%r.length,ArrowUp:(i-1+r.length)%r.length,Home:0,End:r.length-1}[e.key];a===void 0?e.key===`Escape`?(e.preventDefault(),this._closeMenu(t,!0)):e.key===`Tab`&&this._closeMenu(t,!1):(e.preventDefault(),r[a].focus())}_renderBanners(){let e=this._t,t=this._store,n=[];return t.connected?t.data&&t.loadError?n.push(w`<div class="notice error banner">
          <span>${e(`outdated`)} ${J(e,t.loadError)}</span>
          <button type="button" class="btn" @click=${()=>t.retry()}>${e(`retry`)}</button>
        </div>`):t.data&&t.stale&&n.push(w`<p class="notice">${e(`reloading`)}</p>`):n.push(w`<p class="notice">${e(`connection_lost`)}</p>`),w`<div role="status">${n}</div>`}_renderSummary(){let e=this._t,t=this._store.data.summary,n=t.bottles>0&&t.unvalued_bottles>=t.bottles,r=`–`;n?r=e(`value_unknown`):t.bottles>0&&(r=e(`value_approx`,{amount:Ze(t.value_cents,e.lang)}));let i=t.priority_bottles,a=i>0?wr(this._store.data.wines):0;return w`
      <div class="summary">
        <div class="tile bottles">
          <span class="term">${e(`summary_bottles`)}</span>
          <span class="number">${t.bottles}</span>
        </div>
        <button
          type="button"
          class="tile priority ${i>0?`attention`:``}"
          aria-pressed=${this._scope===`priority`?`true`:`false`}
          @click=${()=>{this._scope=this._scope===`priority`?`all`:`priority`}}
        >
          <span class="term">${e(`summary_priority`)}</span>
          <span class="number">${i}</span>
          ${i>0?w`<span class="sub">${e.count(`summary_priority_wines`,a)}</span>`:E}
        </button>
        <div class="tile value">
          <span class="term">${e(`summary_value`)}</span>
          <span class="number">${r}</span>
          ${t.unvalued_bottles>0?w`<span class="sub"
                  >${e(`value_unvalued`,{count:t.unvalued_bottles})}</span
                >`:E}
        </div>
      </div>
    `}_renderControls(){let e=this._t,t=Sr(this._store.data.wines,{query:this._query,wineType:this._wineType,location:this._location}),n=Er({wineType:this._wineType,location:this._location,sort:this._sort});return w`
      <div class="search-row">
        <div class="search-field">
          ${R(L.search)}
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
        </div>
        <button
          type="button"
          class="icon-button filter ${n?`changed`:``}"
          aria-label=${e(n?`filter_sheet_changed`:`filter_sheet`)}
          title=${e(`filter_sheet`)}
          aria-haspopup="dialog"
          @click=${()=>this._openDialog(`filter`)}
        >
          ${R(L.filter)}${n?w`<span class="dot"></span>`:E}
        </button>
      </div>
      <div class="chips" role="group" aria-label=${e(`filter_label`)}>
        ${yr.map(n=>w`<button
              type="button"
              class="chip"
              data-scope=${n}
              aria-pressed=${this._scope===n?`true`:`false`}
              @click=${()=>this._scope=n}
            >
              <span>${e(`filter_${n}`)}</span><span class="chip-count">${t[n]}</span>
            </button>`)}
      </div>
    `}_renderRow(e){let t=this._t,n=this._store,r=Y(e),i=qt(t,e);return w`
      <li class="row ${e.quantity===0?`out-of-stock`:``}" data-id=${e.id}>
        <button type="button" class="info" @click=${()=>this._openDialog(`edit`,e.id)}>
          ${z(e.wine_type)}
          <span class="text">
            <span class="name">${e.name}</span>
            <span class="meta">${Gt(t,e)}</span>
            <span class="status-line">
              ${$e(e.status,Kt(t,e,n.data.as_of_year))}
              ${i?w`<span class="window">${i}</span>`:E}
            </span>
          </span>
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
    `}_renderList(){let e=this._t,t=this._store.data.wines,n=pt(ft(t,{query:this._query,scope:this._scope,wineType:this._wineType,location:this._location}),this._sort,I(e.lang));if(n.length===0){let n=this._scope===`all`&&!this._query.trim()&&!this._wineType&&!this._location;return t.length===0?this._renderInvite(`empty`,`empty_invite`):n?this._renderInvite(`empty_stock`):w`<p class="empty secondary">${e(`no_matches`)}</p>`}return w`
      <p class="count secondary" aria-live="polite">${e.count(`result_count`,n.length)}</p>
      <ul class="card wines">
        ${Je(n,e=>e.id,e=>this._renderRow(e))}
      </ul>
    `}_renderInvite(e,t){let n=this._t;return w`<div class="invite">
      ${z(`red`)}
      <p class="invite-title">${n(e)}</p>
      ${t?w`<p class="secondary">${n(t)}</p>`:E}
      <button
        type="button"
        class="btn primary invite-add"
        ?disabled=${!this._store.writable}
        @click=${()=>this._openDialog(`add`)}
      >
        ${R(L.plus)}<span>${n(`add`)}</span>
      </button>
    </div>`}_renderNoData(){let e=this._t,t=this._store;return t.loadError?w`<div class="stack empty">
        <p role="alert">${e(`load_failed`)} ${J(e,t.loadError)}</p>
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
      </div>`:w`<p class="empty secondary">${e(`loading`)}</p>`}_messageText(e){let t=this._t,n={...e.params};if(e.error){let r=J(t,e.error);return n.wine?t(`toast_error`,{wine:n.wine,message:r}):r}return n.reason!==void 0&&(n.reason=t(`reason_inline_${n.reason}`)),e.bottles!==void 0&&(n.bottles=t.count(`bottles`,e.bottles)),e.count===void 0?t(e.key,n):t.count(e.key,e.count,n)}_renderMessage(){let e=this._t,t=this._store,n=t.message;return w`
      <div class="toast-area" role="status">
        ${n?w`<div
                class="toast ${n.error?`error`:``}"
                @pointerenter=${()=>t.holdMessage(!0)}
                @pointerleave=${()=>t.holdMessage(!1)}
                @focusin=${()=>t.holdMessage(!0)}
                @focusout=${()=>t.holdMessage(!1)}
              >
                <span class="text">${this._messageText(n)}</span>
                ${n.undoRevision===void 0?E:w`<button
                        type="button"
                        class="btn undo"
                        ?disabled=${!t.writable}
                        @click=${()=>t.undo(n)}
                      >
                        ${e(`undo`)}
                      </button>`}
                ${n.consumption?w`<button
                        type="button"
                        class="btn reason"
                        ?disabled=${!t.writable}
                        @click=${()=>this._openDialog(`reason`,n.wineId,{entry:n.consumption})}
                      >
                        ${e(`toast_reason`)}
                      </button>`:E}
                <button
                  type="button"
                  class="icon-button dismiss"
                  aria-label=${e(`dismiss`)}
                  @click=${()=>t.clearMessage()}
                >
                  ×
                </button>
              </div>`:E}
      </div>
    `}_renderDialog(){if(!this._dialog||!this._store.data)return E;let{type:e,wineId:t,payload:n,key:r}=this._dialog,i=this._store,a=this._t,{data:o,writable:s,connected:c}=i,l={add:()=>w`<wine-inventory-add-dialog
          .templateWineId=${t}
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
        ></wine-inventory-add-dialog>`,edit:()=>w`<wine-inventory-editor-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .wineId=${t}
          .settings=${i.settings}
          .hass=${this._hass}
        ></wine-inventory-editor-dialog>`,quantity:()=>w`<wine-inventory-quantity-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .wineId=${t}
        ></wine-inventory-quantity-dialog>`,reason:()=>w`<wine-inventory-reason-dialog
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
        ></wine-inventory-reason-dialog>`,pair:()=>w`<wine-inventory-pair-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .settings=${i.settings}
          .hass=${this._hass}
        ></wine-inventory-pair-dialog>`,text:()=>this._renderCapture(`text`),photo:()=>this._renderCapture(`photo`),import:()=>w`<wine-inventory-import-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .result=${n}
        ></wine-inventory-import-dialog>`,filter:()=>w`<wine-inventory-filter-sheet
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
          .wineType=${this._wineType}
          .location=${this._location}
          .locations=${this._places}
          .sort=${this._sort}
          @wi-filter=${e=>{this._wineType=e.detail.wineType,this._location=e.detail.location,this._sort=e.detail.sort}}
        ></wine-inventory-filter-sheet>`,restore:()=>w`<wine-inventory-data-dialog
          .store=${i}
          .t=${a}
          .data=${o}
          .writable=${s}
          .connected=${c}
        ></wine-inventory-data-dialog>`}[e]();return w`<div
      class="dialog-host"
      @wi-close=${this._closeDialog}
      @wi-open=${e=>this._openDialog(e.detail.type,e.detail.wineId,e.detail.payload)}
      @wi-show-history=${e=>this._showHistory(e.detail.wineId,e.detail.label)}
    >
      ${Ke(r,l)}
    </div>`}_renderCapture(e){let t=this._store;return w`<wine-inventory-capture-dialog
      .store=${t}
      .t=${this._t}
      .data=${t.data}
      .writable=${t.writable}
      .connected=${t.connected}
      .kind=${e}
      .settings=${t.settings}
      .hass=${this._hass}
    ></wine-inventory-capture-dialog>`}_renderSwitch(){let e=this._t;return w`<div class="view-switch" role="group" aria-label=${e(`view_label`)}>
      ${Kr.map(t=>w`<button
            type="button"
            class="segment ${t}"
            aria-pressed=${this._view===t?`true`:`false`}
            @click=${()=>this._setView(t)}
          >
            ${e(`view_${t}`)}
          </button>`)}
    </div>`}_renderHistory(){if(!this._historySeen)return E;let e=this._store;return w`<wine-inventory-history-view
      ?hidden=${this._view!==`history`}
      .store=${e}
      .t=${this._t}
      .data=${e.data}
      .writable=${e.writable}
      .connected=${e.connected}
      .active=${this._view===`history`}
      .dark=${!!this._hass?.themes?.darkMode}
      .wine=${this._historyWine}
      @wi-open=${e=>this._openDialog(e.detail.type,e.detail.wineId,e.detail.payload)}
      @wi-history-wine=${()=>{this._historyWine=null}}
    ></wine-inventory-history-view>`}_renderStock(){return this._view===`stock`?w`${this._renderSummary()}
    ${this._store.data.wines.length>0?this._renderControls():E} ${this._renderList()}`:E}render(){return w`
      ${this._renderAppBar()}
      <main>
        ${this._renderBanners()}
        ${this._store.data?w`${this._renderSwitch()} ${this._renderStock()} ${this._renderHistory()}`:this._renderNoData()}
      </main>
      ${this._renderMessage()} ${this._renderDialog()}
    `}});