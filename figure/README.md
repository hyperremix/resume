# Fredrik in 3D

These scripts model the figure that walks through the home page and write him to `public/figure.glb`. The site only needs that file, so nothing here runs when it is built.

```sh
figure/build.sh
```

You need [Blender](https://www.blender.org/) 5.3 on your `PATH`, git, curl, unzip and Node. The first run downloads about 280 MB into `figure/sources` and simulates how the polo falls; after that a build takes about half a minute. If a download breaks off, delete `figure/sources` and start again.

## Where to change what

| File                              | What it holds                                                       |
| --------------------------------- | ------------------------------------------------------------------- |
| `likeness.json`                   | MakeHuman's sliders for his face, fitted to a portrait              |
| `face.py`                         | What makes that face a drawn one: bigger eyes, no creases           |
| `skeleton.py`                     | His height, the size of his head and the bones the site turns       |
| `head.py`                         | The haircut                                                         |
| `clothes.py`, `drape.py`          | The polo and how it falls, the jeans and the shoes                  |
| `gear.py`                         | Backpack, shoulder bag, beanie and scarf                            |
| `paint.py`, `atlas.py`            | The colours, and the one texture they all share                     |
| `person.py`, `makehuman.py`       | The body in the pose he is modelled in, and MakeHuman's file format |
| `build.py`                        | Puts everything together and exports it                             |
| `components/walk/world/figure.ts` | The site's side: how he walks, rides, pushes and holds his cup      |

He is 1.7 units tall, faces +x and stands on y = 0. His head is 17 % larger than life so that his face can still be read on a phone. The site finds bones and outfits by their names.

## Sources and licences

- Base mesh, sliders, rig and skin weights: [MakeHuman](https://github.com/makehumancommunity/makehuman), commit `a8bc2d5`, [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- Shirt and jeans pattern, shoe shape, eyes, eyebrows, and the skin and denim textures: [MakeHuman system assets](http://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip), CC0.
- Hair, collar, bags, beanie, scarf and all other colours are made by these scripts.
- Packed with [gltfpack](https://github.com/zeux/meshoptimizer) 1.3.0 (MIT), which is not part of the site.
