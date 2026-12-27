// npm test ile çalışır: node araclar/worklet.mjs [klasör]. Tarayıcıda ve testte görünmeyip telefonda çökerten iki hatayı arar.
// Arayüz iş parçacığında çalışan kodun çağırdığı her işlev 'worklet' işaretli mi? Kancalar her çizimde aynı sırada mı?
// İşaret unutulunca tarayıcıda her şey çalışır, telefonda uygulama çöker.
// Bir de çift dokunuşa açık kalan düğmeyi (twins) ve tema değişince eski kalan rengi (stale) bulur.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { parse } from '@babel/parser';
import babel from '@babel/traverse';

const traverse = babel.default ?? babel;
/** İçine verilen işlevi kendisi işaretleyenler */
const AUTO = new Set(['useAnimatedStyle', 'useAnimatedProps', 'useDerivedValue', 'useAnimatedReaction', 'useFrameCallback', 'useAnimatedScrollHandler', 'scheduleOnUI', 'runOnUI', 'runOnUISync', 'withTiming', 'withSpring', 'withDecay', 'withRepeat', 'usePanGesture', 'useTapGesture', 'useLongPressGesture', 'usePinchGesture', 'modify']);
/** Gesture.Pan().onUpdate(…) gibi zincirler */
const CHAIN = /^on(Begin|Start|Update|Change|End|Finalize|Touches\w+)$/;
/** Paylaşılan değerin, dizinin, sayının ve yazının kendi işlevleri; bunların dışındaki, dışarıdan gelen bir işlevdir */
const OWN = /^(get|set|modify|push|pop|slice|map|filter|forEach|reduce|some|every|find|findIndex|findLastIndex|indexOf|includes|concat|join|at|fill|sort|reverse|toFixed|toString|replace|split|padStart|startsWith|endsWith|charCodeAt|codePointAt)$/;
const SAFE = /^(react-native-reanimated|react-native-worklets)$/;
const isFn = n => !!n && /Function/.test(n.type);
const marked = n => isFn(n) && n.body.type === 'BlockStatement' && n.body.directives.some(d => d.value.value === 'worklet');
const read = code => parse(code, { sourceType: 'module', plugins: ['typescript', 'jsx'] });

/** Bir adın arkasındaki işlev; useCallback(…) içindeki de sayılır */
const fnOf = binding => {
  const node = binding.path.node;
  if (isFn(node)) return node;
  const init = node.type === 'VariableDeclarator' ? node.init : null;
  return isFn(init) ? init : init?.type === 'CallExpression' && isFn(init.arguments[0]) && /^useCallback$/.test(init.callee.name ?? '') ? init.arguments[0] : null;
};
/** Dosyanın dışarı verdiği işlevler: ad -> işaretli mi */
const exportsOf = ast => {
  const out = new Map();
  for (const n of ast.program.body) {
    const d = n.type === 'ExportNamedDeclaration' ? n.declaration : null;
    if (isFn(d)) out.set(d.id.name, marked(d));
    for (const v of d?.type === 'VariableDeclaration' ? d.declarations : []) if (isFn(v.init)) out.set(v.id.name, marked(v.init));
  }
  return out;
};

