#!/usr/bin/env node
/**
 * Post-build script to patch Workers compatibility
 * 
 * Replaces createRequire(import.meta.url) with a conditional require
 * that works in both Node.js and edge runtimes (Workers, Deno, etc.)
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const chunkPath = join(__dirname, '../dist/chunk-SfbczIpV.mjs');

if (!existsSync(chunkPath)) {
  console.log('⚠️  chunk-SfbczIpV.mjs not found, skipping patch');
  process.exit(0);
}

let content = readFileSync(chunkPath, 'utf-8');

// Check if already patched
if (content.includes('Workers-compatible require')) {
  console.log('✅ Already patched for Workers compatibility');
  process.exit(0);
}

// Replace createRequire with Workers-compatible version
const originalPattern = /import { createRequire } from "node:module";\s*\/\/#region rolldown:runtime\s*var __defProp[\s\S]*?var __require = \/\* @__PURE__ \*\/ createRequire\(import\.meta\.url\);/;

const replacement = `//#region rolldown:runtime
var __defProp = Object.defineProperty;
var __export = (all, symbols) => {
\tlet target = {};
\tfor (var name in all) {
\t\t__defProp(target, name, {
\t\t\tget: all[name],
\t\t\tenumerable: true
\t\t});
\t}
\tif (symbols) {
\t\t__defProp(target, Symbol.toStringTag, { value: "Module" });
\t}
\treturn target;
};

// Workers-compatible require shim
// Falls back gracefully when require is not available (edge runtimes)
var __require = (() => {
\t// In Node.js, use native require
\tif (typeof require !== "undefined") {
\t\treturn require;
\t}
\t
\t// In edge runtimes, return a function that throws
\t// This is fine because all usage is wrapped in try-catch
\treturn (id) => {
\t\tthrow new Error(\`Module "\${id}" not available in this environment\`);
\t};
})();`;

if (content.match(originalPattern)) {
  content = content.replace(originalPattern, replacement);
  writeFileSync(chunkPath, content, 'utf-8');
  console.log('✅ Patched chunk-SfbczIpV.mjs for Workers compatibility');
} else {
  console.log('⚠️  Pattern not found, chunk may have changed');
  console.log('Current content preview:');
  console.log(content.substring(0, 500));
  process.exit(1);
}
