// Dependency-free project rules, parsed with the already-pinned TypeScript compiler.
// This is not ESLint: type errors are checked separately by npm run typecheck.
import { readdir, readFile } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_EXTENSIONS = new Set(['.js', '.mjs', '.cjs', '.ts', '.mts', '.cts']);

async function walk(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      result.push(...await walk(path));
    } else if (entry.isFile() && SOURCE_EXTENSIONS.has(extname(entry.name))) {
      result.push(path);
    }
    // Never follow symbolic links to arbitrary directories outside web/.
  }
  return result;
}

export async function collectSourceFiles(root = ROOT) {
  const paths = [
    join(root, 'vite.config.js'),
    ...await walk(join(root, 'src')),
    ...await walk(join(root, 'scripts')),
  ];
  return paths.sort();
}

export function inspectSource(file, content) {
  const extension = extname(file);
  const kind = ['.ts', '.mts', '.cts'].includes(extension)
    ? ts.ScriptKind.TS
    : ts.ScriptKind.JS;
  const tree = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true, kind);
  const findings = [];
  const add = (start, rule, message) => {
    const position = tree.getLineAndCharacterOfPosition(start);
    findings.push({ file, line: position.line + 1, column: position.character + 1, rule, message });
  };

  for (const diagnostic of tree.parseDiagnostics) {
    add(diagnostic.start ?? 0, 'syntax', ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
  }

  // Conflict markers must not be committed; inspect physical lines too.
  let offset = 0;
  for (const line of content.split(/\r?\n/u)) {
    if (/^(?:<{7}(?: .*)?|={7}|>{7}(?: .*)?)$/u.test(line)) {
      add(offset, 'conflict-marker', 'Unresolved Git conflict marker');
    }
    offset += line.length + 1;
  }

  function visit(node) {
    if (ts.isDebuggerStatement(node)) {
      add(node.getStart(tree), 'debugger', 'Remove debugger statement');
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)
        && ['eval', 'Function'].includes(node.expression.text)) {
      add(node.getStart(tree), 'dynamic-code', 'Dynamic code evaluation is forbidden');
    }
    if (ts.isNewExpression(node) && ts.isIdentifier(node.expression)
        && node.expression.text === 'Function') {
      add(node.getStart(tree), 'dynamic-code', 'Dynamic code evaluation is forbidden');
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return findings;
}

export async function lintProject(root = ROOT) {
  const paths = await collectSourceFiles(root);
  if (paths.length < 2) {
    throw new Error('Web sources were not found; refusing to report an empty PASS');
  }
  const findings = [];
  for (const path of paths) {
    const content = await readFile(path, 'utf8');
    findings.push(...inspectSource(relative(root, path), content));
  }
  return { fileCount: paths.length, findings };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { fileCount, findings } = await lintProject();
    for (const issue of findings) {
      console.error(`${issue.file}:${issue.line}:${issue.column} [${issue.rule}] ${issue.message}`);
    }
    if (findings.length) {
      console.error(`Web lint: ${findings.length} issue(s) in ${fileCount} files`);
      process.exitCode = 1;
    } else {
      console.log(`Web lint: ${fileCount} JavaScript/TypeScript files parsed; no forbidden constructs`);
    }
  } catch (error) {
    console.error('Web lint failed:', error);
    process.exitCode = 1;
  }
}
