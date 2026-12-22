"""离线验收：用临时样片和本地替身，绝不调用外部生成服务。"""
import contextlib
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "samples" / "tools"))
import assets
import library


class LibraryTests(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        root = Path(work.name)
        for module in (assets, library):
            mock = patch.object(module, "SAMPLES", root)
            mock.start()
            self.addCleanup(mock.stop)
        self.sample = root / "G-test"
        self.sample.mkdir()
        self.manifest = self.sample / "assets.json"

    def write(self, items):
        self.manifest.write_text(json.dumps({"items": items}), encoding="utf-8")

    def build(self, **options):
        with contextlib.redirect_stdout(io.StringIO()):
            return assets.build("G-test", **options)

    def test_catalog(self):
        data = library.catalog()
        library.check(data)
        for key, entry in data["items"].items():
            for name, box in entry.get("crops", {}).items():
                path, origin, _ = library.resolve(key + "#" + name)
                with Image.open(path) as im:
                    self.assertEqual(im.size, tuple(box[2:]))
                self.assertEqual(origin["crop"], box)
        with self.assertRaises(ValueError):
            library.resolve("prop/laptop#unknown")
        data["items"]["prop/laptop"]["sha256"] = "corrupt"
        with self.assertRaises(ValueError):
            library.lookup(data, "prop/laptop")

    def test_direct_and_changed_source(self):
        item = {"file": "assets/host.png", "library": "character/real-female-b2#upper"}
        self.write([item])
        with patch.object(assets.gen, "generate", side_effect=AssertionError):
            self.assertTrue(self.build())
            self.assertTrue(self.build(check=True))
            first = self.manifest.read_bytes()
            self.assertTrue(self.build())
            self.assertEqual(first, self.manifest.read_bytes())
            host = json.loads(first)["items"][0]
            self.assertEqual(host["kind"], "生图")
            self.assertEqual(host["library_sources"][0]["crop"], [29, 0, 319, 521])
            host["library"] = "prop/laptop#side"
            self.write([host])
            self.assertFalse(self.build(check=True))
            self.assertTrue(self.build(force=True, only=[item["file"]]))
            with Image.open(self.sample / item["file"]) as im:
                self.assertEqual(im.size, (591, 580))

    def test_grid_and_alternate_views(self):
        data = library.catalog()["items"]
        for key, item in data.items():
            if "grid" in item:
                boxes = library.crops(item)
                self.assertEqual(list(boxes), [str(i+1) for i in range(len(boxes))])
                for x, y, w, h in boxes.values():
                    self.assertGreater(min(w, h), 0)
                    self.assertLessEqual(x+w, item["size"][0])
                    self.assertLessEqual(y+h, item["size"][1])
        self.assertNotEqual(data["character/cat"]["identity"], data["character/cat-anthro"]["identity"])
        with self.assertRaises(ValueError):
            library.resolve("scene/cafe/angles#10")
        self.write([
            {"file": "assets/face.png", "library": "character/female-a/expressions#2"},
            {"file": "assets/view.png", "library": "scene/park/angles#5"},
            {"file": "assets/studio.jpg", "library": "scene/lecture-studio/strip"},
        ])
        self.assertTrue(self.build())
        self.assertTrue(self.build(check=True))
        face, view, studio = json.loads(self.manifest.read_text())["items"]
        self.assertEqual(face["library_sources"][0]["crop"], [364, 3, 356, 554])
        self.assertEqual(view["library_sources"][0]["crop"], [457, 284, 387, 278])
        self.assertNotIn("crop", studio["library_sources"][0])

    def test_ordered_refs_and_video(self):
        self.write([
            {"file": "assets/phone.png", "library": "prop/phone"},
            {"file": "assets/frame.jpg", "kind": "生图", "model": "test", "prompt": "镜头",
             "ref": "assets/phone.png", "references": ["library:character/real-female-a1#upper",
                                                     "assets/phone.png", "library:scene/cafe"]},
        ])
        cafe = library.resolve("scene/cafe")[0]
        with patch.object(assets.gen, "generate", return_value=(cafe, None)) as generate:
            self.assertTrue(self.build())
            generate.assert_called_once()
            refs = generate.call_args.args[-1]["refs"]
            self.assertEqual([Path(p).name for p in refs], ["130-22-362-467.png", "phone.png", "main.png"])
        self.assertTrue(self.build(check=True))
        item = {"file": "assets/video.mp4", "ref": "assets/phone.png", "last": "assets/frame.jpg"}
        refs, _ = assets.image_references("G-test", self.sample, item)
        self.assertEqual([Path(p).name for p in refs], ["phone.png", "frame.jpg"])
        item["ref"] = "library:prop/phone"
        with self.assertRaises(ValueError):
            assets.image_references("G-test", self.sample, item)

    def test_reject_wrong_class_and_escape(self):
        for sid, file in [("T-test", "assets/ref.png"), ("C-test", "assets/ref.png"),
                          ("G-test", "assets/../../outside.png")]:
            with self.assertRaises(ValueError):
                assets.from_library(sid, {"library": "prop/tablet"}, self.sample / file, self.sample)


if __name__ == "__main__":
    unittest.main()
