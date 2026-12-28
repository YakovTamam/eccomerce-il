/* eslint-disable @typescript-eslint/no-require-imports */
const { open } = require("./run.cjs"),
  C = require("./cars.cjs"),
  fs = require("fs");
(async () => {
  const o = await open("bake.js");
  await Promise.all(
    Object.entries(C).map(async ([id, c]) => {
      const p = await o.page(),
        f = fs.readdirSync("m/" + c.src).find((x) => x.endsWith(".gltf"));
      console.log(
        id,
        JSON.stringify(
          await p.evaluate(
            ([id, f, c]) => bake(id, f, c),
            [
              id,
              `/m/${c.src}/${f}`,
              {
                len: c.len,
                drop: c.drop?.source,
                wheel: c.wheel.source,
                doors: c.doors,
              },
            ],
          ),
        ),
      );
      await p.close();
    }),
  );
  await o.close();
})();
