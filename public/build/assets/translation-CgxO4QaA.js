function s(n,r,t=""){if(!n)return t;const i=r.split(".");let e=n;for(const o of i)if(e&&typeof e=="object"&&o in e)e=e[o];else return t;return typeof e=="string"?e:t}export{s as g};
