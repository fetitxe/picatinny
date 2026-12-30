# Picatinny · Civil modular mounts

**ALPHA WOLVES TACTICAL** · A self-managed project founded by Alpha Wolves. *Autonomy, together.*

Picatinny P3 opens in English at `/picatinny/` and in Spanish at `/picatinny/es/`. Use the language selector to keep your current work open. The camera example downloads as a v23 JSON project. [Integration checks in Spanish](SEO-P3-4.md)

**Before printing**, inspect the sliced layers near the ends of elongated holes. If an end opens up in the slicer, move the hole inward and check again. In P3.6, all 13 previously rejected long rails passed STEP verification. Keep the original P2 files if you need to return to P2. It cannot open v23 projects. [P3.6 checks in Spanish](ETAPA-P3-6.md) [CAD and slicing checks in Spanish](ETAPA-P3-5.md)

**Picatinny P3 · 0.31.0.** [Assembly sheet, verification report in Spanish](ETAPA-P3-4.md). [Start with a task, verification report in Spanish](ETAPA-P3-3.md). [Review and test results in Spanish](REVISION-PRE-P3.md). Use **Preview in 3D** before adding a group. Cancel to recover the current project. Exports remain disabled during preview.

Choose **Assembly sheet** to see the applied parts, expected files, separate supplies, assembly order and measurements to check. Choose **Print** for a copy. A draft lists issues to correct. Save the JSON separately to keep editing later.

