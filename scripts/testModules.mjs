import { readFileSync } from 'node:fs';
import ts from 'typescript';
export const moduleUrl = (source) => `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
export function compiled(path, replacements = {}) {
  let source = ts.transpile(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX
  });
  for (const [name, url] of Object.entries(replacements)) source = source.replaceAll(`'${name}'`, JSON.stringify(url)).replaceAll(JSON.stringify(name), JSON.stringify(url));
  return moduleUrl(source);
}
