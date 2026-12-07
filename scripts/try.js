// Try the engine from the terminal (macOS, no Node needed):
//   osascript -l JavaScript scripts/try.js hello world problem
ObjC.import('Foundation');

function read(path) {
  return $.NSString.stringWithContentsOfFileEncodingError(path, $.NSUTF8StringEncoding, null).js;
}

function run(argv) {
  const dir = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  eval(read(dir + '/src/engine.js'));
  const E = globalThis.KatakanaEngine;
  const conv = new E.Converter(read(dir + '/data/cmudict.txt'));
  return argv
    .map((w) => {
      const r = conv.convert(w);
      return `${w.padEnd(14)} ${r.kana}${r.guessed ? '  (guessed)' : ''}  [${E.toRomaji(r.kana)}]`;
    })
    .join('\n');
}
