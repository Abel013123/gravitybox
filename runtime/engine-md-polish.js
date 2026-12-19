/**
 * Node ESM 测试运行时转发层：将 Markdown 排版优化工具转发至 ../dist/md-polish.js；
 * CDP IIFE 产物由 tools/copy-runtime.mjs 直接内联 dist/md-polish.js，不收录本文件。
 */
export * from '../dist/md-polish.js';
