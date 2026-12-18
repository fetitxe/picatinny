# Picatinny · Civil modular mounts

[Open the editor](https://fetitxe.github.io/picatinny/) · [Open with metrics disabled](https://fetitxe.github.io/picatinny/?analytics=off) · [Guía en español](../README.md)

Choose English in the top bar. The editor runs locally in a browser with WebGL 2 and WebAssembly. A project can contain one Rail, one Clamp or one of each. The Auxiliary components tab is reserved for later work.

## First project

1. Start with the Rail. Set the slot count or body length in millimetres. A change in count sets the minimum body length. For a length between steps the extra material is divided equally between the ends. End extensions add to the overall length.
2. Choose the minimal base or expand it. The two sides can grow independently. The fastening pattern and base are separate. If a cut does not fit, read the diagnostic and adjust the dimensions or the fastening group.
3. Add a Clamp from its tab. Move the split to vary the two continuous halves. The single M4 closure uses a slot for longitudinal location. Hardware is excluded from downloads.
4. Switch to the top or profile view, drag to rotate, right-drag to pan and use the wheel to zoom. Select a part in the scene or list. Isolate it, then use **Show and center all** to return to the complete project.
5. Save JSON to keep the project. Open the saved file to resume. A duplicate lets you try edits while keeping the original in memory. Save any work you want to keep before leaving.

## Try a mixed design

Download the [example assembly](https://fetitxe.github.io/picatinny/example-project.json) from the guide and load it with the JSON file control. Select the Clamp and isolate half A to inspect the side access for the replaceable nut. Move a fastening into a reserved area. A diagnostic links to the affected field. A representable draft can still be saved, including its conflicts.

To keep edits, correct each conflict manually. Regenerating a group replaces its entire custom distribution with a fresh automatic one after confirmation. Other groups keep their edits. If the replacement fails, the original stays in place. All geometry downloads remain locked while a calculation is pending or an error remains.

The advanced correction applies to the full through-hole diameter or slot width. It starts at zero. The profile, M4 closure, seating geometry and inserts are protected. The exterior finish is automatic. No setting compensates for an unmeasured printer or material.

## Download and verify

- Import STL in millimetres. One physical part corresponds to one STL. ZIP archives preserve the nominal relative positions and include hidden parts. A complete assembly yields the Rail and both Clamp halves.
- JSON carries the editable project and its format and rule versions. It does not carry the mesh or camera. Current projects use [schema v4](../public/project-v4.schema.json). Older examples are available for [v1](../public/example-rail.json), [v2](../public/example-fixings.json) and [v3](../public/example-assembly.json).
- There is no account or design upload. Only the language preference is stored when possible. The privacy panel reports whether optional Umami metrics are enabled. Connection metadata may reach the host and, if enabled, Umami. No design, measurements, filenames or form text are included in events.

This tool is for civil photography, observation and similar devices. It excludes weapon applications. The dimensional reference is MIL-STD-1913 with the 1999 change, converted to millimetres. Digital checks cover selected geometries. Physical fit, strength, service life and universal compatibility remain unverified. See the [acceptance report](ETAPA-6.md) and [dimensional references](REFERENCIAS.md) in Spanish.