/** file -> kod; sorunları ve bakılan işlev sayısını verir */
export function check(files) {
  const asts = new Map([...files].map(([f, code]) => [f, read(code)]));
  const bad = [];
  let count = 0;
  const find = (from, source) => {
    const base = source.startsWith('@/') ? path.posix.join('src', source.slice(2)) : source.startsWith('.') ? path.posix.join(path.posix.dirname(from), source) : null;
    return base && [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find(x => asts.has(x));
  };
  for (const [file, ast] of asts) {
    const enter = p => {
      const up = p.findParent(x => x.isCallExpression() || x.isStatement());
      const callee = up?.isCallExpression() ? up.node.callee : null;
      const name = callee?.name ?? callee?.property?.name;
      const chain = !!callee?.property && CHAIN.test(name) && /^Gesture\./.test(files.get(file).slice(callee.start, callee.end));
      const plain = up?.isCallExpression() && /runOnJS(: |\()true/.test(files.get(file).slice(up.node.start, up.node.end));
      if (!marked(p.node) && !((AUTO.has(name) || chain) && !plain)) return;
      count++;
      p.traverse({
        CallExpression(c) {
          let root = c.node.callee;
          const direct = root.type === 'Identifier';
          while (root.type === 'MemberExpression' || root.type === 'OptionalMemberExpression') root = root.object;
          if (root.type !== 'Identifier') return;
          const binding = c.scope.getBinding(root.name);
          // Kendi içinde tanımlanan da onunla birlikte taşınır
          if (!binding || binding.path.findParent(x => x === p)) return;
          const say = why => bad.push(`${file}:${c.node.loc.start.line} ${root.name}: ${why}`);
          if (binding.kind === 'module') {
            const source = binding.path.parent.source.value;
            if (SAFE.test(source)) return;
            const own = find(file, source);
            const known = own ? exportsOf(asts.get(own)).get(binding.path.node.imported?.name) : undefined;
            if (direct ? !known : known === false || !own) say(`${source} içinden, işaretli değil`);
          } else {
            const fn = direct && fnOf(binding);
            const { id, init } = binding.path.node;
            // Özellik, useState'in ikinci yarısı, bir kancanın sonucu, ref.current: hepsi React'in işlevidir
            const outside = direct ? binding.kind === 'param' || /Pattern$/.test(id?.type) || init?.type === 'CallExpression' : !OWN.test(c.node.callee.property?.name);
            if (fn ? !marked(fn) : outside) say(fn ? 'işaretli değil' : 'dışarıdan gelen işlev doğrudan çağrılıyor, scheduleOnRN gerek');
          }
        },
      });
    };
    traverse(ast, { Function: { enter } });
  }
  return { bad: [...new Set(bad)], count };
}

/** Kancayı çağırabilen: bileşen ya da başka bir kanca. Adını atandığı yerden alır, memo(…) içindeyse onun atandığı yerden; varsayılan olarak dışa verilen adsız da olabilir */
const mayHook = fn => {
  const wrap = fn.parentPath.isCallExpression() && /^(memo|forwardRef)$/.test(fn.parent.callee.name ?? fn.parent.callee.property?.name) ? fn.parentPath : fn;
  return wrap.parentPath.isExportDefaultDeclaration() || /^(use)?[A-Z]/.test(fn.node.id?.name ?? wrap.parent.id?.name ?? '');
};
/** Koşulun, döngünün, erken dönüşün ardındaki, try ya da içteki bir işlev (map, dokunuş) içindeki kanca: sıra değişince React sayfanın yerine hata ekranı koyar */
export function hooks(files) {
  const bad = [];
  const leaves = n => n?.type === 'ReturnStatement' || (n?.type === 'BlockStatement' && n.body.some(leaves)) || (n?.type === 'IfStatement' && (leaves(n.consequent) || leaves(n.alternate)));
  for (const [file, code] of files)
    traverse(read(code), {
      CallExpression(p) {
        const { name } = p.node.callee;
        const fn = /^use[A-Z]/.test(name ?? '') && p.getFunctionParent();
        if (!fn) return;
        const say = why => void bad.push(`${file}:${p.node.loc.start.line} ${name}: ${why}`);
        if (!mayHook(fn)) return say('bileşenin değil, içindeki bir işlevin içinde');
        for (let c = p; c.parentPath !== fn; c = c.parentPath) {
          const { type } = c.parent;
          if ((type === 'LogicalExpression' && c.key === 'right') || (/^(ConditionalExpression|IfStatement)$/.test(type) && c.key !== 'test') || type === 'SwitchCase') return say('koşulun ardında');
          if (/^(For|While|DoWhile)/.test(type) && c.key === 'body') return say('döngünün içinde');
          if (type === 'TryStatement') return say('try içinde');
          if (c.listKey === 'body' && c.parentPath.parentPath === fn && c.container.slice(0, c.key).some(leaves)) return say('erken dönüşün ardında');
        }
      },
    });
  return bad;
}

/** Koşulun iki kolunda aynı yerde duran iki düğmeyi React tek bileşen sayar: çift dokunuşun ikincisi ötekine gider (useOwn, motion.tsx) */
export function twins(files) {
  const bad = [];
  const tag = n => (n?.type === 'JSXElement' ? n.openingElement.name.name : n?.type);
  const has = (n, name) => n.type === 'JSXElement' && n.openingElement.attributes.some(a => a.name?.name === name);
  const inside = n => (n.children ?? []).filter(c => c.type !== 'JSXText' || c.value.trim()).map(c => (c.type === 'JSXExpressionContainer' ? c.expression : c)).filter(c => c.type !== 'JSXEmptyExpression');
  const arms = n => (n.type === 'ConditionalExpression' ? [n.consequent, n.alternate].flatMap(arms) : [n]);
  const meet = (a, b) => (!b || tag(a) !== tag(b) || !/^JSX/.test(a.type) || has(a, 'key') || has(b, 'key') ? [] : has(a, 'onPress') ? [b] : inside(a).flatMap((x, i) => meet(x, inside(b)[i])));
  for (const [file, code] of files)
    traverse(read(code), {
      ConditionalExpression(p) {
        // İç içe koşul en dıştakiyle birlikte bakılır
        if (p.parent.type === 'ConditionalExpression' && p.key !== 'test') return;
        const all = arms(p.node);
        all.forEach((a, i) => all.slice(i + 1).forEach(b => meet(a, b).forEach(n => bad.push(`${file}:${n.loc.start.line} <${tag(n)}>: koşulun öteki kolundaki düğmeyle aynı sayılıyor, birine key ver`))));
      },
    });
  return [...new Set(bad)];
}

/** Dosya açılırken bir kez okunan renk ya da yazı biçimi: C ve s yerinde değiştiğinden tema değişince eskisi kalır (kit.tsx) */
export function stale(files) {
  const bad = [];
  for (const [file, code] of files)
    traverse(read(code), {
      MemberExpression(p) {
        const { object, property } = p.node;
        if (/^[Cs]$/.test(object.name ?? '') && !p.getFunctionParent() && /(^|\/)kit$/.test(p.scope.getBinding(object.name)?.path.parent.source?.value ?? '')) bad.push(`${file}:${p.node.loc.start.line} ${object.name}.${property.name}: işlevin dışında okunuyor`);
      },
    });
  return bad;
}

const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []));
// Denetimin kendisi: işareti silinen yardımcıyı ve doğrudan çağrılan her türlü React işlevini görür, doğrusuna karışmaz
const sample = (mark, call) => check(new Map([['src/a.ts', `export function help(x: number) { ${mark} return x; }`], ['src/b.tsx', `import { help } from './a'; import { scheduleOnRN } from 'react-native-worklets'; export function B(props: { tell: () => void }) { const { tell } = props; const [a, setA] = useState(0); const go = useThing(); const ref = useRef(null); const x = useSharedValue(0); useAnimatedStyle(() => { ${call} return { opacity: help(1) }; }); }`]])).bad.length;
const works = sample("'worklet';", 'scheduleOnRN(tell); x.set(x.get() + [a].length);') === 0 && sample('', 'scheduleOnRN(tell);') === 1 && ['tell();', 'props.tell();', 'setA(1);', 'go();', 'ref.current();', 'x.set(withRepeat(withTiming(1), 2, true, () => { tell(); }));'].every(call => sample("'worklet';", call) === 1);
const page = body => hooks(new Map([['src/a.tsx', `export function A({ on }: { on: boolean }) { ${body} return null; }`]])).length;
const fine = hooks(new Map([['src/a.tsx', 'const A = memo(() => useB(1)); const useC = (x: number) => { useB(x); }; const D = forwardRef(function D() { return useB(1); }); export default () => { useC(1); return null; };']])).length;
const sees = page('const a = useB(on) && on; const c = [useB(1), !useB(2)].every(Boolean); if (useB(3)) go(); useE(() => { try { go(); } catch {} });') === 0 && fine === 0 &&
  ['go(on && useB(on));', 'const a = on ? useB(1) : 2;', 'if (on) useB(1);', 'if (!on) return null; useB(1);', 'for (const x of y) useB(x);', 'const Rows = y.map(x => useB(x));', 'try { useB(1); } catch { go(); }', 'try { go(); } finally { useB(1); }', 'const press = () => { useB(1); };', 'go(<B onPress={() => useB(1)} />);', 'function press() { useB(1); }'].every(x => page(x) === 1);
