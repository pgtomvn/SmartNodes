// Gói gửi lên itch.io: đủ file game cần, không kèm đồ thừa, và zip mở được.
import test from "node:test";
import assert from "node:assert/strict";
import { inflateRawSync, crc32 } from "node:zlib";
import { check, gameFiles, zip } from "../../tools/itch.mjs";

const files = gameFiles();

test("gói có đủ năm trang, bộ nhận tay, hình và nhạc", () => {
  for (const f of ["index.html", "map.html", "code.html", "policy.html", "stage.html", "js/fit.js", "js/fingers.js", "js/handWorker.js", "js/pixel/codeScene.js", "css/pixel.css", "assets/pixel/stickers.png", "assets/audio/a-home.ogg"]) assert.ok(files.includes(f), f);
});

test("gói không kèm test, tài liệu, model 3D hay công cụ, và nằm trong giới hạn của itch.io", () => {
  assert.deepEqual(files.filter((f) => /^(tests|docs|tools|assets\/models|\.)|\.(glb|mp3|md)$|toyKit|vinyl|toyDragon/.test(f)), []);
  assert.ok(check(files) > 1e6);
});

test("zip giữ đúng tên có dấu gạch chéo xuôi và đúng nội dung", () => {
  const want = [["index.html", Buffer.from("<p>chào</p>")], ["js/a.js", Buffer.from("1;".repeat(500))]], data = zip(want);
  let at = 0;
  for (const [name, body] of want) {
    assert.equal(data.readUInt32LE(at), 0x04034b50);
    const packed = data.readUInt32LE(at + 18), long = data.readUInt16LE(at + 26);
    assert.equal(data.toString("utf8", at + 30, at + 30 + long), name);
    const got = inflateRawSync(data.subarray(at + 30 + long, at + 30 + long + packed));
    assert.deepEqual(got, body);
    assert.equal(data.readUInt32LE(at + 14), crc32(body));
    at += 30 + long + packed;
  }
});