[Open the editor](https://fetitxe.github.io/picatinny/) · [Open with metrics disabled](https://fetitxe.github.io/picatinny/?analytics=off) · [Guía en español](../README.md)

Choose English in the top bar. The editor runs locally in a browser with WebGL 2 and WebAssembly. A project can contain one Rail, one Clamp or one of each. The Rail also supports a removable stop at either end of the Rail or at both ends.

**Camera mounts.** The commercial camera head interface is retained. A generated joint is deferred and weight relief stays disabled for all four Clamp variants. See the [acceptance report](ETAPA-P2-8.md) and [IP review](REVISION-PI.md) in Spanish.

### Start with a task in P3

Choose **Surface**, **Object** or **Assembly**, or go straight to editing. **Library → By task** and the configuration guide open the same 21 examples. Each entry describes the result, measurements to check and number of parts.

- **Surface → Mount a Rail on a tube** uses the outside diameter and tie cross-section. The ZIP contains the Rail and the lower bridge.
- **Object → Cover a cable with a lid** uses the cable diameter and clearance above it.
- **Assembly → Combine a Rail and a Clamp** shows the support length and space for the object.

**Open copy** keeps your previous project in the tab. **Back to my project** restores it, including a duplicate or a draft with conflicts. Switching examples keeps the same return point. Save any edits to the example as JSON before returning. Download your edited collection separately. Closing or reloading the tab clears its memory.

The [P2 collection](../public/collection-p2.json) contains projects updated to v23. Importing it replaces your in-memory collection. P3 can open each example individually. Projects v1–v22 are converted to [v23](../public/project-v23.schema.json) when saved. P2 cannot open v23.

The inventory allows up to 16 parts and 16 MiB of meshes in total. If the mesh calculation times out after 15 seconds, save the JSON and choose **Recalculate**. If STEP times out after 60 seconds, retry or select STL.

**Camera orientation study · P2.7.** Open the [AMPS example](ejemplo-p2-7.json) in the editor. The two-piece Clamp uses four blind M4 insert pockets with the pattern rotated 90°. Fit the plate after closing the Clamp and remove it before separating the halves. Check the actual plate, fastener length, seating, tool access and camera sweep. The purchased head is excluded from all downloads. See the [geometric checks in Spanish](ETAPA-P2-7.md).

**Picatinny P3 · 0.31.0** uses Open CASCADE Technology for STEP export. [Download the corresponding source, licenses and rebuild instructions](https://fetitxe.github.io/picatinny/sources/). To run a local copy, start it with `npm ci`, `npm run build` and `npm run preview`, then open the [local editor](http://127.0.0.1:4186/picatinny/). The [release report in Spanish](ETAPA-P2-8.md) records the digital checks. Physical fit and strength remain untested.

## Choose the transverse closure

Choose the number of transverse closures. The automatic row respects slot spacing, supports and control travel. Manual centres stay in place during conflicts. Check exposed hardware when reducing width. Use **Edges only** to inspect openings.

Open the [segmented three-piece example](ejemplo-p2-5a.json) in the editor. The optional M3 × 30 uses one slot and leaves more longitudinal play than the default M4. A fully threaded screw enters from A with a straight 2.5 mm hex key. The replaceable nut enters from B. Check the real tool access and fit. The knob, cam and separate stops still use M4.

Switch to M4. The manual fastening 6.5 mm from the axis now overlaps the closure reserve. CAD downloads remain blocked until you move the fastening or return to M3. You can save the draft in either state.

## Explore the eight examples

Open **Library → Examples** and choose **Open copy**. The first four examples cover the [Rail](../public/example-rail.json), [AMPS and cable ties](../public/example-fixings.json), [basic assembly](../public/example-assembly.json) and [mixed fastenings](../public/example-project.json). The remaining examples exercise the new options.

| Example | What to inspect |
|---|---|
| [Lugs with an AMPS pattern](../public/example-lugs.json) | Change the layout on one side and inspect the material around the four holes. |
| [Tape and two magnets](../public/example-faces.json) | Turn the Rail over and section the recesses to inspect their floors. |
| [Clamp with hand knob](../public/example-knob.json) | Find the two grip zones on each half and inspect the knob clearance. |
| [Seven-part assembly](../public/example-complete.json) | Isolate the tube bridge, the three Clamp bodies and the two stops. The cam washer overhang warning is intentional. Check the space available on the real device. |

Download the project and collection separately. Keep the original files if you plan to use P1 again. P1 only accepts projects up to v11, including projects inside collections. Projects are limited to 64 KiB, collections to 100 entries and 1 MiB. Geometry downloads allow 16 MiB per file and 32 MiB per ZIP. If STEP fails, switch to STL and save your editable JSON.

## First project

1. Start with the Rail. Set the slot count or body length in millimetres. A change in count sets the minimum body length. For a length between steps the extra material is divided equally between the ends. End extensions add to the overall length.
2. Choose the minimal base or expand it. The two sides can grow independently. The fastening pattern and base are separate. If a cut does not fit, read the diagnostic and adjust the dimensions or the fastening group.
3. Add a Clamp from its tab. Move the split to vary the two continuous halves. The single M4 closure uses a slot for longitudinal location. Hardware is excluded from downloads.
4. Switch to the top or profile view, drag to rotate, right-drag to pan and use the wheel to zoom. Select a part in the scene or list. Isolate it, then use **Show and center all** to return to the complete project.
5. Save JSON to keep the project. Open the saved file to resume. A duplicate lets you try edits while keeping the original in memory. Save any work you want to keep before leaving.

## Choose each Rail end

Load the [mixed ends example](ejemplo-p2-1e.json). The front view shows the slope. The top view shows the width of the tip. The six-slot body measures 60.0456 mm. Adding 5 and 10 mm gives an overall length of 75.0456 mm. The slot positions and base length stay fixed.

- **None** leaves that side available for a removable stop.
- **Free** allows entry along the Rail. On a **Smooth** end only the first 2 mm extend the bearing surface. A continuous Clamp needs support along its full length. A segmented Clamp needs support under each zone. Its upper body can cover the lowered tip up to the end of the Rail.
- **With stop** keeps the selected rise of 0.01 to 50 mm on the inside. The smooth version has rounded corners and slopes down towards the front. The whole Clamp must stay clear of the raised face. Check access and retention against the actual counterpart.

New projects start with both ends off and **Smooth** preselected. Earlier files retain **Straight** on both sides, even when inactive. Each side keeps its settings. Smooth ends accept 5 to 100 mm and straight ends accept 0.01 to 100 mm. If the current length is out of range, save the draft and correct the length or restore the previous profile.

## Drill the center of the Rail

Open the [six-part example](ejemplo-p2-1c.json) or start with the default Rail. On a flat base choose **Fasteners → Center fastening**. Each group holds 1–8 points in M3, M4 or M5. Combine through holes, longitudinal slots, counterbores, 90° countersinks, captive nuts accessible from +Y and blind inserts from below. Only the two head seats reserve an installed head. Check the mating hardware separately. Automatic placement can move around stops. Edited centres remain fixed until you change them or regenerate their group.

For an existing slotted panel, select **Panel · 20 mm pitch** and 2–8 points. The [example](ejemplo-p2-5b.json) uses X = −20, 0 and +20 mm. Two points keep the outer pair. You can skip sites. Keep manual center distances at multiples of 20 mm or regenerate the group. Check the actual panel and hardware before installing the Rail, then the Clamp.

**Edit centers** allows X between slots and keeps Y at zero. Adjust the seat or X, or regenerate only this group. Save unresolved conflicts in JSON. Install the Rail first. Remove the Clamp and stops before accessing the heads again. Check the actual driver, screw length and mounting surface.

## Add and edit fastening groups

Use the Rail or Clamp fastening panel. Select the family and variant, then **Add group**. You can repeat a variant and use the arrows to reorder up to twelve groups per component. Each group keeps its own points.

- **Fasteners** offers screw sizes and seats. Choose a quantity or a four-point AMPS layout for lateral circular holes. Oblong slots have adjustable travel and orientation.
- **Band passage** starts with a 5.2 × 1.8 mm cable tie opening or a 13 × 2 mm strap opening. Changing the preset on an existing group keeps its dimensions and checks them against the new limits.
- **Face recesses** offers adhesive tape, disc magnets and radial preparation. Check the floor on the underside of the Rail or the upper face of the Clamp.

If the action is disabled, read the reason. **Review size** focuses the field without changing it. **Add for editing** creates an empty group when the search found no complete layout. Add points manually or adjust the parameters. A change of base keeps custom points editable. Choose **Regenerate** to replace only the selected layout after confirmation.

## Download geometry

Choose **STL** for printing or **STEP** for an analytic solid in millimetres. STL is the default. The selector next to the download button applies to every geometry download. The CAD engine loads locally on the first STEP request (about 23 MB uncompressed). You can cancel, retry or switch back to STL. A failure in the CAD engine leaves the verified mesh and JSON available.

The main ZIP includes every physical part in its nominal position. Use the parts list for a group or a single file. Extract the archive and import the files into a shared coordinate frame with automatic centring disabled. Hiding, isolating, sectioning, exploding and moving a handle only affect inspection. The displayed volume comes from the STL mesh. It can differ slightly from the volume of an analytic solid. Keep the JSON to edit the project. STEP carries geometry without a native feature history. See the [coverage and reader tests](ETAPA-P1-11.md) in Spanish.

## Try a mixed design

Download the [example assembly](https://fetitxe.github.io/picatinny/example-project.json) from the guide and load it with the JSON file control. Select the Clamp and isolate half A to inspect the side access for the replaceable nut. Move a fastening into a reserved area. A diagnostic links to the affected field. A representable draft can still be saved, including its conflicts.

To keep edits, correct each conflict manually. Regenerating a group replaces its entire custom distribution with a fresh automatic one after confirmation. Other groups keep their edits. If the replacement fails, the original stays in place. All geometry downloads remain locked while a calculation is pending or an error remains.

The advanced correction applies to the full through-hole diameter or slot width. It starts at zero. The profile, M4 closure, seating geometry and inserts are protected. The exterior finish is automatic. No setting compensates for an unmeasured printer or material.

## Mount an optical post at 90°

Open the [bracket example](ejemplo-p2-2.json) or choose **Clamp → Clamp attachment → Side bracket** with the continuous two-piece Clamp and the standard closure. The solid wall starts at 20 mm long, 20 mm high above the body and 4 mm thick. It is centred along X and flush with the outer −Y face. Shorten it or lengthen the Clamp if the foot would extend beyond A or overlap a chamfer.

Enable the optional M4 hole for a 4.5 mm bore with the through-hole adjustment. X starts at the centre and Z at the top of A. **Re-centre** asks before replacing only the manual point. Turning off the wall or the hole retains your settings. You can save a layout conflict and restore the point by switching back.

Close the Clamp first. Seat the M4 end of the [Newport M-SP-1](https://www.newport.com/p/M-SP-1) against the outside and fasten from inside. Remove the post before opening. Verify stud removal, available thread depth, screw length and access on the actual parts. The post and straight Ø8 mm tool path are temporary guides. The Clamp ZIP contains just A and B.

## Guide a cable without threading the connector

Open the [hook and two stops](ejemplo-p2-3.json) example or choose **Clamp → Clamp attachment → Open hook**. Use the continuous two-piece Clamp with standard closure and the side bracket off. The hook is part of A on the −Y side. Choose a cable diameter of 2 to 8 mm, a hook length of 8 to 40 mm and an X position measured from the centre of the Clamp. **Centre hook** resets just this position.

The [Basler 2200000620](https://docs.baslerweb.com/basler-cable-usb3-microb-sl-a-s) camera cable has a maximum diameter of 5.7 mm, giving a 6.3 mm opening. Close the Clamp, align the cable along X and lower it from above. Use the slider to inspect the local path. Lift it out before opening the Clamp. The guide is open by default. Use strap slots if you need to wrap a tie around the cable. Check actual fit, connector clearance and bend radius beyond this segment. STL and STEP exclude the cable and its path.

Choose **Add guided rigid lid** or open the [example with a lid](ejemplo-p2-4.json). Lower the lid after installing the cable. To remove the cable, lift the lid 15 mm and take it away first. Keep the space above the entire bridge clear. The lid rests on the hook without a latch. Retention is unverified. The slider lifts the lid first and the cable second. The separate lid STL and STEP remain seated in assembly coordinates. Turning off the hook preserves the option. Active conflicts block model export while a valid draft can still be saved as JSON.

## Try the Clamp controls

1. Add the Clamp. Under **Transverse closure → Actuation**, choose **Hand knob**. In **Assembled**, drag the slider from 0° to 360° to see one turn of the DIN 466 nut. The shaft stays in its slot.
2. Switch to **Cam lever**. From the top, compare 0°, 45° and 90°. Amber shows the space reserved for the sweep towards −Y. Check the washer overhang. **Show control** toggles the temporary guide. Opening the lever leaves the shaft in place.
3. At 78 mm wide the lever has no suitable bolt in this catalog. Save the draft, narrow the body or switch to the knob. The initial M4 × 30 restores the original seats. Both optional controls take a replaceable hex bolt from B and keep the fastenings in place.
4. Check hand clearance, real hardware, adjustment and the device separately. See the [commercial references](ACCIONAMIENTOS.md) and [P1-K test results](ETAPA-P1-10.md) in Spanish.

## Try segmented grip

1. Add the Clamp to the initial six-slot Rail. Under **Longitudinal grip**, select **Segmented**. Two 10 mm zones share a 24 mm body. The first dot marks the locator. The closest zone to the body center takes the closure. Ties go to the lower X.
2. Use **Front** and **Section → X** to compare the closure at −5.0038 mm, the gap at +0.9962 mm and the second pad at +6.9962 mm. Section coordinates refer to the Rail. Zone and fastening centers refer to the Clamp.
3. Enter 4 mm for X2 to trigger a spacing error. Try 5 mm or choose **Regenerate zones** to replace only this set of centers. Through holes and side pockets need a complete pad. Top pockets may span gaps if at least 1 mm of floor remains. Check the other reservations after moving a pad.
4. Choose two or three pieces independently of the zone count. Use 2–6 equal zones of 10–120 mm with at least 1 mm between them and at each end. Six 10 mm zones need at least 67 mm of body and sufficient Rail length. The 0.5 mm relief under the continuous upper body is a digital convention.
5. Enable **Second raised screw** with conventional M3 or M4 screws. Both screws share the same size. The lower one locates the Clamp in one slot. The raised one crosses the farthest pad. Try 16 mm body height with M4 and then M3. Only M3 leaves 1 mm above its pocket at this height. Disable the second screw before switching to continuous grip, knob or cam.

See [P1-J checks and limitations](ETAPA-P1-9.md) in Spanish.

## Try the V joint and instrument plate

Open the [P2.6 example](ejemplo-p2-6.json). Under **Transverse layout**, toggle **V joint**. The minimum height is 17.8 mm. A enters B on a two-piece Clamp. C enters both sides on a three-piece Clamp. Check the lateral clearance on a sample.

Choose **Inserts → Center body** for a row of 1–8 blind M3, M4 or M5 inserts. Automatic positions use Y = 0. Use **Edit centers** for manual X and Y. Check the remaining floor. The example uses two M3 centers at X = ±10 mm. The reference plate and hardware are excluded from CAD.

Switch to **Two pieces** to see a retained conflict. Return to **Three pieces** or explicitly select **Sides**. Correct manual centers or regenerate that group.

## Try the three-piece Clamp

1. Add a Clamp. Under **Transverse layout**, select **Three pieces**. The two-piece split remains saved. In **Exploded**, sides A and B move along Y while center body C stays in place.
2. Select **Section → X**, enter the mounting coordinate shown in the list and choose **Profile**. On the initial six-slot Rail use −5.0038 mm. The open channel below C lines up with a single slot. The M4 × 30 enters from A. Withdraw it to replace the nut through B.
3. Add a disc magnet pocket and set its count to one to try a central recess. If a custom point loses its original face, check its destination. Assign the point explicitly, adjust its Y position or regenerate only that group. A footprint must stay on a single part.
4. Download the three individual STL files or a Clamp ZIP. With the initial Rail, the assembly ZIP contains four parts. Returning to **Two pieces** restores the split. Use **Duplicate** before editing if you want to restore the original during this session.

See the [P1-I measurements and limitations](ETAPA-P1-8.md) in Spanish. Hardware and physical fit remain untested.

## Fit a cylindrical seat

1. On the initial Rail select **Lower base → Tube seat**. The starting tube diameter is 25 mm and the chord is 15.6718 mm. The thickness at the centre remains 3 mm. At the edges of the arc it reaches 5.761 mm. Choose **Profile** to inspect the seat.
2. Select **Rigid lower bridge**. The editor adds two local pads where needed and merges them with existing lugs. The rest of the Rail keeps its width. Set the bridge position along X or centre it.
3. Choose **Section**, axis X and position 0 mm to see both seats and the bolt passages. **Exploded** moves the bridge down along Z. The Rail ZIP includes two STL files. The Clamp remains available as a separate component.
4. Try a diameter of 15 mm. Automatic contact width becomes 12 mm. Add flexible tie passages with or without the bridge. Review the section and keep the path clear of other cuts.

The dashed circle represents a reference cylinder. Tube and hardware are excluded from downloads. Check M4 length, thread engagement, access and contact on real parts. See the [P1-H checks](ETAPA-P1-7.md) in Spanish.

## Try face pockets

1. On the initial six-slot Rail, choose **Face recesses → Adhesive tape** and select **Add group**. Select **View from below**. The recess starts at 30 × 12.4 × 0.3 mm. You can edit the length and choose 0° or 90°.
2. Select **Disc magnet**. The initial base is too thin for the two Ø10.3 × 3.2 mm pockets. Set its thickness to 4.2 mm to leave a 1 mm floor and select **Add group**.
3. Start a fresh Rail, expand the base to 26 mm wide and set a thickness of 17 mm. Add **⅜″ radial pattern**. Look from below for four holes, four radial slots and the Ø7.9375 × 16 mm pilot. The editor reserves a Ø22 mm contact area. **The STL is unthreaded.** Machine and measure the interface before use.
4. For a Clamp alone, set length to 46 mm, width to 48 mm and height to 27 mm. Leave the split centred. Choose two radial preparations, then **View from above**. Each half gets one preparation and a separate STL.

The plan keeps +Y up. The underside view shows +Y down. Positions use local coordinates. Each footprint must stay on continuous material, clear of the seam and the service paths. Moving a preparation makes the layout custom. Regenerate just that group to return to automatic placement. See the [dimensional notes](FIJACIONES-DE-CARA.md) and [P1-G checks](ETAPA-P1-6.md) in Spanish. Adhesion, retention and physical fit remain untested.

## Add mounting lugs

1. Choose **Rail → Lower base → Lugs** on the initial six-slot Rail. Each side starts with two uncut 18 × 16 mm lugs. The lugs share the core thickness and export as part of the Rail.
2. Select one or both sides. Set one to four lugs per active side. X is measured from the centre of the body. Editing one centre fixes the entire row. **Regenerate side** restores even spacing for that side after confirmation.
3. Add through holes and set the first X to zero. The plan highlights the gap. A hole and its complete reservation must fit on material. Restore X or regenerate the fastening group to resume exporting. Save JSON to keep a draft, including conflicts. Switching bases or disabling a side keeps custom centres.

Open the [AMPS example](ejemplo-p2-1d.json) to try **Lug base → Extended strip**. The strip is 26 mm wide and the four lugs extend 6 mm beyond their respective edges. Total width is 38 mm. Set both reaches to the initial 16 mm to get 58 mm. You can also adjust each side independently. Growth from the neck plus lug reach may total up to 100 mm per side.

A fastening can span both the strip and a lug if the entire footprint is supported. A nut needs a uniform exit across the channel. If it crosses a step, move X until the full opening clears the corner. Tube seats and centre fastenings require a different base.

## Add a sliding stop

1. Start with six slots. Set each desired Rail end to **None**. Open **Auxiliary components** and add a stop. A second stop can occupy the opposite end.
2. Each 9.8 × 25.4 × 11 mm body projects 5.6 mm above the Rail. Slide it on without the screw from its own end. Align the hole with the first or last slot. Insert the M4 × 30 from −Y and fit the external nut on +Y. Remove both fasteners before sliding the stop out. The nominal hardware spans 34 mm. Allow extra room for tools and handling. Physical fit and retention remain untested.
3. Add a Clamp. **Exploded** moves the stops along X and the halves along Y. Reduce the slot count to four to see the left stop conflict. Returning to six slots clears it. A single slot can take either stop individually. Conflicts preserve both requests, even after removing the Rail. Save the draft as JSON and correct it before exporting geometry.

## Inspect the inside of a part

1. With the [mixed fastenings example](../public/example-project.json) open, choose **Exploded**. Adjust the distance per Clamp half. The Rail stays fixed.
2. Choose **Section**, then **Top**. Keep **−Z** and enter **3.6** mm. Isolate half A. Amber shows the material at the plane. Follow the side channel to the through hole. At **10** mm compare the open hole with the blind pocket. Click the **Keep** button to reverse the cut.
3. Use the slider, arrow keys or a project coordinate in millimetres. **Show and center all** keeps the inspection mode. Choose **Assembled** or press **Esc** in the viewer or inspection controls to restore all parts and exit inspection.

The inspection modes are alternatives. A new model revision opens assembled. Changing the view preserves edits and downloads always use complete parts in their original positions.

## Use the portable library

1. Choose **Library → Examples**. Use **Open copy** to start with one of the eight examples. Each copy is independent.
2. Under **My collection**, choose **Add current project**. Enter a title and optional comma-separated tags. Drafts that can be saved as JSON can also be added with their conflicts.
3. Search by title or tag and filter by component type. **Duplicate** creates another entry. **Edit details** changes the title and tags. To keep a design variant, open a copy, edit it and add the current project again.
4. **Download collection** includes all entries, even those hidden by filters. Use **Open collection** to load the file in another session. Loading the collection leaves the project in the editor untouched.

Download your collection before leaving or reloading the page. Only the language preference is stored in the browser. **Save JSON** and **Open JSON** apply to the individual project. The [v1 collection format](../public/library-v1.schema.json) accepts up to 100 entries and 1 MiB total. Every entry is converted to v23 on import. Each project must fit in 64 KiB. If an entry fails validation or the converted collection exceeds the size limit, the entire previous collection stays in place. Titles accept up to 80 characters and each entry can have up to eight distinct tags of up to 32 characters each.

## Download and verify

- Import STL in millimetres. One physical part corresponds to one STL. ZIP archives preserve the nominal relative positions and include hidden parts. An assembly with both stops and a two-piece Clamp yields five files, or six with the tube bridge. A three-piece Clamp adds one more. Hardware is excluded.
- **Save JSON** always downloads a v23 project. Removing optional features and restoring a duplicate both keep this format. JSON preserves the finish, diameter adjustment, custom groups, removed points, inactive settings and editable conflicts. You can reopen a draft and resolve errors before exporting geometry. Meshes, camera settings and the inspection slider are temporary.
- There is no account or design upload. Only the language preference is stored when possible. The privacy panel reports whether optional Umami metrics are enabled. Connection metadata may reach the host and, if enabled, Umami. No design, measurements, filenames or form text are included in events.

This tool is for civil photography, observation and similar devices. It excludes weapon applications. The dimensional reference is MIL-STD-1913 with the 1999 change, converted to millimetres. Digital checks cover selected geometries. Physical fit, strength, service life and universal compatibility remain unverified. See the [acceptance report](ETAPA-6.md) and [dimensional references](REFERENCIAS.md) in Spanish.