const pair = body => twins(new Map([['src/a.tsx', `export const A = () => <View>{${body}}</View>;`]])).length;
const splits = pair('a ? <Pill key="x" onPress={x} /> : b ? <Pill onPress={y} /> : <Press onPress={z} />') === 0 && ['a ? <Pill onPress={x} /> : <Pill onPress={y} />', 'a ? <Pill key="x" onPress={x} /> : b ? <Pill onPress={y} /> : <Pill onPress={z} />', 'a ? <><Text /><Pill onPress={x} /></> : <><Text />{/* */}<Pill onPress={y} /></>'].every(x => pair(x) === 1);
const once = body => stale(new Map([['src/a.tsx', `import { C, s } from './kit'; ${body}`]])).length;
const fades = once('const a = () => ({ color: C.ink }); export const B = () => <Text style={s.body} />;') === 0 && once('const a = { color: C.ink };') === 1 && once('const b = [s.body];') === 1;
process.chdir(process.argv[2] ?? '.');
const files = new Map(walk('src').map(f => [f, readFileSync(f, 'utf8')]));
const { bad, count } = check(files);
const loose = hooks(files);
const same = twins(files);
const old = stale(files);
if (!works || !sees || !splits || !fades) console.log('HATA denetim kendi örneğini göremedi');
[...bad, ...loose].forEach(b => console.log('HATA telefonda çöker:', b));
same.forEach(b => console.log('HATA çift dokunuş karışır:', b));
old.forEach(b => console.log('HATA tema değişince eski rengi kalır:', b));
if (works && !bad.length) console.log(`tamam arayüz iş parçacığındaki ${count} işlev yalnızca işaretli işlev çağırıyor`);
if (sees && !loose.length) console.log('tamam kancalar koşulun, döngünün ve erken dönüşün ardında, try ya da içteki bir işlevin içinde değil');
if (splits && !same.length) console.log('tamam yerinde başka düğmeye dönüşen düğme ayrı sayılıyor');
if (fades && !old.length) console.log('tamam renkler ve yazı biçimleri her çizimde yeniden okunuyor');
process.exitCode = works && sees && splits && fades && !bad.length && !loose.length && !same.length && !old.length ? 0 : 1;
