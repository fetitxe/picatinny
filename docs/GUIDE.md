# Picatinny · Civil modular mounts

[Open the editor](https://fetitxe.github.io/picatinny/) · [Open with metrics disabled](https://fetitxe.github.io/picatinny/?analytics=off) · [Guía en español](../README.md)

Choose English in the top bar. The editor runs locally in a browser with WebGL 2 and WebAssembly. A project can contain one Rail, one Clamp or one of each. The local build also supports a removable stop at either end of the Rail or at both ends.

The public P0 site and the local **0.18.0** candidate have different capabilities. Check the version in the footer of the candidate. Start it with `npm ci`, `npm run build` and `npm run preview`, then open the [local editor](http://127.0.0.1:4186/picatinny/). The [release report in Spanish](ETAPA-P1-12.md) records the digital checks. Physical fit and strength remain untested.

## Explore the eight examples

Open **Library → Examples** and choose **Open copy**. The first four examples cover the [Rail](../public/example-rail.json), [AMPS and cable ties](../public/example-fixings.json), [basic assembly](../public/example-assembly.json) and [mixed fastenings](../public/example-project.json). The remaining examples exercise the new options.

| Example | What to inspect |
|---|---|
| [Lugs with an AMPS pattern](../public/example-lugs.json) | Change the layout on one side and inspect the material around the four holes. |
| [Tape and two magnets](../public/example-faces.json) | Turn the Rail over and section the recesses to inspect their floors. |
| [Clamp with hand knob](../public/example-knob.json) | Find the two grip zones on each half and inspect the knob clearance. |
| [Seven-part assembly](../public/example-complete.json) | Isolate the tube bridge, the three Clamp bodies and the two stops. The cam washer overhang warning is intentional. Check the space available on the real device. |

Before switching versions, download the project and the collection separately. Keep the original v1–v4 files for P0. P1 reads projects v1–v11 and collections v1. Projects are limited to 64 KiB, collections to 100 entries and 1 MiB. Geometry downloads allow 16 MiB per file and 32 MiB per ZIP. If STEP fails, switch to STL and save your editable JSON.

## First project

1. Start with the Rail. Set the slot count or body length in millimetres. A change in count sets the minimum body length. For a length between steps the extra material is divided equally between the ends. End extensions add to the overall length.
2. Choose the minimal base or expand it. The two sides can grow independently. The fastening pattern and base are separate. If a cut does not fit, read the diagnostic and adjust the dimensions or the fastening group.
3. Add a Clamp from its tab. Move the split to vary the two continuous halves. The single M4 closure uses a slot for longitudinal location. Hardware is excluded from downloads.
4. Switch to the top or profile view, drag to rotate, right-drag to pan and use the wheel to zoom. Select a part in the scene or list. Isolate it, then use **Show and center all** to return to the complete project.
5. Save JSON to keep the project. Open the saved file to resume. A duplicate lets you try edits while keeping the original in memory. Save any work you want to keep before leaving.

## Download geometry in the local build

Choose **STL** for printing or **STEP** for an analytic solid in millimetres. STL is the default. The selector next to the download button applies to every geometry download. The CAD engine loads locally on the first STEP request (about 23 MB uncompressed). You can cancel, retry or switch back to STL. A failure in the CAD engine leaves the verified mesh and JSON available.

The main ZIP includes every physical part in its nominal position. Use the parts list for a group or a single file. Extract the archive and import the files into a shared coordinate frame with automatic centring disabled. Hiding, isolating, sectioning, exploding and moving a handle only affect inspection. The displayed volume comes from the STL mesh. It can differ slightly from the volume of an analytic solid. Keep the JSON to edit the project. STEP carries geometry without a native feature history. See the [coverage and reader tests](ETAPA-P1-11.md) in Spanish.

## Try a mixed design

Download the [example assembly](https://fetitxe.github.io/picatinny/example-project.json) from the guide and load it with the JSON file control. Select the Clamp and isolate half A to inspect the side access for the replaceable nut. Move a fastening into a reserved area. A diagnostic links to the affected field. A representable draft can still be saved, including its conflicts.

To keep edits, correct each conflict manually. Regenerating a group replaces its entire custom distribution with a fresh automatic one after confirmation. Other groups keep their edits. If the replacement fails, the original stays in place. All geometry downloads remain locked while a calculation is pending or an error remains.

The advanced correction applies to the full through-hole diameter or slot width. It starts at zero. The profile, M4 closure, seating geometry and inserts are protected. The exterior finish is automatic. No setting compensates for an unmeasured printer or material.

## Try the Clamp controls in the local build

1. Add the Clamp. Under **Transverse closure → Actuation**, choose **Hand knob** and accept the v11 copy. In **Assembled**, drag the slider from 0° to 360° to see one turn of the DIN 466 nut. The shaft stays in its slot.
2. Switch to **Cam lever**. From the top, compare 0°, 45° and 90°. Amber shows the space reserved for the sweep towards −Y. Check the washer overhang. **Show control** toggles the temporary guide. Opening the lever leaves the shaft in place.
3. At 78 mm wide the lever has no suitable bolt in this catalog. Save the draft, narrow the body or switch to the knob. The initial M4 × 30 restores the original seats. Both optional controls take a replaceable hex bolt from B and keep the fastenings in place.
4. Check hand clearance, real hardware, adjustment and the device separately. See the [commercial references](ACCIONAMIENTOS.md) and [P1-K test results](ETAPA-P1-10.md) in Spanish.

## Try segmented grip in the local build

1. Add the Clamp to the initial six-slot Rail. Under **Longitudinal grip**, select **Segmented** and accept the v10 copy. Two 10 mm zones share a 24 mm body. The dot marks the single M4. The closest zone to the body center takes the closure. Ties go to the lower X.
2. Use **Front** and **Section → X** to compare the closure at −5.0038 mm, the gap at +0.9962 mm and the second pad at +6.9962 mm. Section coordinates refer to the Rail. Zone and fastening centers refer to the Clamp.
3. Enter 4 mm for X2 to trigger a spacing error. Try 5 mm or choose **Regenerate zones** to replace only this set of centers. Through holes and side pockets need a complete pad. Top pockets may span gaps if at least 1 mm of floor remains. Check the other reservations after moving a pad.
4. Choose two or three pieces independently of the zone count. Use 2–6 equal zones of 10–120 mm with at least 1 mm between them and at each end. Six 10 mm zones need at least 67 mm of body and sufficient Rail length. The 0.5 mm relief under the continuous upper body is a digital convention.

See [P1-J checks and limitations](ETAPA-P1-9.md) in Spanish.

## Try the three-piece Clamp in the local build

1. Add a Clamp. Under **Transverse layout**, select **Three pieces** and accept the v9 copy. The two-piece split remains saved. In **Exploded**, sides A and B move along Y while center body C stays in place.
2. Select **Section → X**, enter the mounting coordinate shown in the list and choose **Profile**. On the initial six-slot Rail use −5.0038 mm. The open channel below C lines up with a single slot. The M4 × 30 enters from A. Withdraw it to replace the nut through B.
3. Add a disc magnet pocket and set its count to one to try a central recess. If a custom point loses its original face, check its destination. Assign the point explicitly, adjust its Y position or regenerate only that group. A footprint must stay on a single part.
4. Download the three individual STL files or a Clamp ZIP. With the initial Rail, the assembly ZIP contains four parts. Returning to **Two pieces** restores the split. Choose the saved original to undo all changes to the copy.

See the [P1-I measurements and limitations](ETAPA-P1-8.md) in Spanish. Hardware and physical fit remain untested.

## Fit a cylindrical seat in the local build

1. On the initial Rail select **Lower base → Tube seat** and accept the v8 copy. The starting tube diameter is 25 mm and the chord is 15.6718 mm. The thickness at the centre remains 3 mm. At the edges of the arc it reaches 5.761 mm. Choose **Profile** to inspect the seat.
2. Choose **Removable tube clamp**. Select **Expanded** and set the width to 56 mm or more for this tube. Place the bridge using X relative to the body centre. **Centre** resets X to zero.
3. Choose **Section**, axis X and position 0 mm to see both seats and the bolt passages. **Exploded** moves the bridge down along Z. The Rail ZIP includes two STL files. The Clamp remains available as a separate component.
4. Try a diameter of 15 mm. The initial chord no longer fits. Enter 12 mm to recover. Lugs cause a conflict that stays editable. Disable the tube clamp and seat or restore the expanded base.

The dashed circle represents a reference cylinder. Tube and hardware are excluded from downloads. Check M4 length, thread engagement, access and contact on real parts. See the [P1-H checks](ETAPA-P1-7.md) in Spanish.

## Try face pockets in the local build

1. On the initial six-slot Rail, choose **Adhesive tape** and accept the v7 copy. Select **View from below**. The recess starts at 30 × 12.4 × 0.3 mm. You can edit the length and choose 0° or 90°.
2. Add **Disc magnet**. The initial base is too thin for the two Ø10.3 × 3.2 mm pockets. Set its thickness to 4.2 mm to leave a 1 mm floor.
3. Start a fresh Rail, expand the base to 26 mm wide and set a thickness of 17 mm. Add **ARRI ⅜″ preparation**. Look from below for four holes, four radial slots and the Ø7.9375 × 16 mm pilot. The editor reserves a Ø22 mm contact area. **The STL is unthreaded.** Machine and measure the interface before use.
4. For a Clamp alone, set length to 46 mm, width to 48 mm and height to 27 mm. Leave the split centred. Choose two ARRI preparations, then **View from above**. Each half gets one preparation and a separate STL.

The plan keeps +Y up. The underside view shows +Y down. Positions use local coordinates. Each footprint must stay on continuous material, clear of the seam and the service paths. Moving a preparation makes the layout custom. Regenerate just that group to return to automatic placement. See the [dimensional notes](FIJACIONES-DE-CARA.md) and [P1-G checks](ETAPA-P1-6.md) in Spanish. Adhesion, retention and physical fit remain untested.

## Add mounting lugs in the local build

1. Choose **Rail → Lower base → Lugs** on the initial six-slot Rail. Accept the v6 copy. Each side starts with two uncut 18 × 16 mm lugs. The lugs share the core thickness and export as part of the Rail.
2. Select one or both sides. Set one to four lugs per active side. X is measured from the centre of the body. Editing one centre fixes the entire row. **Regenerate side** restores even spacing for that side after confirmation.
3. Add through holes and set the first X to zero. The plan highlights the gap. A hole and its complete reservation must fit on material. Restore X or regenerate the fastening group to resume exporting. Save JSON to keep a draft, including conflicts. Switching bases or disabling a side keeps custom centres.

The extended base with additional lugs remains a [feasibility study](OREJETAS-BASE-AMPLIADA.md).

## Add a sliding stop in the local build

1. Start with six slots. Set each desired Rail end to **None**. Open **Auxiliary components** and add a stop. On a project without lug settings, accept the v5 copy to keep the original available during this session. A second stop can occupy the opposite end. Projects with lug settings stay in v6.
2. Each 9.8 × 25.4 × 11 mm body projects 5.6 mm above the Rail. Slide it on without the screw from its own end. Align the hole with the first or last slot. Insert the M4 × 30 from −Y and fit the external nut on +Y. Remove both fasteners before sliding the stop out. The nominal hardware spans 34 mm. Allow extra room for tools and handling. Physical fit and retention remain untested.
3. Add a Clamp. **Exploded** moves the stops along X and the halves along Y. Reduce the slot count to four to see the left stop conflict. Returning to six slots clears it. A single slot can take either stop individually. Conflicts preserve both requests, even after removing the Rail. Save the draft as JSON and correct it before exporting geometry.

## Inspect the inside of a part in the local build

1. With the [v4 example](../public/example-project.json) open, choose **Exploded**. Adjust the distance per Clamp half. The Rail stays fixed.
2. Choose **Section**, then **Top**. Keep **−Z** and enter **3.6** mm. Isolate half A. Amber shows the material at the plane. Follow the side channel to the through hole. At **10** mm compare the open hole with the blind pocket. Click the **Keep** button to reverse the cut.
3. Use the slider, arrow keys or a project coordinate in millimetres. **Show and center all** keeps the inspection mode. Choose **Assembled** or press **Esc** in the viewer or inspection controls to restore all parts and exit inspection.

The inspection modes are alternatives. A new model revision opens assembled. Changing the view preserves edits and downloads always use complete parts in their original positions.

## Use the portable library in the local build

1. Choose **Library → Examples**. Use **Open copy** to start with one of the eight examples. Each copy is independent.
2. Under **My collection**, choose **Add current project**. Enter a title and optional comma-separated tags. Drafts that can be saved as JSON can also be added with their conflicts.
3. Search by title or tag and filter by component type. **Duplicate** creates another entry. **Edit details** changes the title and tags. To keep a design variant, open a copy, edit it and add the current project again.
4. **Download collection** includes all entries, even those hidden by filters. Use **Open collection** to load the file in another session. Loading the collection leaves the project in the editor untouched.

Download your collection before leaving or reloading the page. Only the language preference is stored in the browser. **Save JSON** and **Open JSON** apply to the individual project. The [v1 collection format](../public/library-v1.schema.json) accepts up to 100 entries and 1 MiB total. Each project keeps its own version and 64 KiB limit. Titles accept up to 80 characters and each entry can have up to eight distinct tags of up to 32 characters each.

## Download and verify

- Import STL in millimetres. One physical part corresponds to one STL. ZIP archives preserve the nominal relative positions and include hidden parts. An assembly with both stops and a two-piece Clamp yields five files, or six with the tube bridge. A three-piece Clamp adds one more. Hardware is excluded.
- JSON carries the editable project and its format and rule versions. It does not carry the mesh or camera. Optional controls use [v11](../public/project-v11.schema.json). Travel is temporary. Active and inactive zones use [v10](../public/project-v10.schema.json). **Continuous** keeps zone settings. **Remove zone settings** discards them after confirmation. The three-piece layout and pending face assignments use [v9](../public/project-v9.schema.json). Returning to the two-piece layout without pending assignments restores the format of the remaining features. Tube settings use [v8](../public/project-v8.schema.json), including when the seat is off. **Remove tube settings** restores the format of the remaining features after confirmation. Without tube settings, face pockets use [schema v7](../public/project-v7.schema.json), also in the library. Removing the last pocket restores the format for the remaining features. Lug settings use [v6](../public/project-v6.schema.json), stops alone use [v5](../public/project-v5.schema.json) and plain new supports use [v4](../public/project-v4.schema.json). Older examples are available for [v1](../public/example-rail.json), [v2](../public/example-fixings.json) and [v3](../public/example-assembly.json).
- There is no account or design upload. Only the language preference is stored when possible. The privacy panel reports whether optional Umami metrics are enabled. Connection metadata may reach the host and, if enabled, Umami. No design, measurements, filenames or form text are included in events.

This tool is for civil photography, observation and similar devices. It excludes weapon applications. The dimensional reference is MIL-STD-1913 with the 1999 change, converted to millimetres. Digital checks cover selected geometries. Physical fit, strength, service life and universal compatibility remain unverified. See the [acceptance report](ETAPA-6.md) and [dimensional references](REFERENCIAS.md) in Spanish.
