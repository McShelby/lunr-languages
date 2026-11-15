var test = require('node:test');
var describe = test.describe;
var it = test.it;
var assert = require('assert');
var path = require('path');
var childProcess = require('child_process');

var wordcutFile = path.join(__dirname, '..', '..', 'wordcut.js');

function freshWordcut() {
    delete require.cache[require.resolve(wordcutFile)];
    return require(wordcutFile);
}

describe("wordcut.js", function () {
    it("should load its dictionary for any path passed to init, as 1.x did", function () {
        var wordcut = freshWordcut();
        // a path that matches no bundled file, without the default dictionary: 1.x ignored the path
        wordcut.init('/no/such/dict.txt');
        assert.equal(wordcut.cut('สวัสดีชาวบ้าน'), 'สวัสดี|ชาว|บ้าน');
    });

    it("should not treat the path passed to init as a pattern", function () {
        // a path with many * that matches no bundled file took exponential time with a regex per *;
        // in a child process, so a regression fails at the time limit instead of hanging the test run
        var script = 'var w = require(' + JSON.stringify(wordcutFile) + ');' +
            'w.init("/wordcut/data/" + "*".repeat(20) + "Z");' +
            'process.stdout.write(w.cut("สวัสดีชาวบ้าน"));';
        var result = childProcess.spawnSync(process.execPath, ['-e', script], { encoding: 'utf8', timeout: 10000 });
        assert.equal(result.signal, null, 'init did not return within 10 s');
        assert.equal(result.status, 0, result.stderr);
        assert.equal(result.stdout, 'สวัสดี|ชาว|บ้าน');
    });

    it("should add the words passed to init", function () {
        var wordcut = freshWordcut();
        wordcut.init(undefined, true, ['กขคงจ']);
        assert.equal(wordcut.cut('กขคงจสวัสดี'), 'กขคงจ|สวัสดี');
    });
});
