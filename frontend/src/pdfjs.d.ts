// pdf.js, fetched only when a PDF is kept for the border (lib/borderCopy.ts): its legacy build, for older iPhones
declare module "pdfjs-dist/legacy/build/pdf.mjs";
declare module "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url" { const url: string; export default url; }
