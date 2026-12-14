// Node resolve hook for the plain-node kit tests: maps 'three' and 'three/addons/...' to the vendored three.js (as the page's import map does).
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
const V = pathToFileURL(new URL('../vendor/', import.meta.url).pathname).href;
register('data:text/javascript,' + encodeURIComponent('const V=' + JSON.stringify(V) + ';export async function resolve(s,c,n){if(s==="three")return{url:V+"three.module.min.js",shortCircuit:true};if(s.startsWith("three/addons/"))return{url:V+s.slice(13),shortCircuit:true};return n(s,c);}'));
