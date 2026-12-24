# Fredrik and his daughter in 3D

These scripts model the two figures that walk through the home page and write them to `public/figure.glb` and `public/daughter.glb`. The site only needs those files, so nothing here runs when it is built.

```sh
figure/build.sh
```

You need [Blender](https://www.blender.org/) 5.3 on your `PATH`, git, curl, unzip and Node. The first run downloads about 280 MB into `figure/sources` and simulates how the polo falls; after that a build takes about half a minute. If a download breaks off, delete `figure/sources` and start again.

## Where to change what

| File                                | What it holds                                                       |
| ----------------------------------- | ------------------------------------------------------------------- |
| `head.py`                           | His head and his hair, built from a few round shapes                |
| `skeleton.py`                       | The height of his body and the bones the site turns                 |
| `clothes.py`, `drape.py`            | The polo and how it falls, the jeans and the shoes                  |
| `gear.py`                           | Backpack, shoulder bag, beanie and scarf                            |
| `paint.py`, `atlas.py`              | The colours, and the one texture they all share                     |
| `person.py`, `makehuman.py`         | The body in the pose he is modelled in, and MakeHuman's file format |
| `build.py`                          | Puts everything together and exports it                             |
| `daughter.py`                       | His daughter: her face, pigtails, dress and trousers                |
| `components/walk/world/figure.ts`   | The site's side: how he walks, rides, pushes and holds his cup      |
| `components/walk/world/daughter.ts` | How she sits in the pram, climbs out, grows and holds his hand      |

`VERSION` at the top of `head.py` says which of the heads in `VERSIONS` he gets. Another head can be higher or lower; the speech bubble in `components/walk/station.tsx` has to follow.

He is 1.8 units tall, faces +x and stands on y = 0. His head is about a third larger than life, like a toy's, so that his face can still be read on a phone. The site finds bones and outfits by their names.

## Sources and licences

- Base mesh, sliders, rig and skin weights: [MakeHuman](https://github.com/makehumancommunity/makehuman), commit `a8bc2d5`, [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- Shirt and jeans pattern, shoe shape and denim texture: [MakeHuman system assets](http://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip), CC0.
- Head, hair, collar, bags, beanie, scarf and all other colours are made by these scripts.
- Packed with [gltfpack](https://github.com/zeux/meshoptimizer) 1.3.0 (MIT), which is not part of the site.
